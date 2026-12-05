import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { JujuEnv } from "../../fixtures/setup";
import { exec, execWithInput, generateRandomName } from "../../utils";
import type { Action } from "../action";
import type { User } from "../auth";
import type { JujuCLI } from "../juju-cli";
import { CloudCredential } from "../objects";

/**
 * Add a new credential to the controller for the provided owner.
 *
 * The credential is a copy of the provider's client credential (read using
 * `juju credentials --client` and re-keyed with `yq`), uploaded under a new
 * name so that it doesn't collide with any existing credentials.
 */
export class AddCredential implements Action<CloudCredential> {
  public credential: CloudCredential;

  constructor(
    jujuCLI: JujuCLI,
    owner: User,
    name = generateRandomName("credential"),
  ) {
    this.credential = new CloudCredential(name, jujuCLI.provider, owner);
  }

  async run(jujuCLI: JujuCLI): Promise<void> {
    const { cloud, name, owner } = this.credential;
    if (jujuCLI.jujuEnv === JujuEnv.JIMM) {
      // In JIMM credentials need to be added to the workloads controller.
      await exec(`juju switch '${jujuCLI.controller}'`);
    }
    // Credentials belong to the user that uploads them.
    await owner.cliLogin(jujuCLI.browser);
    // The juju snap has a private /tmp, so the file needs to be somewhere the snap's home interface
    // can read (a non-hidden directory in the user's home).
    const dir = await mkdtemp(path.join(homedir(), "juju-credential-"));
    try {
      const file = path.join(dir, "credentials.yaml");
      const { stdout: clientCredentials } = await exec(
        "juju credentials --client --format yaml --show-secrets",
      );
      // Extract the client credential and re-key it under the new name. Nothing is output if the
      // client doesn't have a credential for this cloud.
      const expression = `.client-credentials["${cloud}"]["${cloud}"] | select(. != null) | {"credentials": {"${cloud}": {"${name}": .}}}`;
      const { stdout: credentialsYaml } = await execWithInput(
        `yq '${expression}'`,
        clientCredentials,
      );
      if (!credentialsYaml.trim()) {
        throw new Error(
          `couldn't find a client credential for the '${cloud}' cloud to copy`,
        );
      }
      await writeFile(file, credentialsYaml, { mode: 0o600 });
      await exec(
        `juju add-credential '${cloud}' -c '${jujuCLI.controller}' -f '${file}'`,
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  async rollback(jujuCLI: JujuCLI): Promise<void> {
    const { cloud, name, owner } = this.credential;
    // Credentials can only be removed by their owner.
    await owner.cliLogin(jujuCLI.browser);
    // The credential won't exist if the action failed before it was added. Skip the removal in that
    // case so that the rest of the rollback stack still runs. If the credential does not exist then
    // show-credential succeeds with no output.
    const { stdout } = await exec(
      `juju show-credential -c '${jujuCLI.controller}' '${cloud}' '${name}' --format yaml`,
    );
    if (!stdout.trim()) {
      console.log(`Credential '${name}' doesn't exist, skipping removal.`);
      return;
    }
    await exec(
      `juju remove-credential -c '${jujuCLI.controller}' '${cloud}' '${name}'`,
    );
  }

  result(): CloudCredential {
    return this.credential;
  }

  debug(): string {
    return `Add credential '${this.credential.name}' (owner: ${this.credential.owner.cliUsername})`;
  }
}

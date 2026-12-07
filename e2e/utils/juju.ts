import { exec, execWithInput } from ".";

export async function login(username: string, password: string): Promise<void> {
  await exec("juju logout");
  await execWithInput(
    `juju login -u '${username}' --no-prompt`,
    `${password}\n`,
  );
}

export async function isUser(username: string): Promise<boolean> {
  const currentUser = await exec(`juju whoami --format json | yq .user`);
  return currentUser.stdout.trim() === username;
}

/**
 * List the client credentials (including secrets) and get the one that has the same name as the
 * cloud.
 */
export async function getClientCredential(cloud: string): Promise<{
  "auth-type": string;
  [attr: string]: string;
}> {
  const { stdout: clientCredentials } = await exec(
    "juju credentials --client --format yaml --show-secrets",
  );
  const { stdout } = await execWithInput(
    `CLOUD='${cloud}' yq -o=json '.client-credentials[env(CLOUD)][env(CLOUD)]'`,
    clientCredentials,
  );
  // yq outputs null if the client doesn't have a credential for this cloud.
  if (stdout.trim() === "null") {
    throw new Error(
      `couldn't find a client credential for the '${cloud}' cloud`,
    );
  }
  return JSON.parse(stdout);
}

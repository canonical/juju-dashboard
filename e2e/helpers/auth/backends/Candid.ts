import type { Browser, Page } from "@playwright/test";

import { addFeatureFlags, execWithInput, juju } from "../../../utils";
import { exec } from "../../../utils/exec";
import { findLine } from "../../../utils/findLine";
import type { Action } from "../../action";
import type { JujuCLI } from "../../juju-cli";

import { LocalUser } from "./Local";

const CONFIG_PATH = "/var/snap/candid/current/config.yaml";

type CandidConfig = {
  "identity-providers": {
    type: string;
    users: CandidConfigUsers;
  }[];
};

type CandidConfigUsers = Record<
  string,
  { name: string; email: string; password: string; groups: string[] }
>;

async function restartCandid(): Promise<void> {
  await exec("sudo snap restart candid");
  while (true) {
    const output = await exec("snap changes candid");
    const inProgress = output.stdout
      .trim()
      // Pull out each line
      .split("\n")
      // Skip header
      .slice(1)
      // Find changes that are in progress
      .filter((line) => line.includes("Doing")).length;

    if (inProgress === 0) {
      await new Promise((resolve) => setTimeout(resolve, 500));

      break;
    }

    console.log(`Waiting for candid restart: ${inProgress}`);
  }
}

async function getCandidConfig(): Promise<CandidConfig> {
  return JSON.parse((await exec(`yq -oj '${CONFIG_PATH}'`)).stdout);
}

async function setCandidConfig(config: CandidConfig): Promise<void> {
  // Convert the config to YAML before writing it, so that a yq failure can't leave an empty config.
  // The input is passed via stdin, as a heredoc can't be used: yq 4.54.3 fails to parse the
  // heredoc's indented delimiter and outputs nothing.
  const { stdout: yaml } = await execWithInput(
    "yq -P -oy",
    JSON.stringify(config),
  );
  // yq can exit successfully without producing any output, so don't rely on its exit code to avoid
  // overwriting the config with an empty file.
  if (!yaml.trim()) {
    throw new Error("yq produced empty output for the Candid config");
  }
  await execWithInput(`sudo tee '${CONFIG_PATH}' > /dev/null`, yaml);

  await restartCandid();
}

function getStaticUsers(candidConfig: CandidConfig): CandidConfigUsers {
  const identityProviders = candidConfig["identity-providers"] ?? [];
  const staticProvider = identityProviders.find(
    (provider) => provider.type === "static",
  );

  if (!staticProvider) {
    throw new Error("Candid static provider must be configured");
  }

  return staticProvider.users;
}
export class CandidUser extends LocalUser {
  constructor(
    username: string,
    password: string,
    private browser: Browser,
  ) {
    super(username, password);
  }

  override async dashboardLogin(
    page: Page,
    url: string,
    _expectError?: boolean,
    featureFlags?: string[],
  ): Promise<void> {
    await page.goto(addFeatureFlags(url, featureFlags));
    const popupPromise = page.waitForEvent("popup");
    await page.getByRole("link", { name: "Log in to the dashboard" }).click();

    const popup = await popupPromise;
    await this.candidUILogin(popup);
  }

  override async reloadDashboard(page: Page): Promise<void> {
    await page.reload();
  }

  override async cliLogin(): Promise<void> {
    if (await juju.isUser(this.username)) {
      return;
    }
    await exec("juju logout");

    // Begin the login
    const loginProc = exec("juju login");

    if (!loginProc.child.stderr) {
      throw new Error("couldn't capture stderr when fetching login URL");
    }

    // Find the login URL
    const loginUrl = await findLine(
      loginProc.child.stderr,
      (line, allLines) => {
        return (
          allLines.at(-2) === "If it does not open, please open this URL:" &&
          line.startsWith("http")
        );
      },
    );

    // Prepare a browser instance to go to the URL
    const context = await this.browser.newContext();
    const page = await context.newPage();
    await page.goto(loginUrl);

    // Login with user credentials
    await this.candidUILogin(page);

    // Wait for the original process to finish.
    await loginProc;

    await context.close();
  }

  override get cliUsername(): string {
    return `${this.username}@external`;
  }

  async candidUILogin(page: Page): Promise<void> {
    await page.getByRole("link", { name: "static" }).click();
    await page.getByRole("textbox", { name: "Username" }).fill(this.username);
    await page.getByRole("textbox", { name: "Password" }).fill(this.password);
    await page.getByRole("button", { name: "Login" }).click();
  }
}

export class CreateCandidUser implements Action<CandidUser> {
  private static browser: Browser;

  constructor(
    private username: string,
    private password: string,
  ) {}

  public static prepare(browser: Browser): void {
    CreateCandidUser.browser = browser;
  }

  result(): CandidUser {
    return new CandidUser(
      this.username,
      this.password,
      CreateCandidUser.browser,
    );
  }

  async run(jujuCLI: JujuCLI): Promise<void> {
    const candidConfig = await getCandidConfig();

    // Extract users already in the config
    const staticUsers = getStaticUsers(candidConfig);

    // Add the user to the config, and restart Candid.
    staticUsers[this.username] = {
      name: `User '${this.username}'`,
      email: `${this.username}@example.com`,
      password: this.password,
      groups: [],
    };
    await setCandidConfig(candidConfig);
    console.log(`Candid user created: ${this.username}`);

    await jujuCLI.loginLocalCLIAdmin();

    // Ensure the user has the correct grant to allow them to login.
    const user = this.result();
    await exec(`juju grant '${user.cliUsername}' 'login'`);
  }

  async rollback(): Promise<void> {
    // Revoke the user's grant.
    const user = this.result();
    await exec(`juju revoke '${user.cliUsername}' 'login'`);

    // Remove the user from Candid.
    const candidConfig = await getCandidConfig();

    // Extract users already in the config
    const staticUsers = getStaticUsers(candidConfig);

    // Remove the user from the config, and restart Candid.
    delete staticUsers[this.username];
    await setCandidConfig(candidConfig);
    console.log(`Candid user deleted: ${this.username}`);
  }

  debug(): string {
    return `Create Candid user '${this.username}' (password '${this.password}')`;
  }
}

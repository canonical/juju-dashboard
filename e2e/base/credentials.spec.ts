import { expect } from "@playwright/test";

import urls from "urls";

import { test } from "../fixtures/setup";
import { ActionStack } from "../helpers/action";
import { AddCredential } from "../helpers/actions";
import type { User } from "../helpers/auth";
import type { CloudCredential } from "../helpers/objects";

test.describe("Credentials", () => {
  let actions: ActionStack;
  let user1: User;
  let user2: User;
  let user1Credential: CloudCredential;
  let user2Credential: CloudCredential;

  test.beforeAll(async ({ jujuCLI }) => {
    // Give the beforeAll enough time to create the users and credentials:
    test.setTimeout(300000);
    actions = new ActionStack(jujuCLI);

    await actions.prepare((add) => {
      user1 = add(jujuCLI.createUser(true));
      user2 = add(jujuCLI.createUser(true));

      user1Credential = add(new AddCredential(jujuCLI, user1));
      user2Credential = add(new AddCredential(jujuCLI, user2));
    });
  });

  test.afterAll(async () => {
    await actions.rollback();
  });

  test("List credentials", async ({ page, jujuCLI }) => {
    await user1.dashboardLogin(page, urls.credentials.index);
    await expect(
      page
        .locator("tr", { hasText: user1Credential.name })
        .and(page.locator("tr", { hasText: jujuCLI.provider })),
    ).toBeInViewport();
  });

  test("Cannot list the credentials of other users", async ({ page }) => {
    await user1.dashboardLogin(page, urls.credentials.index);
    // Wait for the user's own credential so that the list has loaded.
    await expect(
      page.locator("tr", { hasText: user1Credential.name }),
    ).toBeInViewport();
    await expect(
      page.locator("tr", { hasText: user2Credential.name }),
    ).toHaveCount(0);
  });
});

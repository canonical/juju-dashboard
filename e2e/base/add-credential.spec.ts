import { expect } from "@playwright/test";

import { Label as CredentialsLabel } from "pages/CredentialsIndex/types";
import { Label as AddCredentialPanelLabel } from "panels/AddCredentialPanel/types";
import urls from "urls";

import { test } from "../fixtures/setup";
import { ActionStack } from "../helpers/action";
import { AddCredential } from "../helpers/actions";
import type { User } from "../helpers/auth";
import { CloudCredential } from "../helpers/objects";
import { fillAddCredentialForm, generateRandomName } from "../utils";

test.describe("Add credential", () => {
  let actions: ActionStack;
  let owner: User;
  // The credential added by the test (if any) that needs to be removed afterwards.
  let addedCredential: CloudCredential | null;

  test.beforeAll(async ({ jujuCLI }) => {
    // Give the beforeAll enough time to create the user:
    test.setTimeout(300000);
    actions = new ActionStack(jujuCLI);

    await actions.prepare((add) => {
      owner = add(jujuCLI.createUser(true));
    });
  });

  test.beforeEach(() => {
    addedCredential = null;
  });

  test.afterEach(async ({ jujuCLI }) => {
    // Credentials in this spec are created through the UI, so remove them explicitly by reusing the
    // AddCredential rollback.
    if (addedCredential) {
      const addCredential = new AddCredential(
        jujuCLI,
        owner,
        addedCredential.name,
      );
      try {
        await addCredential.rollback(jujuCLI);
      } catch (error) {
        // This will receive an error if the test failed before the credential was added.
        console.log(
          `Didn't remove credential ${addedCredential.name}, got the error:`,
          error,
        );
      }
    }
  });

  test.afterAll(async () => {
    await actions.rollback();
  });

  test("can add a credential", async ({ page, jujuCLI }) => {
    const name = generateRandomName("credential");
    addedCredential = new CloudCredential(name, jujuCLI.provider, owner);
    await owner.dashboardLogin(page, urls.credentials.index);
    await page
      .getByRole("button", {
        name: CredentialsLabel.ADD_CREDENTIAL,
        exact: true,
      })
      .click();
    await fillAddCredentialForm(page, jujuCLI, name);
    await page
      .getByRole("button", {
        name: AddCredentialPanelLabel.SUBMIT,
        exact: true,
      })
      .click();
    await expect(
      page.locator(".toast-card[data-type='positive']", {
        hasText: `Credential ${name} added`,
      }),
    ).toBeVisible();
    await expect(
      page
        .locator("tr", { hasText: name })
        .and(page.locator("tr", { hasText: jujuCLI.provider })),
    ).toBeInViewport();
  });

  test("shows an error if adding the credential fails", async ({
    page,
    jujuCLI,
  }) => {
    // Credential names can't contain whitespace so the controller rejects this one.
    const name = `${generateRandomName("credential")} with whitespace`;
    await owner.dashboardLogin(page, urls.credentials.index);
    await page
      .getByRole("button", {
        name: CredentialsLabel.ADD_CREDENTIAL,
        exact: true,
      })
      .click();
    await fillAddCredentialForm(page, jujuCLI, name);
    await page
      .getByRole("button", {
        name: AddCredentialPanelLabel.SUBMIT,
        exact: true,
      })
      .click();
    // The failure is shown inline and the panel stays open so that the form can be corrected.
    const panel = page.getByRole("dialog", {
      name: AddCredentialPanelLabel.TITLE,
    });
    await expect(
      panel.locator(".p-notification--negative", {
        hasText: /is not a valid cloudcred tag/,
      }),
    ).toBeVisible();
    await expect(
      panel.getByRole("button", {
        name: AddCredentialPanelLabel.SUBMIT,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.locator(".toast-card[data-type='positive']", {
        hasText: `Credential ${name} added`,
      }),
    ).toHaveCount(0);
    await expect(page.locator("tr", { hasText: name })).toHaveCount(0);
  });
});

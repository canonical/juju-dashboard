import type { Page } from "@playwright/test";

import { AUTH_TYPE_SCHEMAS } from "panels/AddCredentialPanel/Fields/authTypeSchemas";

import type { JujuCLI } from "../helpers/juju-cli";

import { getClientCredential } from "./juju";

// The cloud types, as used by the auth type schemas, for the providers the tests run against. The
// keys are the provider values rather than the `Provider` enum to avoid a circular import with the
// test fixtures.
const CLOUD_TYPES: Record<string, string> = {
  localhost: "lxd",
  microk8s: "kubernetes",
};

/**
 * Fill in the add credential form, using the client credential for the provider as the contents of
 * the new credential.
 */
export async function fillAddCredentialForm(
  page: Page,
  jujuCLI: JujuCLI,
  name: string,
): Promise<void> {
  const { "auth-type": authType, ...attrs } = await getClientCredential(
    jujuCLI.provider,
  );
  const fields =
    AUTH_TYPE_SCHEMAS[CLOUD_TYPES[jujuCLI.provider]].authTypes[authType];
  await page.locator('input[name="name"]').fill(name);
  await page
    .locator('select[name="cloud"]')
    .selectOption({ label: jujuCLI.provider });
  await page.locator('select[name="authType"]').selectOption(authType);
  for (const { name: fieldName } of fields) {
    if (attrs[fieldName]) {
      await page
        .locator(`[name="authAttrs.${fieldName}"]`)
        .fill(attrs[fieldName]);
    }
  }
}

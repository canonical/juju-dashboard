(manage-secrets-in-the-dashboard)=

# How to manage user secrets in the Dashboard

Open the workload model's **Secrets** tab. The tab appears when the Dashboard can list secrets in that model. To add or change a user secret, your account also needs model configuration access and support for managing secrets. Application-owned secrets are listed but do not have the user secret management menu.

(add-a-secret)=

## Add a user secret

In the workload model's **Secrets** tab, select **Add secret**, enter a label and the key-value pairs, and submit with **Add secret**. Find the new secret by its label in the list.

(inspect-a-dashboard-secret)=

## Find a secret's URI

In the workload model's **Secrets** tab, locate the secret by label and check its owner and revision. Use the copy control in its **ID** cell to copy the full secret URI. When [configuring an application](#configuring-applications), use this URI in a setting that accepts a secret reference; the application needs a separate access grant.

## Update a user secret

From the user secret's row in the model's **Secrets** tab, open its actions menu and select **Update...**. Change the intended content and submit with **Update secret**. After the list refreshes, check the latest revision it displays.

## Change an application's access to a user secret

From the user secret's row in **Secrets**, select **Grant...**. Select the applications in this model that should have access. Deselecting an application revokes its access, so keep any applications that still need the secret selected. Select **Grant**, then reopen the panel to verify the selection.

## Remove a user secret or revision

Check which applications and revisions are still in use before removing a secret. In the model's **Secrets** tab, select **Remove...** from the user secret's actions menu.

If the secret has multiple revisions, choose a **Revision** or select **Remove all revisions**. With one revision, the panel warns that removal will delete the whole secret. Select **Remove secret**, review the confirmation, then select **Remove**. Check the remaining revisions, or that the secret is no longer listed after complete removal.

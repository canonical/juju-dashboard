(manage-models-in-the-dashboard)=

# Manage models

Use an existing Dashboard to create, inspect, share or destroy Juju models. These tasks act on models, not on the Dashboard deployment itself.

(sign-in-to-the-dashboard)=

## Sign in to the Dashboard

Open the Dashboard HTTPS URL supplied by your operator. In direct Juju, sign in with your controller account or the configured Candid identity provider if prompted. In JAAS, follow your organisation's OpenID Connect (OIDC) sign-in flow back to the Dashboard. After sign-in, the Dashboard opens **Models**.

If you cannot reach the sign-in page, ask your operator to [check the deployment](#verify-dashboard-deployment).

(add-a-model)=

## Add a model

To add a model, you need permission to create models and a credential for an available cloud. In JAAS, a controller must also be available. If you have no credential for the chosen cloud, [add a credential](#add-dashboard-credential) first.

1. In **Models**, select **Add model**.
2. Enter the model name and choose the cloud and credential. Select a region if you need one.
3. If you want to configure the model at creation, select **Next** to open **Configuration & Constraints (optional)**. Use **Disabled commands (optional)** to set a command block.
4. To share the model at creation, select **Next** again to open **Access Management (optional)**. Add users and choose their access levels. You can lower your own access if you are not a controller superuser and another user will remain a model admin.
5. Select **Add model**. Confirm that the new model appears in **Models**, then open it and check any settings or access you chose.

(inspect-a-dashboard-model)=

## Find and inspect a model

In **Models**, find the model by name and check its owner if several models share a name. Select its name to open the model on the **Applications** tab. See [Dashboard model details](#juju-dashboard-model-details-view) for the other tabs. If a model is missing from the list, check the signed-in account and its model access with your operator.

From the model, you can [configure an application](#configuring-applications) or [manage its user secrets](#manage-secrets-in-the-dashboard).

(run-a-model-command-in-the-browser)=

## Run a model command in the browser

Use the [Web CLI](#juju-web-cli) for supported commands in the open model. In JAAS, or if your controller does not support the Web CLI, use the standalone Juju CLI.

1. Open a model from **Models**.
2. At the bottom of the model page, enter `help` in the **enter command** field and press Enter. The prompt already shows `$ juju`; type the command without the `juju` prefix.
3. Check that Juju's help appears in the output panel. Drag the top edge of the panel to resize it.

(model-access-management)=

## Give a user access to a model

In direct Juju, open the model's actions menu and select **Manage access**. In the sharing panel, enter an existing controller username and select the intended {external+juju:ref}`Juju model access level <valid-access-levels-for-models>`. Select **Add user** and check the access list.

In JAAS, use your deployment's [permissions workflow](#dashboard-jaas-features).

(destroy-a-model)=

## Destroy a workload model

Destroying a model can remove its applications, machines and storage. Confirm the model name and owner and preserve any data you need before proceeding. The Dashboard does not force destruction. It disables the action for the controller model or if the account fails the [model configuration check](#dashboard-model-configuration). If another model is consuming an offer from this model, remove the cross-model relation before retrying.

1. On the **Models** list, open the actions menu in the row for the model you intend to destroy and select **Destroy model**.
2. Check the target model and any applications, machines, attached storage and cross-model relations shown in the dialog. Confirm with **Destroy model** only if you intend to remove the listed model and its resources.
3. Wait for the model's row to disappear. A row marked **Destroying model...** means the request is still in progress. If the Dashboard reports a refusal, resolve the reported reason before retrying.

## Destroy several workload models

The review skips models you cannot destroy, such as a model for which you only have read access.

1. In **Models**, select the rows you intend to destroy and choose **Review & destroy** for that selection.
2. To track which models you have checked, use **Mark as reviewed** on each one, or enable **Mark empty models as reviewed** when available. Marking is optional and does not change the selection. Use **Skip model** to leave a model untouched.
3. Select **Complete review & destroy**. Check the final targets and enter the confirmation text if prompted. If only one model remains in the selection, the Dashboard opens the single-model confirmation instead.
4. In **Models**, wait for the intended rows to disappear and check that any skipped models remain. Resolve any reported failures separately; the request can succeed for some models and fail for others.

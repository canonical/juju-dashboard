(use-the-dashboard)=

# Use the Dashboard

Use the Dashboard to inspect a model you can access, apply application configuration or run charm actions. If you operate the deployment rather than use it, see [Deploy and maintain the Dashboard](#manage-the-juju-dashboard).

(sign-in-to-the-dashboard)=

## Sign in and open a model

1. Open the Dashboard HTTPS URL supplied by your operator.
2. In a direct Juju deployment, sign in with your controller account or use the configured Candid identity provider if prompted. In JAAS, follow the sign-in flow to your organisation's OpenID Connect (OIDC) provider and back to the Dashboard.
3. In **Models**, open the model by name. Check its owner if several models share a name. The model opens on **Applications**; select an application or unit to inspect its status.

If **Models** opens but a model is missing, confirm the account, controller and model access with your operator. If the login page itself is not reachable, [check the deployment URL](#access-the-juju-dashboard).

(add-a-model)=

## Add a model

1. In **Models**, select **Add model**. You need a cloud the Dashboard can list and, in JAAS, an available controller. If you have no credential for the chosen cloud, [add one](#manage-cloud-credentials) before continuing.
2. Enter the model name and choose the cloud and credential. Select a region if you need one.
3. To set configuration or constraints as part of model creation, use **Next** to open **Configuration & Constraints (optional)** and change the fields you need.
4. Select **Add model**. Confirm that the new model appears in **Models**, then open it.

(destroy-a-model)=

## Destroy a workload model

Destroying a model can remove its applications and resources. Verify the model name and owner and make sure you no longer need the workloads or their data before proceeding.

1. Open the workload model and find its model actions menu.
2. Select **Destroy model**. Review the dialog and confirm only if it names the intended model. The Dashboard disables this action for the controller model or if your account fails the [model configuration check](#dashboard-model-configuration).
3. Check **Models** after the operation. If the model remains and the Dashboard reports a refusal, resolve the reported reason before retrying. Do not treat submission as proof of deletion.

(configuring-applications)=

## Change an application's configuration

1. In the model's **Applications** tab, open the application and select **Configure**. This control uses the Dashboard's [model configuration check](#dashboard-model-configuration).
2. Change the required settings and select **Save and apply**.
3. Reopen **Configure** to check the saved values. Check the application or unit status separately if the change requires the workload to converge.

(running-actions-from-the-dashboard)=
(run-a-charm-action)=

## Run a charm action

Choose the target before choosing the action:

- **Units of one application:** open the application from the model's **Applications** tab, select the unit rows to target, and choose **Run action**.
- **Multiple applications:** from the model's **Applications** tab, select the application rows and choose **Run action**. Choose the charm group to act on. Applications are grouped by their exact charm URL, including its revision when present; two revisions of the same charm can be in separate groups.

Choose an action and enter any parameters it requests. Check the targets before confirming the run. The controller can accept the request before the action completes.

(viewing-action-logs)=

### Check action results

In the same model, open **Action Logs**. If the model has an audit-capable **Logs** tab, open **Logs** and choose **Action logs** there. Locate the operation and inspect the task status for the selected targets. Expand the result to see any output the action returned. These results are not Juju agent logs or JAAS audit events.

(model-access-management)=

## Give another user access to a model

In direct Juju, open the model actions menu and select **Manage access**. Use the sharing panel to enter an existing controller username and choose the intended model access level. Select **Add user** and check the access list. See [Juju user access levels](https://canonical.com/juju/docs/juju-cli/4.1/reference/user/) for what a level permits.

In JAAS, use your deployment's [permissions workflow](#dashboard-jaas-features) instead. A missing **Permissions** entry does not indicate that the Dashboard can change access through the direct Juju sharing panel.

(manage-cloud-credentials)=

## Add or remove cloud credentials

Open **Credentials** to see credentials the controller returns for your account. To add one, select **Add Credential**, choose a cloud and supply the fields for its authentication type. Do not share the secret material. Check that the credential appears on the page. If no clouds are available, the Dashboard disables **Add Credential**.

To retire a credential, first arrange for dependent models to use another credential. In direct Juju, see [Change the credential a model uses](https://canonical.com/juju/docs/juju-cli/4.1/howto/manage-credentials/#change-the-credential-a-model-uses). **Not in use** in the Dashboard can mean usage data is missing; it is not proof that removal is safe. Select **Remove credential** only after checking dependencies. The normal confirmation requests non-forced removal; check that it succeeds and that the credential disappears. If the controller reports the credential in use, the Dashboard shows a review of affected models but does not complete their destruction or the credential removal. Switch the models before retrying.

(add-a-secret)=

## Add a user secret

1. Open the workload model and select **Secrets**. This tab appears only if the Dashboard can list secrets for that model.
2. Select **Add secret**, enter a label and the key-value pairs, and submit with **Add secret**. This control requires both model configuration access and support for managing secrets.
3. Check that the secret appears in the list. Use its secret URI where an application configuration accepts one, and review the access grant separately. Do not copy secret values into application configuration or logs.

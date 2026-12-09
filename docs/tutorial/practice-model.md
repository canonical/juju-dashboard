# Create a practice model

In this tutorial, you'll create a workspace for applications (a Juju model), open it to see what creation gives you, and remove it when you're done. You'll use only the Dashboard and leave no practice model behind.

You'll need:

- The HTTPS URL of a working Dashboard connected directly to a non-production Juju controller that uses local username and password sign-in.
- A test account allowed to create and destroy its own models, and a working credential for a test cloud whose default region you can use.

## Sign in and choose a name

Open the Dashboard URL and sign in with your test controller username and password. The Dashboard opens **Models**, the list of models available to that account.

Look for `dashboard-practice` in the list. If the name is already in use, choose an unused name such as `dashboard-practice-2` and use it throughout. You'll destroy only the model you create in this tutorial.

## Create your practice model

1. In **Models**, select **Add model**. If it is disabled, ask your operator to check that your test account has access to a cloud on the controller.
2. Enter `dashboard-practice` in **Model name**. For **Cloud**, choose your test cloud, and for **Credential**, choose the matching test credential. Leave **Region (optional)** at its default and keep the default model settings.
3. Select **Add model**. On the **Models** page, look for the new row with your chosen model name and your account as the owner. If creation is refused, check the message and review the name, cloud and credential before retrying.

## Open the empty model

Select the name of the model you just created. Its **Applications** tab reports that there are no applications associated with the model. The row on **Models** shows that Juju created the workspace; the empty tab shows that creating a workspace does not deploy an application into it.

## Remove your practice model

1. Return to **Models**. In the row for your new model, check its name and owner, then open its actions menu and select **Destroy model**.
2. Check that the dialog names your practice model. Select **Destroy model** to confirm.
3. If the row shows **Destroying model...**, wait for the row to disappear. That disappearance, not closing the dialog, completes the tutorial. If the Dashboard reports a refusal or the model remains, ask the test controller's operator to check the practice model by name.

You've created a model, checked what it contains, and verified its removal from the Dashboard. When you're ready to work with a model that contains workloads, [inspect an application](../how-to/manage-applications.md#inspect-an-application) to see the status of its units.

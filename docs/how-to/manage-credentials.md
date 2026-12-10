(manage-credentials-in-the-dashboard)=

# Manage credentials

A credential gives Juju access to a cloud. In **Credentials**, you manage the credentials stored on the controller the Dashboard connects to.

(add-dashboard-credential)=

## Add a credential

To add a credential for a cloud your account can access, open **Credentials**. If there are no available clouds, the Dashboard disables **Add Credential**.

The form offers auth types that the controller lists for the selected cloud and the Dashboard supports. If the Dashboard does not offer a Juju auth type you need, [add the credential to the controller using the Juju CLI](https://canonical.com/juju/docs/juju-cli/4.1/howto/manage-credentials/#add-a-credential).

1. Select **Add Credential**. Enter a new **Credential name** without spaces and choose the **Cloud**. Set **Region (optional)** if needed. This sets a credential attribute; choose a model's deployment region when you add the model.
2. If the panel shows **Auth type**, choose a method and fill in its fields. Use the link to Juju's documentation beside **Auth type** when available, and keep the credential material private. For a manual cloud that uses `empty` authentication, the Dashboard skips the **Authentication Details** section.
3. Select **Add credential**. On success, the Dashboard shows `Credential <name> added` and closes the panel. Check for the name and cloud in the credentials list before using it to [add a model](#add-a-model). If the controller rejects the request, the panel shows the error and keeps your entries so you can correct them and retry.

## List credentials

In **Credentials**, use the **Cloud** or **Credential** filter to find an entry. Use the [Credentials view reference](../reference/dashboard-views.md#credentials-view) to interpret the usage columns.

(remove-dashboard-credential)=

## Remove a credential

Check which models use the credential and switch them to another credential before removing it. **Not in use** or a **Models** count of `0` can mean usage data is missing. For direct Juju, follow [Change the credential a model uses](https://canonical.com/juju/docs/juju-cli/4.1/howto/manage-credentials/#change-the-credential-a-model-uses).

1. In **Credentials**, verify the credential name and cloud. Select **Remove credential** for that entry and review the confirmation.
2. For ordinary removal, confirm **Remove credential**. This requests non-forced removal; check that the credential disappears from the list.

If the controller reports the credential in use, the Dashboard can show affected models for review. That review does not destroy them or remove the credential. Switch the models before retrying removal.

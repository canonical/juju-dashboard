(manage-cloud-credentials)=

# How to manage cloud credentials in the Dashboard

(add-dashboard-cloud-credential)=

## Add a cloud credential

To add a credential for a cloud your account can access, open **Credentials**. If there are no available clouds, the Dashboard disables **Add Credential**.

1. Select **Add Credential** and choose a cloud.
2. Supply the fields for the cloud's authentication type and submit the form. Keep the credential material private.
3. Check that the new credential appears in **Credentials**. You can now select it when you [add a model](#add-a-model) for that cloud.

## List cloud credentials

Open **Credentials** to see the cloud credentials returned for your signed-in account. This list does not include credentials stored only by your local Juju CLI. A **Not in use** label can mean usage data is missing; check model dependencies separately before removing a credential.

(remove-dashboard-cloud-credential)=

## Remove a cloud credential

Before removing a credential, arrange for dependent models to use another credential. For direct Juju, follow [Change the credential a model uses](https://canonical.com/juju/docs/juju-cli/4.1/howto/manage-credentials/#change-the-credential-a-model-uses).

1. In **Credentials**, verify the credential name and cloud. Select **Remove credential** for that entry and review the confirmation.
2. For ordinary removal, confirm **Remove credential**. This requests non-forced removal; check that the credential disappears from the list.

If the controller reports the credential in use, the Dashboard can show affected models for review. That review does not destroy them or remove the credential. Switch the models before retrying removal.

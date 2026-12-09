(manage-applications-in-the-dashboard)=

# How to manage applications in the Dashboard

## Inspect an application

Open a model in **Models** and select an application in its **Applications** tab. Look at the unit statuses on the application page to distinguish a problem with one unit from one affecting several. Select a unit's name to inspect its details.

(configuring-applications)=

## Change an application's configuration

To change settings, open the application from the workload model's **Applications** tab. The **Configure** control uses the [Dashboard model configuration check](#dashboard-model-configuration).

1. Select **Configure** and edit the required settings.
2. Select **Save and apply**, review the changes, and select **Yes, apply changes**.
3. Reload the page and reopen **Configure** to check the saved values. Check the application or unit status separately if the change requires the workload to converge.

For a setting that accepts a secret reference, use the [user secret's URI](#inspect-a-dashboard-secret), not its value. If prompted to grant access, check that the application should receive it before confirming.

(running-actions-from-the-dashboard)=
(run-a-charm-action)=

## Run a charm action

Run a charm action on units or applications in the target workload model. Check that the [Dashboard model configuration check](#dashboard-model-configuration) lets you act on the model, then choose the target:

- **Units of one application:** open the application from the model's **Applications** tab, select the unit rows to target, and choose **Run action**.
- **Multiple applications:** from the model's **Applications** tab, select the application rows and choose **Run action**. Choose the charm group to act on. Applications are grouped by their exact charm URL, including its revision when present; two revisions of the same charm can be in separate groups.

Choose an action and enter any parameters it requests. Check the targets, then submit and confirm the run. The controller can accept the request before the action completes.

(viewing-action-logs)=

### Check action results

In the same model, open **Action Logs**. If the model has an audit-capable **Logs** tab, open **Logs** and choose **Action logs** there. Locate the operation and inspect the task status for the selected targets. Expand the result to see any output the action returned. These results are not Juju agent logs or JAAS audit events.

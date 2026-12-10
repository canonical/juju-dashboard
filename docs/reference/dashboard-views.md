(dashboard-views)=

# Dashboard views and features

The Dashboard shows information returned by the connected Juju controller or JIMM. What you can see or change depends on your account, the selected model and the connected backend. To work on models through the browser, see [Manage models](#manage-models-in-the-dashboard).

(juju-dashboard-models-view)=

## Models view

After sign-in, **Models** is the landing page. It lists the models the backend returns for your account. Group the list by status (the default), cloud or owner. A model with a name and qualifier links to its detail page.

Use **Search and filter** to narrow the list by cloud, owner, region, credential or search text. The page URL records the filters and grouping, so you can share the same view. Each reader still sees only the models their account can access.

(juju-dashboard-model-details-view)=

## Model details view

| View | What it shows |
| --- | --- |
| **Applications** | The default tab. Select an application to inspect its units and their statuses. Select a unit for its details. |
| **Machines** | Machines in the selected machine model. This tab depends on the selected model, not on whether the Dashboard itself runs on a machine or on Kubernetes. |
| **Integrations** | Ordinary integrations. The offered and consumed tables display only when the model also has ordinary integrations; do not use this tab as a complete offer inventory. |
| **Action Logs** or **Logs** | Charm action task results and returned output. With audit access on JAAS, **Logs** also has an **Audit logs** view. |
| **Secrets** | Model secrets, when listing is available. Being able to list secrets does not imply you can add or manage them. |

See the {ref}`Web CLI compatibility reference <juju-web-cli>` if the command panel appears but cannot run a command.

(juju-dashboard-controllers-view)=

## Controllers view

**Controllers** shows controller connection status and counts of models, machines, applications and units. It is an inventory view; it does not add or edit controllers.

## Credentials view

**Credentials** lists cloud credentials the connected controller returns for the signed-in user. It doesn't include credentials stored only by a local Juju CLI client. Filter the list by **Cloud** or **Credential**.

**Auth Type** shows the authentication method, and **Models** counts the models reported as using the credential. While details are loading or if they fail to load, the table can show a dash for **Auth Type**, `0` for **Models**, and **Not in use**. Those values do not establish that the credential is unused.

To change the list, [add a cloud credential](#add-dashboard-cloud-credential) or [remove a cloud credential](#remove-dashboard-cloud-credential).

(dashboard-model-configuration)=

## Model configuration controls

Controls such as **Configure** and **Run action** use a Dashboard model configuration check. In direct Juju, the Dashboard looks for the signed-in user in model data with `write`, `admin` or `owner` access. In JAAS, it checks for model `WRITER` access. Passing this check makes the control available; it does not grant authorization or guarantee the backend will accept the operation.

(dashboard-jaas-features)=

## JAAS features

These controls are conditional, not a feature list for all Dashboard deployments:

| Control | When it is available |
| --- | --- |
| **Advanced search** | In JAAS when JIMM advertises support for cross-model search. |
| **Audit logs** | In JAAS when the JIMM feature and account access allow it. The model selector is not evidence that you can view the events. See [JAAS audit logs](https://canonical.com/juju/docs/jaas/latest/reference/audit-logs/). |
| **Permissions** | The Dashboard feature must be enabled, and JIMM must advertise support and grant the required admin access. It is separate from direct Juju's **Manage access**. |
| **Upgrade** in the model actions menu | For JIMM admins when the Dashboard has model upgrade data. This upgrades a model; it does not [refresh the Dashboard charm](#upgrade-the-juju-dashboard). |

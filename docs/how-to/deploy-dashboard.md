(manage-the-juju-dashboard)=

# Manage the Dashboard

Use this guide to install, configure, upgrade or remove a Dashboard service. To work on models or applications through a Dashboard someone already runs, [sign in to the Dashboard](#sign-in-to-the-dashboard).

(set-up-the-juju-dashboard)=

## Install the Dashboard

Install the Dashboard with the charm for your controller, connect it to Juju or JAAS, and verify that users can sign in at its HTTPS URL.

### Choose a Dashboard charm

- **Machine controller model:** use [`juju-dashboard`](https://charmhub.io/juju-dashboard). It runs the Dashboard on a machine.
- **Kubernetes controller model:** use [`juju-dashboard-k8s`](https://charmhub.io/juju-dashboard-k8s). It runs the Dashboard as a Kubernetes workload.
- **JAAS:** use the Kubernetes charm and follow [how to integrate the Dashboard with JAAS](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard) to connect to JIMM and configure OIDC. Do not substitute the native controller steps below.

Before deploying, select a published track and channel on the chosen charm's Charmhub page. Confirm that it has a revision for your model's base and architecture. The [charm reference](#dashboard-charms) describes what this Dashboard source declares; it is not a list of supported revisions on Charmhub.

### Deploy and connect the Dashboard charm

For direct Juju, deploy the Dashboard in the controller model of a controller deployed with the Juju controller charm. You need permission to deploy applications and add a relation in that model.

The examples use `controller` as both the model name and the controller application name. If yours differ, use your model name after `-m` and your controller application name in `controller:dashboard`.

Replace `<charm>` with your chosen Dashboard charm name and `<channel>` with its published channel. Remove the angle brackets before running the command:

```text
juju deploy -m controller <charm> dashboard --channel <channel>
```

Then integrate the Dashboard with the controller application:

```bash
juju integrate -m controller dashboard:controller controller:dashboard
juju status -m controller --relations
```

Check that the status output lists a relation between `dashboard:controller` and `controller:dashboard`. The controller application supplies the API endpoint and authentication mode to the Dashboard through this relation.

(access-the-juju-dashboard)=
(access-the-juju-dashboard-without-the-cli)=

### Publish the Dashboard URL

On native Juju 4.1, the `juju dashboard` command cannot obtain the URL from the controller. Use the deployed HTTPS URL directly; the controller relation supplies the API endpoint to the Dashboard independently of that command.

On native Juju 3.6, the [`juju dashboard` command](https://canonical.com/juju/docs/juju-cli/3.6/reference/juju-cli/list-of-juju-cli-commands/dashboard/) can open a local tunnel when the controller returns connection details for the integrated Dashboard. Run it on the workstation where you use the browser.

Use an HTTPS ingress or reverse proxy for the Dashboard. Restrict it to the network and users you intend to serve, and use a certificate their browsers trust. Follow the provider's instructions to route traffic, including WebSocket upgrades for direct Juju, to the HTTP listener described in the [charm reference](#dashboard-charms). Do not use the charm's raw HTTP port as the sign-in URL.

For direct Juju, the charm proxies the controller API on the Dashboard origin; the browser does not need a separate route to the controller API. For JAAS, the browser connects to the JIMM URL. In JIMM, include the Dashboard origin in `cors-allowed-origins` (scheme, host and any non-default port, but no path). Set `juju-dashboard-location` to the full post-login HTTPS URL, including any path prefix. See [how to integrate the Dashboard with JAAS](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard) for the JIMM settings.

(verify-dashboard-deployment)=

### Verify the Dashboard deployment

Open the deployed HTTPS URL from a user's network, [sign in](#sign-in-to-the-dashboard), and open a model that the test account can access. Share this URL only after the model opens. An `active` charm status checks local workload configuration; it does not check browser reachability, authentication or model access.

#### Diagnose a Dashboard that does not open

| Symptom | Check |
| --- | --- |
| `Missing controller integration` | Check the relation on the `controller` endpoint first. If that relation exists, check whether a consumer recently left the separate `dashboard` HTTP relation; that event can set the same message. |
| `Missing controller URL` | Check that the provider supplies `controller-url` on the relation. Setting a similarly named charm option does not populate that relation. |
| Charm is active but the page does not load | Check DNS, TLS and the ingress or reverse proxy route from the user's network. For a prefixed Kubernetes URL, check that the `ingress` provider advertises the expected path. |
| Page loads but sign-in or model access fails | For direct Juju, check the Dashboard proxy path to the controller and the account's model access. For JAAS, check browser reachability to JIMM, the allowed origin and the complete post-login Dashboard URL. |

## Configure the Dashboard

In the model that hosts the Dashboard, use [`juju config`](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/list-of-juju-cli-commands/config/) on the Dashboard application to change a [supported charm setting](#dashboard-charms). For example, to disable browser analytics on an application named `dashboard` in a model named `controller`:

```bash
juju config -m controller dashboard analytics-enabled=false
juju config -m controller dashboard analytics-enabled
```

Check that the second command reports `false`, then [verify the deployed URL](#verify-dashboard-deployment). If you change the Dashboard listener port, check that the ingress or reverse proxy reaches the new port before sharing the URL.

(upgrade-the-juju-dashboard)=

## Upgrade the Dashboard

Identify the Dashboard application, its charm revision and its channel in `juju status` for the deployment model. Check the target channel on Charmhub and the [Dashboard release notes](https://github.com/canonical/juju-dashboard/releases) before changing track or risk. Upgrade the existing application using [`juju refresh`](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/list-of-juju-cli-commands/refresh/). This refreshes the Dashboard charm, not Juju, JIMM or a workload model.

Check the new revision and unit status, then use the same browser URL to sign in and open a known model. Check that the [manual version](#juju-dashboard) matches the upgraded Dashboard.

## Remove the Dashboard

To retire a Dashboard instance, tell its users which URL to switch to or that browser access will end. Remove the ingress or reverse proxy route for that instance. For JAAS, also remove or replace that instance's Dashboard URL in JIMM's browser settings, preserving origins used by other clients.

Use [`juju remove-application`](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/list-of-juju-cli-commands/remove-application/) on the **Dashboard application** in its deployment model. For example, if the application is named `dashboard` and is in model `controller`:

```bash
juju remove-application -m controller dashboard
juju status -m controller
```

Wait until the Dashboard application is absent from the model status and check that its retired URL no longer serves it. This retires the Dashboard application, not the controller or the workload models it displayed.

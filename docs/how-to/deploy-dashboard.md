(manage-the-juju-dashboard)=

# Deploy and maintain the Dashboard

Deploy the Dashboard charm that matches the model where it will run, connect it to Juju or JAAS, and give users an HTTPS URL they can reach. The charm does not add a Dashboard to every controller or model.

(set-up-the-juju-dashboard)=

## Choose a charm and backend

- **Machine controller model:** use [`juju-dashboard`](https://charmhub.io/juju-dashboard). It runs the Dashboard on a machine.
- **Kubernetes controller model:** use [`juju-dashboard-k8s`](https://charmhub.io/juju-dashboard-k8s). It runs the Dashboard as a Kubernetes workload.
- **JAAS:** use the Kubernetes charm with the [JAAS Dashboard integration guide](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard). Follow that guide for JIMM integration and OIDC. Do not substitute the native controller steps below.

Before deploying, select a published track and channel on the chosen charm's Charmhub page. Confirm that it has a revision for your model's base and architecture. The [charm reference](#dashboard-charms) describes what this Dashboard source declares; it is not a list of supported revisions on Charmhub.

## Connect to a native Juju controller

Use a controller deployed with the Juju controller charm. You need permission to deploy applications and add an integration in its controller model. Select that model, then deploy the selected Dashboard charm as an application named `dashboard`. In the commands below, set `CHARM` to the selected charm name and `CHANNEL` to the published channel you chose:

```bash
juju deploy -m controller "$CHARM" dashboard --channel "$CHANNEL"
juju integrate -m controller dashboard:controller controller:dashboard
juju status -m controller --relations
```

These commands assume the model and controller application are both named `controller` on the controller you selected. Substitute the actual model and application names if they differ. Check the relation in the status output. The controller application supplies the API endpoint and authentication mode to the Dashboard; naming a charm configuration option is not a substitute for the relation.

(access-the-juju-dashboard)=
(access-the-juju-dashboard-without-the-cli)=

## Provide a browser URL

Use an HTTPS ingress or reverse proxy for the Dashboard. Restrict it to the network and users you intend to serve, and use a certificate their browsers trust. Follow the provider's instructions to route traffic, including WebSocket upgrades for direct Juju, to the HTTP listener described in the [charm reference](#dashboard-charms). Do not use the charm's raw HTTP port as the sign-in URL.

For direct Juju, the charm proxies the controller API on the Dashboard origin; the browser does not need a separate route to the controller API. For JAAS, the browser connects to the JIMM URL. In JIMM, include the Dashboard origin in `cors-allowed-origins` (scheme, host and any non-default port, but no path). Set `juju-dashboard-location` to the full post-login HTTPS URL, including any path prefix. See the [JAAS integration guide](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard) for the JIMM settings.

Open the HTTPS URL from a user's network, [sign in](#sign-in-to-the-dashboard), and open a model that the test account can access. Share this URL only after the model opens. An `active` charm status checks local workload configuration; it does not check browser reachability, authentication or model access.

On native Juju 4.1, `juju dashboard` is registered but the controller does not implement its URL and tunnel lookup. This is separate from the controller charm integration. Open the deployed HTTPS URL directly, even if the CLI command fails.

(upgrade-the-juju-dashboard)=

## Upgrade the Dashboard charm

Identify the Dashboard application, its charm revision and its channel in `juju status` for the deployment model. Check the target channel on Charmhub and the [Dashboard release notes](https://github.com/canonical/juju-dashboard/releases) before changing track or risk. Upgrade the existing application using [`juju refresh`](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/list-of-juju-cli-commands/refresh/). This refreshes the Dashboard charm, not Juju, JIMM or a workload model.

Check the new revision and unit status, then use the same browser URL to sign in and open a known model. Check that the [manual version](#juju-dashboard) matches the upgraded Dashboard.

## Diagnose a Dashboard that does not open

| Symptom | Check |
| --- | --- |
| `Missing controller integration` | Inspect the `controller` integration first. If it is present, also check whether a consumer recently left the separate `dashboard` HTTP relation; that event can set the same message. |
| `Missing controller URL` | Check that the provider supplies `controller-url` on the relation. Setting a similarly named charm option does not populate that relation. |
| Charm is active but the page does not load | Check DNS, TLS and the ingress or reverse proxy route from the user's network. For a prefixed Kubernetes URL, check that the `ingress` provider advertises the expected path. |
| Page loads but sign-in or model access fails | For direct Juju, check the Dashboard proxy path to the controller and the account's model access. For JAAS, check browser reachability to JIMM, the allowed origin and the complete post-login Dashboard URL. |

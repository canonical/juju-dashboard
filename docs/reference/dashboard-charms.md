(dashboard-charms)=

# Dashboard charms

The machine and Kubernetes charms serve the same Dashboard. They declare the same configuration options and defaults, but differ in how they package the workload and which ingress relations they support.

To deploy and connect either charm, see [Manage the Dashboard](#manage-the-juju-dashboard).

(variants)=

## Deployment requirements

Use [`juju-dashboard`](https://charmhub.io/juju-dashboard) in a machine model and [`juju-dashboard-k8s`](https://charmhub.io/juju-dashboard-k8s) in a Kubernetes model.

Both charm manifests declare Juju 3.6 or later, but earlier than 5.0, and Ubuntu 22.04 and 24.04 on amd64 and arm64. The Kubernetes charm also declares the `k8s-api` assumption. These are source declarations. Check the published revision for the bases and architectures of a particular release. A compatible Juju version does not by itself establish {ref}`Web CLI compatibility <juju-web-cli>`.

## Resources

`juju-dashboard-k8s` runs its `dashboard` container from the `dashboard-image` OCI resource. The machine charm has no declared charm resources.

## Configuration

These settings affect the Dashboard on both charms:

| Setting | Default | Effect |
| --- | --- | --- |
| `port` | `8080` | HTTP listener for the Dashboard workload. It does not configure a browser HTTPS port or a Juju CLI tunnel. |
| `analytics-enabled` | `true` | Enables the browser's analytics configuration. Set to `false` to disable it. |

Both manifests also declare `controller-url`, `identity-provider-url` and `is-juju`. Neither charm uses these options as overrides: the workload takes its controller connection and authentication settings from the `controller` relation.

(relations-and-urls)=

## Relation endpoints

| Endpoint | Available on | Interface | Purpose |
| --- | --- | --- | --- |
| `controller` (required) | Both | `juju-dashboard` | Receives controller connection and authentication settings. On a native controller charm, connect to its `dashboard` endpoint. |
| `dashboard` (provided) | Both | `http` | Advertises the workload's HTTP listener port to a consumer. It is not the controller relation or an HTTPS URL. |
| `nginx-route` | Both | `nginx-route` | Integrates with an Nginx ingress provider. |
| `haproxy-route` | Machine | `haproxy-route` | Integrates with an HAProxy route provider. |
| `ingress` | Kubernetes | `ingress` | The path in the URL published by this provider supplies the Dashboard base path. |

## Actions

Neither Dashboard charm defines Juju actions. The Dashboard can [run actions on workload charms](#run-a-charm-action) in the model you're viewing.

## Browser access

The Dashboard workload listens over HTTP. Terminate browser TLS at the ingress or reverse proxy; the listener port and the browser URL are separate. In Juju mode, the Dashboard uses its own origin to proxy controller API traffic. In JAAS mode, it sends the browser to the JIMM API address from the relation. See [how to integrate the Dashboard with JAAS](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard); the machine JIMM charm's compatible-looking endpoint does not supply the relation keys this Dashboard expects.

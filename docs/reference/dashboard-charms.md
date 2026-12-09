(dashboard-charms)=

# Dashboard charms

The Dashboard charms serve the same browser application in different deployment models. To connect a specific deployment and make it reachable, see [Deploy and maintain the Dashboard](#manage-the-juju-dashboard).

## Variants

| Charm | Deployment model | Workload and ingress relations |
| --- | --- | --- |
| [`juju-dashboard`](https://charmhub.io/juju-dashboard) | Machine | Machine workload; `nginx-route` or `haproxy-route` |
| [`juju-dashboard-k8s`](https://charmhub.io/juju-dashboard-k8s) | Kubernetes | Uses the `dashboard-image` OCI resource; `nginx-route` or `ingress` |

Both charm manifests declare Juju 3.6 or later, but earlier than 5.0, and Ubuntu 22.04 and 24.04 on amd64 and arm64. The Kubernetes charm also declares the `k8s-api` assumption. These are source declarations. Check the published revision for the bases and architectures of a particular release. A compatible Juju version does not by itself establish {ref}`Web CLI compatibility <juju-web-cli>`.

## Configuration

| Setting | Default | Effect |
| --- | --- | --- |
| `port` | `8080` | HTTP listener for the Dashboard workload. It does not configure a browser HTTPS port or a Juju CLI tunnel. |
| `analytics-enabled` | `true` | Enables the browser's analytics configuration. Set to `false` to disable it. |

The manifests also declare `controller-url`, `identity-provider-url` and `is-juju` as options. The workload takes those values from the `controller` relation, not from the declared charm options. Do not use the options to switch authentication modes or to recover a missing controller endpoint.

## Relations and URLs

| Endpoint | Interface | Purpose |
| --- | --- | --- |
| `controller` (required) | `juju-dashboard` | Receives controller connection and authentication settings. On a native controller charm, connect to its `dashboard` endpoint. |
| `dashboard` (provided) | `http` | Advertises the workload's HTTP listener port to a consumer. It is not the controller relation or an HTTPS URL. |
| `nginx-route` (both variants) | `nginx-route` | Integrates with an Nginx ingress provider. |
| `haproxy-route` (machine) | `haproxy-route` | Integrates with an HAProxy route provider. |
| `ingress` (Kubernetes) | `ingress` | The path in the URL published by this provider supplies the Dashboard base path. |

The Dashboard workload listens over HTTP. Terminate browser TLS at the ingress or reverse proxy; the listener port and the browser URL are separate. In Juju mode, the Dashboard uses its own origin to proxy controller API traffic. In JAAS mode, it sends the browser to the JIMM API address from the relation. Follow the [JAAS Kubernetes integration](https://canonical.com/juju/docs/jaas/latest/howto/manage-your-jaas-deployment/#integrate-jaas-with-the-juju-dashboard); the machine JIMM charm's compatible-looking endpoint does not supply the relation keys this Dashboard expects.

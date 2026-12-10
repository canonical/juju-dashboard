(juju-web-cli)=

# Juju Web CLI

The Web CLI is a command panel on model pages in direct Juju mode. It is separate from the **`juju dashboard`** terminal command, which is for Dashboard URL and tunnel lookup, and from the **Run action** control, which submits a charm action from the browser.

## Check controller support

The panel can appear as soon as the Dashboard has model and controller connection context. Executing a command also requires the controller to accept a WebSocket connection to the model's `/commands` endpoint. The visible panel is not proof that the endpoint exists or that the controller will allow a command.

Native Juju 3.6 provides the model `/commands` endpoint. If the panel cannot run a command on that release, check that the deployment allows WebSocket connections to the endpoint and that the signed-in account can run the command.

The native Juju 4.1 controller does not provide that endpoint. Changing firewall rules or reinstalling the Dashboard charm will not add it. Use the [standalone Juju CLI](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/) to run commands. For a charm action, use the [Dashboard action workflow](#run-a-charm-action) when your model and account allow it.

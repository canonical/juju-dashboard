(juju-web-cli)=

# Juju Web CLI

The Web CLI is a command panel on model pages in direct Juju mode. It is separate from the **`juju dashboard`** terminal command, which is for Dashboard URL and tunnel lookup, and from the **Run action** control, which submits a charm action from the browser.

## Controller compatibility

The panel can appear as soon as the Dashboard has model and controller connection context. Executing a command also requires the controller to accept a WebSocket connection to the model's `/commands` endpoint. The visible panel is not proof that the endpoint exists or that the controller will allow a command.

Native Juju 3.6 provides the model `/commands` endpoint. If the deployment allows WebSocket connections to that endpoint, signed-in users can [run supported model commands from the Dashboard](#run-a-model-command-in-the-browser) according to their access.

The native Juju 4.1 controller does not provide that endpoint. Model commands on that release use the [standalone Juju CLI](https://canonical.com/juju/docs/juju-cli/4.1/reference/juju-cli/). [Charm actions in the Dashboard](#run-a-charm-action) do not use the Web CLI.

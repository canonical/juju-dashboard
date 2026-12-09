(get-started)=

# Get started

Juju Dashboard is a browser client for Juju. The controller deploys and runs your applications; the Dashboard lets you see what the controller is managing, change application settings, and run and track charm actions without switching back to the terminal for each operation.

In this tutorial, you'll start from a fresh virtual machine, deploy the Dashboard, and use it to configure a database client, inspect its integration and run a charm action. At the end, you'll remove the workloads, controller and virtual machine.

You'll need:

- An Ubuntu workstation with a browser, OpenSSH client and [Multipass](https://documentation.ubuntu.com/multipass/stable/how-to-guides/install-multipass/). The commands use Multipass 1.17.
- An amd64 workstation with Internet access and enough resources for an Ubuntu 24.04 virtual machine with 4 CPUs, 8 GB RAM and 50 GB disk.
- Familiarity with a terminal. You do not need an existing Juju controller, Kubernetes cluster or Dashboard.

## Set up an isolated environment

Run `multipass list` on your workstation. If `dashboard-lab` already exists, choose another VM name and substitute it in the Multipass commands throughout the tutorial. The VM keeps Juju and its Kubernetes workloads off your workstation. You'll reach the Dashboard's HTTP endpoint from your workstation through a private SSH tunnel. Create a temporary key for that tunnel and launch the VM:

```bash
LAB_SSH_DIR=$(mktemp -d)
ssh-keygen -q -t ed25519 -N '' -f "$LAB_SSH_DIR/key"
printf '#cloud-config\nssh_authorized_keys:\n  - %s\n' "$(cat "$LAB_SSH_DIR/key.pub")" > "$LAB_SSH_DIR/cloud-init.yaml"
multipass launch 24.04 --name dashboard-lab --cpus 4 --memory 8G \
  --disk 50G --cloud-init "$LAB_SSH_DIR/cloud-init.yaml"
multipass shell dashboard-lab
```

Keep this workstation terminal. After you exit the VM later, you'll use the same terminal for the browser connection and cleanup.

## Set up Juju on Kubernetes

In the VM, wait for its setup to finish, bring up a single-node Kubernetes cluster and install the Juju client:

```bash
sudo cloud-init status --wait
sudo snap install k8s --classic --channel=1.35-classic/stable
sudo k8s bootstrap --timeout 5m
sudo k8s status --wait-ready --timeout 5m
sudo snap install juju --channel=3.6/stable
```

The Kubernetes status should report that the cluster is ready and local storage is enabled. Import the cluster as a Juju cloud named `ck8s`, and bootstrap the `dashboard-lab` controller:

```bash
sudo k8s kubectl config view --raw | juju add-k8s ck8s --client
juju bootstrap ck8s dashboard-lab
juju whoami
```

Juju starts the controller in the `controller-dashboard-lab` Kubernetes namespace. Check that `juju whoami` reports the `admin` user on this controller. You used the terminal to set up the controller; next you'll give it a browser client.

## Deploy the Dashboard and sign in

In the VM, install the Dashboard charm in the controller model. The integration lets the Dashboard proxy requests from your browser to this controller:

```bash
juju deploy -m dashboard-lab:controller juju-dashboard-k8s dashboard \
  --channel=0.15/stable --base=ubuntu@24.04
juju integrate -m dashboard-lab:controller dashboard:controller controller:dashboard
watch -n 2 juju status -m dashboard-lab:controller --relations
```

Wait until the `dashboard/0` unit's workload is `active` and its agent is `idle`, and the relation between `dashboard:controller` and `controller:dashboard` is listed. Press `Ctrl+C` to stop watching, then set a password for the lab's `admin` account. Enter it at the prompt rather than putting it in a command:

```bash
juju change-user-password -c dashboard-lab admin
sudo k8s kubectl -n controller-dashboard-lab get pod dashboard-0
exit
```

On your workstation, get the VM's IPv4 address and its SSH host key fingerprint:

```bash
multipass info dashboard-lab
multipass exec dashboard-lab -- ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

Run the following in the same workstation terminal where you created the temporary key. Enter the VM's IPv4 address when prompted. Check that SSH shows the VM's fingerprint before accepting it:

```bash
read -r -p 'VM IPv4 address: ' LAB_IP
ssh -i "$LAB_SSH_DIR/key" -o IdentitiesOnly=yes \
  -o UserKnownHostsFile="$LAB_SSH_DIR/known_hosts" -o HostKeyAlgorithms=ssh-ed25519 \
  -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 "ubuntu@$LAB_IP" \
  'sudo -n k8s kubectl -n controller-dashboard-lab port-forward --address 127.0.0.1 pod/dashboard-0 8080:8080'
```

`kubectl port-forward` listens inside the VM. SSH connects the workstation's loopback port to the VM's loopback port and encrypts the connection between them. Leave this terminal running when it reports that forwarding is ready. Open `http://127.0.0.1:8080/` in your workstation browser and sign in as `admin` with the password you just set. The **Models** page should list the `controller` model. Open **Controllers** to see how the Dashboard reports the connected controller and its inventory.

## Open a workload model

On your workstation, open a second terminal and run `multipass shell dashboard-lab`. In that VM shell, create a separate workload model and deploy MongoDB and Data Integrator:

```bash
juju add-model -c dashboard-lab dashboard-demo ck8s
juju deploy -m dashboard-lab:dashboard-demo mongodb-k8s --channel=8/stable \
  --base=ubuntu@24.04 --trust
juju deploy -m dashboard-lab:dashboard-demo data-integrator --channel=latest/stable \
  --base=ubuntu@24.04
```

In the browser, return to **Models** and open `dashboard-demo`. Its **Applications** tab shows both applications. Open `data-integrator` to see its unit. The model groups the workload; the unit view tells you what is happening to one running instance.

## Configure an application and check its integration

Data Integrator asks MongoDB for access to a named database. Set that name from the Dashboard before connecting the applications:

1. On the `data-integrator` application page, select **Configure**.
2. Set `database-name` to `dashboard-demo`. Select **Save and apply**, then **Yes, apply changes**.
3. Reload the page and sign in again if prompted. Reopen **Configure** and check that `database-name` still shows `dashboard-demo`.

In the VM shell, connect the two endpoints:

```bash
juju integrate -m dashboard-lab:dashboard-demo mongodb-k8s:database data-integrator:mongodb
```

In the browser, open `dashboard-demo` and select **Integrations**. Check that the MongoDB and Data Integrator endpoints are connected. Return to **Applications** and wait for both rows to show **running**. While MongoDB starts, Data Integrator may still be blocked waiting for relation data. If the Dashboard still shows the old integration list or workload status, reload the page and sign in again if prompted.

## Run a charm action and find its result

1. Open `data-integrator` from the model's **Applications** tab. Select the checkbox for `data-integrator/0`, then select **Run action**.
2. Choose `get-credentials`, select **Run action** again, then **Confirm**. This asks the charm for the credentials issued through the integration.
3. Open **Action Logs** in `dashboard-demo`. Find the `get-credentials` operation and check that the task for `data-integrator/0` completes. If it still appears to be running, switch to **Applications** and back to **Action Logs** to load the latest result. The action result can contain generated credentials: leave the output collapsed or inspect it privately. Do not copy it into a shared log or screenshot.

You used the Dashboard to move from controller inventory to a model, an application, a unit, and the result of a Juju operation. The task status in **Action Logs**, not the confirmation dialog, tells you whether the controller completed the request.

## Tear everything down

If you stopped before deploying the workloads or only need to reclaim the VM, skip to removing the VM from your workstation. Deleting it also removes the cluster and workloads inside it.

In the VM shell, destroy the tutorial workload model and its database storage. Review the prompt and confirm only the lab model:

```bash
juju destroy-model dashboard-lab:dashboard-demo --destroy-storage
juju models -c dashboard-lab
```

Check that `dashboard-demo` is gone from `juju models`, then destroy the lab controller:

```bash
juju destroy-controller dashboard-lab
sudo k8s kubectl get namespaces
sudo k8s kubectl get pv
```

After controller removal, check that neither `dashboard-demo` nor `controller-dashboard-lab` appears in the namespace list and that there are no remaining lab persistent volumes.

Close the browser tab and stop the forwarding session with `Ctrl+C` if it is still running. Exit your VM shell. In the first workstation terminal, remove **only** the lab VM and temporary connection files:

On Multipass 1.18, replace `multipass delete --purge dashboard-lab` below with `multipass delete dashboard-lab` and confirm the permanent deletion when prompted.

```bash
multipass stop dashboard-lab
multipass delete --purge dashboard-lab
multipass list
rm -f -- "${LAB_SSH_DIR:?}/key" "$LAB_SSH_DIR/key.pub" \
  "$LAB_SSH_DIR/cloud-init.yaml" "$LAB_SSH_DIR/known_hosts"
rmdir -- "$LAB_SSH_DIR"
```

Confirm that `dashboard-lab` is absent from `multipass list`. On other Multipass versions, check the [deletion command for your version](https://documentation.ubuntu.com/multipass/latest/reference/command-line-interface/delete/).

For your own deployment, [manage a Dashboard deployment](#manage-the-juju-dashboard) describes how to give users an HTTPS URL rather than a lab tunnel.

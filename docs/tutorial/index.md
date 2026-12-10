(get-started)=

# Get started

Juju Dashboard is a browser client for Juju. The controller manages your applications; the Dashboard lets you see what it manages, change application settings, and run and track charm actions from your browser.

You'll set up a Juju controller in a disposable virtual machine and connect the Dashboard to it. Then you'll follow a database client through the Dashboard: find it in a model, configure it, see which database it connects to, and track a charm action on one of its units.

You'll need:

- An amd64 Ubuntu workstation with Internet access, a browser, an OpenSSH client and [Multipass](https://documentation.ubuntu.com/multipass/stable/how-to-guides/install-multipass/).
- Enough resources for an Ubuntu 24.04 virtual machine with 4 CPUs, 8 GB RAM and 50 GB disk.
- Familiarity with a Bash terminal.

## Prepare a Juju lab

### Launch a virtual machine

Run the tutorial in an Ubuntu virtual machine (VM) so you can remove Juju and its workloads together when you're done.

On your workstation, check for existing VMs:

```{terminal}
:copy:
:prompt: workstation$
multipass list
```

If `dashboard-lab` already exists, use a different VM name in the `multipass` commands throughout the tutorial. Keep `dashboard-lab` as the Juju controller name.

Launch the VM:

```{terminal}
:copy:
:prompt: workstation$
multipass launch 24.04 --name dashboard-lab --cpus 4 --memory 8G --disk 50G

Launched: dashboard-lab
```

Wait for Ubuntu to finish its initial setup:

```{terminal}
:copy:
:prompt: workstation$
multipass exec dashboard-lab -- cloud-init status --wait

status: done
```

Then open a shell in the VM:

```{terminal}
:copy:
:prompt: workstation$
multipass shell dashboard-lab
```

The prompt starts with `ubuntu@` and shows your VM's name. Commands you type here run inside the VM.

### Bootstrap a controller

In the VM, bring up a single-node Kubernetes cluster and install the Juju client:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo snap install k8s --classic --channel=1.35-classic/stable
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s bootstrap --timeout 5m
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s status --wait-ready --timeout 5m
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo snap install juju --channel=3.6/stable
```

The Kubernetes status should report that the cluster is ready and local storage is enabled. Import the cluster as a Juju cloud named `ck8s`, and bootstrap the `dashboard-lab` controller:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s kubectl config view --raw | juju add-k8s ck8s --client
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju bootstrap ck8s dashboard-lab
```

Juju starts the controller in the `controller-dashboard-lab` Kubernetes namespace. Check that the CLI is signed in to it as `admin`:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju whoami

Controller:  dashboard-lab
Model:       <no-current-model>
User:        admin
```

## Connect the Dashboard to Juju

### Deploy the Dashboard charm

The Dashboard needs a connection to the controller to show its models and act on them. In the VM, deploy the Dashboard charm in the controller model and integrate it with the controller charm:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju deploy -m dashboard-lab:controller juju-dashboard-k8s dashboard --channel=0.15/stable --base=ubuntu@24.04
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju integrate -m dashboard-lab:controller dashboard:controller controller:dashboard
```

Watch the Dashboard unit and its integration:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
watch -n 2 juju status -m dashboard-lab:controller --relations
```

Wait until the `dashboard/0` unit's workload is `active` and its agent is `idle`, and the relation between `dashboard:controller` and `controller:dashboard` is listed. Press `Ctrl+C` to stop watching, then set a password for the lab's `admin` account. Enter it at the prompt rather than putting it in a command:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju change-user-password -c dashboard-lab admin
```

Check that the Dashboard pod is running:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s kubectl -n controller-dashboard-lab get pod dashboard-0
```

Once the pod is running, return to your workstation shell:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
exit
```

### Open the Dashboard in your browser

Use an SSH tunnel to reach the Dashboard from your workstation browser without exposing its HTTP listener on the network. On your workstation, create a temporary key pair for the tunnel, then add the public key to the VM's `ubuntu` account. The private key stays on your workstation.

```{terminal}
:copy:
:prompt: workstation$
LAB_SSH_DIR=$(mktemp -d)
```

```{terminal}
:copy:
:prompt: workstation$
ssh-keygen -q -t ed25519 -N '' -f "$LAB_SSH_DIR/key"
```

```{terminal}
:copy:
:prompt: workstation$
multipass exec dashboard-lab -- tee -a /home/ubuntu/.ssh/authorized_keys < "$LAB_SSH_DIR/key.pub" >/dev/null
```

In the same terminal, get the VM's IPv4 address and its SSH host key fingerprint:

```{terminal}
:copy:
:prompt: workstation$
multipass info dashboard-lab
```

```{terminal}
:copy:
:prompt: workstation$
multipass exec dashboard-lab -- ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

In the same terminal, enter the VM's IPv4 address when prompted:

```{terminal}
:copy:
:prompt: workstation$
read -r -p 'VM IPv4 address: ' LAB_IP
```

Then start the tunnel. Check that SSH shows the VM's fingerprint before accepting it:

```{terminal}
:copy:
:prompt: workstation$
ssh -i "$LAB_SSH_DIR/key" -o IdentitiesOnly=yes -o UserKnownHostsFile="$LAB_SSH_DIR/known_hosts" -o HostKeyAlgorithms=ssh-ed25519 -o ExitOnForwardFailure=yes -L 127.0.0.1:8080:127.0.0.1:8080 "ubuntu@$LAB_IP" 'sudo -n k8s kubectl -n controller-dashboard-lab port-forward --address 127.0.0.1 pod/dashboard-0 8080:8080'

Forwarding from 127.0.0.1:8080 -> 8080
```

`kubectl port-forward` listens inside the VM. SSH connects the workstation's loopback port to the VM's loopback port and encrypts the connection between them. Once the terminal reports that forwarding is ready, leave it running. Open `http://127.0.0.1:8080/` in your workstation browser and sign in as `admin` with the password you just set.

The **Models** page should list the `controller` model. Open **Controllers** to see which controller the Dashboard is connected to. So far, that controller manages only its own model. Next you'll give it a workload you can explore.

## Explore a workload model

Open a second terminal on your workstation and enter the VM again:

```{terminal}
:copy:
:prompt: workstation$
multipass shell dashboard-lab
```

In that VM shell, create a separate workload model and deploy MongoDB and Data Integrator:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju add-model -c dashboard-lab dashboard-demo ck8s
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju deploy -m dashboard-lab:dashboard-demo mongodb-k8s --channel=8/stable --base=ubuntu@24.04 --trust
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju deploy -m dashboard-lab:dashboard-demo data-integrator --channel=latest/stable --base=ubuntu@24.04
```

In the browser, return to **Models** and open `dashboard-demo`. Its **Applications** tab shows both applications. Open `data-integrator` to see its units. An application groups the units Juju manages for that charm; a unit shows the state of one running instance.

## Change an application setting

Data Integrator asks MongoDB for access to a named database. Set that name from the Dashboard before connecting the applications:

1. On the `data-integrator` application page, select **Configure**.
2. Set `database-name` to `dashboard-demo`. Select **Save and apply**, then **Yes, apply changes**.
3. Reload the page and sign in again if prompted. Reopen **Configure** and check that `database-name` still shows `dashboard-demo`.

## Inspect an integration

The **Integrations** tab shows which applications provide and consume an interface. To see the connection between your two applications, first integrate them in the VM shell:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju integrate -m dashboard-lab:dashboard-demo mongodb-k8s:database data-integrator:mongodb
```

In the browser, open `dashboard-demo` and select **Integrations**. Check that the MongoDB and Data Integrator endpoints are connected. Return to **Applications** and wait for both rows to show **running**. While MongoDB starts, Data Integrator may still be blocked waiting for relation data. If the Dashboard still shows the old integration list or workload status, reload the page and sign in again if prompted.

## Track a charm action

A charm action asks Juju to run an operation on a unit. The Dashboard lets you send the request and check whether it completed.

1. Open `data-integrator` from the model's **Applications** tab. Select the checkbox for `data-integrator/0`, then select **Run action**.
2. Choose `get-credentials`, select **Run action** again, then **Confirm**. This asks the charm for the credentials issued through the integration.
3. Open **Action Logs** in `dashboard-demo`. Find the `get-credentials` operation and check that the task for `data-integrator/0` completes. If it still appears to be running, switch to **Applications** and back to **Action Logs** to load the latest result. The action result can contain generated credentials: leave the output collapsed or inspect it privately. Do not copy it into a shared log or screenshot.

You used the Dashboard to move from controller inventory to a model, an application, a unit, and the result of a Juju operation. The task status in **Action Logs**, not the confirmation dialog, tells you whether the controller completed the request.

## Remove the lab

If you stopped before deploying the workloads or only need to reclaim the VM, skip to [Delete the virtual machine](#delete-the-virtual-machine). Deleting it also removes the cluster and workloads inside it.

### Destroy the Juju deployment

In the VM shell, destroy the tutorial workload model and its database storage. Review the prompt and confirm only the lab model:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju destroy-model dashboard-lab:dashboard-demo --destroy-storage
```

When Juju reports `Model destroyed.`, check that `dashboard-demo` is gone:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju models -c dashboard-lab
```

Then destroy the lab controller. Review the prompt and confirm only `dashboard-lab`:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju destroy-controller dashboard-lab
```

After the command finishes, check the Kubernetes namespaces and volumes:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s kubectl get namespaces
```

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s kubectl get pv
```

After controller removal, check that neither `dashboard-demo` nor `controller-dashboard-lab` appears in the namespace list and that there are no remaining lab persistent volumes.

(delete-the-virtual-machine)=

### Delete the virtual machine

Close the browser tab and stop the forwarding session with `Ctrl+C` if it is still running. If you're still in the VM shell, type `exit`. On your workstation, stop the lab VM:

```{terminal}
:copy:
:prompt: workstation$
multipass stop dashboard-lab
```

Delete **only** the lab VM. On Multipass 1.17, run:

```{terminal}
:copy:
:prompt: workstation$
multipass delete --purge dashboard-lab
```

On Multipass 1.18, run this instead and confirm permanent deletion when prompted:

```{terminal}
:copy:
:prompt: workstation$
multipass delete dashboard-lab
```

For other versions, check the [Multipass deletion command](https://documentation.ubuntu.com/multipass/latest/reference/command-line-interface/delete/). Confirm that the lab VM is absent:

```{terminal}
:copy:
:prompt: workstation$
multipass list
```

If you created an SSH key for the tunnel, remove it and the saved host key from the workstation terminal where you created it:

```{terminal}
:copy:
:prompt: workstation$
rm -f -- "${LAB_SSH_DIR:?}/key" "$LAB_SSH_DIR/key.pub" "$LAB_SSH_DIR/known_hosts"
```

```{terminal}
:copy:
:prompt: workstation$
rmdir -- "$LAB_SSH_DIR"
```

For a deployment other users can reach, [Manage the Dashboard](#manage-the-juju-dashboard) shows how to publish a trusted HTTPS URL.

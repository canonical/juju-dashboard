(get-started)=

# Get started

Juju Dashboard is a browser client for Juju. The controller manages your applications; the Dashboard lets you see what it manages, change application settings, and run and track charm actions from your browser.

You'll set up a Juju controller in a disposable virtual machine and connect the Dashboard to it. Then you'll follow a database client through the Dashboard: find it in a model, configure it, see which database it connects to, and track a charm action on one of its units.

You'll need:

- An amd64 Ubuntu workstation with Internet access and a browser.
- Enough resources for an Ubuntu 24.04 virtual machine with 4 CPUs, 8 GB RAM and 50 GB disk.
- Familiarity with a Bash terminal.

## Prepare a Juju lab

### Launch a virtual machine

Run the tutorial in an Ubuntu virtual machine (VM) so you can remove Juju and its workloads together when you're done. First, [install Multipass](https://documentation.ubuntu.com/multipass/stable/how-to-guides/install-multipass/).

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

In the VM, use [Canonical Kubernetes](https://documentation.ubuntu.com/canonical-kubernetes/) to set up a single-node cluster, then install Juju. Use the channels shown in this lab: Dashboard 0.15 works with Juju 3.6, but could not list models in testing with the Juju 4.1 beta.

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

Watch the `controller` application start. The Dashboard needs its `dashboard` relation endpoint:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
watch -n 2 juju status -m dashboard-lab:controller controller
```

When `controller/0` reports `active` and `idle`, press `Ctrl+C` to stop watching. If `controller` is missing from the application list, check the VM's access to Charmhub. [Delete the lab VM](#delete-the-virtual-machine) and start again once that access works.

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

Watch the Dashboard unit and its relation to the controller:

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

Wait until Kubernetes reports the Dashboard pod is ready to accept connections:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
sudo k8s kubectl -n controller-dashboard-lab wait --for=condition=Ready pod/dashboard-0 --timeout=5m
```

Return to your workstation shell:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
exit
```

### Open the Dashboard in your browser

The Canonical Kubernetes snap includes `kubectl` inside the VM. For the browser, you also need a client on your workstation so the forwarded port opens there, not in the VM. Use `kubectl` 1.34, 1.35 or 1.36. If you don't have `kubectl` installed, run:

```{terminal}
:copy:
:prompt: workstation$
sudo snap install kubectl --classic --channel=1.35/stable
```

If you already have an incompatible version, use the [Kubernetes installation guide](https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/) to select one that works with the lab's Kubernetes 1.35 cluster.

Now forward a local port to the Dashboard pod. Run the whole pipeline: Multipass passes the lab's Kubernetes credentials directly to `kubectl` without saving them to a file on your workstation.

```{terminal}
:copy:
:prompt: workstation$
multipass exec dashboard-lab -- sudo k8s config | kubectl --kubeconfig=/dev/stdin -n controller-dashboard-lab port-forward --address 127.0.0.1 pod/dashboard-0 8080:8080

Forwarding from 127.0.0.1:8080 -> 8080
```

`kubectl` listens on your workstation's loopback address and forwards traffic over TLS to the Kubernetes API. Leave the command running once it reports that forwarding is ready. Open `http://127.0.0.1:8080/` in your workstation browser and sign in as `admin` with the password you just set.

The **Models** page should list the `controller` model. Open **Controllers** to see which controller the Dashboard is connected to. So far, that controller manages only its own model. Next you'll give it a workload you can explore.

## Explore a workload model

```{figure} images/model-applications.png
:alt: The dashboard-demo model has Applications selected and lists data-integrator and mongodb-k8s in the same table.
:align: center

The **Applications** tab groups both workloads under `dashboard-demo`. Their statuses can change as the charms start.
```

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

```{figure} images/data-integrator-configuration.png
:alt: The data-integrator Configure panel shows dashboard-demo in the database-name field.
:align: center

Reopening **Configure** shows the saved value for `database-name`.
```

Data Integrator asks MongoDB for access to a named database. Set that name from the Dashboard before connecting the applications:

1. On the `data-integrator` application page, select **Configure**.
2. Set `database-name` to `dashboard-demo`. Select **Save and apply**, then **Yes, apply changes**.
3. Reload the page and sign in again if prompted. Reopen **Configure** and check that `database-name` still shows `dashboard-demo`.

## Inspect a relation

To see how a relation connects two applications through their endpoints, first integrate MongoDB and Data Integrator in the VM shell:

```{terminal}
:copy:
:user: ubuntu
:host: dashboard-lab
juju integrate -m dashboard-lab:dashboard-demo mongodb-k8s:database data-integrator:mongodb
```

In the browser, open `dashboard-demo` and select **Integrations**. Check that the MongoDB and Data Integrator relation endpoints are connected. Return to **Applications** and wait for both rows to show **running**. While MongoDB starts, Data Integrator may still be blocked waiting for relation data. If the Dashboard still shows the old list of relations or workload status, reload the page and sign in again if prompted.

## Track a charm action

```{figure} images/action-logs.png
:alt: In Action Logs, get-credentials and its data-integrator/0 task are completed, with the credential output collapsed.
:align: center

**Action Logs** reports completion for the operation and for the unit task beneath it, without showing the credentials.
```

A charm action asks Juju to run an operation on a unit. The Dashboard lets you send the request and check whether it completed.

1. Open `data-integrator` from the model's **Applications** tab. Select the checkbox for `data-integrator/0`, then select **Run action**.
2. Choose `get-credentials`, select **Run action** again, then **Confirm**. This asks the charm for the credentials issued through the database relation.
3. Open **Action Logs** in `dashboard-demo`. Find the `get-credentials` operation and check that the task for `data-integrator/0` completes. If the operation is missing or still appears to be running, switch to **Applications** and back to **Action Logs** to load the latest result. The action result can contain generated credentials: leave the output collapsed or inspect it privately. Do not copy it into a shared log or screenshot.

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

For a deployment other users can reach, [Manage the Dashboard](#manage-the-juju-dashboard) shows how to publish a trusted HTTPS URL.

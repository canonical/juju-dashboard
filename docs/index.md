(juju-dashboard)=

# Juju Dashboard

Juju Dashboard is a browser client for Juju and JAAS. It shows the models your account can access and lets you inspect workloads and perform tasks such as configuring an application or running a charm action.

The Dashboard is released separately from Juju and JAAS. Use the documentation version that matches the Dashboard you run.

Documentation version: **{{ dashboard_doc_version }}**.

New to the Dashboard? Follow [Create a practice model](tutorial/practice-model.md) to create, inspect and remove a model in a test environment.

If you install, upgrade or retire the Dashboard service, [Manage a Dashboard deployment](how-to/deploy-dashboard.md) covers the charm and the URL users visit.

If you already have a Dashboard URL, use the guide for the entity you want to work with:

- [Manage models](how-to/manage-models.md)
- [Manage applications](how-to/manage-applications.md)
- [Manage cloud credentials](how-to/manage-cloud-credentials.md)
- [Manage user secrets](how-to/manage-model-secrets.md)

Look up [Dashboard views and features](reference/dashboard-views.md), [Dashboard charm settings](reference/dashboard-charms.md) and [Juju Web CLI compatibility](reference/juju-web-cli.md).

```{toctree}
:hidden:
:caption: Tutorial

tutorial/practice-model
```

```{toctree}
:hidden:
:caption: How-to guides

Manage a Dashboard deployment <how-to/deploy-dashboard>
Manage models <how-to/manage-models>
Manage applications <how-to/manage-applications>
Manage cloud credentials <how-to/manage-cloud-credentials>
Manage user secrets <how-to/manage-model-secrets>
```

```{toctree}
:hidden:
:caption: Reference

reference/dashboard-views
reference/dashboard-charms
reference/juju-web-cli
```

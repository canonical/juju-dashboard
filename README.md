<div align="center">

<img src="src/static/images/logo/logo-mark.svg" width="38" alt="Juju">

# Juju Dashboard

**View the real-time status of your [Juju](https://juju.is) or [JAAS](https://jaas.ai/) environment.**

<br />

[![Licence: LGPLv3](https://img.shields.io/badge/License-LGPL_v3-blue.svg)](/LICENSE.md)

<br />

![Juju Dashboard](.github/images/dashboard.png)

</div>

<br />

Juju Dashboard is a browser client for Juju and JAAS. It shows the models your
account can access and lets you inspect workloads, configure applications and
run charm actions.

## Deploy

Use the [Dashboard deployment guide](docs/how-to/deploy-dashboard.md) to choose
the machine or Kubernetes charm, connect it to Juju or JAAS, and verify browser
access.

## Docs

See the [Dashboard manual](docs/index.md) for user tasks, charm configuration
and compatibility. The manual follows Dashboard releases, independently of
Juju and JAAS.

For development, building charms or running tests, start with [Developing Juju Dashboard](HACKING.md).

If you think there's something that needs documenting or an issue with the
current docs let us know either via the [community](#community) or [file an issue](#issues).

## Community

Whether you need help, have suggestions or want to get in contact for any reason you can join us in the [Juju
Discourse](https://discourse.charmhub.io/) or find us on
[Mattermost](https://chat.charmhub.io/landing#/charmhub/channels/juju).

## Issues

If you've found a bug then please let us know by filing an issue. If you're not sure if it's a
bug you can [discuss the issue](#community) with us first.

Juju Dashboard integrates with a number of parts of the Juju ecosystem. Filing
bugs for the relevant codebase will help the issue to be seen by the right team:

- Issues with [Juju Dashboard or the dashboard charms](https://github.com/canonical/juju-dashboard/issues/new/choose).
- Issues with [Juju](https://bugs.launchpad.net/juju/+filebug) itself or its APIs.
- Issues with the [jaas.ai website](https://github.com/canonical/jaas.ai/issues).
- Issues with the [juju.is website](https://github.com/canonical/juju.is/issues/new).

## Contributing

Juju Dashboard is [open source](#licence) and we welcome contributions. Take
a look at the [contribution guide](/CONTRIBUTING.md) guide to find out how
to contribute to the project.

## Development

Juju dashboard is built using a number of open source tools including [React](https://github.com/facebook/react),
[Redux Toolkit](https://github.com/reduxjs/redux-toolkit) and [TypeScript](https://github.com/microsoft/TypeScript) as well as some internal
libraries, such as [Jujulib](https://github.com/juju/js-libjuju), [bakeryjs](https://github.com/juju/bakeryjs), [Vanilla
Framework](https://github.com/canonical/vanilla-framework), [Vanilla React
Components](https://github.com/canonical/react-components) and last but not
least [Juju](https://github.com/juju/juju).

To get started working on the dashboard take a look at our [development guide](/HACKING.md).

## Release

Check out the [release guide](/RELEASING.md) for details about how to
release Juju Dashboard and its dependencies.

## Licence

Juju Dashboard is licensed under the [LGPLv3](/LICENSE.md) by [Canonical
Ltd](http://canonical.com/).

<hr />

Want to work on projects like this? We're
[hiring](https://canonical.com/careers)!

With ♥ from Canonical

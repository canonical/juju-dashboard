// spell-checker:words rebacurls groupedby
import { urls as generateReBACURLS } from "@canonical/rebac-admin";

import type { VALID_MODEL_GROUPINGS } from "consts";
import { argPath } from "utils/argPath";

export enum ModelTab {
  APPS = "apps",
  MACHINES = "machines",
  INTEGRATIONS = "integrations",
  LOGS = "logs",
  SECRETS = "secrets",
}

export type AppTab = "machines" | "units";
export type ModelsGroupedBy = (typeof VALID_MODEL_GROUPINGS)[number];

const urls = {
  index: "/",
  controllers: "/controllers",
  credentials: { index: "/credentials" },
  model: {
    index: argPath<{ qualifier: string; modelName: string }>(
      "/models/:qualifier/:modelName",
    ),
    tab: argPath<{
      qualifier: string;
      modelName: string;
      tab: ModelTab;
    }>("/models/:qualifier/:modelName?activeView=:tab"),
    app: {
      index: argPath<{ qualifier: string; modelName: string; appName: string }>(
        "/models/:qualifier/:modelName/app/:appName",
      ),
      tab: argPath<{
        qualifier: string;
        modelName: string;
        appName: string;
        tab: AppTab;
      }>("/models/:qualifier/:modelName/app/:appName?tableView=:tab"),
    },
    machine: argPath<{
      qualifier: string;
      modelName: string;
      machineId: string;
    }>("/models/:qualifier/:modelName/machine/:machineId"),
    unit: argPath<{
      qualifier: string;
      modelName: string;
      appName: string;
      unitId: string;
    }>("/models/:qualifier/:modelName/app/:appName/unit/:unitId"),
  },
  models: {
    index: "/models",
    addModel: "/models/add-model",
    group: argPath<{
      groupedby: ModelsGroupedBy;
    }>("/models?groupedby=:groupedby"),
  },
  logs: "/logs",
  permissions: "/permissions",
  search: "/search",
};

export const externalURLs = {
  addModel:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-models/#heading--add-a-model",
  cliHelp:
    "https://documentation.ubuntu.com/juju/latest/reference/juju-web-cli/",
  cliHelpCommand: (command: string): string =>
    `https://documentation.ubuntu.com/juju/latest/reference/juju-cli/list-of-juju-cli-commands/${command.replace(/^\//, "")}`,
  cloudAuthType: (
    cloudPage: string,
    authType: string,
    anchorPrefix: string,
  ): string =>
    `https://documentation.ubuntu.com/juju/latest/reference/cloud/list-of-supported-clouds/${cloudPage}/#${anchorPrefix}${authType}`,
  configureModel:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-models/#configure-a-model",
  constraintModel:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-models/#manage-constraints-for-a-model",
  crossModelRelations:
    "https://documentation.ubuntu.com/juju/latest/reference/relation/#cross-model-relation",
  deployingApplication:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-applications/#deploy-an-application",
  destroyModel:
    "https://documentation.ubuntu.com/juju/latest/reference/juju-cli/list-of-juju-cli-commands/destroy-model/",
  disableCommand:
    "https://documentation.ubuntu.com/juju/latest/reference/juju-cli/list-of-juju-cli-commands/disable-command/",
  machine: "https://documentation.ubuntu.com/juju/latest/reference/machine/",
  manageAccess:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-users/index.html#manage-access-at-the-controller-model-application-or-offer-level",
  modelAccess:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-users/#heading--model-access",
  modelUpgrade:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-models/#upgrade-a-model",
  newIssue: "https://github.com/canonical/juju-dashboard/issues/new",
  removingOffers:
    "https://documentation.ubuntu.com/juju/latest/reference/juju-cli/list-of-juju-cli-commands/remove-offer/",
  troubleshootDeployment:
    "https://documentation.ubuntu.com/juju/latest/howto/manage-your-deployment/index.html#troubleshoot-your-deployment",
  upgradingThings:
    "https://documentation.ubuntu.com/juju/latest/reference/upgrading-things/",
};

export const rebacURLS = generateReBACURLS(urls.permissions);

export default urls;

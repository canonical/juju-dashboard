import type {
  ApplicationStatus,
  MachineStatus,
  UnitStatus,
} from "@canonical/jujulib/dist/api/facades/client/ClientV8";
import type {
  ModelStatusInfo,
  RelationStatus,
} from "@canonical/jujulib/dist/api/facades/client/ClientV8";
import { createSelector } from "@reduxjs/toolkit";
import cloneDeep from "clone-deep";
import fastDeepEqual from "fast-deep-equal/es6";

import type { AuditEvent } from "juju/jimm/JIMMV3";
import type { RelationshipTuple, VersionElem } from "juju/jimm/JIMMV4";
import type { FullStatusAnnotations, ModelInfo } from "juju/types";
import {
  getActiveUserTag,
  getActiveUserControllerAccess,
} from "store/general/selectors";
import {
  getAppMachines as getAppMachinesUtil,
  getAppUnits as getAppUnitsUtil,
  getMachineApps as getMachineAppsUtil,
  getMachineUnits as getMachineUnitsUtil,
  getUnit as getUnitUtil,
  getUnitApp as getUnitAppUtil,
  getUnitMachine as getUnitMachineUtil,
} from "store/juju/utils/units";
import type { RootState } from "store/store";
import { getLatestRevision, getUserName } from "utils";
import filterBoolean from "utils/filterBoolean";
import isHigherSemver from "utils/isHigherSemver";

import type {
  Controller,
  Controllers,
  JujuState,
  ModelData,
  ModelDataList,
  ModelsList,
  ReBACAllowed,
  ReBACRelationship,
} from "./types";
import {
  getControllerByUUID as getControllerByUUIDUtil,
  getControllerVersion,
} from "./utils/controllers";
import type { Filters } from "./utils/models";
import {
  extractCloudName,
  extractCredentialName,
  extractOwnerName,
  getApplicationStatusGroup,
  getMachineStatusGroup,
  getModelQualifier,
  getUnitStatusGroup,
  groupModelsByStatus,
} from "./utils/models";
import { isLTS } from "./utils/upgrades";

const slice = (state: RootState): JujuState => state.juju;

/**
  Fetches the audit event details from state.
*/
export const getAuditEventsState = createSelector(
  [slice],
  (sliceState) => sliceState.auditEvents,
);

/**
  Fetches the audit event items from state.
*/
export const getAuditEvents = createSelector(
  [getAuditEventsState],
  (auditEvents) => auditEvents.items,
);

/**
  Fetches the audit event errors from state.
*/
export const getAuditEventsErrors = createSelector(
  [getAuditEventsState],
  (auditEvents) => auditEvents.errors,
);

/**
  Fetches the audit events loaded state.
*/
export const getAuditEventsLoaded = createSelector(
  [getAuditEventsState],
  (auditEvents) => auditEvents.loaded,
);

/**
  Fetches the audit events loading state.
*/
export const getAuditEventsLoading = createSelector(
  [getAuditEventsState],
  (auditEvents) => auditEvents.loading,
);

export const getAuditEventsLimit = createSelector(
  [getAuditEventsState],
  (auditEvents) => auditEvents.limit,
);

const getUniqueAuditEventValues = <K extends keyof AuditEvent>(
  key: K,
  auditEvents?: AuditEvent[] | null,
  modifier?: (value: AuditEvent[K]) => string,
): (AuditEvent[K] | string)[] => {
  // Use a set to get unique values.
  const values = new Set<AuditEvent[K] | string>();
  auditEvents
    ?.filter(({ [key]: value }) => typeof value !== "undefined")
    .forEach(({ [key]: value }) =>
      values.add(modifier ? modifier(value) : value),
    );
  return Array.from(values);
};

/**
  Fetches the unique usernames from the audit events.
*/
export const getAuditEventsUsers = createSelector(
  [getAuditEvents],
  (auditEvents) =>
    getUniqueAuditEventValues("user-tag", auditEvents, getUserName),
);

/**
  Fetches the unique model names from the audit events.
*/
export const getAuditEventsModels = createSelector(
  [getAuditEvents],
  (auditEvents) => getUniqueAuditEventValues("model", auditEvents),
);

/**
  Fetches the unique facade names from the audit events.
*/
export const getAuditEventsFacades = createSelector(
  [getAuditEvents],
  (auditEvents) => getUniqueAuditEventValues("facade-name", auditEvents),
);

/**
  Fetches the unique method names from the audit events.
*/
export const getAuditEventsMethods = createSelector(
  [getAuditEvents],
  (auditEvents) => getUniqueAuditEventValues("facade-method", auditEvents),
);

/**
  Fetches the cross model query from state.
*/
export const getCrossModelQueryState = createSelector(
  [slice],
  (sliceState) => sliceState.crossModelQuery,
);

/**
  Fetches the cross model query results from state.
*/
export const getCrossModelQueryResults = createSelector(
  [getCrossModelQueryState],
  (crossModelQuery) => crossModelQuery.results,
);

/**
  Fetches the cross model query errors from state.
*/
export const getCrossModelQueryErrors = createSelector(
  [getCrossModelQueryState],
  (crossModelQuery) => crossModelQuery.errors,
);

/**
  Fetches the cross model query loaded state.
*/
export const getCrossModelQueryLoaded = createSelector(
  [getCrossModelQueryState],
  (crossModelQuery) => crossModelQuery.loaded,
);

/**
  Fetches the cross model query loading state.
*/
export const getCrossModelQueryLoading = createSelector(
  [getCrossModelQueryState],
  (crossModelQuery) => crossModelQuery.loading,
);

export const getSecretsState = createSelector(
  [slice],
  (sliceState) => sliceState.secrets,
);

export const getCloudInfoState = createSelector(
  [slice],
  (sliceState) => sliceState.cloudInfo,
);

export const getCloudTags = createSelector([getCloudInfoState], (cloudInfo) =>
  Object.keys(cloudInfo.clouds ?? {}),
);

export const getUserCredentialsState = createSelector(
  [slice],
  (sliceState) => sliceState.userCredentials,
);

/**
  Whether the credentials have been fetched.
*/
export const getCredentialsLoaded = createSelector(
  [getCloudInfoState, getUserCredentialsState],
  (cloudInfo, userCredentials) =>
    !!cloudInfo.clouds &&
    (Object.keys(cloudInfo.clouds).length === 0 || userCredentials.loaded),
);

export const getCredentialContentsState = createSelector(
  [slice],
  (sliceState) => sliceState.credentialContents,
);

export const getCredentialTags = createSelector(
  [getUserCredentialsState],
  (userCredentials) => Object.values(userCredentials.credentials).flat(),
);

/**
  The error that prevented the credentials from being fetched.
  The sources depend on each other, so the first error takes precedence.
*/
export const getCredentialsError = createSelector(
  [
    getCloudInfoState,
    getUserCredentialsState,
    getCredentialContentsState,
    getCredentialTags,
  ],
  (cloudInfo, userCredentials, credentialContents, credentialTags) => {
    if (cloudInfo.errors) {
      return cloudInfo.errors.message;
    }
    if (userCredentials.errors) {
      return userCredentials.errors.message;
    }
    if (credentialTags.length && credentialContents.errors) {
      return credentialContents.errors.message;
    }
    return undefined;
  },
);

export const getCredentialsWithContents = createSelector(
  [getCredentialTags, getCredentialContentsState],
  (credentialTags, credentialContents) =>
    credentialTags.map((credential) => {
      const { cloud, name } = extractCredentialName(credential);
      return {
        credential,
        cloud,
        name,
        contents: credentialContents.contents[credential],
      };
    }),
);

/**
  Get the credentials (with their contents) that match the provided filters.
  Values within a filter are ORed and the different filters are ANDed. The
  `custom` filter matches any of the values against the credential's name and
  cloud.
*/
export const getFilteredCredentials = createSelector(
  [
    getCredentialsWithContents,
    (_state: RootState, filters: Filters): Filters => filters,
  ],
  (credentials, { cloud = [], credential = [], custom = [] }) =>
    credentials.filter((row) => {
      if (cloud.length && !cloud.includes(row.cloud)) {
        return false;
      }
      if (credential.length && !credential.includes(row.name)) {
        return false;
      }
      const attributes = `${row.name} ${row.cloud}`;
      return (
        !custom.length || custom.some((value) => attributes.includes(value))
      );
    }),
);

export const getModelSecretsState = createSelector(
  [
    getSecretsState,
    (_state: RootState, modelUUID: null | string): null | string => modelUUID,
  ],
  (secrets, modelUUID) => (modelUUID ? secrets[modelUUID] : null),
);

export const getModelSecrets = createSelector(
  [getModelSecretsState],
  (secrets) => secrets?.items,
);

export const getSecretsErrors = createSelector(
  [getModelSecretsState],
  (secrets) => secrets?.errors,
);

export const getSecretsLoaded = createSelector(
  [getModelSecretsState],
  (secrets) => secrets?.loaded,
);

export const getSecretsLoading = createSelector(
  [getModelSecretsState],
  (secrets) => secrets?.loading,
);

export const getSecretByURI = createSelector(
  [
    getModelSecrets,
    (
      _state: RootState,
      _modelUUID: null | string,
      secretURI: null | string = null,
    ): null | string => secretURI,
  ],
  (secrets, secretURI) =>
    secretURI ? secrets?.find(({ uri }) => uri === secretURI) : null,
);

export const getSecretLatestRevision = createSelector(
  [getSecretByURI],
  (secret) => getLatestRevision(secret),
);

export const getSecretsContentState = createSelector(
  [getModelSecretsState],
  (secrets) => secrets?.content,
);

export const getSecretsContent = createSelector(
  [getSecretsContentState],
  (content) => content?.content,
);

export const getSecretsContentErrors = createSelector(
  [getSecretsContentState],
  (content) => content?.errors,
);

export const getSecretsContentLoaded = createSelector(
  [getSecretsContentState],
  (content) => content?.loaded,
);

export const getSecretsContentLoading = createSelector(
  [getSecretsContentState],
  (content) => content?.loading,
);

export const getModelFeaturesState = createSelector(
  [slice],
  (sliceState) => sliceState.modelFeatures,
);

export const getModelFeatures = createSelector(
  [
    getModelFeaturesState,
    (_state: RootState, modelUUID: null | string): null | string => modelUUID,
  ],
  (modelFeatures, modelUUID) => (modelUUID ? modelFeatures[modelUUID] : null),
);

export const getCanListSecrets = createSelector(
  [getModelFeatures],
  (modelFeatures) => modelFeatures?.listSecrets,
);

export const getCanManageSecrets = createSelector(
  [getModelFeatures],
  (modelFeatures) => modelFeatures?.manageSecrets,
);

/**
  Fetches the model data from state.
  @param state The application state.
  @returns The list of model data or null if none found.
*/
export const getModelData = createSelector(
  [slice],
  (sliceState) => sliceState.modelData ?? null,
);

export const getModelsError = createSelector(
  [slice],
  (sliceState) => sliceState.modelsError,
);

/**
  Fetches the controller data from state.
  @param state The application state.
  @returns The list of controller data or null if none found.
*/
export const getControllerData = createSelector(
  [slice],
  (sliceState) => sliceState.controllers,
);

export const getControllersCount = createSelector([slice], (sliceState) => {
  const controllerData = sliceState.controllers;
  return controllerData
    ? Object.values(controllerData).reduce(
        (count, controllers) => count + controllers.length,
        0,
      )
    : 0;
});

export const getModelList = createSelector(
  [slice],
  (sliceState) => sliceState.models,
);

/**
  Get the names of all models.
*/
export const getFullModelNames = createSelector(
  [getModelList, getControllerData],
  (modelList, controllers) =>
    controllers
      ? Object.values(modelList)?.reduce<string[]>((modelNames, model) => {
          const controller =
            model.wsControllerURL in controllers &&
            controllers[model.wsControllerURL][0];
          if (controller && "name" in controller) {
            modelNames.push(`${controller.name}/${model.name}`);
          }
          return modelNames;
        }, [])
      : [],
);

/**
  Get a model by UUID.
*/
export const getModelByUUID = createSelector(
  [getModelList, (_, uuid: null | string = null): null | string => uuid],
  (modelList, uuid) => (uuid ? modelList[uuid] : null),
);

export const getModelDataByUUID = createSelector(
  [
    getModelData,
    (_, modelUUID: null | string = null): null | string => modelUUID,
  ],
  (modelData, modelUUID) => (modelUUID ? modelData[modelUUID] : null),
);

/**
  Get the full name of a model.
*/
export const getFullModelName = createSelector(
  [getModelByUUID, getControllerData],
  (model, controllers) => {
    const controller =
      controllers &&
      model?.wsControllerURL &&
      model.wsControllerURL in controllers
        ? controllers[model.wsControllerURL][0]
        : null;
    return controller && model && "name" in controller
      ? `${controller.name}/${model.name}`
      : null;
  },
);

/**
  Get all unique users.
*/
export const getUsers = createSelector([getModelData], (models) => {
  const users = new Set<string>();
  Object.values(models).forEach((model) => {
    model.info?.users.forEach(({ user }) => users.add(user));
  });
  return Array.from(users);
});

/**
  Get the active users for each model.
*/
export const getActiveUsers = createSelector(
  [getModelList, (state: RootState): RootState => state],
  (models, state) => {
    const activeUsers: Record<string, string> = {};
    Object.entries(models).forEach(([modelUUID, model]) => {
      const user = getActiveUserTag(state, model.wsControllerURL)?.replace(
        "user-",
        "",
      );
      if (user) {
        activeUsers[modelUUID] = user;
      }
    });
    return activeUsers;
  },
);

/**
  Get all unique external users.
*/
export const getExternalUsers = createSelector([getModelData], (models) => {
  const users = new Set<string>();
  Object.values(models).forEach((model) => {
    model.info?.users.forEach(({ user }) => {
      if (user.includes("@")) {
        users.add(user);
      }
    });
  });
  return Array.from(users.values());
});

/**
  Get external users in a model.
*/
export const getExternalUsersInModel = createSelector(
  [getModelDataByUUID],
  (model) => {
    const users = new Set<string>();
    model?.info?.users.forEach(({ user }) => {
      if (user.includes("@")) {
        users.add(user);
      }
    });
    return Array.from(users.values());
  },
);

/**
  Get user domains.
*/
export const getUserDomains = createSelector([getExternalUsers], (users) => {
  const domains = new Set<string>();
  users.forEach((user) => {
    domains.add(user.split("@")[1]);
  });
  return Array.from(domains.values());
});

/**
  Get user domains in a model.
*/
export const getUserDomainsInModel = createSelector(
  [getExternalUsersInModel],
  (users) => {
    const domains = new Set<string>();
    users.forEach((user) => {
      domains.add(user.split("@")[1]);
    });
    return Array.from(domains.values());
  },
);

/**
  Get the active user for a model.
*/
export const getActiveUser = createSelector(
  [getModelByUUID, (state: RootState): RootState => state],
  (model, state) => {
    const activeUserTag = getActiveUserTag(state, model?.wsControllerURL);
    return activeUserTag ? getUserName(activeUserTag) : undefined;
  },
);

export const getModelCredential = createSelector(
  [getModelDataByUUID],
  (model) => extractCredentialName(model?.info?.["cloud-credential-tag"]).name,
);

export const getModelsByCredential = createSelector(
  [
    getModelData,
    (_state: RootState, credentialTag: string): string => credentialTag,
  ],
  (modelData, credentialTag) =>
    Object.values(modelData)
      .filter(({ info }) => info?.["cloud-credential-tag"] === credentialTag)
      .map(({ uuid, model }) => ({ modelUUID: uuid, modelName: model.name })),
);

export const getModelAccess = createSelector(
  [
    getModelByUUID,
    getModelDataByUUID,
    getActiveUser,
    (state: RootState): RootState => state,
  ],
  (model, modelData, activeUser, state) => {
    const controllerAccess = getActiveUserControllerAccess(
      state,
      model?.wsControllerURL,
    );
    const modelUser = (modelData?.info?.users ?? []).find(
      ({ user }) => user === activeUser,
    );
    return modelUser?.access ?? controllerAccess ?? null;
  },
);

/**
  Get the loaded state of the model list.
  @returns Whether the model list has been loaded.
*/
export const getModelListLoaded = createSelector(
  [slice],
  (sliceState) => sliceState.modelsLoaded,
);

/**
  Whether there are any models in the model list.
  @returns Whether the model list has been loaded.
*/
export const hasModels = createSelector(
  [getModelList],
  (modelList) => Object.keys(modelList).length > 0,
);

export const getModelInfo = createSelector(
  getModelDataByUUID,
  (modelData): ModelInfo | null | undefined => {
    if (modelData) {
      return modelData.info;
    }

    return null;
  },
);

export const getModelStatusInfo = createSelector(
  getModelDataByUUID,
  (modelData): ModelStatusInfo | null | undefined => {
    if (modelData) {
      return modelData.model;
    }

    return null;
  },
);

export const getModelUUIDFromList = createSelector(
  [
    getModelList,
    (_state: RootState, modelName: null | string = null): null | string =>
      modelName,
    (
      _state: RootState,
      _modelName,
      qualifier: null | string = null,
    ): null | string => qualifier,
  ],
  (modelList: ModelsList, modelName, qualifier) => {
    let modelUUID: null | string = null;
    if (!modelList || !modelName || !qualifier) {
      return modelUUID;
    }
    Object.entries(modelList).some(([_key, model]) => {
      if (
        model.name === modelName &&
        getUserName(model.qualifier) === qualifier
      ) {
        modelUUID = model.uuid;
        return true;
      }
      return false;
    });
    return modelUUID;
  },
);

export const getModelAnnotations = createSelector(
  getModelDataByUUID,
  (modelData): FullStatusAnnotations | null => {
    if (modelData) {
      return modelData.annotations ?? null;
    }
    return null;
  },
);

export const getModelApplications = createSelector(
  getModelDataByUUID,
  (modelData): null | Record<string, ApplicationStatus> => {
    if (modelData) {
      return modelData.applications;
    }
    return null;
  },
);

export const getModelRelations = createSelector(
  getModelDataByUUID,
  (modelData): null | RelationStatus[] => {
    if (modelData) {
      return modelData.relations;
    }
    return null;
  },
);

export const getModelMachines = createSelector(
  getModelDataByUUID,
  (modelData): null | Record<string, MachineStatus> => {
    if (modelData) {
      return modelData.machines;
    }
    return null;
  },
);

// The order of this enum is important. It needs to be organized in order of
// best to worst status.
export enum Statuses {
  running,
  alert,
  blocked,
}

export interface StatusData {
  // keyof typeof returns the list of string keys in the Statuses enum
  // not the numeric indexes generated at compile time.
  [applicationName: string]: keyof typeof Statuses;
}

/**
  Returns an object of key value pairs indicating an
  applications aggregate unit status.
*/
export const getAllModelApplicationStatus = createSelector(
  getModelApplications,
  (applications): null | StatusData => {
    if (!applications) {
      return null;
    }

    const applicationStatuses: StatusData = {};
    // Convert the various unit statuses into our three current
    // status types "blocked", "alert", "running".
    for (const [appName, app] of Object.entries(applications)) {
      for (const unitData of Object.values(app.units ?? {})) {
        let workloadStatus = Statuses.running;
        switch (unitData["workload-status"].status) {
          case "maintenance":
          case "waiting":
            workloadStatus = Statuses.alert;
            break;
          case "blocked":
            workloadStatus = Statuses.blocked;
            break;
        }

        let agentStatus = Statuses.running;
        switch (unitData["agent-status"].status) {
          case "allocating":
          case "executing":
          case "rebooting":
            agentStatus = Statuses.alert;
            break;
          case "failed":
          case "lost":
            agentStatus = Statuses.blocked;
            break;
        }
        // Use the enum index to determine the worst status value.
        const worstStatusIndex = Math.max(
          workloadStatus,
          agentStatus,
          Statuses.running,
          appName in applicationStatuses
            ? Statuses[applicationStatuses[appName]]
            : 0,
        );

        applicationStatuses[appName] = Statuses[
          worstStatusIndex
        ] as keyof typeof Statuses;
      }
    }

    return applicationStatuses;
  },
);

/**
  Returns a selector for the filtered model data.
  @param filters The filters to filter the model data by.
  @returns A selector for the filtered model data.
*/
export const getFilteredModelData = createSelector(
  [getModelData, (_state: RootState, filters: Filters): Filters => filters],
  (modelData, filters) => {
    const clonedModelData: ModelDataList = cloneDeep(modelData);
    const filterSegments: Record<string, string[][]> = {};

    // Collect segments from filter data
    Object.entries(filters).forEach((filter) => {
      if (filter[1].length === 0) {
        return;
      }
      if (!filterSegments[filter[0]]) {
        filterSegments[filter[0]] = [];
      }
      filterSegments[filter[0]].push(filter[1]);
    });

    Object.entries(clonedModelData).forEach(([uuid, data]) => {
      const modelName = "model" in data ? data?.model?.name : null;
      const cloud =
        "model" in data ? extractCloudName(data.model["cloud-tag"]) : null;
      const credential =
        "info" in data
          ? extractCredentialName(data.info?.["cloud-credential-tag"]).name
          : null;
      const region = "model" in data ? data.model.region : null;
      const owner = data.info
        ? extractOwnerName(getModelQualifier(data.info))
        : null;
      // Combine all of the above to create string for fuzzy custom search
      const combinedModelAttributes = [
        modelName,
        cloud,
        credential,
        region,
        owner,
      ]
        .filter(Boolean)
        .join(" ");

      const remove = Object.entries(filterSegments).some(
        ([segment, valuesArr]) => {
          const values: string[] = valuesArr[0];
          switch (segment) {
            case "cloud":
              return !cloud || !values.includes(cloud);
            case "credential":
              if ("info" in data) {
                return !credential || !values.includes(credential);
              }
              break;
            case "region":
              return !region || !values.includes(region);
            case "owner":
              if ("info" in data) {
                return !owner || !values.includes(owner);
              }
              break;
            case "custom":
              return !values.some((value) =>
                combinedModelAttributes.includes(value),
              );
          }
          return false;
        },
      );
      if (remove) {
        delete clonedModelData?.[uuid as keyof ModelData];
      }
    });
    return clonedModelData;
  },
);

/**
  Fetches the destroy model state.
*/
export const getDestructionState = createSelector(
  [slice],
  (sliceState) => sliceState.destroyModel,
);

/**
 * Returns the models currently staged for bulk destruction in the UI.
 */
export const getSelectedModelsForDestruction = createSelector(
  [slice],
  (sliceState) => sliceState.modelsSelectedForDestruction,
);

/**
 * Returns the staged destruction entry for a single model UUID, or null if
 * the UUID is not in the current selection.
 */
export const getSelectedModelForDestruction = createSelector(
  [
    slice,
    (_state: RootState, modelUUID: null | string = null): null | string =>
      modelUUID,
  ],
  (sliceState, modelUUID) =>
    modelUUID
      ? (sliceState.modelsSelectedForDestruction.find(
          (model) => model.modelUUID === modelUUID,
        ) ?? null)
      : null,
);

/**
  Gets the model UUID from the supplied name using a memoized selector
  Usage:
    const getModelUUIDMemo = useMemo(getModelUUID.bind(null, modelName), [
      modelName
    ]);

  @param name The name of the model.
  @returns The memoized selector to return a modelUUID.
*/
export const getModelUUID = createSelector(
  [
    getModelData,
    (_state: RootState, name: null | string = null): null | string => name,
  ],
  (modelData, name) => {
    let qualifier = null;
    let modelName = null;
    if (name?.includes("/")) {
      [qualifier, modelName] = name.split("/");
    } else {
      modelName = name;
    }
    if (modelData) {
      for (const uuid in modelData) {
        const model = modelData[uuid].info;
        if (model?.name === modelName) {
          if (qualifier) {
            if (getModelQualifier(model) === qualifier) {
              // If this is a shared model then we'll also have an owner name
              return uuid;
            }
          } else {
            return uuid;
          }
        }
      }
    }
    return null;
  },
);

export const getModelUUIDs = createSelector([getModelData], (modelData) =>
  Object.keys(modelData).map((modelUUID) => modelUUID),
);

/**
    Returns a model status for the supplied modelUUID.
    @param modelUUID The model UUID to fetch the status for
    @returns The memoized selector to return the model status.
  */
export const getModelStatus = createSelector(
  [
    getModelData,
    (_state: RootState, modelUUID: null | string = null): null | string =>
      modelUUID,
  ],
  (modelData, modelUUID) =>
    modelUUID ? (modelData?.[modelUUID] ?? null) : null,
);

/**
    Returns the model data filtered and grouped by status.
    @param filters The filters to filter the model data by.
    @returns The filtered and grouped model data.
  */
export const getGroupedByStatusAndFilteredModelData = createSelector(
  getFilteredModelData,
  groupModelsByStatus,
);

/**
    Returns the model data filtered and grouped by cloud.
    @param filters The filters to filter the model data by.
    @returns The filtered and grouped model data.
  */
export const getGroupedByCloudAndFilteredModelData = createSelector(
  getFilteredModelData,
  (modelData) => {
    const grouped: Record<string, ModelData[]> = {};
    if (!modelData) {
      return grouped;
    }
    for (const modelUUID in modelData) {
      const model = modelData[modelUUID];
      if (model.info) {
        const cloud = extractCloudName(model.info["cloud-tag"]);
        if (!grouped[cloud]) {
          grouped[cloud] = [];
        }
        grouped[cloud].push(model);
      }
    }
    return grouped;
  },
);

/**
    Returns the model data filtered and grouped by owner.
    @param filters The filters to filter the model data by.
    @returns The filtered and grouped model data.
  */
export const getGroupedByOwnerAndFilteredModelData = createSelector(
  getFilteredModelData,
  (modelData) => {
    const grouped: Record<string, ModelData[]> = {};
    if (!modelData) {
      return grouped;
    }
    for (const modelUUID in modelData) {
      const model = modelData[modelUUID];
      if (model.info) {
        const owner = extractOwnerName(getModelQualifier(model.info));
        if (!grouped[owner]) {
          grouped[owner] = [];
        }
        grouped[owner].push(model);
      }
    }
    return grouped;
  },
);

/**
    Returns the model statuses sorted by status.
    @returns The memoized selector to return the sorted model statuses.
  */
export const getGroupedModelDataByStatus = createSelector(
  getModelData,
  groupModelsByStatus,
);

/**
    Returns the machine instances sorted by status.
    @returns The memoized selector to return the sorted machine instances.
  */
export const getGroupedMachinesDataByStatus = createSelector(
  getModelData,
  (modelData) => {
    const grouped: Record<string, MachineStatus[]> = {
      blocked: [],
      alert: [],
      running: [],
    };
    if (!modelData) {
      return grouped;
    }
    for (const modelUUID in modelData) {
      const model = modelData[modelUUID];
      for (const machineID in model.machines) {
        const machine = model.machines[machineID];
        grouped[getMachineStatusGroup(machine).status].push(machine);
      }
    }
    return grouped;
  },
);

/**
    Returns the unit instances sorted by status.
    @returns The memoized selector to return the sorted unit instances.
  */
export const getGroupedUnitsDataByStatus = createSelector(
  getModelData,
  (modelData) => {
    const grouped: Record<string, UnitStatus[]> = {
      blocked: [],
      alert: [],
      running: [],
    };
    if (!modelData) {
      return grouped;
    }
    for (const modelUUID in modelData) {
      const model = modelData[modelUUID];
      for (const applicationID in model.applications) {
        const application = model.applications[applicationID];
        for (const unitID in application.units ?? {}) {
          const unit = application.units[unitID];
          grouped[getUnitStatusGroup(unit).status].push(unit);
        }
      }
    }
    return grouped;
  },
);

/**
    Returns the application instances sorted by status.
    @returns The memoized selector to return the sorted application instances.
  */
export const getGroupedApplicationsDataByStatus = createSelector(
  getModelData,
  (modelData) => {
    const grouped: Record<string, ApplicationStatus[]> = {
      blocked: [],
      alert: [],
      running: [],
    };
    if (!modelData) {
      return grouped;
    }
    for (const modelUUID in modelData) {
      const model = modelData[modelUUID];
      for (const applicationID in model.applications) {
        const application = model.applications[applicationID];
        grouped[getApplicationStatusGroup(application).status].push(
          application,
        );
      }
    }
    return grouped;
  },
);

/**
    Returns the counts of the model statuses
    @returns The memoized selector to return the model status counts.
  */
export const getGroupedModelStatusCounts = createSelector(
  getGroupedModelDataByStatus,
  (groupedModelStatuses) => {
    const counts = {
      blocked: groupedModelStatuses.blocked.length,
      alert: groupedModelStatuses.alert.length,
      running: groupedModelStatuses.running.length,
    };
    return counts;
  },
);

/**
    Returns the controller data in the format of an Object.entries output.
    [wsControllerURL, [data]]
    @param controllerUUID The full controller UUID.
    @returns The controller data in the format of an Object.entries output.
  */
export const getControllerDataByUUID = createSelector(
  [
    getControllerData,
    (_state: RootState, controllerUUID: null | string = null): null | string =>
      controllerUUID,
  ],
  (controllerData, controllerUUID) => {
    if (!controllerData) {
      return null;
    }
    const found = Object.entries(controllerData).find((controller) => {
      // Loop through the sub controllers for each primary controller.
      // This is typically only seen in JAAS. Outside of JAAS there is only ever
      // a single sub controller.
      return controller[1].find(
        (subController) =>
          "uuid" in subController && controllerUUID === subController.uuid,
      );
    });
    return found;
  },
);

/**
    Finds a controller by UUID. In the case where there are multiple controllers for the same address
    i.e. JAAS, only the specific controller with the matching UUID will be returned.
  */
export const getControllerByUUID = createSelector(
  [
    getControllerData,
    (_state: RootState, controllerUUID: null | string = null): null | string =>
      controllerUUID,
  ],
  (controllers, controllerUUID) =>
    controllers && controllerUUID
      ? getControllerByUUIDUtil(controllers, controllerUUID)
      : null,
);

/**
    @param controllerUUID The full controller UUID.
    @returns The controllerData.
  */
export const getModelControllerDataByUUID = createSelector(
  [
    getControllerData,
    (_state: RootState, controllerUUID: null | string = null): null | string =>
      controllerUUID,
  ],
  (controllerData, controllerUUID) => {
    if (!controllerData || !controllerUUID) {
      return null;
    }
    let modelController: ({ url?: string } & Controllers[0][0]) | null = null;
    let controllerURL: null | string = null;
    for (const controller of Object.entries(controllerData)) {
      // Loop through the sub controllers for each primary controller.
      // This is typically only seen in JAAS. Outside of JAAS there is only ever
      // a single sub controller.
      const modelControllerData = controller[1].find(
        (subController) =>
          "uuid" in subController && controllerUUID === subController.uuid,
      );
      if (modelControllerData) {
        [controllerURL] = controller;
        modelController = modelControllerData;
        break;
      }
    }
    // This adds the controller url to existing model controller info so it can be used to access the
    // write facades on the api
    const clonedModelController = cloneDeep(modelController);
    if (clonedModelController) {
      clonedModelController.url = controllerURL ?? undefined;
    }
    return clonedModelController;
  },
);
/**
 * @returns A list of charms that are used by the selected applications.
 */
export const getCharms = createSelector(slice, (sliceState) => {
  return sliceState.charms.filter((charm) => {
    return Object.values(sliceState.selectedApplications).some(
      (application) => application.charm === charm.url,
    );
  });
});

/**
 * @param charmURL The charm URL to filter by.
 * @returns A list of applications that are selected.
 */
export const getSelectedApplications = createSelector(
  [
    slice,
    (_state: RootState, charmURL: null | string = null): null | string =>
      charmURL,
  ],
  (sliceState, charmURL) => {
    if (!charmURL) {
      return sliceState.selectedApplications;
    }
    return Object.entries(sliceState.selectedApplications).reduce<
      Record<string, ApplicationStatus>
    >((selectedApplications, [name, application]) => {
      if (application.charm === charmURL) {
        selectedApplications[name] = application;
      }
      return selectedApplications;
    }, {});
  },
);

/**
 * @param charmURL The charm URL to filter by.
 * @returns The charm object that matches the charm URL.
 */
export const getSelectedCharm = createSelector(
  [slice, (_state: RootState, charmURL: string): string => charmURL],
  (sliceState, charmURL) => {
    return sliceState.charms.find((charm) => charm.url === charmURL);
  },
);

export const isKubernetesModel = createSelector(
  [getModelInfo],
  (modelData) =>
    modelData?.["provider-type"] === "kubernetes" ||
    modelData?.type === "kubernetes",
);

export const getReBACAllowedState = createSelector(
  [slice],
  (sliceState) => sliceState.rebac.allowed,
);

export const getReBACPermission = createSelector(
  [
    getReBACAllowedState,
    (
      _state: RootState,
      tuple: null | RelationshipTuple = null,
    ): null | RelationshipTuple => tuple,
  ],
  (allowed, tuple) =>
    allowed.find((relation) => fastDeepEqual(relation.tuple, tuple)) ?? null,
);

export const getReBACPermissions = createSelector(
  [
    getReBACAllowedState,
    (
      _state: RootState,
      tuples: null | RelationshipTuple[] = null,
    ): null | RelationshipTuple[] => tuples,
  ],
  (allowed, tuples) =>
    tuples
      ? allowed.filter((relation) => {
          for (const tuple of tuples) {
            if (fastDeepEqual(relation.tuple, tuple)) {
              return relation.tuple;
            }
          }
          return null;
        })
      : null,
);

export const getReBACPermissionLoading = createSelector(
  [
    (
      state: RootState,
      tuple: null | RelationshipTuple = null,
    ): null | ReBACAllowed => getReBACPermission(state, tuple),
  ],
  (permission) => {
    return permission?.loading ?? false;
  },
);

export const getReBACPermissionLoaded = createSelector(
  [
    (state: RootState, tuple?: null | RelationshipTuple): null | ReBACAllowed =>
      getReBACPermission(state, tuple),
  ],
  (permission) => {
    return permission?.loaded ?? false;
  },
);

export const getReBACPermissionErrors = createSelector(
  [
    (state: RootState, tuple?: null | RelationshipTuple): null | ReBACAllowed =>
      getReBACPermission(state, tuple),
  ],
  (permission) => {
    return permission?.errors;
  },
);

export const hasReBACPermission = createSelector(
  [
    (state: RootState, tuple?: null | RelationshipTuple): null | ReBACAllowed =>
      getReBACPermission(state, tuple),
  ],
  (permission) => {
    return permission?.allowed ?? false;
  },
);

export const getReBACRelationshipsState = createSelector(
  [slice],
  (sliceState) => sliceState.rebac.relationships,
);

export const getReBACRelationships = createSelector(
  [
    getReBACRelationshipsState,
    (_state, requestId: string): string => requestId,
  ],
  (relationships, requestId) =>
    relationships.find((relation) => relation.requestId, requestId) ?? null,
);

export const getReBACRelationshipsLoading = createSelector(
  [
    (state: RootState, requestId: string): null | ReBACRelationship =>
      getReBACRelationships(state, requestId),
  ],
  (permission) => permission?.loading ?? false,
);

export const getReBACRelationshipsLoaded = createSelector(
  [
    (state: RootState, requestId: string): null | ReBACRelationship =>
      getReBACRelationships(state, requestId),
  ],
  (permission) => permission?.loaded ?? false,
);

export const getReBACRelationshipsErrors = createSelector(
  [
    (state: RootState, requestId: string): null | ReBACRelationship =>
      getReBACRelationships(state, requestId),
  ],
  (permission) => permission?.errors,
);

export const getCommandHistory = createSelector(
  [slice],
  ({ commandHistory }) => commandHistory,
);

export const getMachineApps = createSelector(
  getModelApplications,
  (
    _state,
    _modelUUID?: null | string,
    machineId?: null | string,
  ): null | string | undefined => machineId,
  (
    applications: null | Record<string, ApplicationStatus>,
    machineId?: null | string,
  ) =>
    machineId && applications
      ? getMachineAppsUtil(machineId, applications)
      : null,
);

export const getMachineUnits = createSelector(
  getModelApplications,
  (
    _state,
    _modelUUID?: null | string,
    machineId?: null | string,
    _includeSubordinates?: boolean,
  ) => machineId,
  (
    _state,
    _modelUUID?: null | string,
    _machineId?: null | string,
    includeSubordinates?: boolean,
  ) => includeSubordinates,
  (
    applications: null | Record<string, ApplicationStatus>,
    machineId?: null | string,
    includeSubordinates?: boolean,
  ) =>
    machineId && applications
      ? getMachineUnitsUtil(machineId, applications, includeSubordinates)
      : null,
);

export const getAppMachines = createSelector(
  getModelApplications,
  getModelMachines,
  (
    _state,
    _modelUUID?: null | string,
    appId?: null | string,
  ): null | string | undefined => appId,
  (
    applications: null | Record<string, ApplicationStatus>,
    machines: null | Record<string, MachineStatus>,
    appId?: null | string,
  ) =>
    appId && applications && machines
      ? getAppMachinesUtil(appId, applications, machines)
      : null,
);

export const getAppUnits = createSelector(
  getModelApplications,
  (
    _state,
    _modelUUID?: null | string,
    appId?: null | string,
  ): null | string | undefined => appId,
  (
    applications: null | Record<string, ApplicationStatus>,
    appId?: null | string,
  ) => (appId && applications ? getAppUnitsUtil(appId, applications) : null),
);

export const getUnit = createSelector(
  getModelApplications,
  (
    _state,
    _modelUUID?: null | string,
    unitId?: null | string,
  ): null | string | undefined => unitId,
  (
    applications: null | Record<string, ApplicationStatus>,
    unitId?: null | string,
  ) => (unitId && applications ? getUnitUtil(unitId, applications) : null),
);

export const getUnitApp = createSelector(
  getModelApplications,
  (
    _state,
    _modelUUID?: string,
    unitId?: null | string,
  ): null | string | undefined => unitId,
  (
    applications: null | Record<string, ApplicationStatus>,
    unitId?: null | string,
  ) => (unitId && applications ? getUnitAppUtil(unitId, applications) : null),
);

export const getUnitMachine = createSelector(
  getModelApplications,
  getModelMachines,
  (
    _state,
    _modelUUID?: null | string,
    unitId?: null | string,
  ): null | string | undefined => unitId,
  (
    applications: null | Record<string, ApplicationStatus>,
    machines: null | Record<string, MachineStatus>,
    unitId?: null | string,
  ) =>
    unitId && applications && machines
      ? getUnitMachineUtil(unitId, applications, machines)
      : null,
);

export const getSupportedJujuVersions = createSelector(
  [slice],
  (state) => state.supportedJujuVersions,
);

/**
  Get a model upgrade by UUID.
*/
export const getModelUpgrades = createSelector(
  [slice],
  (state) => state.modelUpgrade,
);

/**
  Get a model upgrade by UUID.
*/
export const getModelUpgrade = createSelector(
  [getModelUpgrades, (_, uuid: null | string = null): null | string => uuid],
  (modelUpgrades, uuid) =>
    uuid && uuid in modelUpgrades ? modelUpgrades[uuid] : null,
);

export const getModelMigrationTargets = createSelector(
  [slice, (_state, modelUUID: null | string): null | string => modelUUID],
  (state, modelUUID) =>
    (modelUUID ? state.modelMigrationTargets[modelUUID] : null) ?? {
      loading: false,
      error: null,
      data: null,
    },
);

export const getRemoveCredential = createSelector(
  [slice, (_state, credentialTag: string): string => credentialTag],
  (state, credentialTag) =>
    state.removeCredential[credentialTag] ?? {
      running: false,
      status: null,
      outcome: null,
    },
);

export const getChangeModelCredential = createSelector(
  [slice, (_state, credentialTag: string): string => credentialTag],
  (state, credentialTag) =>
    state.changeModelCredential[credentialTag] ?? {
      running: false,
      status: null,
      outcome: null,
    },
);

export const getRemoveCredentialWithModels = createSelector(
  [slice, (_state, credentialTag: string): string => credentialTag],
  (state, credentialTag) =>
    state.removeCredentialWithModels[credentialTag] ?? {
      running: false,
      outcome: null,
    },
);

export const getReplaceCredential = createSelector(
  [slice, (_state, credentialTag: string): string => credentialTag],
  (state, credentialTag) =>
    state.replaceCredential[credentialTag] ?? {
      running: false,
      outcome: null,
    },
);

export const getHighestSupportedVersion = createSelector(
  [getSupportedJujuVersions],
  (versions) =>
    versions.data?.reduce<null | VersionElem>((highest, version) => {
      if (!highest || isHigherSemver(version.version, highest.version)) {
        highest = version;
      }
      return highest;
    }, null) ?? null,
);

export const getNextSupportedVersion = createSelector(
  [
    getSupportedJujuVersions,
    (_state, version?: null | string): null | string | undefined => version,
  ],
  (versions, version) => {
    if (!version) {
      return null;
    }
    return (
      versions.data?.reduce<null | VersionElem>((next, supportedVersion) => {
        const higherThanCurrent = isHigherSemver(
          supportedVersion.version,
          version,
        );
        if (
          higherThanCurrent &&
          (!next || isHigherSemver(next.version, supportedVersion.version))
        ) {
          next = supportedVersion;
        }
        return next;
      }, null) ?? null
    );
  },
);

/**
 * Get the controller objects for model migration targets that have a specific version.
 */
export const getModelMigrationControllersByVersion = createSelector(
  [
    getControllerData,
    getModelMigrationTargets,
    (_state, _modelUUID: null | string, version: string): string => version,
  ],
  (controllers, migrationTargets, version) => {
    return migrationTargets.data?.reduce<Controller[]>(
      (controllerList, controllerUUID) => {
        const controller = controllers
          ? getControllerByUUIDUtil(controllers, controllerUUID)
          : null;
        const controllerVersion = controller
          ? getControllerVersion(controller)
          : null;
        if (controller && controllerVersion && controllerVersion === version) {
          controllerList.push(controller);
        }
        return controllerList;
      },
      [],
    );
  },
);

/**
 * Get the version objects filtered by versions that have corresponding
 * model migration targets.
 */
export const getModelUpgradeVersions = createSelector(
  [
    getControllerData,
    getSupportedJujuVersions,
    getModelMigrationTargets,
    getModelDataByUUID,
    (state: RootState, modelUUID?: null | string): Controller | null =>
      getModelControllerDataByUUID(
        state,
        getModelDataByUUID(state, modelUUID)?.info?.["controller-uuid"],
      ),
  ],
  (
    controllers,
    supportedVersions,
    migrationTargets,
    model,
    modelController,
  ) => {
    if (!controllers) {
      return [];
    }
    const modelVersion = model?.model.version;
    const upgradeVersions = (migrationTargets.data ?? []).reduce<VersionElem[]>(
      (versions, controllerUUID) => {
        const controller = getControllerByUUIDUtil(controllers, controllerUUID);
        const controllerVersion = controller
          ? getControllerVersion(controller)
          : null;
        if (controllerVersion && controllerVersion !== modelVersion) {
          const version = supportedVersions.data?.find(
            (supportedVersion) =>
              supportedVersion.version === controllerVersion,
          );
          if (
            version &&
            !versions?.find(
              (existingVersion) =>
                existingVersion.version === controllerVersion,
            )
          ) {
            versions.push(version);
          }
        }
        return versions;
      },
      [],
    );
    const controllerVersion = modelController
      ? getControllerVersion(modelController)
      : null;
    if (
      modelVersion &&
      controllerVersion &&
      modelVersion !== controllerVersion &&
      !upgradeVersions.find((version) => version.version === controllerVersion)
    ) {
      const controllerUpgradeVersion = supportedVersions.data?.find(
        (version) => version.version === controllerVersion,
      );
      if (controllerUpgradeVersion) {
        upgradeVersions.push(controllerUpgradeVersion);
      }
    }
    return upgradeVersions;
  },
);

/**
 * Get the version objects filtered by versions that have corresponding
 * model migration targets.
 */
export const getModelUpgradeDataLoaded = createSelector(
  [getSupportedJujuVersions, getModelMigrationTargets, getModelDataByUUID],
  (supportedVersions, migrationTargets, model) =>
    // This checks the existence of the data instead of using the loading state otherwise,
    // each time it polls data in the background it will be marked as not loaded.
    !!supportedVersions.data &&
    // If there is no model (e.g. if it's using an invalid UUID) then the migration targets won't exist.
    (!model || (!!model && !!migrationTargets.data)),
);

/**
 * Get available Juju versions for the latest LTS and the latest stable version, if there are controllers available.
 */
export const getRecommendedVersions = createSelector(
  [getModelUpgradeVersions],
  (migrationTargetVersions) => {
    let ltsVersion: null | VersionElem = null;
    let stableVersion: null | VersionElem = null;
    for (const version of migrationTargetVersions ?? []) {
      if (isLTS(version.version)) {
        if (
          !ltsVersion ||
          isHigherSemver(version.version, ltsVersion.version)
        ) {
          ltsVersion = version;
        }
      } else if (
        !stableVersion ||
        isHigherSemver(version.version, stableVersion.version)
      ) {
        stableVersion = version;
      }
    }
    return filterBoolean([ltsVersion, stableVersion]);
  },
);

/**
Fetches the add model state.
*/
export const getAddModelState = createSelector(
  [slice],
  (sliceState) => sliceState.addModelState,
);

/**
Fetches the add credential state.
*/
export const getAddCredentialState = createSelector(
  [slice],
  (sliceState) => sliceState.addCredentialState,
);

/**
Fetches the entry for a credential that is being added.
*/
export const getAddCredential = createSelector(
  [
    getAddCredentialState,
    (
      _state: RootState,
      credential: { cloud: string; name: string } | null,
    ): { cloud: string; name: string } | null => credential,
  ],
  (addCredentialState, credential) => {
    const entry =
      credential &&
      addCredentialState[`${credential.cloud}_${credential.name}`];
    return entry ?? { running: false, outcome: null };
  },
);

/**
Fetches the model config defaults state.
*/
export const getModelConfigDefaultsState = createSelector(
  [slice],
  (sliceState) => sliceState.modelConfigDefaults,
);

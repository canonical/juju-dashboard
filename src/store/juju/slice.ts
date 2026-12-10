import type { Charm } from "@canonical/jujulib/dist/api/facades/charms/CharmsV6";
import type { ApplicationStatus } from "@canonical/jujulib/dist/api/facades/client/ClientV8";
import type { CloudsResult } from "@canonical/jujulib/dist/api/facades/cloud/CloudV7";
import type {
  ListSecretResult,
  SecretValueResult,
} from "@canonical/jujulib/dist/api/facades/secrets/SecretsV2";
import type { PayloadAction } from "@reduxjs/toolkit";
import { createSlice } from "@reduxjs/toolkit";
import fastDeepEqual from "fast-deep-equal/es6";

import type { AuditEvent, FindAuditEventsRequest } from "juju/jimm/JIMMV3";
import type {
  CheckRelationResponse,
  CrossModelQueryRequest,
  CrossModelQueryResponse,
  RelationshipTuple,
  VersionElem,
} from "juju/jimm/JIMMV4";
import type {
  FullStatusWithAnnotations,
  ModelInfoResults,
  UserModelList,
} from "juju/types";
import type { ConfigFieldEntry } from "store/middleware/source/types";

import type {
  Controllers,
  JujuState,
  ModelFeatures,
  ModelSecrets,
  SecretsContent,
  ReBACAllowed,
  HistoryItem,
  SourceData,
  ModelUpgrade,
  AddModel,
  AddCredentialEntry,
  BlockEntry,
  ChangeModelCredentialEntry,
  RemoveCredentialEntry,
  RemoveCredentialWithModelsEntry,
  ReplaceCredentialEntry,
  ModelDestructionParams,
  ModelSelectionParams,
  CredentialContentsState,
} from "./types";
import { getModelQualifier } from "./utils/models";

export const DEFAULT_AUDIT_EVENTS_LIMIT = 50;

type WsControllerURLParam = { wsControllerURL: string };

const DEFAULT_MODEL_SECRETS: ModelSecrets = {
  items: null,
  errors: null,
  loading: false,
  loaded: false,
};

const DEFAULT_MODEL_SECRETS_CONTENT: SecretsContent = {
  content: null,
  errors: null,
  loading: false,
  loaded: false,
};

const getOrSetContentState = (
  state: JujuState,
  modelUUID: string,
): SecretsContent => {
  let modelSecrets = state.secrets[modelUUID];
  modelSecrets ??= state.secrets[modelUUID] = { ...DEFAULT_MODEL_SECRETS };

  let { content } = modelSecrets;
  content ??= modelSecrets.content = { ...DEFAULT_MODEL_SECRETS_CONTENT };
  return content;
};

const defaultRelationState: Omit<ReBACAllowed, "tuple"> = {
  errors: null,
  loaded: false,
  loading: false,
};

const updateCheckRelation = (
  state: JujuState,
  tuple: RelationshipTuple,
  changes: Omit<Partial<ReBACAllowed>, "tuple">,
): void => {
  const existingIndex = state.rebac.allowed.findIndex((relation) =>
    fastDeepEqual(relation.tuple, tuple),
  );
  if (existingIndex >= 0) {
    state.rebac.allowed[existingIndex] = {
      ...state.rebac.allowed[existingIndex],
      ...changes,
    };
  } else {
    state.rebac.allowed.push({
      tuple,
      ...defaultRelationState,
      ...changes,
    });
  }
};

const startCheckRelation = (
  state: JujuState,
  tuple: RelationshipTuple,
): void => {
  updateCheckRelation(state, tuple, {
    errors: null,
    loaded: false,
    loading: true,
  });
};

const slice = createSlice({
  name: "juju",
  initialState: {
    auditEvents: {
      items: null,
      errors: null,
      loaded: false,
      loading: false,
      limit: DEFAULT_AUDIT_EVENTS_LIMIT,
    },
    crossModelQuery: {
      results: null,
      errors: null,
      loaded: false,
      loading: false,
    },
    destroyModel: {},
    commandHistory: {},
    controllers: null,
    models: {},
    modelsError: null,
    modelsLoaded: false,
    modelData: {},
    modelFeatures: {},
    modelListLoading: {},
    modelUpgrade: {},
    modelMigrationTargets: {},
    charms: [],
    rebac: {
      allowed: [],
      relationships: [],
    },
    secrets: {},
    cloudInfo: {
      clouds: null,
      errors: null,
      loading: false,
    },
    userCredentials: {
      credentials: {},
      errors: null,
      loaded: false,
      loading: false,
    },
    credentialContents: {
      contents: {},
      errors: null,
      loading: false,
    },
    modelConfigDefaults: {
      defaults: {},
      errors: null,
      loading: false,
    },
    selectedApplications: {},
    modelsSelectedForDestruction: [],
    supportedJujuVersions: {
      data: null,
      error: null,
      loading: false,
    },
    addModelState: {
      loading: false,
      loaded: false,
    },
    blockState: {},
    removeCredential: {},
    changeModelCredential: {},
    removeCredentialWithModels: {},
    replaceCredential: {},
    addCredentialState: {},
  } as JujuState,
  reducers: {
    updateModelList: (
      state,
      action: PayloadAction<{ models: UserModelList } & WsControllerURLParam>,
    ) => {
      // Rebuild the models and modelData lists to keep the state synchronized between additions and removals.
      const modelList: JujuState["models"] = {};
      const modelDataList: JujuState["modelData"] = {};
      const userModels = action.payload.models["user-models"] ?? [];
      userModels.forEach((model) => {
        const { uuid } = model.model;
        modelList[uuid] = {
          name: model.model.name,
          qualifier: getModelQualifier(model.model),
          type: model.model.type,
          uuid,
          wsControllerURL: action.payload.wsControllerURL,
          canConfigure: state.models[uuid]?.canConfigure,
        };
        if (state.modelData[uuid]) {
          modelDataList[uuid] = state.modelData[uuid];
        }
      });
      state.models = modelList;
      state.modelData = modelDataList;
      state.modelsLoaded = true;
    },
    updateModelListLoading: (
      state,
      action: PayloadAction<{ loading: boolean } & WsControllerURLParam>,
    ) => {
      state.modelListLoading[action.payload.wsControllerURL] =
        action.payload.loading;
    },
    updateModelStatus: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          status: FullStatusWithAnnotations;
        } & WsControllerURLParam
      >,
    ) => {
      const { modelUUID } = action.payload;
      // There is some data that we don't want to store because it changes
      // too often causing needless re-renders and is currently irrelevant
      // like controllerTimestamp.
      const model = {
        ...(state.modelData[modelUUID] ?? {}),
        annotations: action.payload.status.annotations,
        applications: action.payload.status.applications,
        machines: action.payload.status.machines,
        model: action.payload.status.model,
        offers: action.payload.status.offers,
        relations: action.payload.status.relations,
        "remote-applications": action.payload.status["remote-applications"],
        storage: action.payload.status.storage,
      };
      // The status doesn't contain a top level uuid and when this data is
      // fetched it doesn't contain the UUID.
      model.uuid = modelUUID;
      state.modelData[modelUUID] = model;
    },
    updateModelInfo: (
      state,
      action: PayloadAction<
        { modelInfo: ModelInfoResults } & WsControllerURLParam
      >,
    ) => {
      const modelInfo = action.payload.modelInfo.results[0].result;
      // There don't appear to be any irrelevant data in the modelInfo so
      // we overwrite the whole object every time it changes even though
      // mostly that'll just be status timestamps.
      const modelData = modelInfo && state.modelData?.[modelInfo?.uuid];
      // If any of the status requests timeout then it's possible the data
      // won't be available. Just abandon saving any data in that case.
      // This will go away with the new API.
      if (state.modelData && modelData) {
        state.modelData[modelInfo.uuid].info = modelInfo;
      }
    },
    updateModelFeatures: (
      state,
      action: PayloadAction<
        { modelUUID: string; features: ModelFeatures } & WsControllerURLParam
      >,
    ) => {
      state.modelFeatures[action.payload.modelUUID] = action.payload.features;
    },
    updateModelsError: (
      state,
      action: PayloadAction<
        { modelsError: null | string } & WsControllerURLParam
      >,
    ) => {
      state.modelsError = action.payload.modelsError;
    },
    clearModelData: (state) => {
      state.modelData = {};
      state.models = {};
      state.modelFeatures = {};
      state.modelsError = null;
      state.modelsLoaded = false;
      state.cloudInfo = {
        clouds: null,
        errors: null,
        loading: false,
      };
      state.userCredentials = {
        credentials: {},
        errors: null,
        loaded: false,
        loading: false,
      };
      state.credentialContents = {
        contents: {},
        errors: null,
        loading: false,
      };
      state.blockState = {};
      state.removeCredential = {};
      state.changeModelCredential = {};
      state.removeCredentialWithModels = {};
      state.replaceCredential = {};
      state.addCredentialState = {};
    },
    setModelCanConfigure: (
      state,
      action: PayloadAction<
        { modelUUID: string; canConfigure: boolean } & WsControllerURLParam
      >,
    ) => {
      const entry = state.models[action.payload.modelUUID];
      if (entry) {
        entry.canConfigure = action.payload.canConfigure;
      }
    },
    clearControllerData: (state) => {
      state.controllers = {};
    },
    setDestroyModels: (
      state,
      action: PayloadAction<
        {
          models: ModelDestructionParams[];
          cliTriggered?: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      action.payload.models.forEach(
        ({ modelUUID, modelName }) =>
          (state.destroyModel[modelUUID] = {
            loading: false,
            errors: null,
            loaded: false,
            modelName,
            totalCount: action.payload.models.length,
          }),
      );
    },
    updateDestroyModelsLoading: (
      state,
      action: PayloadAction<
        {
          modelUUIDs: string[];
        } & WsControllerURLParam
      >,
    ) => {
      action.payload.modelUUIDs.forEach(
        (modelUUID) =>
          (state.destroyModel[modelUUID] = {
            ...state.destroyModel[modelUUID],
            loading: true,
          }),
      );
    },
    updateModelsDestroyed: (
      state,
      action: PayloadAction<
        {
          modelUUIDs: string[];
        } & WsControllerURLParam
      >,
    ) => {
      action.payload.modelUUIDs.forEach(
        (modelUUID) =>
          (state.destroyModel[modelUUID] = {
            ...state.destroyModel[modelUUID],
            loading: false,
            errors: null,
            loaded: true,
          }),
      );
    },
    clearDestroyedModels: (
      state,
      action: PayloadAction<
        {
          modelUUIDs: string[];
        } & WsControllerURLParam
      >,
    ) => {
      action.payload.modelUUIDs.forEach(
        (modelUUID) => delete state.destroyModel[modelUUID],
      );
    },
    selectModelsForDestruction: (
      state,
      action: PayloadAction<
        { models: ModelSelectionParams[] } & WsControllerURLParam
      >,
    ) => {
      state.modelsSelectedForDestruction = action.payload.models;
    },
    clearSelectedModelsForDestruction: (state) => {
      state.modelsSelectedForDestruction = [];
    },
    toggleModelSkippedFromDestruction: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      const index = state.modelsSelectedForDestruction.findIndex(
        (model) => model.modelUUID === action.payload.modelUUID,
      );
      if (index !== -1) {
        state.modelsSelectedForDestruction[index].skipped =
          !state.modelsSelectedForDestruction[index].skipped;
      }
    },
    toggleModelReviewedForDestruction: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      const index = state.modelsSelectedForDestruction.findIndex(
        (model) => model.modelUUID === action.payload.modelUUID,
      );
      if (index !== -1) {
        state.modelsSelectedForDestruction[index].reviewed =
          !state.modelsSelectedForDestruction[index].reviewed;
      }
    },
    toggleModelsReviewedForDestruction: (
      state,
      action: PayloadAction<
        { modelUUIDs: string[]; reviewed: boolean } & WsControllerURLParam
      >,
    ) => {
      action.payload.modelUUIDs.forEach((modelUUID) => {
        const entry = state.modelsSelectedForDestruction.find(
          (model) => model.modelUUID === modelUUID,
        );
        if (entry) {
          entry.reviewed = action.payload.reviewed;
        }
      });
    },
    destroyModelErrors: (
      state,
      action: PayloadAction<{
        errors: string[][];
      }>,
    ) => {
      action.payload.errors.forEach(
        ([modelUUID, error]) =>
          (state.destroyModel[modelUUID] = {
            ...state.destroyModel[modelUUID],
            loading: false,
            errors: error,
            loaded: true,
          }),
      );
    },
    // This action can be dispatched to fetch audit events which is handled in
    // the model-poller middleware.
    fetchAuditEvents: (
      state,
      _action: PayloadAction<FindAuditEventsRequest & WsControllerURLParam>,
    ) => {
      state.auditEvents.loading = true;
    },
    updateAuditEvents: (state, { payload }: PayloadAction<AuditEvent[]>) => {
      state.auditEvents.items = payload;
      state.auditEvents.errors = null;
      state.auditEvents.loaded = true;
      state.auditEvents.loading = false;
    },
    clearAuditEvents: (state) => {
      state.auditEvents.items = null;
      state.auditEvents.errors = null;
      state.auditEvents.loaded = false;
      state.auditEvents.loading = false;
    },
    updateAuditEventsLimit: (state, { payload }: PayloadAction<number>) => {
      state.auditEvents.limit = payload;
    },
    updateAuditEventsErrors: (
      state,
      { payload }: PayloadAction<null | string>,
    ) => {
      state.auditEvents.errors = payload;
    },
    fetchCrossModelQuery: (
      state,
      _action: PayloadAction<
        Pick<CrossModelQueryRequest, "query"> & WsControllerURLParam
      >,
    ) => {
      state.crossModelQuery.loading = true;
    },
    updateCrossModelQueryResults: (
      state,
      { payload }: PayloadAction<CrossModelQueryResponse["results"]>,
    ) => {
      state.crossModelQuery.results = payload;
      state.crossModelQuery.errors = null;
      state.crossModelQuery.loaded = true;
      state.crossModelQuery.loading = false;
    },
    updateCrossModelQueryErrors: (
      state,
      { payload }: PayloadAction<CrossModelQueryResponse["errors"] | string>,
    ) => {
      state.crossModelQuery.results = null;
      state.crossModelQuery.errors = payload;
      state.crossModelQuery.loaded = true;
      state.crossModelQuery.loading = false;
    },
    clearCrossModelQuery: (state) => {
      state.crossModelQuery.results = null;
      state.crossModelQuery.errors = null;
      state.crossModelQuery.loaded = false;
      state.crossModelQuery.loading = false;
    },
    updateControllerList: (
      state,
      action: PayloadAction<
        { controllers: Controllers[0] } & WsControllerURLParam
      >,
    ) => {
      const controllers = state.controllers ?? {};
      controllers[action.payload.wsControllerURL] = action.payload.controllers;
      state.controllers = controllers;
    },
    updateCharms: (
      state,
      action: PayloadAction<
        { charms: Charm[] } & Partial<WsControllerURLParam>
      >,
    ) => {
      action.payload.charms = action.payload.charms.filter((charm) => {
        return !state.charms.some((stateCharm) => stateCharm.url === charm.url);
      });
      state.charms = [...state.charms, ...action.payload.charms];
    },
    updateSelectedApplications: (
      state,
      action: PayloadAction<{
        selectedApplications: Record<string, ApplicationStatus>;
      }>,
    ) => {
      state.selectedApplications = action.payload.selectedApplications;
    },
    secretsLoading: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      if (!state.secrets[action.payload.modelUUID]) {
        state.secrets[action.payload.modelUUID] = { ...DEFAULT_MODEL_SECRETS };
      }
      state.secrets[action.payload.modelUUID].loading = true;
    },
    updateSecrets: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          secrets: ListSecretResult[];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.secrets[action.payload.modelUUID]) {
        state.secrets[action.payload.modelUUID] = { ...DEFAULT_MODEL_SECRETS };
      }
      state.secrets[action.payload.modelUUID].items = action.payload.secrets;
      state.secrets[action.payload.modelUUID].loading = false;
      state.secrets[action.payload.modelUUID].loaded = true;
    },
    setSecretsErrors: (
      state,
      action: PayloadAction<
        { modelUUID: string; errors: string } & WsControllerURLParam
      >,
    ) => {
      if (!state.secrets[action.payload.modelUUID]) {
        state.secrets[action.payload.modelUUID] = { ...DEFAULT_MODEL_SECRETS };
      }
      state.secrets[action.payload.modelUUID].errors = action.payload.errors;
      state.secrets[action.payload.modelUUID].loading = false;
      state.secrets[action.payload.modelUUID].loaded = true;
    },
    clearSecrets: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      delete state.secrets[action.payload.modelUUID];
    },
    secretsContentLoading: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      const content = getOrSetContentState(state, action.payload.modelUUID);
      content.loading = true;
    },
    updateSecretsContent: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          content: SecretValueResult["data"];
        } & WsControllerURLParam
      >,
    ) => {
      const content = getOrSetContentState(state, action.payload.modelUUID);
      content.content = action.payload.content;
      content.errors = null;
      content.loading = false;
      content.loaded = true;
    },
    setSecretsContentErrors: (
      state,
      action: PayloadAction<
        { modelUUID: string; errors: string } & WsControllerURLParam
      >,
    ) => {
      const content = getOrSetContentState(state, action.payload.modelUUID);
      content.content = null;
      content.errors = action.payload.errors;
      content.loading = false;
      content.loaded = true;
    },
    clearSecretsContent: (
      state,
      action: PayloadAction<{ modelUUID: string } & WsControllerURLParam>,
    ) => {
      const secrets = state.secrets[action.payload.modelUUID];
      if (secrets) {
        delete secrets.content;
      }
    },
    checkRelation: (
      state,
      {
        payload,
      }: PayloadAction<{ tuple: RelationshipTuple } & WsControllerURLParam>,
    ) => {
      startCheckRelation(state, payload.tuple);
    },
    addCheckRelation: (
      state,
      {
        payload,
      }: PayloadAction<{ tuple: RelationshipTuple; allowed: boolean }>,
    ) => {
      updateCheckRelation(state, payload.tuple, {
        allowed: payload.allowed,
        errors: null,
        loaded: true,
        loading: false,
      });
    },
    addCheckRelationErrors: (
      state,
      { payload }: PayloadAction<{ tuple: RelationshipTuple; errors: string }>,
    ) => {
      updateCheckRelation(state, payload.tuple, {
        allowed: null,
        errors: payload.errors,
        loaded: false,
        loading: false,
      });
    },
    removeCheckRelation: (
      state,
      { payload }: PayloadAction<{ tuple: RelationshipTuple }>,
    ) => {
      const existingIndex = state.rebac.allowed.findIndex((relation) =>
        fastDeepEqual(relation.tuple, payload.tuple),
      );
      if (existingIndex >= 0) {
        state.rebac.allowed.splice(existingIndex, 1);
      }
    },
    checkRelations: (
      state,
      {
        payload,
      }: PayloadAction<
        {
          tuples: RelationshipTuple[];
          requestId: string;
        } & WsControllerURLParam
      >,
    ) => {
      payload.tuples.forEach((tuple) => {
        startCheckRelation(state, tuple);
      });
      const checkState = {
        errors: null,
        requestId: payload.requestId,
        loaded: false,
        loading: true,
      };
      const existingIndex = state.rebac.relationships.findIndex(
        (relation) => relation.requestId === payload.requestId,
      );
      if (existingIndex >= 0) {
        state.rebac.relationships[existingIndex] = checkState;
      } else {
        state.rebac.relationships.push(checkState);
      }
    },
    addCheckRelations: (
      state,
      {
        payload,
      }: PayloadAction<{
        permissions: CheckRelationResponse[];
        requestId: string;
        tuples: RelationshipTuple[];
      }>,
    ) => {
      payload.tuples.forEach((tuple, i) => {
        updateCheckRelation(state, tuple, {
          ...(payload.permissions[i] ? payload.permissions[i] : {}),
          loading: false,
          loaded: true,
        });
      });
      const existingIndex = state.rebac.relationships.findIndex(
        (relation) => relation.requestId === payload.requestId,
      );
      const checkState = {
        errors: null,
        loaded: true,
        loading: false,
      };
      if (existingIndex >= 0) {
        state.rebac.relationships[existingIndex] = {
          ...state.rebac.relationships[existingIndex],
          ...checkState,
        };
      } else {
        state.rebac.relationships.push({
          requestId: payload.requestId,
          ...checkState,
        });
      }
    },
    addCheckRelationsErrors: (
      state,
      {
        payload,
      }: PayloadAction<{
        requestId: string;
        errors: string;
        tuples: RelationshipTuple[];
      }>,
    ) => {
      payload.tuples.forEach((tuple) => {
        updateCheckRelation(state, tuple, {
          loading: false,
          loaded: false,
        });
      });
      const existingIndex = state.rebac.relationships.findIndex(
        (relation) => relation.requestId === payload.requestId,
      );
      const checkState = {
        loaded: false,
        loading: false,
        errors: [payload.errors],
      };
      if (existingIndex >= 0) {
        state.rebac.relationships[existingIndex] = {
          ...state.rebac.relationships[existingIndex],
          ...checkState,
        };
      } else {
        state.rebac.relationships.push({
          requestId: payload.requestId,
          ...checkState,
        });
      }
    },
    removeCheckRelations: (
      state,
      { payload }: PayloadAction<{ requestId: string }>,
    ) => {
      const existingIndex = state.rebac.relationships.findIndex(
        (relation) => relation.requestId === payload.requestId,
      );
      if (existingIndex >= 0) {
        state.rebac.relationships.splice(existingIndex, 1);
      }
    },
    addCommandHistory: (
      state,
      {
        payload: { modelUUID, historyItem },
      }: PayloadAction<{
        modelUUID: string;
        historyItem: HistoryItem;
      }>,
    ) => {
      if (!(modelUUID in state.commandHistory)) {
        state.commandHistory[modelUUID] = [];
      }
      state.commandHistory[modelUUID].push(historyItem);
    },
    updateSupportedJujuVersions: (
      state,
      {
        payload,
      }: PayloadAction<{
        wsControllerURL: string;
        update: Partial<SourceData<VersionElem[]>>;
      }>,
    ) => {
      state.supportedJujuVersions.loading =
        payload.update.loading ?? state.supportedJujuVersions.loading;
      if (payload.update.data !== undefined) {
        state.supportedJujuVersions.data = payload.update.data;
      }
      if (payload.update.error !== undefined) {
        state.supportedJujuVersions.error = payload.update.error;
      }
    },
    updateModelMigrationTargets: (
      state,
      {
        payload,
      }: PayloadAction<{
        modelUUID: string;
        update: Partial<SourceData<string[]>>;
      }>,
    ) => {
      let value = state.modelMigrationTargets[payload.modelUUID];
      if (!value) {
        state.modelMigrationTargets[payload.modelUUID] = value = {
          loading: false,
          data: null,
          error: null,
        };
      }

      value.loading = payload.update.loading ?? value.loading;
      if (payload.update.data !== undefined) {
        value.data = payload.update.data;
      }
      if (payload.update.error !== undefined) {
        value.error = payload.update.error;
      }
    },
    updateUserCredentials: (
      state,
      {
        payload,
      }: PayloadAction<{
        update: Partial<SourceData<Record<string, string[]>>>;
      }>,
    ) => {
      const value = state.userCredentials;

      value.loading = payload.update.loading ?? value.loading;
      if (payload.update.data !== undefined) {
        value.credentials = { ...value.credentials, ...payload.update.data };
        value.loaded = true;
      }
      if (payload.update.error !== undefined) {
        value.errors = payload.update.error;
      }
    },
    updateCredentialContents: (
      state,
      {
        payload,
      }: PayloadAction<{
        update: Partial<SourceData<CredentialContentsState["contents"]>>;
      }>,
    ) => {
      state.credentialContents.loading =
        payload.update.loading ?? state.credentialContents.loading;
      if (payload.update.data !== undefined && payload.update.data !== null) {
        state.credentialContents.contents = payload.update.data;
        state.credentialContents.errors = null;
      }
      if (payload.update.error !== undefined) {
        state.credentialContents.errors = payload.update.error;
      }
    },
    updateCloudInfo: (
      state,
      {
        payload,
      }: PayloadAction<{
        update: Partial<SourceData<CloudsResult["clouds"]>>;
      }>,
    ) => {
      const value = state.cloudInfo;

      value.loading = payload.update.loading ?? value.loading;
      if (payload.update.data !== undefined) {
        value.clouds = payload.update.data;
      }
      if (payload.update.error !== undefined) {
        value.errors = payload.update.error;
      }
    },
    updateModelConfigDefaults: (
      state,
      {
        payload,
      }: PayloadAction<{
        providerType: string;
        update: Partial<SourceData<ConfigFieldEntry[]>>;
      }>,
    ) => {
      const value = state.modelConfigDefaults;

      value.loading = payload.update.loading ?? value.loading;
      if (payload.update.data !== undefined && payload.update.data !== null) {
        value.defaults[payload.providerType] = payload.update.data;
      }
      if (payload.update.error !== undefined) {
        value.errors = payload.update.error;
      }
    },
    addModelUpgrade: (
      state,
      {
        payload: { modelUUID, currentVersion, upgradeVersion },
      }: PayloadAction<
        {
          modelUUID: string;
        } & ModelUpgrade
      >,
    ) => {
      state.modelUpgrade[modelUUID] = {
        currentVersion,
        upgradeVersion,
      };
    },
    removeModelUpgrade: (
      state,
      {
        payload: { modelUUID },
      }: PayloadAction<{
        modelUUID: string;
      }>,
    ) => {
      if (modelUUID in state.modelUpgrade) {
        delete state.modelUpgrade[modelUUID];
      }
    },
    addModel: (
      state,
      action: PayloadAction<AddModel & WsControllerURLParam>,
    ) => {
      state.addModelState.loading = true;
      state.addModelState.loaded = false;
      state.modelListLoading[action.payload.wsControllerURL] = true;
    },
    setAddModelResult: (
      state,
      action: PayloadAction<
        {
          errors?: string | unknown;
          success?: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      state.addModelState.errors = action.payload.errors;
      state.addModelState.success = action.payload.success;
      state.addModelState.loading = false;
      state.addModelState.loaded = true;
    },
    setBlockRunning: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.blockState[action.payload.modelUUID]) {
        state.blockState[action.payload.modelUUID] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.blockState[action.payload.modelUUID].running =
        action.payload.running;
    },
    setBlockStatus: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          status: BlockEntry["status"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.blockState[action.payload.modelUUID]) {
        state.blockState[action.payload.modelUUID] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.blockState[action.payload.modelUUID].status = action.payload.status;
    },
    setBlockOutcome: (
      state,
      action: PayloadAction<
        {
          modelUUID: string;
          outcome: BlockEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.blockState[action.payload.modelUUID]) {
        state.blockState[action.payload.modelUUID] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.blockState[action.payload.modelUUID].outcome =
        action.payload.outcome;
    },
    setRemoveCredentialRunning: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.removeCredential[action.payload.credentialTag]) {
        state.removeCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      const entry = state.removeCredential[action.payload.credentialTag];
      entry.running = action.payload.running;
      if (action.payload.running) {
        // A retry or a re-added credential must not show the previous outcome.
        entry.status = null;
        entry.outcome = null;
      }
    },
    setRemoveCredentialStatus: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          status: RemoveCredentialEntry["status"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.removeCredential[action.payload.credentialTag]) {
        state.removeCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.removeCredential[action.payload.credentialTag].status =
        action.payload.status;
    },
    setRemoveCredentialOutcome: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          outcome: RemoveCredentialEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.removeCredential[action.payload.credentialTag]) {
        state.removeCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.removeCredential[action.payload.credentialTag].outcome =
        action.payload.outcome;
    },
    clearRemoveCredential: (
      state,
      action: PayloadAction<{ credentialTag: string } & WsControllerURLParam>,
    ) => {
      delete state.removeCredential[action.payload.credentialTag];
    },
    setChangeModelCredentialRunning: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.changeModelCredential[action.payload.credentialTag]) {
        state.changeModelCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      const entry = state.changeModelCredential[action.payload.credentialTag];
      entry.running = action.payload.running;
      if (action.payload.running) {
        // A retry must not show the previous run's failed models.
        entry.status = null;
        entry.outcome = null;
      }
    },
    setChangeModelCredentialStatus: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          status: ChangeModelCredentialEntry["status"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.changeModelCredential[action.payload.credentialTag]) {
        state.changeModelCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.changeModelCredential[action.payload.credentialTag].status =
        action.payload.status;
    },
    setChangeModelCredentialOutcome: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          outcome: ChangeModelCredentialEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.changeModelCredential[action.payload.credentialTag]) {
        state.changeModelCredential[action.payload.credentialTag] = {
          running: false,
          status: null,
          outcome: null,
        };
      }
      state.changeModelCredential[action.payload.credentialTag].outcome =
        action.payload.outcome;
    },
    setRemoveCredentialWithModelsRunning: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.removeCredentialWithModels[action.payload.credentialTag]) {
        state.removeCredentialWithModels[action.payload.credentialTag] = {
          running: false,
          outcome: null,
        };
      }
      state.removeCredentialWithModels[action.payload.credentialTag].running =
        action.payload.running;
    },
    setRemoveCredentialWithModelsOutcome: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          outcome: RemoveCredentialWithModelsEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.removeCredentialWithModels[action.payload.credentialTag]) {
        state.removeCredentialWithModels[action.payload.credentialTag] = {
          running: false,
          outcome: null,
        };
      }
      state.removeCredentialWithModels[action.payload.credentialTag].outcome =
        action.payload.outcome;
    },
    clearRemoveCredentialWithModels: (
      state,
      action: PayloadAction<{ credentialTag: string } & WsControllerURLParam>,
    ) => {
      delete state.removeCredentialWithModels[action.payload.credentialTag];
    },
    setReplaceCredentialRunning: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.replaceCredential[action.payload.credentialTag]) {
        state.replaceCredential[action.payload.credentialTag] = {
          running: false,
          outcome: null,
        };
      }
      state.replaceCredential[action.payload.credentialTag].running =
        action.payload.running;
    },
    setReplaceCredentialOutcome: (
      state,
      action: PayloadAction<
        {
          credentialTag: string;
          outcome: ReplaceCredentialEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      if (!state.replaceCredential[action.payload.credentialTag]) {
        state.replaceCredential[action.payload.credentialTag] = {
          running: false,
          outcome: null,
        };
      }
      state.replaceCredential[action.payload.credentialTag].outcome =
        action.payload.outcome;
    },
    clearReplaceCredential: (
      state,
      action: PayloadAction<{ credentialTag: string } & WsControllerURLParam>,
    ) => {
      delete state.replaceCredential[action.payload.credentialTag];
    },
    setAddCredentialRunning: (
      state,
      action: PayloadAction<
        {
          cloud: string;
          name: string;
          running: boolean;
        } & WsControllerURLParam
      >,
    ) => {
      const { cloud, name, running } = action.payload;
      const key = `${cloud}_${name}`;
      if (running) {
        if (!state.addCredentialState[key]) {
          state.addCredentialState[key] = {
            cloud,
            name,
            running: false,
            outcome: null,
          };
        }
        const entry = state.addCredentialState[key];
        entry.running = true;
        // A retry must not show the outcome of a previous run.
        entry.outcome = null;
      } else if (state.addCredentialState[key]) {
        state.addCredentialState[key].running = false;
      }
    },
    setAddCredentialOutcome: (
      state,
      action: PayloadAction<
        {
          cloud: string;
          name: string;
          outcome: AddCredentialEntry["outcome"];
        } & WsControllerURLParam
      >,
    ) => {
      const { cloud, name, outcome } = action.payload;
      const key = `${cloud}_${name}`;
      if (state.addCredentialState[key]) {
        state.addCredentialState[key].outcome = outcome;
      }
    },
    clearAddCredential: (
      state,
      action: PayloadAction<
        { cloud: string; name: string } & WsControllerURLParam
      >,
    ) => {
      const { cloud, name } = action.payload;
      delete state.addCredentialState[`${cloud}_${name}`];
    },
  },
});

export const { actions, reducer } = slice;

export default reducer;

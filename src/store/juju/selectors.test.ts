import { JIMMRelation, JIMMTarget } from "juju/jimm/JIMMV4";
import type { RootState } from "store/store";
import { rootStateFactory } from "testing/factories";
import { generalStateFactory } from "testing/factories/general";
import { charmInfoFactory } from "testing/factories/juju/Charms";
import {
  applicationStatusFactory,
  detailedStatusFactory,
  machineStatusFactory,
  modelStatusInfoFactory,
  unitStatusFactory,
} from "testing/factories/juju/ClientV8";
import { relationStatusFactory } from "testing/factories/juju/ClientV8";
import { modelUserInfoFactory } from "testing/factories/juju/ModelManagerV10";
import { modelInfoFactory as modelManagerV10ModelInfoFactory } from "testing/factories/juju/ModelManagerV10";
import {
  modelInfoFactory,
  modelInfoFactory as modelManagerV11ModelInfoFactory,
} from "testing/factories/juju/ModelManagerV11";
import {
  listSecretResultFactory,
  secretRevisionFactory,
} from "testing/factories/juju/SecretsV2";
import {
  auditEventFactory,
  modelMigrationTargetFactory,
  rebacAllowedFactory,
  rebacRelationshipFactory,
  relationshipTupleFactory,
  versionElemFactory,
} from "testing/factories/juju/jimm";
import {
  controllerFactory,
  jujuStateFactory,
  modelDataFactory,
  modelListInfoFactory,
  modelSelectionParamsFactory,
  auditEventsStateFactory,
  crossModelQueryStateFactory,
  secretsStateFactory,
  modelSecretsFactory,
  modelFeaturesFactory,
  modelFeaturesStateFactory,
  modelSecretsContentFactory,
  rebacState,
  commandHistoryState,
  commandHistoryItem,
  cloudInfoStateFactory,
  credentialContentsStateFactory,
  userCredentialsStateFactory,
  modelUpgradeFactory,
  supportedJujuVersionsStateFactory,
  modelMigrationTargetsStateFactory,
  modelConfigDefaultsStateFactory,
  configFieldEntryFactory,
} from "testing/factories/juju/juju";

import {
  getActiveUser,
  getActiveUsers,
  getAllModelApplicationStatus,
  getCharms,
  getControllerData,
  getControllerDataByUUID,
  getExternalUsers,
  getExternalUsersInModel,
  getFilteredModelData,
  getGroupedApplicationsDataByStatus,
  getGroupedByCloudAndFilteredModelData,
  getGroupedByOwnerAndFilteredModelData,
  getGroupedByStatusAndFilteredModelData,
  getGroupedMachinesDataByStatus,
  getGroupedModelStatusCounts,
  getGroupedUnitsDataByStatus,
  getModelAccess,
  getModelAnnotations,
  getModelApplications,
  getModelByUUID,
  getModelControllerDataByUUID,
  getModelData,
  getModelDataByUUID,
  getModelInfo,
  getModelList,
  getModelListLoaded,
  getModelMachines,
  getModelRelations,
  getModelStatus,
  getModelUUID,
  getModelUUIDFromList,
  getSelectedApplications,
  getSelectedCharm,
  getUserDomains,
  getUserDomainsInModel,
  hasModels,
  getAuditEventsState,
  getAuditEvents,
  getAuditEventsLoaded,
  getAuditEventsLoading,
  getAuditEventsUsers,
  getAuditEventsModels,
  getAuditEventsFacades,
  getAuditEventsMethods,
  getCrossModelQueryState,
  getCrossModelQueryResults,
  getCrossModelQueryErrors,
  getCrossModelQueryLoaded,
  getCrossModelQueryLoading,
  getFullModelNames,
  getUsers,
  getFullModelName,
  getControllersCount,
  getModelCredential,
  getModelsByCredential,
  getSecretsErrors,
  getSecretsLoaded,
  getSecretsLoading,
  getSecretsState,
  getModelSecrets,
  getModelFeaturesState,
  getCanListSecrets,
  getModelFeatures,
  getCanManageSecrets,
  getSecretByURI,
  getSecretsContentState,
  getSecretsContent,
  getSecretsContentErrors,
  getSecretsContentLoaded,
  getSecretsContentLoading,
  isKubernetesModel,
  getReBACAllowedState,
  hasReBACPermission,
  getSecretLatestRevision,
  getReBACPermissionLoading,
  getReBACPermissionLoaded,
  getReBACRelationshipsState,
  getReBACRelationships,
  getReBACRelationshipsLoading,
  getReBACRelationshipsLoaded,
  getReBACPermissions,
  getReBACPermission,
  getCommandHistory,
  getReBACPermissionErrors,
  getModelUUIDs,
  getDestructionState,
  getModelStatusInfo,
  getMachineApps,
  getMachineUnits,
  getAppMachines,
  getAppUnits,
  getUnit,
  getUnitApp,
  getUnitMachine,
  getSupportedJujuVersions,
  getCloudInfoState,
  getAddCredential,
  getAddCredentialState,
  getCloudTags,
  getCredentialsLoaded,
  getCredentialsError,
  getCredentialContentsState,
  getChangeModelCredential,
  getCredentialTags,
  getCredentialsWithContents,
  getUserCredentialsState,
  getFilteredCredentials,
  getModelConfigDefaultsState,
  getModelUpgrade,
  getModelMigrationTargets,
  getRemoveCredential,
  getRemoveCredentialWithModels,
  getReplaceCredential,
  getControllerByUUID,
  getModelMigrationControllersByVersion,
  getModelUpgradeVersions,
  getRecommendedVersions,
  getModelUpgrades,
  getModelUpgradeDataLoaded,
  getHighestSupportedVersion,
  getNextSupportedVersion,
  getSelectedModelsForDestruction,
  getSelectedModelForDestruction,
} from "./selectors";

describe("selectors", () => {
  it("getAuditEventsState", () => {
    const auditEvents = auditEventsStateFactory.build();
    expect(
      getAuditEventsState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents,
          }),
        }),
      ),
    ).toStrictEqual(auditEvents);
  });

  it("getAuditEvents", () => {
    const items = [auditEventFactory.build()];
    expect(
      getAuditEvents(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ items }),
          }),
        }),
      ),
    ).toStrictEqual(items);
  });

  it("getAuditEventsLoaded", () => {
    expect(
      getAuditEventsLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ loaded: true }),
          }),
        }),
      ),
    ).toBe(true);
  });

  it("getAuditEventsLoading", () => {
    expect(
      getAuditEventsLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ loading: true }),
          }),
        }),
      ),
    ).toBe(true);
  });

  it("getAuditEventsUsers", () => {
    const items = [
      auditEventFactory.build({ "user-tag": "user-eggman" }),
      auditEventFactory.build({ "user-tag": "user-spaceman" }),
      auditEventFactory.build({ "user-tag": "user-eggman" }),
    ];
    expect(
      getAuditEventsUsers(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ items }),
          }),
        }),
      ),
    ).toStrictEqual(["eggman", "spaceman"]);
  });

  it("getAuditEventsModels", () => {
    const items = [
      auditEventFactory.build({ model: "model1" }),
      auditEventFactory.build({ model: "model2" }),
      auditEventFactory.build({ model: "model2" }),
      auditEventFactory.build(),
    ];
    expect(
      getAuditEventsModels(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ items }),
          }),
        }),
      ),
    ).toStrictEqual(["model1", "model2"]);
  });

  it("getAuditEventsFacades", () => {
    const items = [
      auditEventFactory.build({ "facade-name": "Client" }),
      auditEventFactory.build({ "facade-name": "Client" }),
      auditEventFactory.build({ "facade-name": "Admin" }),
      auditEventFactory.build(),
    ];
    expect(
      getAuditEventsFacades(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ items }),
          }),
        }),
      ),
    ).toStrictEqual(["Client", "Admin"]);
  });

  it("getAuditEventsMethods", () => {
    const items = [
      auditEventFactory.build({ "facade-method": "Login" }),
      auditEventFactory.build({ "facade-method": "Logout" }),
      auditEventFactory.build({ "facade-method": "Login" }),
      auditEventFactory.build(),
    ];
    expect(
      getAuditEventsMethods(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            auditEvents: auditEventsStateFactory.build({ items }),
          }),
        }),
      ),
    ).toStrictEqual(["Login", "Logout"]);
  });

  it("getCrossModelQueryState", () => {
    const crossModelQuery = crossModelQueryStateFactory.build();
    expect(
      getCrossModelQueryState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            crossModelQuery,
          }),
        }),
      ),
    ).toStrictEqual(crossModelQuery);
  });

  it("getCrossModelQueryResults", () => {
    const results = { mockResultKey: ["mockResultValue"] };
    expect(
      getCrossModelQueryResults(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            crossModelQuery: crossModelQueryStateFactory.build({ results }),
          }),
        }),
      ),
    ).toStrictEqual(results);
  });

  it("getCrossModelQueryErrors", () => {
    const errors = { mockErrorKey: ["mockErrorValue"] };
    expect(
      getCrossModelQueryErrors(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            crossModelQuery: crossModelQueryStateFactory.build({ errors }),
          }),
        }),
      ),
    ).toStrictEqual(errors);
  });

  it("getCrossModelQueryLoaded", () => {
    expect(
      getCrossModelQueryLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            crossModelQuery: crossModelQueryStateFactory.build({
              loaded: true,
            }),
          }),
        }),
      ),
    ).toStrictEqual(true);
  });

  it("getCrossModelQueryLoading", () => {
    expect(
      getCrossModelQueryLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            crossModelQuery: crossModelQueryStateFactory.build({
              loading: true,
            }),
          }),
        }),
      ),
    ).toStrictEqual(true);
  });

  it("getSecretsState", () => {
    const secrets = secretsStateFactory.build();
    expect(
      getSecretsState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets,
          }),
        }),
      ),
    ).toStrictEqual(secrets);
  });

  it("getModelSecrets", () => {
    const items = [listSecretResultFactory.build()];
    expect(
      getModelSecrets(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({ items }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(items);
  });

  it("getSecretByURI", () => {
    const items = [
      listSecretResultFactory.build({ uri: "secret:aabbccdd" }),
      listSecretResultFactory.build({ uri: "secret:eeffgghh" }),
    ];
    expect(
      getSecretByURI(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({ items }),
              def456: modelSecretsFactory.build({
                items: [
                  listSecretResultFactory.build({
                    uri: "secret:aabbccdd",
                    label: "other-model",
                  }),
                ],
              }),
            }),
          }),
        }),
        "abc123",
        "secret:aabbccdd",
      ),
    ).toStrictEqual(items[0]);
  });

  it("getSecretLatestRevision", () => {
    const items = [
      listSecretResultFactory.build({ uri: "secret:eeffgghh" }),
      listSecretResultFactory.build({
        uri: "secret:aabbccdd",
        label: "other-model",
        "latest-revision": 3,
        revisions: [
          secretRevisionFactory.build({ revision: 1 }),
          secretRevisionFactory.build({ revision: 2 }),
        ],
      }),
    ];
    expect(
      getSecretLatestRevision(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({ items }),
              def456: modelSecretsFactory.build({
                items: [
                  listSecretResultFactory.build({
                    uri: "secret:aabbccdd",
                    label: "other-model",
                    "latest-revision": 3,
                    revisions: [
                      secretRevisionFactory.build({ revision: 1 }),
                      secretRevisionFactory.build({ revision: 2 }),
                    ],
                  }),
                ],
              }),
            }),
          }),
        }),
        "abc123",
        "secret:aabbccdd",
      ),
    ).toStrictEqual(2);
  });

  it("getSecretsErrors", () => {
    const errors = "Uh oh!";
    expect(
      getSecretsErrors(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                errors,
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(errors);
  });

  it("getSecretsLoaded", () => {
    expect(
      getSecretsLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                loaded: true,
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getSecretsLoading", () => {
    expect(
      getSecretsLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                loading: true,
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getSecretsContentState", () => {
    const content = modelSecretsContentFactory.build({
      loaded: true,
    });
    expect(
      getSecretsContentState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                content,
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(content);
  });

  it("getSecretsContent", () => {
    const content = {
      key: "val",
    };
    expect(
      getSecretsContent(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                content: modelSecretsContentFactory.build({
                  content,
                }),
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(content);
  });

  it("getSecretsContentErrors", () => {
    const errors = "Uh oh!";
    expect(
      getSecretsContentErrors(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                content: modelSecretsContentFactory.build({
                  errors,
                }),
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(errors);
  });

  it("getSecretsContentLoading", () => {
    expect(
      getSecretsContentLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                content: modelSecretsContentFactory.build({
                  loading: true,
                }),
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getSecretsContentLoaded", () => {
    expect(
      getSecretsContentLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            secrets: secretsStateFactory.build({
              abc123: modelSecretsFactory.build({
                content: modelSecretsContentFactory.build({
                  loaded: true,
                }),
              }),
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getModelFeaturesState", () => {
    const modelFeatures = modelFeaturesStateFactory.build();
    expect(
      getModelFeaturesState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelFeatures,
          }),
        }),
      ),
    ).toStrictEqual(modelFeatures);
  });

  it("getModelFeatures", () => {
    const modelFeatures = modelFeaturesFactory.build({
      listSecrets: true,
      manageSecrets: true,
    });
    expect(
      getModelFeatures(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelFeatures: modelFeaturesStateFactory.build({
              abc123: modelFeatures,
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelFeatures);
  });

  it("getCanListSecrets", () => {
    const modelFeatures = modelFeaturesFactory.build({
      listSecrets: true,
    });
    expect(
      getCanListSecrets(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelFeatures: modelFeaturesStateFactory.build({
              abc123: modelFeatures,
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getCanManageSecrets", () => {
    const modelFeatures = modelFeaturesFactory.build({
      manageSecrets: true,
    });
    expect(
      getCanManageSecrets(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelFeatures: modelFeaturesStateFactory.build({
              abc123: modelFeatures,
            }),
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(true);
  });

  it("getModelData", () => {
    const modelData = {
      "wss://example.com": {
        uuid: "abc123",
        annotations: undefined,
        applications: {},
        machines: {},
        model: {},
        offers: {},
        relations: [],
        "remote-applications": {},
      },
    };
    expect(
      getModelData(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
      ),
    ).toStrictEqual(modelData);
  });

  it("getControllerData", () => {
    const controllers = {
      "wss://example.com": [
        controllerFactory.build({
          path: "/",
          uuid: "abc123",
          version: "1",
        }),
      ],
    };
    expect(
      getControllerData(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            controllers,
          }),
        }),
      ),
    ).toStrictEqual(controllers);
  });

  it("getReBACAllowedState", () => {
    const allowed = [
      rebacAllowedFactory.build({
        tuple: relationshipTupleFactory.build({
          object: "user-eggman@external",
          relation: JIMMRelation.ADMINISTRATOR,
          target_object: JIMMTarget.JIMM_CONTROLLER,
        }),
        allowed: true,
      }),
    ];
    expect(
      getReBACAllowedState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed,
            },
          }),
        }),
      ),
    ).toStrictEqual(allowed);
  });

  it("getReBACPermissionLoading exists", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      getReBACPermissionLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                rebacAllowedFactory.build({
                  tuple,
                  loading: true,
                }),
              ],
            },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(true);
  });

  it("getReBACPermission", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    const allowed = rebacAllowedFactory.build({
      tuple,
      loading: true,
    });
    expect(
      getReBACPermission(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                allowed,
                rebacAllowedFactory.build({
                  tuple: relationshipTupleFactory.build({
                    target_object: "model-not-a-match",
                  }),
                  loading: true,
                }),
              ],
            },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(allowed);
  });

  it("getReBACPermissions", () => {
    const tuples = [
      relationshipTupleFactory.build({
        object: "user-eggman@external",
        relation: JIMMRelation.ADMINISTRATOR,
        target_object: JIMMTarget.JIMM_CONTROLLER,
      }),
      relationshipTupleFactory.build({
        object: "user-eggman@external",
        relation: JIMMRelation.WRITER,
        target_object: JIMMTarget.JIMM_CONTROLLER,
      }),
    ];
    const allowed = [
      rebacAllowedFactory.build({
        tuple: tuples[0],
        loading: true,
      }),
      rebacAllowedFactory.build({
        tuple: tuples[1],
        loading: false,
      }),
    ];
    expect(
      getReBACPermissions(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                ...allowed,
                rebacAllowedFactory.build({
                  tuple: relationshipTupleFactory.build({
                    target_object: "model-not-a-match",
                  }),
                  loading: true,
                }),
              ],
            },
          }),
        }),
        tuples,
      ),
    ).toStrictEqual(allowed);
  });

  it("getReBACPermissionLoading doesn't exist", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      getReBACPermissionLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: { allowed: [] },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(false);
  });

  it("getReBACPermissionLoaded exists", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      getReBACPermissionLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                rebacAllowedFactory.build({
                  tuple,
                  loaded: true,
                }),
              ],
            },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(true);
  });

  it("getReBACPermissionLoaded doesn't exist", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      getReBACPermissionLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: { allowed: [] },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(false);
  });

  it("getReBACPermissionErrors exists", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      getReBACPermissionErrors(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                rebacAllowedFactory.build({
                  tuple,
                  errors: "Uh oh!",
                }),
              ],
            },
          }),
        }),
        tuple,
      ),
    ).toEqual("Uh oh!");
  });

  it("hasReBACPermission exists", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      hasReBACPermission(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: {
              allowed: [
                rebacAllowedFactory.build({
                  tuple,
                  allowed: true,
                }),
              ],
            },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(true);
  });

  it("hasReBACPermission doesn't exist", () => {
    const tuple = relationshipTupleFactory.build({
      object: "user-eggman@external",
      relation: JIMMRelation.ADMINISTRATOR,
      target_object: JIMMTarget.JIMM_CONTROLLER,
    });
    expect(
      hasReBACPermission(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: { allowed: [] },
          }),
        }),
        tuple,
      ),
    ).toStrictEqual(false);
  });

  it("getReBACRelationshipsState", () => {
    const relationships = [rebacRelationshipFactory.build()];
    expect(
      getReBACRelationshipsState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships,
            }),
          }),
        }),
      ),
    ).toStrictEqual(relationships);
  });

  it("getReBACRelationships exists", () => {
    const requestId = "123456";
    const relationship = rebacRelationshipFactory.build({
      requestId,
    });
    expect(
      getReBACRelationships(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [relationship],
            }),
          }),
        }),
        requestId,
      ),
    ).toStrictEqual(relationship);
  });

  it("getReBACRelationships doesn't exist", () => {
    expect(
      getReBACRelationships(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [],
            }),
          }),
        }),
        "12345",
      ),
    ).toBeNull();
  });

  it("getReBACRelationshipsLoading exists", () => {
    const requestId = "123456";
    expect(
      getReBACRelationshipsLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [
                rebacRelationshipFactory.build({
                  requestId,
                  loading: true,
                }),
              ],
            }),
          }),
        }),
        requestId,
      ),
    ).toStrictEqual(true);
  });

  it("getReBACRelationshipsLoading doesn't exist", () => {
    expect(
      getReBACRelationshipsLoading(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [],
            }),
          }),
        }),
        "123456",
      ),
    ).toStrictEqual(false);
  });

  it("getReBACRelationshipsLoaded exists", () => {
    const requestId = "123456";
    expect(
      getReBACRelationshipsLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [
                rebacRelationshipFactory.build({
                  requestId,
                  loaded: true,
                }),
              ],
            }),
          }),
        }),
        requestId,
      ),
    ).toStrictEqual(true);
  });

  it("getReBACRelationshipsLoaded doesn't exist", () => {
    expect(
      getReBACRelationshipsLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            rebac: rebacState.build({
              relationships: [],
            }),
          }),
        }),
        "123456",
      ),
    ).toStrictEqual(false);
  });

  describe("getControllersCount", () => {
    it("without controllers", () => {
      expect(
        getControllersCount(
          rootStateFactory.build({
            juju: jujuStateFactory.build({
              controllers: null,
            }),
          }),
        ),
      ).toStrictEqual(0);
    });

    it("with controllers", () => {
      const controllers = {
        "wss://example.com": [
          controllerFactory.build({
            path: "/",
            uuid: "abc123",
            version: "1",
          }),
          controllerFactory.build({
            path: "/",
            uuid: "abc123",
            version: "2",
          }),
        ],
        "wss://example2.com": [
          controllerFactory.build({
            path: "/",
            uuid: "abc123",
            version: "3",
          }),
        ],
      };
      expect(
        getControllersCount(
          rootStateFactory.build({
            juju: jujuStateFactory.build({
              controllers,
            }),
          }),
        ),
      ).toStrictEqual(3);
    });
  });

  it("getModelInfo", () => {
    const modelData = {
      abc123: modelDataFactory.build(),
    };
    expect(
      getModelInfo(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.info);
  });

  it("getModelStatusInfo", () => {
    const modelData = {
      abc123: modelDataFactory.build(),
    };
    expect(
      getModelStatusInfo(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.model);
  });

  it("getDestructionState", () => {
    const destroyModelData = {
      xyz456: {
        errors: null,
        loaded: true,
        loading: false,
      },
    };
    expect(
      getDestructionState(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            destroyModel: destroyModelData,
          }),
        }),
      ),
    ).toStrictEqual(destroyModelData);
  });

  it("getSelectedModelsForDestruction", () => {
    const selectedModels = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "test-model-1",
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "test-model-2",
      }),
    ];
    expect(
      getSelectedModelsForDestruction(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelsSelectedForDestruction: selectedModels,
          }),
        }),
      ),
    ).toStrictEqual(selectedModels);
  });

  it("getSelectedModelForDestruction", () => {
    const selectedModels = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "test-model-1",
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "test-model-2",
      }),
    ];
    expect(
      getSelectedModelForDestruction(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelsSelectedForDestruction: selectedModels,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(selectedModels[0]);
  });

  it("getModelUUID from model name", () => {
    expect(
      getModelUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  name: "test-model",
                }),
              }),
            },
          }),
        }),
        "test-model",
      ),
    ).toStrictEqual("abc123");
  });

  it("getModelUUID from model and owner names for Juju 3.6", () => {
    expect(
      getModelUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV10ModelInfoFactory.build({
                  name: "test-model",
                  "owner-tag": "user-eggman",
                }),
              }),
            },
          }),
        }),
        "eggman/test-model",
      ),
    ).toStrictEqual("abc123");
  });

  it("getModelUUID from model and owner names for Juju 4.0", () => {
    expect(
      getModelUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  name: "test-model",
                  qualifier: "eggman",
                }),
              }),
            },
          }),
        }),
        "eggman/test-model",
      ),
    ).toStrictEqual("abc123");
  });

  it("getModelUUID handles incorrect owner name", () => {
    expect(
      getModelUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  name: "test-model",
                  qualifier: "user-admin",
                }),
              }),
            },
          }),
        }),
        "eggman/test-model",
      ),
    ).toBeNull();
  });

  it("getModelUUIDs handles incorrect owner name", () => {
    expect(
      getModelUUIDs(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build(),
              def456: modelDataFactory.build(),
            },
          }),
        }),
      ),
    ).toStrictEqual(["abc123", "def456"]);
  });

  it("getModelStatus handles incorrect owner name", () => {
    const model = modelDataFactory.build();
    expect(
      getModelStatus(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData: {
              abc123: model,
            },
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(model);
  });

  it("getGroupedByStatusAndFilteredModelData", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "pending",
            }),
          }),
        },
      }),
      def456: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "blocked",
            }),
          }),
        },
      }),
      ghi789: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "unknown",
            }),
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(
      getGroupedByStatusAndFilteredModelData(state, {
        cloud: ["aws", "google"],
      }),
    ).toStrictEqual({
      alert: [modelData.ghi789],
      blocked: [modelData.def456],
      running: [modelData.abc123],
    });
  });

  it("getGroupedByCloudAndFilteredModelData", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          "cloud-tag": "cloud-aws",
        }),
      }),
      def456: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          "cloud-tag": "cloud-gce",
        }),
      }),
      ghi789: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          "cloud-tag": "cloud-azure",
        }),
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(
      getGroupedByCloudAndFilteredModelData(state, {
        cloud: ["aws", "google"],
      }),
    ).toStrictEqual({
      aws: [modelData.abc123],
      gce: [modelData.def456],
      azure: [modelData.ghi789],
    });
  });

  it("getGroupedByOwnerAndFilteredModelData for Juju 3.6", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        info: modelManagerV10ModelInfoFactory.build({
          "owner-tag": "user-eggman",
        }),
      }),
      def456: modelDataFactory.build({
        info: modelManagerV10ModelInfoFactory.build({
          "owner-tag": "user-spaceman",
        }),
      }),
      ghi789: modelDataFactory.build({
        info: modelManagerV10ModelInfoFactory.build({
          "owner-tag": "user-admin",
        }),
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(
      getGroupedByOwnerAndFilteredModelData(state, {
        cloud: ["aws", "google"],
      }),
    ).toStrictEqual({
      eggman: [modelData.abc123],
      spaceman: [modelData.def456],
      admin: [modelData.ghi789],
    });
  });

  it("getGroupedByOwnerAndFilteredModelData for Juju 4.0", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          qualifier: "user-eggman",
        }),
      }),
      def456: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          qualifier: "user-spaceman",
        }),
      }),
      ghi789: modelDataFactory.build({
        info: modelManagerV11ModelInfoFactory.build({
          qualifier: "user-admin",
        }),
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(
      getGroupedByOwnerAndFilteredModelData(state, {
        cloud: ["aws", "google"],
      }),
    ).toStrictEqual({
      eggman: [modelData.abc123],
      spaceman: [modelData.def456],
      admin: [modelData.ghi789],
    });
  });

  it("getGroupedMachinesDataByStatus", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        machines: {
          "0": machineStatusFactory.build({
            "agent-status": {
              status: "down",
            },
            id: "0",
          }),
          "1": machineStatusFactory.build({
            "agent-status": {
              status: "pending",
            },
            id: "1",
          }),
        },
      }),
      def456: modelDataFactory.build({
        machines: {
          "2": machineStatusFactory.build({
            "agent-status": {
              status: "running",
            },
            id: "2",
          }),
          "3": machineStatusFactory.build({
            "agent-status": {
              status: "down",
            },
            id: "3",
          }),
        },
      }),
      ghi789: modelDataFactory.build({
        machines: {
          "4": machineStatusFactory.build({
            "agent-status": {
              status: "down",
            },
            id: "4",
          }),
          "5": machineStatusFactory.build({
            "agent-status": {
              status: "error",
            },
            id: "5",
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(getGroupedMachinesDataByStatus(state)).toStrictEqual({
      alert: [modelData.abc123.machines["1"]],
      blocked: [
        modelData.abc123.machines["0"],
        modelData.def456.machines["3"],
        modelData.ghi789.machines["4"],
      ],
      running: [modelData.def456.machines["2"], modelData.ghi789.machines["5"]],
    });
  });

  it("getGroupedUnitsDataByStatus", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            units: {
              "easyrsa/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "running",
                }),
                charm: "ch:easyrsa",
              }),
            },
          }),
        },
      }),
      def456: modelDataFactory.build({
        applications: {
          etcd: applicationStatusFactory.build({
            units: {
              "etcd/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "allocating",
                }),
                charm: "ch:etcd",
              }),
              "etcd/1": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "lost",
                }),
                charm: "ch:etcd",
              }),
            },
          }),
          ceph: applicationStatusFactory.build({
            units: {
              "ceph/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "lost",
                }),
                charm: "ch:ceph",
              }),
            },
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(getGroupedUnitsDataByStatus(state)).toStrictEqual({
      alert: [modelData.def456.applications.etcd.units["etcd/0"]],
      blocked: [
        modelData.def456.applications.etcd.units["etcd/1"],
        modelData.def456.applications.ceph.units["ceph/0"],
      ],
      running: [modelData.abc123.applications.easyrsa.units["easyrsa/0"]],
    });
  });

  it("getGroupedApplicationsDataByStatus", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "pending",
            }),
          }),
        },
      }),
      def456: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "blocked",
            }),
          }),
        },
      }),
      ghi789: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "unknown",
            }),
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(getGroupedApplicationsDataByStatus(state)).toStrictEqual({
      alert: [modelData.ghi789.applications.easyrsa],
      blocked: [modelData.def456.applications.easyrsa],
      running: [modelData.abc123.applications.easyrsa],
    });
  });

  it("getGroupedModelStatusCounts", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "pending",
            }),
          }),
        },
      }),
      def456: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "unknown",
            }),
          }),
        },
      }),
      ghi789: modelDataFactory.build({
        applications: {
          easyrsa: applicationStatusFactory.build({
            status: detailedStatusFactory.build({
              status: "unknown",
            }),
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData,
      }),
    });
    expect(getGroupedModelStatusCounts(state)).toStrictEqual({
      alert: 2,
      blocked: 0,
      running: 1,
    });
  });

  it("getControllerDataByUUID", () => {
    const controller = controllerFactory.build({
      uuid: "controller123",
    });
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        controllers: {
          "wss://example.com": [controller],
        },
      }),
    });
    expect(getControllerDataByUUID(state, "controller123")).toStrictEqual([
      "wss://example.com",
      [controller],
    ]);
  });

  it("getControllerByUUID", () => {
    const controller = controllerFactory.build({
      uuid: "controller123",
    });
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        controllers: {
          "wss://example.com": [
            controller,
            controllerFactory.build({
              uuid: "controller456",
            }),
          ],
        },
      }),
    });
    expect(getControllerByUUID(state, "controller123")).toStrictEqual(
      controller,
    );
  });

  it("getCharms", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        charms: [
          charmInfoFactory.build(),
          charmInfoFactory.build({
            meta: { name: "Redis k8s" },
            url: "ch:amd64/focal/redis-k8s",
          }),
        ],
        selectedApplications: {
          nothing: applicationStatusFactory.build({ charm: "ch:nothing" }),
          redis: applicationStatusFactory.build({
            charm: "ch:amd64/focal/redis-k8s",
          }),
        },
      }),
    });
    expect(getCharms(state)).toStrictEqual([
      charmInfoFactory.build({
        meta: { name: "Redis k8s" },
        url: "ch:amd64/focal/redis-k8s",
      }),
    ]);
  });

  it("getSelectedApplications without charm URL", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        selectedApplications: {
          nothing: applicationStatusFactory.build({ charm: "ch:nothing" }),
          redis: applicationStatusFactory.build({
            charm: "ch:amd64/focal/redis-k8s",
          }),
        },
      }),
    });
    expect(getSelectedApplications(state)).toStrictEqual(
      state.juju.selectedApplications,
    );
  });

  it("getSelectedApplications with charm URL", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        selectedApplications: {
          nothing: applicationStatusFactory.build({ charm: "ch:nothing" }),
          redis: applicationStatusFactory.build({
            charm: "ch:amd64/focal/redis-k8s",
          }),
        },
      }),
    });
    expect(
      getSelectedApplications(state, "ch:amd64/focal/redis-k8s"),
    ).toStrictEqual({
      redis: applicationStatusFactory.build({
        charm: "ch:amd64/focal/redis-k8s",
      }),
    });
  });

  it("getSelectedCharm", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        charms: [
          charmInfoFactory.build(),
          charmInfoFactory.build({
            meta: { name: "Redis k8s" },
            url: "ch:amd64/focal/redis-k8s",
          }),
        ],
      }),
    });
    expect(getSelectedCharm(state, "ch:amd64/focal/redis-k8s")).toStrictEqual(
      charmInfoFactory.build({
        meta: { name: "Redis k8s" },
        url: "ch:amd64/focal/redis-k8s",
      }),
    );
  });

  it("getModelUUIDFromList", () => {
    expect(
      getModelUUIDFromList(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models: {
              abc123: modelListInfoFactory.build({
                uuid: "abc123",
                name: "a model",
                qualifier: "user-eggman@external",
              }),
            },
          }),
        }),
        "a model",
        "eggman@external",
      ),
    ).toStrictEqual("abc123");
  });

  it("getModelAnnotations", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        annotations: {
          "ceph-mon": {
            "gui-x": "818",
            "gui-y": "563",
          },
        },
      }),
    };
    expect(
      getModelAnnotations(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.annotations);
  });

  it("getModelApplications", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          "ceph-mon": applicationStatusFactory.build(),
        },
      }),
    };
    expect(
      getModelApplications(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.applications);
  });

  it("getModelList", () => {
    const models = {
      abc123: modelListInfoFactory.build({
        wsControllerURL: "wss://example.com/api",
      }),
    };
    expect(
      getModelList(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models,
          }),
        }),
      ),
    ).toStrictEqual(models);
  });

  it("getFullModelName", () => {
    expect(
      getFullModelName(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models: {
              abc123: modelListInfoFactory.build({
                name: "model1",
                uuid: "abc123",
                wsControllerURL: "wss://example.com/api",
              }),
            },
            controllers: {
              "wss://example.com/api": [
                controllerFactory.build({ name: "controller1" }),
              ],
            },
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual("controller1/model1");
  });

  it("getFullModelNames", () => {
    const models = {
      abc123: modelListInfoFactory.build({
        name: "model1",
        wsControllerURL: "wss://example.com/api",
      }),
      def456: modelListInfoFactory.build({
        name: "model2",
        wsControllerURL: "wss://test.com/api",
      }),
    };
    expect(
      getFullModelNames(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models,
            controllers: {
              "wss://example.com/api": [
                controllerFactory.build({ name: "controller1" }),
              ],
              "wss://test.com/api": [
                controllerFactory.build({ name: "controller2" }),
              ],
            },
          }),
        }),
      ),
    ).toStrictEqual(["controller1/model1", "controller2/model2"]);
  });

  it("getModelByUUID", () => {
    const models = {
      abc123: modelListInfoFactory.build({
        wsControllerURL: "wss://example.com/api",
      }),
    };
    expect(
      getModelByUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(models.abc123);
  });

  it("getModelDataByUUID", () => {
    const modelData = {
      abc123: modelDataFactory.build(),
    };
    expect(
      getModelDataByUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123);
  });

  it("getModelAccess for a user with access to a model", () => {
    expect(
      getModelAccess(
        rootStateFactory.build({
          general: generalStateFactory.build({
            controllerConnections: {
              "wss://example.com/api": {
                user: {
                  "display-name": "eggman",
                  identity: "user-eggman@external",
                  "controller-access": "",
                  "model-access": "",
                },
              },
            },
          }),
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  users: [
                    modelUserInfoFactory.build({
                      user: "eggman@external",
                      access: "read",
                    }),
                  ],
                }),
              }),
            },
            models: {
              abc123: modelListInfoFactory.build({
                wsControllerURL: "wss://example.com/api",
              }),
            },
          }),
        }),
        "abc123",
      ),
    ).toBe("read");
  });

  it("getModelAccess for a user with access to a controller", () => {
    expect(
      getModelAccess(
        rootStateFactory.build({
          general: generalStateFactory.build({
            controllerConnections: {
              "wss://example.com/api": {
                user: {
                  "display-name": "eggman",
                  identity: "user-eggman@external",
                  "controller-access": "superuser",
                  "model-access": "",
                },
              },
            },
          }),
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  users: [],
                }),
              }),
            },
            models: {
              abc123: modelListInfoFactory.build({
                wsControllerURL: "wss://example.com/api",
              }),
            },
          }),
        }),
        "abc123",
      ),
    ).toBe("superuser");
  });

  it("getModelCredential", () => {
    expect(
      getModelCredential(
        rootStateFactory.build({
          general: generalStateFactory.build({
            controllerConnections: {
              "wss://example.com/api": {
                user: {
                  "display-name": "eggman",
                  identity: "user-eggman@external",
                  "controller-access": "superuser",
                  "model-access": "",
                },
              },
            },
          }),
          juju: jujuStateFactory.build({
            modelData: {
              abc123: modelDataFactory.build({
                info: modelManagerV11ModelInfoFactory.build({
                  "cloud-credential-tag": "cloudcred-google_eggman_juju",
                }),
              }),
            },
            models: {
              abc123: modelListInfoFactory.build({
                wsControllerURL: "wss://example.com/api",
              }),
            },
          }),
        }),
        "abc123",
      ),
    ).toBe("juju");
  });

  it("getModelControllerDataByUUID", () => {
    const controllers = {
      "wss://example.com/api": [controllerFactory.build({ uuid: "abc123" })],
      "wss://test.com/api": [controllerFactory.build({ uuid: "def456" })],
    };
    expect(
      getModelControllerDataByUUID(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            controllers,
          }),
        }),
        "def456",
      ),
    ).toStrictEqual({
      ...controllerFactory.build({ uuid: "def456" }),
      url: "wss://test.com/api",
    });
  });

  it("getModelListLoaded", () => {
    expect(
      getModelListLoaded(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelsLoaded: true,
          }),
        }),
      ),
    ).toBe(true);
  });

  it("getModelRelations", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        relations: [
          relationStatusFactory.build({
            key: "wordpress:db mysql:db",
          }),
        ],
      }),
    };
    expect(
      getModelRelations(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.relations);
  });

  it("getModelMachines", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        machines: { "0": machineStatusFactory.build() },
      }),
    };
    expect(
      getModelMachines(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual(modelData.abc123.machines);
  });

  it("getAllModelApplicationStatus", () => {
    const modelData = {
      abc123: modelDataFactory.build({
        applications: {
          "ceph-mon": applicationStatusFactory.build({
            units: {
              "ceph-mon/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "idle",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "blocked",
                }),
              }),
            },
          }),
          postgres: applicationStatusFactory.build({
            units: {
              "postgres/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "rebooting",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "waiting",
                }),
              }),
            },
          }),
          etcd: applicationStatusFactory.build({
            units: {
              "etcd/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "failed",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "maintenance",
                }),
              }),
            },
          }),
          wordpress: applicationStatusFactory.build({
            units: {
              "wordpress/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "allocating",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "maintenance",
                }),
              }),
            },
          }),
          dashboard: applicationStatusFactory.build({
            units: {
              "dashboard/0": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "executing",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "maintenance",
                }),
              }),
              "dashboard/1": unitStatusFactory.build({
                "agent-status": detailedStatusFactory.build({
                  status: "idle",
                }),
                "workload-status": detailedStatusFactory.build({
                  status: "unknown",
                }),
              }),
            },
          }),
        },
      }),
    };
    expect(
      getAllModelApplicationStatus(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            modelData,
          }),
        }),
        "abc123",
      ),
    ).toStrictEqual({
      "ceph-mon": "blocked",
      dashboard: "alert",
      etcd: "blocked",
      postgres: "alert",
      wordpress: "alert",
    });
  });

  it("hasModels", () => {
    expect(
      hasModels(
        rootStateFactory.build({
          juju: jujuStateFactory.build({
            models: {
              abc123: modelListInfoFactory.build(),
            },
          }),
        }),
      ),
    ).toBe(true);
  });

  it("getActiveUser", () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        controllerConnections: {
          "wss://example.com/api": {
            user: {
              "display-name": "eggman",
              identity: "user-eggman@external",
              "controller-access": "",
              "model-access": "",
            },
          },
        },
      }),
      juju: jujuStateFactory.build({
        models: {
          abc123: modelListInfoFactory.build({
            wsControllerURL: "wss://example.com/api",
          }),
        },
      }),
    });
    expect(getActiveUser(state, "abc123")).toStrictEqual("eggman@external");
  });

  it("getUsers", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "eggman@external" }),
                modelUserInfoFactory.build({ user: "spaceman@domain" }),
              ],
            }),
          }),
          def456: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [modelUserInfoFactory.build({ user: "other3" })],
            }),
          }),
        },
      }),
    });
    expect(getUsers(state)).toStrictEqual([
      "eggman@external",
      "spaceman@domain",
      "other3",
    ]);
  });

  it("getActiveUsers", () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        controllerConnections: {
          "wss://example.com/api": {
            user: {
              "display-name": "eggman",
              identity: "user-eggman@external",
              "controller-access": "",
              "model-access": "",
            },
          },
          "wss://test.com/api": {
            user: {
              "display-name": "spaceman",
              identity: "user-spaceman@external",
              "controller-access": "",
              "model-access": "",
            },
          },
        },
      }),
      juju: jujuStateFactory.build({
        models: {
          abc123: modelListInfoFactory.build({
            wsControllerURL: "wss://example.com/api",
          }),
          def456: modelListInfoFactory.build({
            wsControllerURL: "wss://test.com/api",
          }),
        },
      }),
    });
    expect(getActiveUsers(state)).toStrictEqual({
      abc123: "eggman@external",
      def456: "spaceman@external",
    });
  });

  it("getExternalUsers", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "eggman@external" }),
                modelUserInfoFactory.build({ user: "spaceman@domain" }),
                modelUserInfoFactory.build({ user: "frogman" }),
              ],
            }),
          }),
          def456: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "other@model2" }),
                modelUserInfoFactory.build({ user: "other2@another-model2" }),
                modelUserInfoFactory.build({ user: "other3" }),
              ],
            }),
          }),
        },
      }),
    });
    expect(getExternalUsers(state)).toStrictEqual([
      "eggman@external",
      "spaceman@domain",
      "other@model2",
      "other2@another-model2",
    ]);
  });

  it("getExternalUsersInModel", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "eggman@external" }),
                modelUserInfoFactory.build({ user: "spaceman@domain" }),
                modelUserInfoFactory.build({ user: "frogman" }),
              ],
            }),
          }),
          def456: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [modelUserInfoFactory.build({ user: "other@model2" })],
            }),
          }),
        },
      }),
    });
    expect(getExternalUsersInModel(state, "abc123")).toStrictEqual([
      "eggman@external",
      "spaceman@domain",
    ]);
  });

  it("getUserDomains", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "eggman@external" }),
                modelUserInfoFactory.build({ user: "spaceman@domain" }),
                modelUserInfoFactory.build({ user: "frogman" }),
              ],
            }),
          }),
          def456: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "other@model2" }),
                modelUserInfoFactory.build({ user: "other2@external" }),
              ],
            }),
          }),
        },
      }),
    });
    expect(getUserDomains(state)).toStrictEqual([
      "external",
      "domain",
      "model2",
    ]);
  });

  it("getUserDomainsInModel", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [
                modelUserInfoFactory.build({ user: "eggman@external" }),
                modelUserInfoFactory.build({ user: "spaceman@domain" }),
                modelUserInfoFactory.build({ user: "frogman" }),
                modelUserInfoFactory.build({ user: "fireman@external" }),
              ],
            }),
          }),
          def456: modelDataFactory.build({
            info: modelManagerV11ModelInfoFactory.build({
              users: [modelUserInfoFactory.build({ user: "other@model2" })],
            }),
          }),
        },
      }),
    });
    expect(getUserDomainsInModel(state, "abc123")).toStrictEqual([
      "external",
      "domain",
    ]);
  });

  describe("getFilteredModelData", () => {
    it("filters by cloud", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            "cloud-tag": "cloud-aws",
          }),
        }),
        def456: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            "cloud-tag": "cloud-google",
          }),
        }),
        ghi789: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            "cloud-tag": "cloud-azure",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(
        getFilteredModelData(state, { cloud: ["aws", "google"] }),
      ).toStrictEqual({
        abc123: modelData.abc123,
        def456: modelData.def456,
      });
    });

    it("filters by credential", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            "cloud-credential-tag": "cloudcred-google_eggman@external_juju",
          }),
        }),
        def456: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            "cloud-credential-tag": "cloudcred-google_spaceman@external_jaas",
          }),
        }),
        ghi789: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            "cloud-credential-tag": "cloudcred-google_eggman_juju",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(
        getFilteredModelData(state, {
          credential: ["juju"],
        }),
      ).toStrictEqual({
        abc123: modelData.abc123,
        ghi789: modelData.ghi789,
      });
    });

    it("filters by region", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            region: "east",
          }),
        }),
        def456: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            region: "west",
          }),
        }),
        ghi789: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            region: "north",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(
        getFilteredModelData(state, { region: ["west", "north"] }),
      ).toStrictEqual({
        def456: modelData.def456,
        ghi789: modelData.ghi789,
      });
    });

    it("filters by owner for Juju 3.6", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          info: modelManagerV10ModelInfoFactory.build({
            "owner-tag": "user-eggman@external",
          }),
        }),
        def456: modelDataFactory.build({
          info: modelManagerV10ModelInfoFactory.build({
            "owner-tag": "user-spaceman@external",
          }),
        }),
        ghi789: modelDataFactory.build({
          info: modelManagerV10ModelInfoFactory.build({
            "owner-tag": "user-eggman",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(
        getFilteredModelData(state, { owner: ["eggman", "eggman@external"] }),
      ).toStrictEqual({
        abc123: modelData.abc123,
        ghi789: modelData.ghi789,
      });
    });

    it("filters by owner for Juju 4.0", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            qualifier: "user-eggman@external",
          }),
        }),
        def456: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            qualifier: "user-spaceman@external",
          }),
        }),
        ghi789: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            qualifier: "user-eggman",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(
        getFilteredModelData(state, { owner: ["eggman", "eggman@external"] }),
      ).toStrictEqual({
        abc123: modelData.abc123,
        ghi789: modelData.ghi789,
      });
    });

    it("filters by custom", () => {
      const modelData = {
        a1: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            name: "matches",
          }),
        }),
        b2: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            "cloud-tag": "matches",
          }),
        }),
        c3: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            "cloud-credential-tag": "cloudcred-google_eggman_matches",
          }),
        }),
        d4: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            region: "matches",
          }),
        }),
        e5: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            qualifier: "user-matches",
          }),
        }),
        f6: modelDataFactory.build({
          model: modelStatusInfoFactory.build({
            name: "not this one!",
          }),
        }),
      };
      const state = rootStateFactory.build({
        juju: jujuStateFactory.build({
          modelData,
        }),
      });
      expect(getFilteredModelData(state, { custom: ["match"] })).toStrictEqual({
        a1: modelData.a1,
        b2: modelData.b2,
        c3: modelData.c3,
        d4: modelData.d4,
        e5: modelData.e5,
      });
    });
  });

  describe("isKubernetesModel", () => {
    it("handles non-kubernetes models", () => {
      const modelData = {
        abc123: modelDataFactory.build(),
      };
      expect(
        isKubernetesModel(
          rootStateFactory.build({
            juju: jujuStateFactory.build({
              modelData,
            }),
          }),
          "abc123",
        ),
      ).toBe(false);
    });

    it("handles kubernetes in model data", () => {
      const modelData = {
        abc123: modelDataFactory.build({
          info: modelManagerV11ModelInfoFactory.build({
            "provider-type": "kubernetes",
          }),
        }),
      };
      expect(
        isKubernetesModel(
          rootStateFactory.build({
            juju: jujuStateFactory.build({
              modelData,
            }),
          }),
          "abc123",
        ),
      ).toBe(true);
    });
  });

  it("getCommandHistory", () => {
    const commandHistory = commandHistoryState.build({
      abc1234: [commandHistoryItem.build()],
    });
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        commandHistory,
      }),
    });
    expect(getCommandHistory(state)).toStrictEqual(commandHistory);
  });
});

describe("getModelsByCredential", () => {
  it("returns the UUID and name of each model using the credential", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            uuid: "abc123",
            model: modelStatusInfoFactory.build({ name: "model1" }),
            info: modelManagerV11ModelInfoFactory.build({
              "cloud-credential-tag": "cloudcred-aws_admin_default",
            }),
          }),
          def456: modelDataFactory.build({
            uuid: "def456",
            model: modelStatusInfoFactory.build({ name: "model2" }),
            info: modelManagerV11ModelInfoFactory.build({
              "cloud-credential-tag": "cloudcred-aws_admin_default",
            }),
          }),
          ghi789: modelDataFactory.build({
            uuid: "ghi789",
            model: modelStatusInfoFactory.build({ name: "model3" }),
            info: modelManagerV11ModelInfoFactory.build({
              "cloud-credential-tag": "cloudcred-aws_admin_other",
            }),
          }),
        },
      }),
    });
    expect(
      getModelsByCredential(state, "cloudcred-aws_admin_default"),
    ).toStrictEqual([
      { modelUUID: "abc123", modelName: "model1" },
      { modelUUID: "def456", modelName: "model2" },
    ]);
  });

  it("excludes models whose info has not loaded", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({ uuid: "abc123", info: undefined }),
        },
      }),
    });
    expect(
      getModelsByCredential(state, "cloudcred-aws_admin_default"),
    ).toStrictEqual([]);
  });
});

describe("getMachineApps", () => {
  it("gets applications on a machine", () => {
    const applications = {
      // This application should be included as its parent application is on the machine.
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "0",
          }),
          "app3/1": unitStatusFactory.build({
            machine: "1",
          }),
        },
      }),
      // This application should not be included as it has no units on the machine.
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build({
            machine: "1",
          }),
          "app4/1": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getMachineApps(state, "abc123", "0")).toStrictEqual({
      app1: applications.app1,
      app2: applications.app2,
      app3: applications.app3,
    });
  });
});

describe("getMachineUnits", () => {
  it("gets units on a machine", () => {
    const applications = {
      // This application should be included as its parent application is on the machine.
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "0",
          }),
          "app3/1": unitStatusFactory.build({
            machine: "1",
          }),
        },
      }),
      // This application should not be included as it has no units on the machine.
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build({
            machine: "1",
          }),
          "app4/1": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getMachineUnits(state, "abc123", "0")).toStrictEqual({
      "app1/0": applications.app2.units["app2/0"].subordinates["app1/0"],
      "app2/0": applications.app2.units["app2/0"],
      "app3/0": applications.app3.units["app3/0"],
    });
  });
});

describe("getUnit", () => {
  it("gets a unit", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build(),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getUnit(state, "abc123", "app2/1")).toStrictEqual(
      applications.app2.units["app2/1"],
    );
  });

  it("gets a unit for a subordinate application", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2", "app3"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            subordinates: {
              "app1/2": unitStatusFactory.build(),
            },
          }),
        },
      }),
      // This application should not be included.
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build(),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getUnit(state, "abc123", "app1/1")).toStrictEqual(
      applications.app2.units["app2/1"].subordinates["app1/1"],
    );
  });
});

describe("getUnitApp", () => {
  it("gets an application from the unit id", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build(),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getUnitApp(state, "abc123", "app2/1")).toStrictEqual(
      applications.app2,
    );
  });
});

describe("getAppMachines", () => {
  it("gets machines for an application", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      // This application's machines should not be included.
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
    };
    const machines = {
      0: machineStatusFactory.build({ id: "0" }),
      1: machineStatusFactory.build({ id: "1" }),
      2: machineStatusFactory.build({ id: "2" }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
            machines,
          }),
        },
      }),
    });
    expect(getAppMachines(state, "abc123", "app2")).toStrictEqual({
      0: machines["0"],
      1: machines["1"],
    });
  });

  it("gets machines for a subordinate application", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2", "app3"],
      }),
      // This application's machines should be included as it is a parent to app1.
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      // This application's machines should be included as it is a parent to app1.
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
      // This application's machines should not be included.
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build({
            machine: "3",
          }),
        },
      }),
    };
    const machines = {
      0: machineStatusFactory.build({ id: "0" }),
      1: machineStatusFactory.build({ id: "1" }),
      2: machineStatusFactory.build({ id: "2" }),
      3: machineStatusFactory.build({ id: "3" }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
            machines,
          }),
        },
      }),
    });
    expect(getAppMachines(state, "abc123", "app1")).toStrictEqual({
      0: machines["0"],
      1: machines["1"],
      2: machines["2"],
    });
  });
});

describe("getAppUnits", () => {
  it("gets units for an application", () => {
    const applications = {
      // This application's units should not be included.
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      // This application's units should not be included.
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build(),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getAppUnits(state, "abc123", "app2")).toStrictEqual({
      "app2/0": applications.app2.units["app2/0"],
      "app2/1": applications.app2.units["app2/1"],
    });
  });

  it("gets units for a subordinate application", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2", "app3"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            subordinates: {
              "app1/2": unitStatusFactory.build(),
            },
          }),
        },
      }),
      // This application should not be included.
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build(),
        },
      }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
          }),
        },
      }),
    });
    expect(getAppUnits(state, "abc123", "app1")).toStrictEqual({
      "app1/0": applications.app2.units["app2/0"].subordinates["app1/0"],
      "app1/1": applications.app2.units["app2/1"].subordinates["app1/1"],
      "app1/2": applications.app3.units["app3/0"].subordinates["app1/2"],
    });
  });
});

describe("getUnitMachine", () => {
  it("gets a unit's machine", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
    };
    const machines = {
      0: machineStatusFactory.build({ id: "0" }),
      1: machineStatusFactory.build({ id: "1" }),
      2: machineStatusFactory.build({ id: "2" }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
            machines,
          }),
        },
      }),
    });
    expect(getUnitMachine(state, "abc123", "app2/1")).toStrictEqual(
      machines["1"],
    );
  });

  it("gets a subordinate unit's machine", () => {
    const applications = {
      app1: applicationStatusFactory.build({
        "subordinate-to": ["app2", "app3"],
      }),
      app2: applicationStatusFactory.build({
        units: {
          "app2/0": unitStatusFactory.build({
            machine: "0",
            subordinates: {
              "app1/0": unitStatusFactory.build(),
            },
          }),
          "app2/1": unitStatusFactory.build({
            machine: "1",
            subordinates: {
              "app1/1": unitStatusFactory.build(),
            },
          }),
        },
      }),
      app3: applicationStatusFactory.build({
        units: {
          "app3/0": unitStatusFactory.build({
            machine: "2",
          }),
        },
      }),
      app4: applicationStatusFactory.build({
        units: {
          "app4/0": unitStatusFactory.build({
            machine: "3",
          }),
        },
      }),
    };
    const machines = {
      0: machineStatusFactory.build({ id: "0" }),
      1: machineStatusFactory.build({ id: "1" }),
      2: machineStatusFactory.build({ id: "2" }),
      3: machineStatusFactory.build({ id: "3" }),
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelData: {
          abc123: modelDataFactory.build({
            applications,
            machines,
          }),
        },
      }),
    });
    expect(getUnitMachine(state, "abc123", "app1/1")).toStrictEqual(
      machines["1"],
    );
  });
});

describe("getSupportedJujuVersions", () => {
  it("fetches versions", () => {
    const data = supportedJujuVersionsStateFactory.build();
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: data,
      },
    });
    expect(getSupportedJujuVersions(state)).toStrictEqual(data);
  });
});

describe("getCloudInfoState", () => {
  it("gets the cloud info state", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: null,
        }),
      }),
    });
    expect(getCloudInfoState(state)).toStrictEqual({
      clouds: null,
      errors: null,
      loading: false,
    });
  });
});

describe("getModelConfigDefaultsState", () => {
  it("gets the model config defaults slice", () => {
    const modelConfigDefaults = modelConfigDefaultsStateFactory.build({
      defaults: {
        ec2: [
          configFieldEntryFactory.build({
            label: "firewall-mode",
            value: "instance",
            defaultValue: "instance",
          }),
        ],
      },
    });
    const state = rootStateFactory.withGeneralConfig().build({
      juju: jujuStateFactory.build({
        modelConfigDefaults,
      }),
    });
    expect(getModelConfigDefaultsState(state)).toStrictEqual(
      modelConfigDefaults,
    );
  });
});

describe("getUserCredentialsState", () => {
  it("gets the user credentials state", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build({
          credentials: {},
        }),
      }),
    });
    expect(getUserCredentialsState(state)).toStrictEqual({
      credentials: {},
      errors: null,
      loaded: false,
      loading: false,
    });
  });
});

describe("getCloudTags", () => {
  it("gets the tags of the clouds", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: {
            "cloud-aws": { type: "ec2" },
            "cloud-gce": { type: "gce" },
          },
        }),
      }),
    });
    expect(getCloudTags(state)).toStrictEqual(["cloud-aws", "cloud-gce"]);
  });

  it("handles no clouds", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({ clouds: null }),
      }),
    });
    expect(getCloudTags(state)).toStrictEqual([]);
  });
});

describe("getCredentialsLoaded", () => {
  let state: RootState;

  beforeEach(() => {
    state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: {
            "cloud-aws": { type: "ec2" },
            "cloud-gce": { type: "gce" },
          },
        }),
        userCredentials: userCredentialsStateFactory.build({
          credentials: {},
        }),
      }),
    });
  });

  it("is false if the clouds have not loaded", () => {
    state.juju.cloudInfo.clouds = null;
    state.juju.userCredentials.loaded = true;
    expect(getCredentialsLoaded(state)).toBe(false);
  });

  it("is false if the credentials have not been received", () => {
    expect(getCredentialsLoaded(state)).toBe(false);
  });

  it("is true once the credentials have been received", () => {
    state.juju.userCredentials.credentials = {
      "cloud-aws": ["cloudcred-aws_admin_default"],
    };
    state.juju.userCredentials.loaded = true;
    expect(getCredentialsLoaded(state)).toBe(true);
  });

  it("is true if the credentials were received but there were none", () => {
    state.juju.userCredentials.loaded = true;
    expect(getCredentialsLoaded(state)).toBe(true);
  });

  it("is true if there are no clouds", () => {
    state.juju.cloudInfo.clouds = {};
    expect(getCredentialsLoaded(state)).toBe(true);
  });
});

describe("getCredentialsError", () => {
  let state: RootState;

  beforeEach(() => {
    state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: { "cloud-aws": { type: "ec2" } },
        }),
        userCredentials: userCredentialsStateFactory.build({
          credentials: { "cloud-aws": ["cloudcred-aws_admin_default"] },
          loaded: true,
        }),
        credentialContents: credentialContentsStateFactory.build(),
      }),
    });
  });

  it("has no error if the sources have no errors", () => {
    expect(getCredentialsError(state)).toBeUndefined();
  });

  it("gets the cloud info error", () => {
    state.juju.cloudInfo.errors = { source: "cloud-info", message: "Cloud!" };
    expect(getCredentialsError(state)).toBe("Cloud!");
  });

  it("gets the user credentials error", () => {
    state.juju.userCredentials.errors = {
      source: "user-credentials",
      message: "User!",
    };
    expect(getCredentialsError(state)).toBe("User!");
  });

  it("gets the credential contents error", () => {
    state.juju.credentialContents.errors = {
      source: "credential-contents",
      message: "Contents!",
    };
    expect(getCredentialsError(state)).toBe("Contents!");
  });

  it("gets the cloud info error before the others", () => {
    state.juju.cloudInfo.errors = { source: "cloud-info", message: "Cloud!" };
    state.juju.userCredentials.errors = {
      source: "user-credentials",
      message: "User!",
    };
    state.juju.credentialContents.errors = {
      source: "credential-contents",
      message: "Contents!",
    };
    expect(getCredentialsError(state)).toBe("Cloud!");
  });

  it("gets the user credentials error before the contents error", () => {
    state.juju.userCredentials.errors = {
      source: "user-credentials",
      message: "User!",
    };
    state.juju.credentialContents.errors = {
      source: "credential-contents",
      message: "Contents!",
    };
    expect(getCredentialsError(state)).toBe("User!");
  });

  it("ignores the credential contents error if there are no credentials", () => {
    state.juju.userCredentials.credentials = { "cloud-aws": [] };
    state.juju.credentialContents.errors = {
      source: "credential-contents",
      message: "Contents!",
    };
    expect(getCredentialsError(state)).toBeUndefined();
  });
});

describe("getCredentialContentsState", () => {
  it("gets the credential contents state", () => {
    const contents = { "cloudcred-aws_admin_default": { result: {} } };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        credentialContents: credentialContentsStateFactory.build({ contents }),
      }),
    });
    expect(getCredentialContentsState(state)).toStrictEqual({
      contents,
      errors: null,
      loading: false,
    });
  });
});

describe("getCredentialTags", () => {
  it("gets the credential tags for all clouds", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build({
          credentials: {
            "cloud-aws": [
              "cloudcred-aws_admin_default",
              "cloudcred-aws_admin_backup",
            ],
            "cloud-gce": ["cloudcred-gce_admin_secondary"],
          },
        }),
      }),
    });
    expect(getCredentialTags(state)).toStrictEqual([
      "cloudcred-aws_admin_default",
      "cloudcred-aws_admin_backup",
      "cloudcred-gce_admin_secondary",
    ]);
  });

  it("handles no credentials", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build({
          credentials: { "cloud-aws": [] },
        }),
      }),
    });
    expect(getCredentialTags(state)).toStrictEqual([]);
  });
});

describe("getCredentialsWithContents", () => {
  it("gets the credentials with their parsed name and cloud", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build({
          credentials: {
            "cloud-aws": ["cloudcred-aws_eggman@external_default"],
            "cloud-gce": ["cloudcred-gce_admin_secondary"],
          },
        }),
      }),
    });
    expect(getCredentialsWithContents(state)).toStrictEqual([
      {
        credential: "cloudcred-aws_eggman@external_default",
        cloud: "aws",
        name: "default",
        contents: undefined,
      },
      {
        credential: "cloudcred-gce_admin_secondary",
        cloud: "gce",
        name: "secondary",
        contents: undefined,
      },
    ]);
  });

  it("matches the contents to each credential by tag", () => {
    const awsContents = { result: { models: [] } };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build({
          credentials: {
            "cloud-aws": ["cloudcred-aws_admin_default"],
            "cloud-gce": ["cloudcred-gce_admin_secondary"],
          },
        }),
        credentialContents: credentialContentsStateFactory.build({
          contents: { "cloudcred-aws_admin_default": awsContents },
        }),
      }),
    });
    const [aws, gce] = getCredentialsWithContents(state);
    expect(aws.contents).toStrictEqual(awsContents);
    expect(gce.contents).toBeUndefined();
  });

  it("ignores contents for credentials that no longer exist", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        credentialContents: credentialContentsStateFactory.build({
          contents: { "cloudcred-aws_admin_removed": { result: {} } },
        }),
      }),
    });
    expect(getCredentialsWithContents(state)).toStrictEqual([]);
  });

  it("handles no credentials", () => {
    expect(getCredentialsWithContents(rootStateFactory.build())).toStrictEqual(
      [],
    );
  });
});

describe("getFilteredCredentials", () => {
  const AWS_DEFAULT = "cloudcred-aws_admin_default";
  const AWS_BACKUP = "cloudcred-aws_admin_backup";
  const GCE_DEFAULT = "cloudcred-gce_admin_default";
  const state = rootStateFactory.build({
    juju: jujuStateFactory.build({
      userCredentials: userCredentialsStateFactory.build({
        credentials: {
          "cloud-aws": [AWS_DEFAULT, AWS_BACKUP],
          "cloud-gce": [GCE_DEFAULT],
        },
      }),
      credentialContents: credentialContentsStateFactory.build({
        contents: { [AWS_DEFAULT]: { result: { models: [] } } },
      }),
    }),
  });
  const tags = (filters: Record<string, string[]>): string[] =>
    getFilteredCredentials(state, filters).map(({ credential }) => credential);

  it("returns all credentials, with their contents, if there are no filters", () => {
    const result = getFilteredCredentials(state, {});
    expect(result.map(({ credential }) => credential)).toStrictEqual([
      AWS_DEFAULT,
      AWS_BACKUP,
      GCE_DEFAULT,
    ]);
    expect(result[0].contents).toStrictEqual({ result: { models: [] } });
    expect(result[1].contents).toBeUndefined();
  });

  it("ignores filters with no values", () => {
    expect(tags({ cloud: [], credential: [], custom: [] })).toHaveLength(3);
  });

  it("filters by cloud", () => {
    expect(tags({ cloud: ["gce"] })).toStrictEqual([GCE_DEFAULT]);
  });

  it("filters by credential name", () => {
    expect(tags({ credential: ["default"] })).toStrictEqual([
      AWS_DEFAULT,
      GCE_DEFAULT,
    ]);
  });

  it("matches any of the values for a filter", () => {
    expect(tags({ cloud: ["aws", "gce"] })).toHaveLength(3);
  });

  it("matches all of the filters", () => {
    expect(tags({ cloud: ["aws"], credential: ["default"] })).toStrictEqual([
      AWS_DEFAULT,
    ]);
  });

  it("filters by custom text against the name and cloud", () => {
    expect(tags({ custom: ["back"] })).toStrictEqual([AWS_BACKUP]);
    expect(tags({ custom: ["gc"] })).toStrictEqual([GCE_DEFAULT]);
    expect(tags({ custom: ["back", "gc"] })).toStrictEqual([
      AWS_BACKUP,
      GCE_DEFAULT,
    ]);
  });

  it("returns nothing if no credentials match", () => {
    expect(tags({ cloud: ["azure"] })).toStrictEqual([]);
  });
});

describe("getModelUpgrades", () => {
  it("gets model upgrade state", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelUpgrade: {
          abc123: modelUpgradeFactory.build(),
        },
      }),
    });
    expect(getModelUpgrades(state)).toStrictEqual(state.juju.modelUpgrade);
  });
});

describe("getModelUpgrade", () => {
  it("gets model upgrade state by UUID", () => {
    const upgrade = modelUpgradeFactory.build();
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelUpgrade: {
          abc123: upgrade,
        },
      }),
    });
    expect(getModelUpgrade(state, "abc123")).toStrictEqual(upgrade);
  });
});

describe("getHighestSupportedVersion", () => {
  it("gets the highest version", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [
            versionElemFactory.build({ version: "1.2.2" }),
            versionElemFactory.build({ version: "1.2.3" }),
            versionElemFactory.build({ version: "4.5.6" }),
          ],
        }),
      },
    });
    expect(getHighestSupportedVersion(state)).toStrictEqual(
      versionElemFactory.build({ version: "4.5.6" }),
    );
  });

  it("handles no versions", () => {
    const state = rootStateFactory.build();
    expect(getHighestSupportedVersion(state)).toBeNull();
  });
});

describe("getNextSupportedVersion", () => {
  it("gets the highest version", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [
            versionElemFactory.build({ version: "1.2.2" }),
            versionElemFactory.build({ version: "1.2.3" }),
            versionElemFactory.build({ version: "4.5.6" }),
          ],
        }),
      },
    });
    expect(getNextSupportedVersion(state, "1.2.2")).toStrictEqual(
      versionElemFactory.build({ version: "1.2.3" }),
    );
  });

  it("handles no higher versions", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [
            versionElemFactory.build({ version: "1.2.2" }),
            versionElemFactory.build({ version: "1.2.3" }),
          ],
        }),
      },
    });
    expect(getNextSupportedVersion(state, "1.2.3")).toBeNull();
  });
});

describe("getModelMigrationTargets", () => {
  it("fetches targets for model", () => {
    const data = {
      loading: false,
      data: [],
      error: null,
    };
    const state = rootStateFactory.build({
      juju: {
        modelMigrationTargets: {
          abc123: data,
        },
      },
    });
    expect(getModelMigrationTargets(state, "abc123")).toStrictEqual(data);
  });

  it("returns default for non-existing model", () => {
    const state = rootStateFactory.build();
    expect(getModelMigrationTargets(state, "abc123")).toStrictEqual({
      loading: false,
      data: null,
      error: null,
    });
  });
});

describe("getRemoveCredential", () => {
  it("fetches the entry for the credential", () => {
    const entry = {
      running: false,
      status: "pending" as const,
      outcome: { result: undefined },
    };
    const state = rootStateFactory.build({
      juju: {
        removeCredential: {
          "cloudcred-aws_eggman@external_my-cred": entry,
        },
      },
    });

    expect(
      getRemoveCredential(state, "cloudcred-aws_eggman@external_my-cred"),
    ).toStrictEqual(entry);
  });

  it("returns default for non-existing credential", () => {
    const state = rootStateFactory.build();

    expect(
      getRemoveCredential(state, "cloudcred-aws_eggman@external_my-cred"),
    ).toStrictEqual({
      running: false,
      status: null,
      outcome: null,
    });
  });
});

describe("getChangeModelCredential", () => {
  it("fetches the entry for the credential", () => {
    const entry = {
      running: false,
      status: "pending" as const,
      outcome: { result: { abc123: "credential is not valid" } },
    };
    const state = rootStateFactory.build({
      juju: {
        changeModelCredential: {
          "cloudcred-aws_eggman@external_old-cred": entry,
        },
      },
    });

    expect(
      getChangeModelCredential(state, "cloudcred-aws_eggman@external_old-cred"),
    ).toStrictEqual(entry);
  });

  it("returns default for non-existing credential", () => {
    const state = rootStateFactory.build();

    expect(
      getChangeModelCredential(state, "cloudcred-aws_eggman@external_old-cred"),
    ).toStrictEqual({
      running: false,
      status: null,
      outcome: null,
    });
  });
});

describe("getRemoveCredentialWithModels", () => {
  it("fetches the entry for the credential", () => {
    const entry = {
      running: false,
      outcome: { result: { abc123: "boom" } },
    };
    const state = rootStateFactory.build({
      juju: {
        removeCredentialWithModels: {
          "cloudcred-aws_eggman@external_my-cred": entry,
        },
      },
    });
    expect(
      getRemoveCredentialWithModels(
        state,
        "cloudcred-aws_eggman@external_my-cred",
      ),
    ).toStrictEqual(entry);
  });

  it("returns default for non-existing credential", () => {
    const state = rootStateFactory.build();
    expect(
      getRemoveCredentialWithModels(
        state,
        "cloudcred-aws_eggman@external_my-cred",
      ),
    ).toStrictEqual({ running: false, outcome: null });
  });
});

describe("getReplaceCredential", () => {
  it("fetches the entry for the credential", () => {
    const entry = {
      running: false,
      outcome: { result: { abc123: "boom" } },
    };
    const state = rootStateFactory.build({
      juju: {
        replaceCredential: {
          "cloudcred-aws_eggman@external_my-cred": entry,
        },
      },
    });
    expect(
      getReplaceCredential(state, "cloudcred-aws_eggman@external_my-cred"),
    ).toStrictEqual(entry);
  });

  it("returns default for non-existing credential", () => {
    const state = rootStateFactory.build();
    expect(
      getReplaceCredential(state, "cloudcred-aws_eggman@external_my-cred"),
    ).toStrictEqual({ running: false, outcome: null });
  });
});

describe("getModelMigrationControllersByVersion", () => {
  it("filters target controllers", () => {
    const controllers = [
      controllerFactory.build({
        uuid: "controller123",
        version: "1.2.3",
        name: "controller1",
      }),
      controllerFactory.build({
        uuid: "controller456",
        version: "1.2.3",
        name: "controller2",
      }),
      // Not included because it has a different version
      controllerFactory.build({
        uuid: "controller789",
        version: "3.2.1",
        name: "controller3",
      }),
      // Not included because it does not have a migration target.
      controllerFactory.build({
        uuid: "controller101112",
        version: "1.2.3",
        name: "controller4",
      }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": controllers,
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller123", "controller456", "controller789"],
          }),
        }),
      },
    });
    expect(
      getModelMigrationControllersByVersion(state, "abc123", "1.2.3"),
    ).toStrictEqual([controllers[0], controllers[1]]);
  });
});

describe("getModelUpgradeVersions", () => {
  it("filters versions by target controllers", () => {
    const versions = [
      versionElemFactory.build({ version: "1.2.2" }),
      versionElemFactory.build({ version: "1.2.3" }),
      versionElemFactory.build({ version: "4.5.6" }),
      // Not included because there is no matching migration target.
      versionElemFactory.build({ version: "7.8.9" }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller123",
              version: "1.2.2",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller456",
              version: "1.2.3",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller789",
              version: "4.5.6",
              name: "controller2",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
              "controller-uuid": "controller123",
            }),
            model: modelStatusInfoFactory.build({
              version: "1.2.0",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456", "controller789"],
          }),
        }),
      },
    });
    expect(getModelUpgradeVersions(state, "abc123")).toStrictEqual([
      versions[1],
      versions[2],
      versions[0],
    ]);
  });

  it("does not include the current controller version if it is the same as the model", () => {
    const versions = [
      versionElemFactory.build({ version: "1.2.3" }),
      versionElemFactory.build({ version: "4.5.6" }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller123",
              version: "1.2.3",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller456",
              version: "4.5.6",
              name: "controller1",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
              "controller-uuid": "controller123",
            }),
            model: modelStatusInfoFactory.build({
              version: "1.2.3",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456"],
          }),
        }),
      },
    });
    expect(getModelUpgradeVersions(state, "abc123")).toStrictEqual([
      versions[1],
    ]);
  });

  it("does not include target controllers with the same version as the model", () => {
    const versions = [
      versionElemFactory.build({ version: "1.2.3" }),
      versionElemFactory.build({ version: "4.5.6" }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller123",
              version: "1.2.3",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller456",
              version: "4.5.6",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller789",
              version: "1.2.3",
              name: "controller1",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
              "controller-uuid": "controller123",
            }),
            model: modelStatusInfoFactory.build({
              version: "1.2.3",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456", "controller789"],
          }),
        }),
      },
    });
    expect(getModelUpgradeVersions(state, "abc123")).toStrictEqual([
      versions[1],
    ]);
  });

  it("includes the current controller version if it does not require a migration", () => {
    const versions = [
      versionElemFactory.build({ version: "1.2.3" }),
      versionElemFactory.build({ version: "4.5.6" }),
      versionElemFactory.build({ version: "7.8.9" }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller123",
              version: "1.2.3",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller456",
              version: "4.5.6",
              name: "controller1",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
              "controller-uuid": "controller123",
            }),
            model: modelStatusInfoFactory.build({
              version: "1.2.0",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456"],
          }),
        }),
      },
    });
    expect(getModelUpgradeVersions(state, "abc123")).toStrictEqual([
      versions[1],
      versions[0],
    ]);
  });

  it("dedupes the current controller version if there is also a target of the same version", () => {
    const versions = [
      versionElemFactory.build({ version: "1.2.3" }),
      versionElemFactory.build({ version: "4.5.6" }),
      versionElemFactory.build({ version: "7.8.9" }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller123",
              version: "1.2.3",
              name: "controller1",
            }),
            controllerFactory.build({
              uuid: "controller456",
              version: "1.2.3",
              name: "controller1",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
              "controller-uuid": "controller123",
            }),
            model: modelStatusInfoFactory.build({
              version: "1.2.0",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456"],
          }),
        }),
      },
    });
    expect(getModelUpgradeVersions(state, "abc123")).toStrictEqual([
      versions[0],
    ]);
  });
});

describe("getModelUpgradeDataLoaded", () => {
  it("is loaded when data exists", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [versionElemFactory.build({ version: "1.2.2" })],
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456"],
          }),
        }),
      },
    });
    expect(getModelUpgradeDataLoaded(state, "abc123")).toBe(true);
  });

  it("is not loaded when there is no version data", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: null,
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: ["controller456"],
          }),
        }),
      },
    });
    expect(getModelUpgradeDataLoaded(state, "abc123")).toBe(false);
  });

  it("is not loaded when there is no target data", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [versionElemFactory.build({ version: "1.2.2" })],
        }),
        modelData: {
          abc123: modelDataFactory.build({
            info: modelInfoFactory.build({
              uuid: "abc123",
            }),
          }),
        },
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: undefined,
          }),
        }),
      },
    });
    expect(getModelUpgradeDataLoaded(state, "abc123")).toBe(false);
  });

  it("is loaded if there is a model but no target data", () => {
    const state = rootStateFactory.build({
      juju: {
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: [versionElemFactory.build({ version: "1.2.2" })],
        }),
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({}),
      },
    });
    expect(getModelUpgradeDataLoaded(state, "abc123")).toBe(true);
  });
});

describe("getRecommendedVersions", () => {
  it("filters target controllers", () => {
    const lts = versionElemFactory.build({
      version: "3.6.14",
    });
    const latest = versionElemFactory.build({
      version: "4.1.0",
    });
    const versions = [
      latest,
      versionElemFactory.build({
        // This is also an LTS but has a lower patch version so shouldn't be included.
        version: "3.6.13",
      }),
      lts,
      // This has the highest version but has no corresponding target controller so shouldn't be included.
      versionElemFactory.build({
        version: "99.0.0",
      }),
      // Is not the highest non-LTS version so shouldn't be included.
      versionElemFactory.build({
        version: "4.0.0",
      }),
      versionElemFactory.build({
        // Is not the highest non-LTS version so shouldn't be included.
        version: "2.9.1",
      }),
    ];
    const state = rootStateFactory.build({
      juju: {
        controllers: {
          "wss://example.com/api": [
            controllerFactory.build({
              uuid: "controller1",
              version: "3.6.14",
            }),
            controllerFactory.build({
              uuid: "controller2",
              version: "3.6.13",
            }),
            controllerFactory.build({
              uuid: "controller3",
              version: "4.1.0",
            }),
            controllerFactory.build({
              uuid: "controller4",
              version: "4.0.0",
            }),
            controllerFactory.build({
              uuid: "controller5",
              version: "2.9.1",
            }),
          ],
        },
        supportedJujuVersions: supportedJujuVersionsStateFactory.build({
          data: versions,
        }),
        modelMigrationTargets: modelMigrationTargetsStateFactory.build({
          abc123: modelMigrationTargetFactory.build({
            data: [
              "controller1",
              "controller2",
              "controller3",
              "controller4",
              "controller5",
            ],
          }),
        }),
      },
    });
    expect(getRecommendedVersions(state, "abc123")).toStrictEqual([
      lts,
      latest,
    ]);
  });
});

describe("getSelectedModelsForDestruction", () => {
  it("returns empty array when nothing is selected", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [],
      }),
    });
    expect(getSelectedModelsForDestruction(state)).toStrictEqual([]);
  });

  it("returns the selected models", () => {
    const model1 = modelSelectionParamsFactory.build({ modelUUID: "abc123" });
    const model2 = modelSelectionParamsFactory.build({ modelUUID: "def456" });
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [model1, model2],
      }),
    });
    expect(getSelectedModelsForDestruction(state)).toStrictEqual([
      model1,
      model2,
    ]);
  });
});

describe("getSelectedModelForDestruction", () => {
  it("returns null when no UUID is provided", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [
          modelSelectionParamsFactory.build({ modelUUID: "abc123" }),
        ],
      }),
    });
    expect(getSelectedModelForDestruction(state, null)).toBeNull();
  });

  it("returns null when UUID is not in the selection", () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [
          modelSelectionParamsFactory.build({ modelUUID: "abc123" }),
        ],
      }),
    });
    expect(getSelectedModelForDestruction(state, "unknown")).toBeNull();
  });

  it("returns the matching model", () => {
    const model = modelSelectionParamsFactory.build({ modelUUID: "abc123" });
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [
          model,
          modelSelectionParamsFactory.build({ modelUUID: "def456" }),
        ],
      }),
    });
    expect(getSelectedModelForDestruction(state, "abc123")).toStrictEqual(
      model,
    );
  });
});

describe("getAddCredentialState", () => {
  it("returns the add credential state", () => {
    const addCredentialState = {
      "aws_my-cred": {
        cloud: "aws",
        name: "my-cred",
        running: true,
        outcome: null,
      },
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({ addCredentialState }),
    });
    expect(getAddCredentialState(state)).toStrictEqual(addCredentialState);
  });
});

describe("getAddCredential", () => {
  it("fetches the entry for the credential", () => {
    const entry = {
      cloud: "aws",
      name: "my-cred",
      running: false,
      outcome: { result: undefined },
    };
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        addCredentialState: { "aws_my-cred": entry },
      }),
    });
    expect(
      getAddCredential(state, { cloud: "aws", name: "my-cred" }),
    ).toStrictEqual(entry);
  });

  it("returns default for non-existing credential", () => {
    const state = rootStateFactory.build();
    expect(
      getAddCredential(state, { cloud: "aws", name: "my-cred" }),
    ).toStrictEqual({ running: false, outcome: null });
  });

  it("returns default if there is no credential", () => {
    const state = rootStateFactory.build();
    expect(getAddCredential(state, null)).toStrictEqual({
      running: false,
      outcome: null,
    });
  });
});

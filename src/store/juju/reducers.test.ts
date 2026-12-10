import { DisableType } from "pages/AddModel/ConfigsConstraints/types";
import { charmInfoFactory } from "testing/factories/juju/Charms";
import {
  applicationStatusFactory,
  fullStatusFactory,
} from "testing/factories/juju/ClientV8";
import { modelInfoFactory } from "testing/factories/juju/ModelManagerV10";
import { listSecretResultFactory } from "testing/factories/juju/SecretsV2";
import {
  auditEventFactory,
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
  auditEventsStateFactory,
  crossModelQueryStateFactory,
  secretsStateFactory,
  modelSecretsFactory,
  modelFeaturesStateFactory,
  modelSecretsContentFactory,
  rebacState,
  commandHistoryState,
  commandHistoryItem,
  userCredentialsStateFactory,
  credentialContentsStateFactory,
  modelUpgradeFactory,
  modelSelectionParamsFactory,
} from "testing/factories/juju/juju";

import { actions, reducer } from "./slice";
import type { JujuState } from "./types";

const status = fullStatusFactory.build({
  model: {
    "available-version": "",
    "cloud-tag": "",
    "model-status": {
      data: {},
      info: "",
      kind: "",
      life: "",
      since: "",
      status: "",
      version: "",
    },
    name: "",
    type: "",
    version: "",
    region: "west",
  },
});

const model = modelDataFactory.build({
  uuid: "abc123",
  applications: status.applications,
  machines: status.machines,
  model: status.model,
  offers: status.offers,
  relations: status.relations,
  "remote-applications": status["remote-applications"],
  storage: undefined,
});

describe("reducers", () => {
  it("default", () => {
    expect(reducer(undefined, { type: "" })).toStrictEqual(
      jujuStateFactory.build(),
    );
  });

  it("updateModelList adds list of models to empty state for Juju 3.6 models", () => {
    const state = jujuStateFactory.build({ modelsLoaded: false });
    expect(
      reducer(
        state,
        actions.updateModelList({
          models: {
            "user-models": [
              {
                model: {
                  uuid: "abc123",
                  name: "a model",
                  "owner-tag": "user-eggman@external",
                  type: "model",
                },
                "last-connection": "today",
              },
            ],
          },
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      models: {
        abc123: modelListInfoFactory.build({
          uuid: "abc123",
          name: "a model",
          qualifier: "eggman@external",
          type: "model",
          wsControllerURL: "wss://example.com",
        }),
      },
      modelsLoaded: true,
    });
  });

  it("updateModelList adds list of models to empty state for Juju 4.0 models", () => {
    const state = jujuStateFactory.build({ modelsLoaded: false });
    expect(
      reducer(
        state,
        actions.updateModelList({
          models: {
            "user-models": [
              {
                model: {
                  uuid: "abc123",
                  name: "a model",
                  qualifier: "eggman@external",
                  type: "model",
                },
                "last-connection": "today",
              },
            ],
          },
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      models: {
        abc123: modelListInfoFactory.build({
          uuid: "abc123",
          name: "a model",
          qualifier: "eggman@external",
          type: "model",
          wsControllerURL: "wss://example.com",
        }),
      },
      modelsLoaded: true,
    });
  });

  it("updateModelList removes a model and its associated model data", () => {
    const state = jujuStateFactory.build({
      models: {
        abc123: modelListInfoFactory.build({
          uuid: "abc123",
          name: "a model",
          qualifier: "user-eggman@external",
          type: "model",
          wsControllerURL: "wss://example.com",
        }),
        xyz345: modelListInfoFactory.build({
          uuid: "xyz345",
          name: "another model",
          qualifier: "user-eggman@external",
          type: "model",
          wsControllerURL: "wss://example.com",
        }),
      },
      modelData: {
        abc123: model,
        xyz345: { ...model, uuid: "xyz345" },
      },
      modelsLoaded: true,
    });
    expect(
      reducer(
        state,
        actions.updateModelList({
          models: {
            "user-models": [
              {
                model: {
                  uuid: "abc123",
                  name: "a model",
                  "owner-tag": "user-eggman@external",
                  type: "model",
                },
                "last-connection": "today",
              },
            ],
          },
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      models: {
        abc123: modelListInfoFactory.build({
          uuid: "abc123",
          name: "a model",
          qualifier: "eggman@external",
          type: "model",
          wsControllerURL: "wss://example.com",
        }),
      },
      modelData: {
        abc123: model,
      },
      modelsLoaded: true,
    });
  });

  it("updateModelStatus", () => {
    const annotations = {
      "ceph-mon": {
        "gui-x": "818",
        "gui-y": "563",
      },
    };
    const updatedModel = {
      ...model,
      annotations,
      uuid: "abc123",
    };
    delete updatedModel.info;
    const state = jujuStateFactory.build();
    expect(
      reducer(
        state,
        actions.updateModelStatus({
          modelUUID: "abc123",
          status: {
            ...status,
            annotations,
          },
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelData: {
        abc123: updatedModel,
      },
    });
  });

  it("updateModelInfo", () => {
    const state = jujuStateFactory.build({
      modelData: {
        abc123: model,
      },
    });
    const modelInfo = {
      results: [
        {
          error: {
            code: "",
            message: "",
          },
          result: modelInfoFactory.build(),
        },
      ],
    };
    expect(
      reducer(
        state,
        actions.updateModelInfo({
          modelInfo,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelData: {
        abc123: {
          ...model,
          info: modelInfo.results[0].result,
        },
      },
    });
  });

  it("updateModelsError", () => {
    const state = jujuStateFactory.build({
      modelData: {
        abc123: model,
      },
    });
    expect(
      reducer(
        state,
        actions.updateModelsError({
          modelsError: null,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsError: null,
    });
  });

  it("clearModelData", () => {
    const state = jujuStateFactory.build({
      modelData: {
        abc123: model,
      },
      models: {
        abc123: modelListInfoFactory.build(),
      },
      modelsLoaded: true,
    });
    expect(reducer(state, actions.clearModelData())).toStrictEqual(
      jujuStateFactory.build({ modelsLoaded: false }),
    );
  });

  it("clearModelData resets the user credentials", () => {
    const state = jujuStateFactory.build({
      userCredentials: userCredentialsStateFactory.build({
        credentials: { "cloud-aws": ["credential-1"] },
        loaded: true,
      }),
    });
    expect(
      reducer(state, actions.clearModelData()).userCredentials,
    ).toStrictEqual(userCredentialsStateFactory.build());
  });

  it("clearModelData resets the remove credential state", () => {
    const state = jujuStateFactory.build({
      removeCredential: {
        "cloudcred-aws_admin_default": {
          running: false,
          status: "initiated",
          outcome: { result: undefined },
        },
      },
    });
    expect(
      reducer(state, actions.clearModelData()).removeCredential,
    ).toStrictEqual({});
  });

  it("clearModelData resets the change model credential state", () => {
    const state = jujuStateFactory.build({
      changeModelCredential: {
        "cloudcred-aws_admin_default": {
          running: false,
          status: "pending",
          outcome: { result: {} },
        },
      },
    });
    expect(
      reducer(state, actions.clearModelData()).changeModelCredential,
    ).toStrictEqual({});
  });

  it("clearModelData resets the remove credential with models state", () => {
    const state = jujuStateFactory.build({
      removeCredentialWithModels: {
        "cloudcred-aws_admin_default": {
          running: false,
          outcome: { result: {} },
        },
      },
    });
    expect(
      reducer(state, actions.clearModelData()).removeCredentialWithModels,
    ).toStrictEqual({});
  });

  it("clearModelData resets the replace credential state", () => {
    const state = jujuStateFactory.build({
      replaceCredential: {
        "cloudcred-aws_admin_default": {
          running: false,
          outcome: { result: {} },
        },
      },
    });
    expect(
      reducer(state, actions.clearModelData()).replaceCredential,
    ).toStrictEqual({});
  });

  it("setDestroyModels", () => {
    const state = jujuStateFactory.build();
    const destroyModelParams = [
      {
        "model-tag": "model-abc123",
        "destroy-storage": true,
        modelUUID: "abc123",
        modelName: "abc",
      },
    ];
    expect(
      reducer(
        state,
        actions.setDestroyModels({
          models: destroyModelParams,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      destroyModel: {
        abc123: {
          modelName: "abc",
          totalCount: 1,
          errors: null,
          loaded: false,
          loading: false,
        },
      },
    });
  });

  it("updateDestroyModelsLoading", () => {
    const state = jujuStateFactory.build({
      destroyModel: {
        abc123: {
          errors: null,
          loaded: false,
          loading: false,
        },
      },
    });
    expect(
      reducer(
        state,
        actions.updateDestroyModelsLoading({
          modelUUIDs: ["abc123"],
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      destroyModel: {
        abc123: {
          errors: null,
          loaded: false,
          loading: true,
        },
      },
    });
  });

  it("updateModelsDestroyed", () => {
    const state = jujuStateFactory.build({
      destroyModel: {
        abc123: {
          errors: null,
          loaded: false,
          loading: true,
        },
      },
    });
    expect(
      reducer(
        state,
        actions.updateModelsDestroyed({
          modelUUIDs: ["abc123"],
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      destroyModel: {
        abc123: {
          errors: null,
          loaded: true,
          loading: false,
        },
      },
    });
  });

  it("clearDestroyedModels", () => {
    const state = jujuStateFactory.build({
      destroyModel: {
        abc123: {
          errors: null,
          loaded: false,
          loading: true,
        },
        xyz456: {
          errors: null,
          loaded: false,
          loading: true,
        },
      },
    });
    expect(
      reducer(
        state,
        actions.clearDestroyedModels({
          modelUUIDs: ["abc123"],
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      destroyModel: {
        xyz456: {
          errors: null,
          loaded: false,
          loading: true,
        },
      },
    });
  });

  it("selectModelsForDestruction", () => {
    const model1 = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
      modelName: "test-model-1",
    });
    const model2 = modelSelectionParamsFactory.build({
      modelUUID: "def456",
      modelName: "test-model-2",
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [],
    });
    expect(
      reducer(
        state,
        actions.selectModelsForDestruction({
          wsControllerURL: "wss://example.com",
          models: [model1, model2],
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [model1, model2],
    });
  });

  it("selectModelsForDestruction replaces previous selection", () => {
    const oldModel = modelSelectionParamsFactory.build({
      modelUUID: "old123",
      modelName: "old-model",
    });
    const newModel = modelSelectionParamsFactory.build({
      modelUUID: "new456",
      modelName: "new-model",
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [oldModel],
    });
    expect(
      reducer(
        state,
        actions.selectModelsForDestruction({
          wsControllerURL: "wss://example.com",
          models: [newModel],
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [newModel],
    });
  });

  it("clearSelectedModelsForDestruction", () => {
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: modelSelectionParamsFactory.buildList(2),
    });
    expect(
      reducer(state, actions.clearSelectedModelsForDestruction()),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [],
    });
  });

  it("toggleModelSkippedFromDestruction toggles skipped", () => {
    const modelSelection = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
      skipped: false,
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [modelSelection],
    });
    expect(
      reducer(
        state,
        actions.toggleModelSkippedFromDestruction({
          modelUUID: "abc123",
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [{ ...modelSelection, skipped: true }],
    });
  });

  it("toggleModelSkippedFromDestruction does nothing for unknown UUID", () => {
    const modelSelection = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [modelSelection],
    });
    expect(
      reducer(
        state,
        actions.toggleModelSkippedFromDestruction({
          modelUUID: "unknown",
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual(state);
  });

  it("toggleModelReviewedForDestruction toggles reviewed", () => {
    const modelSelection = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
      reviewed: false,
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [modelSelection],
    });
    expect(
      reducer(
        state,
        actions.toggleModelReviewedForDestruction({
          modelUUID: "abc123",
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [{ ...modelSelection, reviewed: true }],
    });
  });

  it("toggleModelsReviewedForDestruction toggles reviewed on matching models", () => {
    const modelSelectionA = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
      reviewed: false,
    });
    const modelSelectionB = modelSelectionParamsFactory.build({
      modelUUID: "def456",
      reviewed: false,
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [modelSelectionA, modelSelectionB],
    });
    expect(
      reducer(
        state,
        actions.toggleModelsReviewedForDestruction({
          modelUUIDs: ["abc123", "def456"],
          reviewed: true,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [
        { ...modelSelectionA, reviewed: true },
        { ...modelSelectionB, reviewed: true },
      ],
    });
  });

  it("toggleModelsReviewedForDestruction can unset reviewed", () => {
    const modelSelection = modelSelectionParamsFactory.build({
      modelUUID: "abc123",
      reviewed: true,
    });
    const state = jujuStateFactory.build({
      modelsSelectedForDestruction: [modelSelection],
    });
    expect(
      reducer(
        state,
        actions.toggleModelsReviewedForDestruction({
          modelUUIDs: ["abc123"],
          reviewed: false,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelsSelectedForDestruction: [{ ...modelSelection, reviewed: false }],
    });
  });

  it("setModelCanConfigure sets canConfigure on the matching model", () => {
    const state = jujuStateFactory.build({
      models: {
        abc123: modelListInfoFactory.build({ uuid: "abc123" }),
      },
    });
    expect(
      reducer(
        state,
        actions.setModelCanConfigure({
          modelUUID: "abc123",
          canConfigure: true,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      models: {
        abc123: modelListInfoFactory.build({
          uuid: "abc123",
          canConfigure: true,
        }),
      },
    });
  });

  it("setModelCanConfigure does nothing for unknown UUID", () => {
    const state = jujuStateFactory.build({
      models: {
        abc123: modelListInfoFactory.build({ uuid: "abc123" }),
      },
    });
    expect(
      reducer(
        state,
        actions.setModelCanConfigure({
          modelUUID: "unknown",
          canConfigure: true,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual(state);
  });

  it("destroyModelErrors", () => {
    const state = jujuStateFactory.build({
      destroyModel: {
        abc123: {
          errors: null,
          loaded: false,
          loading: true,
        },
      },
    });
    expect(
      reducer(
        state,
        actions.destroyModelErrors({ errors: [["abc123", "Uh oh!"]] }),
      ),
    ).toStrictEqual({
      ...state,
      destroyModel: {
        abc123: {
          errors: "Uh oh!",
          loaded: true,
          loading: false,
        },
      },
    });
  });

  it("fetchCrossModelQuery", () => {
    const state = jujuStateFactory.build({
      crossModelQuery: crossModelQueryStateFactory.build({ loading: false }),
    });
    expect(
      reducer(
        state,
        actions.fetchCrossModelQuery({
          wsControllerURL: "wss://example.com",
          query: ".",
        }),
      ),
    ).toStrictEqual({
      ...state,
      crossModelQuery: crossModelQueryStateFactory.build({ loading: true }),
    });
  });

  it("updateCrossModelQueryResults", () => {
    const state = jujuStateFactory.build({
      crossModelQuery: crossModelQueryStateFactory.build({
        results: null,
        errors: null,
        loaded: false,
        loading: true,
      }),
    });
    const results = { mockResultKey: ["mockResultValue"] };
    expect(
      reducer(state, actions.updateCrossModelQueryResults(results)),
    ).toStrictEqual({
      ...state,
      crossModelQuery: crossModelQueryStateFactory.build({
        results,
        errors: null,
        loaded: true,
        loading: false,
      }),
    });
  });

  it("updateCrossModelQueryErrors", () => {
    const state = jujuStateFactory.build({
      crossModelQuery: crossModelQueryStateFactory.build({
        results: null,
        errors: null,
        loaded: false,
        loading: true,
      }),
    });
    expect(
      reducer(state, actions.updateCrossModelQueryErrors("Uh oh!")),
    ).toStrictEqual({
      ...state,
      crossModelQuery: crossModelQueryStateFactory.build({
        results: null,
        errors: "Uh oh!",
        loaded: true,
        loading: false,
      }),
    });
  });

  it("clearCrossModelQuery", () => {
    const results = { mockResultKey: ["mockResultValue"] };
    const errors = { mockErrorKey: ["mockErrorValue"] };
    const state = jujuStateFactory.build({
      crossModelQuery: crossModelQueryStateFactory.build({
        results,
        errors,
        loaded: true,
        loading: true,
      }),
    });
    expect(reducer(state, actions.clearCrossModelQuery())).toStrictEqual({
      ...state,
      crossModelQuery: crossModelQueryStateFactory.build({
        results: null,
        errors: null,
        loaded: false,
        loading: false,
      }),
    });
  });

  it("fetchAuditEvents", () => {
    const state = jujuStateFactory.build({
      auditEvents: auditEventsStateFactory.build({ loading: false }),
    });
    expect(
      reducer(
        state,
        actions.fetchAuditEvents({
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      auditEvents: auditEventsStateFactory.build({ loading: true }),
    });
  });

  it("updateAuditEvents", () => {
    const state = jujuStateFactory.build({
      auditEvents: auditEventsStateFactory.build({
        items: null,
        loaded: false,
        loading: true,
      }),
    });
    const items = [auditEventFactory.build()];
    expect(reducer(state, actions.updateAuditEvents(items))).toStrictEqual({
      ...state,
      auditEvents: auditEventsStateFactory.build({
        items,
        loaded: true,
        loading: false,
      }),
    });
  });

  it("clearAuditEvents", () => {
    const state = jujuStateFactory.build({
      auditEvents: auditEventsStateFactory.build({
        items: [auditEventFactory.build()],
        loaded: true,
        loading: true,
      }),
    });
    expect(reducer(state, actions.clearAuditEvents())).toStrictEqual({
      ...state,
      auditEvents: auditEventsStateFactory.build({
        items: null,
        loaded: false,
        loading: false,
      }),
    });
  });

  it("updateAuditEventsLimit", () => {
    const state = jujuStateFactory.build({
      auditEvents: auditEventsStateFactory.build({
        limit: 50,
      }),
    });
    expect(reducer(state, actions.updateAuditEventsLimit(100))).toStrictEqual({
      ...state,
      auditEvents: auditEventsStateFactory.build({
        limit: 100,
      }),
    });
  });

  it("updateAuditEventsErrors", () => {
    const state = jujuStateFactory.build();
    expect(
      reducer(state, actions.updateAuditEventsErrors("Oops!")),
    ).toStrictEqual({
      ...state,
      auditEvents: auditEventsStateFactory.build({
        errors: "Oops!",
      }),
    });
  });

  it("clearControllerData", () => {
    const state = jujuStateFactory.build({
      controllers: {
        "wss://example.com": [controllerFactory.build()],
      },
    });
    expect(reducer(state, actions.clearControllerData())).toStrictEqual({
      ...state,
      controllers: {},
    });
  });

  it("updateControllerList", () => {
    const state = jujuStateFactory.build();
    const controllers = [controllerFactory.build()];
    expect(
      reducer(
        state,
        actions.updateControllerList({
          controllers,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      controllers: {
        "wss://example.com": controllers,
      },
    });
  });

  it("updateCharms", () => {
    const state = jujuStateFactory.build({
      charms: [
        charmInfoFactory.build({ url: "ch:mysql" }),
        charmInfoFactory.build({ url: "ch:ceph" }),
      ],
    });
    const charms = [
      charmInfoFactory.build({ url: "ch:postgres" }),
      charmInfoFactory.build({ url: "ch:ceph" }),
    ];
    expect(
      reducer(
        state,
        actions.updateCharms({
          charms,
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      charms: [
        charmInfoFactory.build({ url: "ch:mysql" }),
        charmInfoFactory.build({ url: "ch:ceph" }),
        charmInfoFactory.build({ url: "ch:postgres" }),
      ],
    });
  });

  it("updateModelFeatures", () => {
    const state = jujuStateFactory.build();
    expect(
      reducer(
        state,
        actions.updateModelFeatures({
          modelUUID: "abc123",
          features: {
            listSecrets: true,
          },
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual(
      jujuStateFactory.build({
        modelFeatures: modelFeaturesStateFactory.build({
          abc123: {
            listSecrets: true,
          },
        }),
      }),
    );
  });

  it("updateSelectedApplications", () => {
    const state = jujuStateFactory.build({
      selectedApplications: {
        mysql: applicationStatusFactory.build(),
      },
    });
    const selectedApplications = {
      ceph: applicationStatusFactory.build({ charm: "ch:ceph" }),
    };
    expect(
      reducer(
        state,
        actions.updateSelectedApplications({
          selectedApplications,
        }),
      ),
    ).toStrictEqual({
      ...state,
      selectedApplications,
    });
  });

  it("secretsLoading", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ loading: false }),
      }),
    });
    expect(
      reducer(
        state,
        actions.secretsLoading({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ loading: true }),
      }),
    });
  });

  it("secretsLoading handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    expect(
      reducer(
        state,
        actions.secretsLoading({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ loading: true }),
      }),
    });
  });

  it("setSecretsErrors", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items: null,
          errors: null,
          loaded: false,
          loading: true,
        }),
      }),
    });
    expect(
      reducer(
        state,
        actions.setSecretsErrors({
          errors: "Uh oh!",
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items: null,
          errors: "Uh oh!",
          loaded: true,
          loading: false,
        }),
      }),
    });
  });

  it("setSecretsErrors handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    expect(
      reducer(
        state,
        actions.setSecretsErrors({
          errors: "Uh oh!",
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items: null,
          errors: "Uh oh!",
          loaded: true,
          loading: false,
        }),
      }),
    });
  });

  it("updateSecrets", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items: null,
          errors: null,
          loaded: false,
          loading: true,
        }),
      }),
    });
    const items = [listSecretResultFactory.build()];
    expect(
      reducer(
        state,
        actions.updateSecrets({
          secrets: items,
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items,
          errors: null,
          loaded: true,
          loading: false,
        }),
      }),
    });
  });

  it("updateSecrets handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    const items = [listSecretResultFactory.build()];
    expect(
      reducer(
        state,
        actions.updateSecrets({
          secrets: items,
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items,
          errors: null,
          loaded: true,
          loading: false,
        }),
      }),
    });
  });

  it("clearSecrets", () => {
    const items = [listSecretResultFactory.build()];
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          items,
          errors: "Uh oh!",
          loaded: true,
          loading: true,
        }),
      }),
    });
    expect(
      reducer(
        state,
        actions.clearSecrets({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build(),
    });
  });

  it("secretsContentLoading", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({ loading: false }),
        }),
      }),
    });
    expect(
      reducer(
        state,
        actions.secretsContentLoading({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({ loading: true }),
        }),
      }),
    });
  });

  it("secretsContentLoading handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    expect(
      reducer(
        state,
        actions.secretsContentLoading({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({ loading: true }),
        }),
      }),
    });
  });

  it("secretsContentLoading handles no existing content state", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ content: undefined }),
      }),
    });
    expect(
      reducer(
        state,
        actions.secretsContentLoading({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({ loading: true }),
        }),
      }),
    });
  });

  it("setSecretsContentErrors", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content: { key: "val" },
            errors: null,
            loaded: false,
            loading: true,
          }),
        }),
      }),
    });
    expect(
      reducer(
        state,
        actions.setSecretsContentErrors({
          errors: "Uh oh!",
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content: null,
            errors: "Uh oh!",
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("setSecretsContentErrors handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    expect(
      reducer(
        state,
        actions.setSecretsContentErrors({
          errors: "Uh oh!",
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content: null,
            errors: "Uh oh!",
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("setSecretsContentErrors handles no existing content state", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ content: undefined }),
      }),
    });
    expect(
      reducer(
        state,
        actions.setSecretsContentErrors({
          errors: "Uh oh!",
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content: null,
            errors: "Uh oh!",
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("clearSecretsContent", () => {
    const content = { key: "val" };
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content,
            errors: "Uh oh!",
            loaded: true,
            loading: true,
          }),
        }),
      }),
    });
    expect(
      reducer(
        state,
        actions.clearSecretsContent({
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build(),
      }),
    });
  });

  it("updateSecretsContent", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content: { oldKey: "oldVal" },
            errors: null,
            loaded: false,
            loading: true,
          }),
        }),
      }),
    });
    const content = { newKey: "newVal" };
    expect(
      reducer(
        state,
        actions.updateSecretsContent({
          content,
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content,
            errors: null,
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("updateSecretsContent handles no existing model", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build(),
    });
    const content = { key: "val" };
    expect(
      reducer(
        state,
        actions.updateSecretsContent({
          content,
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content,
            errors: null,
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("updateSecretsContent handles no existing content state", () => {
    const state = jujuStateFactory.build({
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({ content: undefined }),
      }),
    });
    const content = { key: "val" };
    expect(
      reducer(
        state,
        actions.updateSecretsContent({
          content,
          modelUUID: "abc123",
          wsControllerURL: "wss://test.example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      secrets: secretsStateFactory.build({
        abc123: modelSecretsFactory.build({
          content: modelSecretsContentFactory.build({
            content,
            errors: null,
            loaded: true,
            loading: false,
          }),
        }),
      }),
    });
  });

  it("checkRelation", () => {
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({ allowed: [] }),
    });
    expect(
      reducer(
        state,
        actions.checkRelation({
          tuple,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
          }),
        ],
      }),
    });
  });

  it("checkRelation already exists", () => {
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loaded: true,
          }),
        ],
      }),
    });
    expect(
      reducer(
        state,
        actions.checkRelation({
          tuple,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
            loaded: false,
          }),
        ],
      }),
    });
  });

  it("addCheckRelation", () => {
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
          }),
        ],
      }),
    });
    expect(
      reducer(state, actions.addCheckRelation({ tuple, allowed: true })),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            allowed: true,
            tuple,
            loading: false,
            loaded: true,
          }),
        ],
      }),
    });
  });

  it("addCheckRelationErrors", () => {
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
          }),
        ],
      }),
    });
    expect(
      reducer(
        state,
        actions.addCheckRelationErrors({ tuple, errors: "Oops!" }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            allowed: null,
            errors: "Oops!",
            loading: false,
            loaded: false,
          }),
        ],
      }),
    });
  });

  it("removeCheckRelation", () => {
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
          }),
          rebacAllowedFactory.build({
            tuple: relationshipTupleFactory.build({
              object: "model-1234",
            }),
          }),
        ],
      }),
    });
    expect(
      reducer(state, actions.removeCheckRelation({ tuple })),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple: relationshipTupleFactory.build({
              object: "model-1234",
            }),
          }),
        ],
      }),
    });
  });

  it("checkRelations", () => {
    const requestId = "123456";
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build(),
    });
    expect(
      reducer(
        state,
        actions.checkRelations({
          requestId,
          tuples: [tuple],
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loading: true,
          }),
        ],
      }),
    });
  });

  it("checkRelations already exists", () => {
    const requestId = "123456";
    const tuple = relationshipTupleFactory.build();
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loaded: true,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loaded: true,
          }),
        ],
      }),
    });
    expect(
      reducer(
        state,
        actions.checkRelations({
          requestId,
          tuples: [tuple],
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple,
            loading: true,
            loaded: false,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loading: true,
            loaded: false,
          }),
        ],
      }),
    });
  });

  it("addCheckRelations", () => {
    const requestId = "123456";
    const tuples = [
      relationshipTupleFactory.build({ target_object: "model-1" }),
      relationshipTupleFactory.build({ target_object: "model-2" }),
    ];
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple: tuples[0],
            loading: true,
            allowed: false,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loading: true,
          }),
        ],
      }),
    });
    expect(
      reducer(
        state,
        actions.addCheckRelations({
          requestId,
          tuples,
          permissions: [{ allowed: false }, { allowed: true }],
        }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple: tuples[0],
            loaded: true,
            loading: false,
            allowed: false,
          }),
          rebacAllowedFactory.build({
            tuple: tuples[1],
            loaded: true,
            loading: false,
            allowed: true,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loading: false,
            loaded: true,
          }),
        ],
      }),
    });
  });

  it("addCheckRelationsErrors", () => {
    const requestId = "123456";
    const tuples = [relationshipTupleFactory.build()];
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple: tuples[0],
            loading: true,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            loading: true,
          }),
        ],
      }),
    });
    expect(
      reducer(
        state,
        actions.addCheckRelationsErrors({ requestId, tuples, errors: "Oops!" }),
      ),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        allowed: [
          rebacAllowedFactory.build({
            tuple: tuples[0],
            loading: false,
            loaded: false,
          }),
        ],
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
            errors: ["Oops!"],
            loading: false,
            loaded: false,
          }),
        ],
      }),
    });
  });

  it("removeCheckRelations", () => {
    const requestId = "123456";
    const state = jujuStateFactory.build({
      rebac: rebacState.build({
        relationships: [
          rebacRelationshipFactory.build({
            requestId,
          }),
        ],
      }),
    });
    expect(
      reducer(state, actions.removeCheckRelations({ requestId })),
    ).toStrictEqual({
      ...state,
      rebac: rebacState.build({
        relationships: [],
      }),
    });
  });

  it("addCommandHistory", () => {
    const state = jujuStateFactory.build({
      commandHistory: commandHistoryState.build({
        abc1234: [commandHistoryItem.build({ command: "help" })],
      }),
    });
    expect(
      reducer(
        state,
        actions.addCommandHistory({
          modelUUID: "abc1234",
          historyItem: commandHistoryItem.build({ command: "status" }),
        }),
      ),
    ).toStrictEqual({
      ...state,
      commandHistory: commandHistoryState.build({
        abc1234: [
          commandHistoryItem.build({ command: "help" }),
          commandHistoryItem.build({ command: "status" }),
        ],
      }),
    });
  });

  it("addModelUpgrade", () => {
    const state = jujuStateFactory.build({
      modelUpgrade: {},
    });
    expect(
      reducer(
        state,
        actions.addModelUpgrade({
          modelUUID: "abc123",
          currentVersion: "1.2.3",
          upgradeVersion: "3.2.1",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelUpgrade: {
        abc123: {
          currentVersion: "1.2.3",
          upgradeVersion: "3.2.1",
        },
      },
    });
  });

  it("removeModelUpgrade", () => {
    const state = jujuStateFactory.build({
      modelUpgrade: {
        abc123: modelUpgradeFactory.build(),
        def456: modelUpgradeFactory.build(),
      },
    });
    expect(
      reducer(
        state,
        actions.removeModelUpgrade({
          modelUUID: "abc123",
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelUpgrade: {
        def456: modelUpgradeFactory.build(),
      },
    });
  });

  it("addModel", () => {
    const state = jujuStateFactory.build({
      addModelState: {},
    });
    expect(
      reducer(
        state,
        actions.addModel({
          modelName: "abc",
          cloudTag: "cloud-aws",
          credential: "credential-aws",
          userTag: "user-123",
          wsControllerURL: "wss://example.com",
          disabledCommands: DisableType.NONE,
        }),
      ),
    ).toStrictEqual({
      ...state,
      modelListLoading: {
        "wss://example.com": true,
      },
      addModelState: {
        loaded: false,
        loading: true,
      },
    });
  });

  it("setAddModelResult", () => {
    const state = jujuStateFactory.build({
      addModelState: {
        loaded: false,
        loading: true,
      },
    });
    expect(
      reducer(
        state,
        actions.setAddModelResult({
          errors: "Adding model failed",
          success: false,
          wsControllerURL: "wss://example.com",
        }),
      ),
    ).toStrictEqual({
      ...state,
      addModelState: {
        errors: "Adding model failed",
        loaded: true,
        loading: false,
        success: false,
      },
    });
  });

  describe("updateSupportedJujuVersions", () => {
    describe("set fields", () => {
      let state: JujuState;

      beforeEach(() => {
        state = jujuStateFactory.build({
          supportedJujuVersions: {
            data: [],
            error: null,
            loading: false,
          },
        });
      });

      it("updates data", () => {
        const result = reducer(
          state,
          actions.updateSupportedJujuVersions({
            wsControllerURL: "wss://example.com",
            update: {
              data: [versionElemFactory.build()],
            },
          }),
        );
        expect(result.supportedJujuVersions).toStrictEqual({
          data: [versionElemFactory.build()],
          error: null,
          loading: false,
        });
      });

      it("updates loading", () => {
        const result = reducer(
          state,
          actions.updateSupportedJujuVersions({
            wsControllerURL: "wss://example.com",
            update: {
              loading: true,
            },
          }),
        );
        expect(result.supportedJujuVersions).toStrictEqual({
          data: [],
          error: null,
          loading: true,
        });
      });

      it("updates error", () => {
        const result = reducer(
          state,
          actions.updateSupportedJujuVersions({
            wsControllerURL: "wss://example.com",
            update: {
              error: {
                message: "Something",
                source: "Something",
              },
            },
          }),
        );
        expect(result.supportedJujuVersions).toStrictEqual({
          data: [],
          error: {
            message: "Something",
            source: "Something",
          },
          loading: false,
        });
      });
    });
  });

  describe("updateModelMigrationTargets", () => {
    describe("set fields", () => {
      let state: JujuState;

      beforeEach(() => {
        state = jujuStateFactory.build({
          modelMigrationTargets: {
            abc123: {
              data: [],
              error: null,
              loading: false,
            },
          },
        });
      });

      it("updates data", () => {
        const result = reducer(
          state,
          actions.updateModelMigrationTargets({
            modelUUID: "abc123",
            update: {
              data: ["wss://example.com"],
            },
          }),
        );
        expect(result.modelMigrationTargets).toStrictEqual({
          abc123: {
            data: ["wss://example.com"],
            error: null,
            loading: false,
          },
        });
      });

      it("updates loading", () => {
        const result = reducer(
          state,
          actions.updateModelMigrationTargets({
            modelUUID: "abc123",
            update: {
              loading: true,
            },
          }),
        );
        expect(result.modelMigrationTargets).toStrictEqual({
          abc123: {
            data: [],
            error: null,
            loading: true,
          },
        });
      });

      it("updates error", () => {
        const result = reducer(
          state,
          actions.updateModelMigrationTargets({
            modelUUID: "abc123",
            update: {
              error: {
                message: "Something",
                source: "Something",
              },
            },
          }),
        );
        expect(result.modelMigrationTargets).toStrictEqual({
          abc123: {
            data: [],
            error: {
              message: "Something",
              source: "Something",
            },
            loading: false,
          },
        });
      });
    });

    it("adds new model if not existing", () => {
      const state = jujuStateFactory.build();
      expect(state.modelMigrationTargets).toStrictEqual({});
      const result = reducer(
        state,
        actions.updateModelMigrationTargets({
          modelUUID: "abc123",
          update: {
            loading: true,
          },
        }),
      );
      expect(result.modelMigrationTargets).toStrictEqual({
        abc123: {
          data: null,
          loading: true,
          error: null,
        },
      });
    });
  });

  describe("updateUserCredentials", () => {
    let state: JujuState;

    beforeEach(() => {
      state = jujuStateFactory.build({
        userCredentials: userCredentialsStateFactory.build(),
      });
    });

    it("updates data", () => {
      const result = reducer(
        state,
        actions.updateUserCredentials({
          update: {
            data: { "cloud-aws": ["credential-1", "credential-2"] },
          },
        }),
      );
      expect(result.userCredentials).toStrictEqual({
        credentials: { "cloud-aws": ["credential-1", "credential-2"] },
        errors: null,
        loaded: true,
        loading: false,
      });
    });

    it("updates loading", () => {
      const result = reducer(
        state,
        actions.updateUserCredentials({ update: { loading: true } }),
      );
      expect(result.userCredentials).toStrictEqual({
        credentials: {},
        errors: null,
        loaded: false,
        loading: true,
      });
    });

    it("updates error", () => {
      const result = reducer(
        state,
        actions.updateUserCredentials({
          update: {
            error: {
              message: "Something went wrong",
              source: "Something went wrong",
            },
          },
        }),
      );
      expect(result.userCredentials).toStrictEqual({
        credentials: {},
        errors: {
          message: "Something went wrong",
          source: "Something went wrong",
        },
        loaded: false,
        loading: false,
      });
    });

    it("is loaded once data is received, even if there are no credentials", () => {
      const result = reducer(
        state,
        actions.updateUserCredentials({ update: { data: {} } }),
      );
      expect(result.userCredentials.loaded).toBe(true);
      expect(result.userCredentials.credentials).toStrictEqual({});
    });

    it("stays loaded when other updates are received", () => {
      state.userCredentials.loaded = true;
      const loading = reducer(
        state,
        actions.updateUserCredentials({ update: { loading: true } }),
      );
      expect(loading.userCredentials.loaded).toBe(true);
      const error = reducer(
        state,
        actions.updateUserCredentials({
          update: { error: { message: "Uh oh!", source: "Uh oh!" } },
        }),
      );
      expect(error.userCredentials.loaded).toBe(true);
    });

    it("adds credentials for new cloud if not existing", () => {
      const result = reducer(
        jujuStateFactory.build({
          userCredentials: userCredentialsStateFactory.build({
            credentials: { "cloud-aws": ["credential-1", "credential-2"] },
          }),
        }),
        actions.updateUserCredentials({
          update: {
            data: { "cloud-gce": ["credential-a", "credential-b"] },
          },
        }),
      );
      expect(result.userCredentials.credentials).toStrictEqual({
        "cloud-aws": ["credential-1", "credential-2"],
        "cloud-gce": ["credential-a", "credential-b"],
      });
    });
  });

  describe("updateCredentialContents", () => {
    let state: JujuState;

    beforeEach(() => {
      state = jujuStateFactory.build({
        credentialContents: credentialContentsStateFactory.build(),
      });
    });

    it("updates data", () => {
      const contents = { "cloudcred-aws_admin_default": { result: {} } };
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { data: contents } }),
      );
      expect(result.credentialContents).toStrictEqual({
        contents,
        errors: null,
        loading: false,
      });
    });

    it("replaces existing data", () => {
      state.credentialContents.contents = {
        "cloudcred-aws_admin_old": { result: {} },
      };
      const contents = { "cloudcred-aws_admin_new": { result: {} } };
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { data: contents } }),
      );
      expect(result.credentialContents.contents).toStrictEqual(contents);
    });

    it("clears the error when data is received", () => {
      state.credentialContents.errors = {
        message: "Something went wrong",
        source: "credential-contents",
      };
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { data: {} } }),
      );
      expect(result.credentialContents.errors).toBeNull();
    });

    it("does not update the data if it is null", () => {
      const contents = { "cloudcred-aws_admin_default": { result: {} } };
      state.credentialContents.contents = contents;
      state.credentialContents.errors = {
        message: "Something went wrong",
        source: "credential-contents",
      };
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { data: null } }),
      );
      expect(result.credentialContents.contents).toStrictEqual(contents);
      expect(result.credentialContents.errors).not.toBeNull();
    });

    it("updates loading", () => {
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { loading: true } }),
      );
      expect(result.credentialContents).toStrictEqual({
        contents: {},
        errors: null,
        loading: true,
      });
    });

    it("updates the error without changing the data", () => {
      const contents = { "cloudcred-aws_admin_default": { result: {} } };
      state.credentialContents.contents = contents;
      const result = reducer(
        state,
        actions.updateCredentialContents({
          update: {
            error: {
              message: "Something went wrong",
              source: "credential-contents",
            },
          },
        }),
      );
      expect(result.credentialContents).toStrictEqual({
        contents,
        errors: {
          message: "Something went wrong",
          source: "credential-contents",
        },
        loading: false,
      });
    });

    it("does not change loading if it is not provided", () => {
      state.credentialContents.loading = true;
      const result = reducer(
        state,
        actions.updateCredentialContents({ update: { data: {} } }),
      );
      expect(result.credentialContents.loading).toBe(true);
    });
  });

  describe("updateCloudInfo", () => {
    describe("set fields", () => {
      let state: JujuState;

      beforeEach(() => {
        state = jujuStateFactory.build({
          cloudInfo: {
            clouds: null,
            errors: null,
            loading: false,
          },
        });
      });

      it("updates data", () => {
        const result = reducer(
          state,
          actions.updateCloudInfo({
            update: {
              data: {
                "cloud-aws": { type: "ec2" },
                "cloud-gce": { type: "gce" },
              },
            },
          }),
        );
        expect(result.cloudInfo).toStrictEqual({
          clouds: {
            "cloud-aws": { type: "ec2" },
            "cloud-gce": { type: "gce" },
          },
          errors: null,
          loading: false,
        });
      });

      it("updates loading", () => {
        const result = reducer(
          state,
          actions.updateCloudInfo({
            update: {
              loading: true,
            },
          }),
        );
        expect(result.cloudInfo).toStrictEqual({
          clouds: null,
          errors: null,
          loading: true,
        });
      });

      it("updates error", () => {
        const result = reducer(
          state,
          actions.updateCloudInfo({
            update: {
              error: {
                message: "Something went wrong",
                source: "Something went wrong",
              },
            },
          }),
        );
        expect(result.cloudInfo).toStrictEqual({
          clouds: null,
          errors: {
            message: "Something went wrong",
            source: "Something went wrong",
          },
          loading: false,
        });
      });
    });
  });

  describe("removeCredentialWithModels", () => {
    const credentialTag = "cloudcred-aws_eggman@external_my-cred";
    const wsControllerURL = "wss://example.com/api";

    it("updates running", () => {
      const state = jujuStateFactory.build({
        removeCredentialWithModels: {
          [credentialTag]: { running: true, outcome: null },
        },
      });
      const result = reducer(
        state,
        actions.setRemoveCredentialWithModelsRunning({
          credentialTag,
          running: false,
          wsControllerURL,
        }),
      );
      expect(result.removeCredentialWithModels).toStrictEqual({
        [credentialTag]: { running: false, outcome: null },
      });
    });

    it("updates outcome", () => {
      const state = jujuStateFactory.build({
        removeCredentialWithModels: {
          [credentialTag]: { running: true, outcome: null },
        },
      });
      const result = reducer(
        state,
        actions.setRemoveCredentialWithModelsOutcome({
          credentialTag,
          outcome: { result: { abc123: "boom" } },
          wsControllerURL,
        }),
      );
      expect(result.removeCredentialWithModels).toStrictEqual({
        [credentialTag]: {
          running: true,
          outcome: { result: { abc123: "boom" } },
        },
      });
    });

    it("adds an entry for the credential when it starts running", () => {
      const state = jujuStateFactory.build();
      const result = reducer(
        state,
        actions.setRemoveCredentialWithModelsRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );
      expect(result.removeCredentialWithModels).toStrictEqual({
        [credentialTag]: { running: true, outcome: null },
      });
    });

    it("adds an entry for the credential when its outcome is set first", () => {
      const state = jujuStateFactory.build();
      const result = reducer(
        state,
        actions.setRemoveCredentialWithModelsOutcome({
          credentialTag,
          outcome: { result: {} },
          wsControllerURL,
        }),
      );
      expect(result.removeCredentialWithModels).toStrictEqual({
        [credentialTag]: { running: false, outcome: { result: {} } },
      });
    });

    it("clearRemoveCredentialWithModels only removes the matching entry", () => {
      const other = { running: false, outcome: { result: {} } };
      const state = jujuStateFactory.build({
        removeCredentialWithModels: {
          [credentialTag]: { running: false, outcome: { result: {} } },
          "cloudcred-aws_admin_other": other,
        },
      });
      expect(
        reducer(
          state,
          actions.clearRemoveCredentialWithModels({
            credentialTag,
            wsControllerURL,
          }),
        ).removeCredentialWithModels,
      ).toStrictEqual({ "cloudcred-aws_admin_other": other });
    });
  });

  describe("replaceCredential", () => {
    const credentialTag = "cloudcred-aws_eggman@external_my-cred";
    const wsControllerURL = "wss://example.com/api";

    it("updates running", () => {
      const state = jujuStateFactory.build({
        replaceCredential: {
          [credentialTag]: { running: true, outcome: null },
        },
      });
      const result = reducer(
        state,
        actions.setReplaceCredentialRunning({
          credentialTag,
          running: false,
          wsControllerURL,
        }),
      );
      expect(result.replaceCredential).toStrictEqual({
        [credentialTag]: { running: false, outcome: null },
      });
    });

    it("updates outcome", () => {
      const state = jujuStateFactory.build({
        replaceCredential: {
          [credentialTag]: { running: true, outcome: null },
        },
      });
      const result = reducer(
        state,
        actions.setReplaceCredentialOutcome({
          credentialTag,
          outcome: { result: { abc123: "boom" } },
          wsControllerURL,
        }),
      );
      expect(result.replaceCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          outcome: { result: { abc123: "boom" } },
        },
      });
    });

    it("adds an entry for the credential when it starts running", () => {
      const state = jujuStateFactory.build();
      const result = reducer(
        state,
        actions.setReplaceCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );
      expect(result.replaceCredential).toStrictEqual({
        [credentialTag]: { running: true, outcome: null },
      });
    });

    it("adds an entry for the credential when its outcome is set first", () => {
      const state = jujuStateFactory.build();
      const result = reducer(
        state,
        actions.setReplaceCredentialOutcome({
          credentialTag,
          outcome: { result: {} },
          wsControllerURL,
        }),
      );
      expect(result.replaceCredential).toStrictEqual({
        [credentialTag]: { running: false, outcome: { result: {} } },
      });
    });

    it("clearReplaceCredential only removes the matching entry", () => {
      const other = { running: false, outcome: { result: {} } };
      const state = jujuStateFactory.build({
        replaceCredential: {
          [credentialTag]: { running: false, outcome: { result: {} } },
          "cloudcred-aws_admin_other": other,
        },
      });
      expect(
        reducer(
          state,
          actions.clearReplaceCredential({
            credentialTag,
            wsControllerURL,
          }),
        ).replaceCredential,
      ).toStrictEqual({ "cloudcred-aws_admin_other": other });
    });
  });

  describe("removeCredential", () => {
    const credentialTag = "cloudcred-aws_eggman@external_my-cred";
    const wsControllerURL = "wss://example.com/api";

    describe("set fields", () => {
      let state: JujuState;

      beforeEach(() => {
        state = jujuStateFactory.build({
          removeCredential: {
            [credentialTag]: {
              running: true,
              status: null,
              outcome: null,
            },
          },
        });
      });

      it("updates running", () => {
        const result = reducer(
          state,
          actions.setRemoveCredentialRunning({
            credentialTag,
            running: false,
            wsControllerURL,
          }),
        );

        expect(result.removeCredential).toStrictEqual({
          [credentialTag]: {
            running: false,
            status: null,
            outcome: null,
          },
        });
      });

      it("updates status", () => {
        const result = reducer(
          state,
          actions.setRemoveCredentialStatus({
            credentialTag,
            status: "pending",
            wsControllerURL,
          }),
        );

        expect(result.removeCredential).toStrictEqual({
          [credentialTag]: {
            running: true,
            status: "pending",
            outcome: null,
          },
        });
      });

      it("updates outcome", () => {
        const result = reducer(
          state,
          actions.setRemoveCredentialOutcome({
            credentialTag,
            outcome: { result: undefined },
            wsControllerURL,
          }),
        );

        expect(result.removeCredential).toStrictEqual({
          [credentialTag]: {
            running: true,
            status: null,
            outcome: { result: undefined },
          },
        });
      });
    });

    it("adds new credential if not existing", () => {
      const state = jujuStateFactory.build();

      const result = reducer(
        state,
        actions.setRemoveCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );

      expect(result.removeCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          status: null,
          outcome: null,
        },
      });
    });

    it("clearRemoveCredential only removes the matching entry", () => {
      const other = {
        running: false,
        status: null,
        outcome: { result: undefined },
      };
      const state = jujuStateFactory.build({
        removeCredential: {
          [credentialTag]: {
            running: false,
            status: "initiated",
            outcome: { result: undefined },
          },
          "cloudcred-aws_admin_other": other,
        },
      });

      expect(
        reducer(
          state,
          actions.clearRemoveCredential({ credentialTag, wsControllerURL }),
        ).removeCredential,
      ).toStrictEqual({ "cloudcred-aws_admin_other": other });
    });

    it("clears a previous error outcome when a new run starts", () => {
      const state = jujuStateFactory.build({
        removeCredential: {
          [credentialTag]: {
            running: false,
            status: "pending",
            outcome: { error: { message: "Something", source: "Something" } },
          },
        },
      });

      const result = reducer(
        state,
        actions.setRemoveCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );

      expect(result.removeCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          status: null,
          outcome: null,
        },
      });
    });

    it("clears a previous result when a new run starts", () => {
      const state = jujuStateFactory.build({
        removeCredential: {
          [credentialTag]: {
            running: false,
            status: "pending",
            outcome: { result: undefined },
          },
        },
      });

      const result = reducer(
        state,
        actions.setRemoveCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );

      expect(result.removeCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          status: null,
          outcome: null,
        },
      });
    });

    it("keeps the outcome when the run ends", () => {
      const state = jujuStateFactory.build({
        removeCredential: {
          [credentialTag]: {
            running: true,
            status: "pending",
            outcome: { error: { message: "Something", source: "Something" } },
          },
        },
      });

      const result = reducer(
        state,
        actions.setRemoveCredentialRunning({
          credentialTag,
          running: false,
          wsControllerURL,
        }),
      );

      expect(result.removeCredential).toStrictEqual({
        [credentialTag]: {
          running: false,
          status: "pending",
          outcome: { error: { message: "Something", source: "Something" } },
        },
      });
    });
  });

  describe("changeModelCredential", () => {
    const credentialTag = "cloudcred-aws_eggman@external_old-cred";
    const wsControllerURL = "wss://example.com/api";

    describe("set fields", () => {
      let state: JujuState;

      beforeEach(() => {
        state = jujuStateFactory.build({
          changeModelCredential: {
            [credentialTag]: {
              running: true,
              status: null,
              outcome: null,
            },
          },
        });
      });

      it("updates running", () => {
        const result = reducer(
          state,
          actions.setChangeModelCredentialRunning({
            credentialTag,
            running: false,
            wsControllerURL,
          }),
        );

        expect(result.changeModelCredential).toStrictEqual({
          [credentialTag]: {
            running: false,
            status: null,
            outcome: null,
          },
        });
      });

      it("updates status", () => {
        const result = reducer(
          state,
          actions.setChangeModelCredentialStatus({
            credentialTag,
            status: "pending",
            wsControllerURL,
          }),
        );

        expect(result.changeModelCredential).toStrictEqual({
          [credentialTag]: {
            running: true,
            status: "pending",
            outcome: null,
          },
        });
      });

      it("updates outcome", () => {
        const result = reducer(
          state,
          actions.setChangeModelCredentialOutcome({
            credentialTag,
            outcome: { result: { abc123: "credential is not valid" } },
            wsControllerURL,
          }),
        );

        expect(result.changeModelCredential).toStrictEqual({
          [credentialTag]: {
            running: true,
            status: null,
            outcome: { result: { abc123: "credential is not valid" } },
          },
        });
      });
    });

    it("adds a new entry if it doesn't exist", () => {
      const state = jujuStateFactory.build();

      const result = reducer(
        state,
        actions.setChangeModelCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );

      expect(result.changeModelCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          status: null,
          outcome: null,
        },
      });
    });

    it("adds a new entry if it doesn't exist when setting the status", () => {
      const state = jujuStateFactory.build();

      const result = reducer(
        state,
        actions.setChangeModelCredentialStatus({
          credentialTag,
          status: "pending",
          wsControllerURL,
        }),
      );

      expect(result.changeModelCredential).toStrictEqual({
        [credentialTag]: {
          running: false,
          status: "pending",
          outcome: null,
        },
      });
    });

    it("adds a new entry if it doesn't exist when setting the outcome", () => {
      const state = jujuStateFactory.build();

      const result = reducer(
        state,
        actions.setChangeModelCredentialOutcome({
          credentialTag,
          outcome: { result: {} },
          wsControllerURL,
        }),
      );

      expect(result.changeModelCredential).toStrictEqual({
        [credentialTag]: {
          running: false,
          status: null,
          outcome: { result: {} },
        },
      });
    });

    it("clears a previous outcome when a new run starts", () => {
      const state = jujuStateFactory.build({
        changeModelCredential: {
          [credentialTag]: {
            running: false,
            status: "pending",
            outcome: { result: { abc123: "credential is not valid" } },
          },
        },
      });

      const result = reducer(
        state,
        actions.setChangeModelCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      );

      expect(result.changeModelCredential).toStrictEqual({
        [credentialTag]: {
          running: true,
          status: null,
          outcome: null,
        },
      });
    });

    it("keeps the outcome when the run ends", () => {
      const state = jujuStateFactory.build({
        changeModelCredential: {
          [credentialTag]: {
            running: true,
            status: "pending",
            outcome: { result: { abc123: "credential is not valid" } },
          },
        },
      });

      const result = reducer(
        state,
        actions.setChangeModelCredentialRunning({
          credentialTag,
          running: false,
          wsControllerURL,
        }),
      );

      expect(result.changeModelCredential).toStrictEqual({
        [credentialTag]: {
          running: false,
          status: "pending",
          outcome: { result: { abc123: "credential is not valid" } },
        },
      });
    });
  });

  describe("addCredentialState", () => {
    const wsControllerURL = "wss://example.com/api";
    const key = "aws_my-cred";
    const cloud = "aws";
    const name = "my-cred";
    const outcome = { result: undefined };
    const errorOutcome = {
      error: { message: "already exists", source: "already exists" },
    };

    it("setAddCredentialRunning starts a new entry", () => {
      const state = jujuStateFactory.build({ addCredentialState: {} });
      expect(
        reducer(
          state,
          actions.setAddCredentialRunning({
            wsControllerURL,
            cloud,
            name,
            running: true,
          }),
        ).addCredentialState,
      ).toStrictEqual({ [key]: { cloud, name, running: true, outcome: null } });
    });

    it("setAddCredentialRunning clears the previous outcome when it starts running", () => {
      const state = jujuStateFactory.build({
        addCredentialState: {
          [key]: { cloud, name, running: false, outcome },
        },
      });
      expect(
        reducer(
          state,
          actions.setAddCredentialRunning({
            wsControllerURL,
            cloud,
            name,
            running: true,
          }),
        ).addCredentialState,
      ).toStrictEqual({ [key]: { cloud, name, running: true, outcome: null } });
    });

    it("setAddCredentialRunning keeps the entry and outcome when it stops running", () => {
      const state = jujuStateFactory.build({
        addCredentialState: {
          [key]: { cloud, name, running: true, outcome },
        },
      });
      expect(
        reducer(
          state,
          actions.setAddCredentialRunning({
            wsControllerURL,
            cloud,
            name,
            running: false,
          }),
        ).addCredentialState,
      ).toStrictEqual({ [key]: { cloud, name, running: false, outcome } });
    });

    it("setAddCredentialRunning is a no-op when stopping and entry doesn't exist", () => {
      const state = jujuStateFactory.build({ addCredentialState: {} });
      expect(
        reducer(
          state,
          actions.setAddCredentialRunning({
            wsControllerURL,
            cloud,
            name,
            running: false,
          }),
        ).addCredentialState,
      ).toStrictEqual({});
    });

    it.each([
      ["success", outcome],
      ["error", errorOutcome],
    ])("setAddCredentialOutcome stores a %s outcome", (_label, expected) => {
      const state = jujuStateFactory.build({
        addCredentialState: {
          [key]: { cloud, name, running: true, outcome: null },
        },
      });
      expect(
        reducer(
          state,
          actions.setAddCredentialOutcome({
            wsControllerURL,
            cloud,
            name,
            outcome: expected,
          }),
        ).addCredentialState,
      ).toStrictEqual({
        [key]: { cloud, name, running: true, outcome: expected },
      });
    });

    it("setAddCredentialOutcome is a no-op when the entry doesn't exist", () => {
      const state = jujuStateFactory.build({ addCredentialState: {} });
      expect(
        reducer(
          state,
          actions.setAddCredentialOutcome({
            wsControllerURL,
            cloud,
            name,
            outcome,
          }),
        ).addCredentialState,
      ).toStrictEqual({});
    });

    it("clearAddCredential only removes the matching entry", () => {
      const other = { cloud, name: "other", running: false, outcome };
      const state = jujuStateFactory.build({
        addCredentialState: {
          [key]: { cloud, name, running: false, outcome },
          [`${cloud}_other`]: other,
        },
      });
      expect(
        reducer(
          state,
          actions.clearAddCredential({ wsControllerURL, cloud, name }),
        ).addCredentialState,
      ).toStrictEqual({ [`${cloud}_other`]: other });
    });
  });
});

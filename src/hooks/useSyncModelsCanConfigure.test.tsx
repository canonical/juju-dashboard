import { act } from "@testing-library/react";

import { JIMMRelation } from "juju/jimm/JIMMV4";
import { actions as jujuActions } from "store/juju";
import type { RootState } from "store/store";
import { rootStateFactory } from "testing/factories";
import {
  authUserInfoFactory,
  configFactory,
  generalStateFactory,
} from "testing/factories/general";
import {
  modelInfoFactory,
  modelUserInfoFactory,
} from "testing/factories/juju/ModelManagerV10";
import {
  jujuStateFactory,
  modelDataFactory,
  modelListInfoFactory,
} from "testing/factories/juju/juju";
import { createStore, renderWrappedHook } from "testing/utils";

import useSyncModelsCanConfigure from "./useSyncModelsCanConfigure";

const WS_CONTROLLER_URL = "wss://example.com/api";
const tuples = ["abc123", "def456"].map((modelUUID) => ({
  object: "user-eggman@external",
  relation: JIMMRelation.WRITER,
  target_object: `model-${modelUUID}`,
}));

describe("useSyncModelsCanConfigure", () => {
  let state: RootState;

  beforeEach(() => {
    state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: WS_CONTROLLER_URL,
        }),
        controllerConnections: {
          [WS_CONTROLLER_URL]: { user: authUserInfoFactory.build() },
        },
      }),
      juju: jujuStateFactory.build({
        models: {
          abc123: modelListInfoFactory.build({
            uuid: "abc123",
            wsControllerURL: WS_CONTROLLER_URL,
          }),
          def456: modelListInfoFactory.build({
            uuid: "def456",
            wsControllerURL: WS_CONTROLLER_URL,
          }),
        },
      }),
    });
  });

  it("stores whether each model can be configured once the JIMM check has loaded", () => {
    const store = createStore(state);
    renderWrappedHook(
      () => {
        useSyncModelsCanConfigure(["abc123", "def456"]);
      },
      { store },
    );
    act(() => {
      store.dispatch(
        jujuActions.addCheckRelations({
          requestId: "request",
          tuples,
          permissions: [{ allowed: true }, { allowed: false }],
        }),
      );
    });
    expect(store.getState().juju.models.abc123.canConfigure).toBe(true);
    expect(store.getState().juju.models.def456.canConfigure).toBe(false);
  });

  it("doesn't store anything while the JIMM check is pending", () => {
    const store = createStore(state);
    renderWrappedHook(
      () => {
        useSyncModelsCanConfigure(["abc123", "def456"]);
      },
      { store },
    );
    act(() => {
      store.dispatch(
        jujuActions.checkRelations({
          requestId: "request",
          tuples,
          wsControllerURL: WS_CONTROLLER_URL,
        }),
      );
    });
    expect(store.getState().juju.models.abc123.canConfigure).toBeUndefined();
    expect(store.getState().juju.models.def456.canConfigure).toBeUndefined();
  });

  it("doesn't store anything when the JIMM check fails", () => {
    const store = createStore(state);
    renderWrappedHook(
      () => {
        useSyncModelsCanConfigure(["abc123", "def456"]);
      },
      { store },
    );
    act(() => {
      store.dispatch(
        jujuActions.addCheckRelationsErrors({
          requestId: "request",
          tuples,
          errors: "Failed",
        }),
      );
    });
    expect(store.getState().juju.models.abc123.canConfigure).toBeUndefined();
    expect(store.getState().juju.models.def456.canConfigure).toBeUndefined();
  });

  it("doesn't store a model whose own JIMM check returned an error", () => {
    const store = createStore(state);
    renderWrappedHook(
      () => {
        useSyncModelsCanConfigure(["abc123", "def456"]);
      },
      { store },
    );
    act(() => {
      store.dispatch(
        jujuActions.addCheckRelations({
          requestId: "request",
          tuples,
          permissions: [{ allowed: true }, { error: "Failed" }],
        }),
      );
    });
    expect(store.getState().juju.models.abc123.canConfigure).toBe(true);
    expect(store.getState().juju.models.def456.canConfigure).toBeUndefined();
  });

  it("stores whether a Juju model can be configured only once its info has loaded", () => {
    if (state.general.config) {
      state.general.config.isJuju = true;
    }
    state.juju.modelData = {
      abc123: modelDataFactory.build({
        uuid: "abc123",
        info: modelInfoFactory.build({
          users: [
            modelUserInfoFactory.build({
              user: "eggman@external",
              access: "admin",
            }),
          ],
        }),
      }),
      def456: modelDataFactory.build({ uuid: "def456", info: undefined }),
    };
    const store = createStore(state);
    renderWrappedHook(
      () => {
        useSyncModelsCanConfigure(["abc123", "def456"]);
      },
      { store },
    );
    expect(store.getState().juju.models.abc123.canConfigure).toBe(true);
    expect(store.getState().juju.models.def456.canConfigure).toBeUndefined();
  });
});

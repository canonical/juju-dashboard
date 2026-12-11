import type { Mock, MockInstance } from "vitest";

import { createToast } from "store/app/actions";
import { actions as jujuActions } from "store/juju";
import type { ModelDestructionParams } from "store/juju/types";
import type { ManagedConnection } from "store/middleware/connection/connection-manager";
import * as connectionUtil from "store/middleware/connection/util";
import modelList from "store/middleware/source/model-list";
import { modelDestructionParamsFactory } from "testing/factories/juju/juju";
import { logger } from "utils/logger";

import type { Payload } from "./destroy-models";
import {
  default as destroyModelsProcess,
  handleDestroyFailure,
  Label,
  processActions,
  runDestroyModels,
} from "./destroy-models";

const wsControllerURL = "wss://example.com/api";

describe("runDestroyModels", () => {
  let abc123: ModelDestructionParams;
  let def456: ModelDestructionParams;
  let connection: ManagedConnection;
  let destroyModelsMock: Mock;
  let modelInfoMock: Mock;

  beforeEach(() => {
    abc123 = modelDestructionParamsFactory.build({
      "model-tag": "model-abc123",
      modelUUID: "abc123",
      modelName: "model-abc123",
    });
    def456 = modelDestructionParamsFactory.build({
      "model-tag": "model-def456",
      modelUUID: "def456",
      modelName: "model-def456",
    });
    destroyModelsMock = vi.fn().mockResolvedValue({ results: [{}] });
    // By default every requested model has been destroyed.
    modelInfoMock = vi
      .fn()
      .mockImplementation(async ({ entities }: { entities: unknown[] }) => ({
        results: entities.map(() => ({ result: undefined })),
      }));
    connection = {
      facades: {
        modelManager: {
          destroyModels: destroyModelsMock,
          modelInfo: modelInfoMock,
        },
      },
    } as unknown as ManagedConnection;
  });

  it("throws an error when the model manager facade is missing", async ({
    expect,
  }) => {
    expect.assertions(2);
    connection.facades = {};
    const progress = runDestroyModels([abc123], connection, false, 1);

    await expect(progress.next()).rejects.toThrowError(
      Label.NO_MODEL_MANAGER_FACADE_ERROR,
    );
    expect(destroyModelsMock).not.toHaveBeenCalled();
  });

  it("destroys a single model and reports it destroyed", async ({ expect }) => {
    expect.assertions(4);
    const progress = runDestroyModels([abc123], connection, false, 1);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "loading", modelUUIDs: ["abc123"] },
    });
    expect(destroyModelsMock).toHaveBeenCalledExactlyOnceWith({
      models: [abc123],
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "destroyed", modelUUIDs: ["abc123"] },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: [],
    });
  });

  it("polls until the model is gone", async ({ expect }) => {
    expect.assertions(3);
    modelInfoMock
      .mockResolvedValueOnce({ results: [{ result: { life: "dying" } }] })
      .mockResolvedValueOnce({ results: [{ result: undefined }] });
    const progress = runDestroyModels([abc123], connection, false, 1);

    await progress.next(); // Loading
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "destroyed", modelUUIDs: ["abc123"] },
    });
    expect(modelInfoMock).toHaveBeenCalledTimes(2);
    expect(modelInfoMock).toHaveBeenCalledWith({
      entities: [{ tag: "model-abc123" }],
    });
  });

  it("keeps polling if there is no result for a model", async ({ expect }) => {
    expect.assertions(2);
    modelInfoMock
      .mockResolvedValueOnce({ results: [] })
      .mockResolvedValueOnce({ results: [{ result: undefined }] });
    const progress = runDestroyModels([abc123], connection, false, 1);

    await progress.next(); // Loading
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "destroyed", modelUUIDs: ["abc123"] },
    });
    expect(modelInfoMock).toHaveBeenCalledTimes(2);
  });

  it("reports a model that fails to destroy and stops", async ({ expect }) => {
    expect.assertions(3);
    destroyModelsMock.mockResolvedValue({
      results: [{ error: { message: "nope" } }],
    });
    const progress = runDestroyModels([abc123], connection, false, 1);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "errors", errors: [["abc123", "nope"]] },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: [],
    });
    expect(modelInfoMock).not.toHaveBeenCalled();
  });

  it("continues with the successful models after a partial failure", async ({
    expect,
  }) => {
    expect.assertions(5);
    destroyModelsMock.mockResolvedValue({
      results: [{ error: { message: "nope" } }, {}],
    });
    const progress = runDestroyModels([abc123, def456], connection, false, 1);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { type: "errors", errors: [["abc123", "nope"]] },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: {
        type: "toast",
        message: "Destroying 1 model...",
        severity: "information",
      },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: {
        type: "toast",
        message: "1 model destroyed",
        severity: "positive",
      },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: ["def456"],
    });
    expect(modelInfoMock).toHaveBeenCalledExactlyOnceWith({
      entities: [{ tag: "model-def456" }],
    });
  });

  it("only tracks models that were destroyed from the CLI", async ({
    expect,
  }) => {
    expect.assertions(3);
    const progress = runDestroyModels([abc123, def456], connection, true, 1);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: expect.objectContaining({ message: "Destroying 2 models..." }),
    });
    await progress.next(); // "N models destroyed" toast
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: ["abc123", "def456"],
    });
    expect(destroyModelsMock).not.toHaveBeenCalled();
  });

  it("throws an error when the destroy request rejects", async ({ expect }) => {
    expect.assertions(1);
    destroyModelsMock.mockRejectedValue(new Error("boom"));
    const progress = runDestroyModels([abc123], connection, false, 1);

    await expect(progress.next()).rejects.toThrowError("boom");
  });

  it("throws an error when checking the models rejects", async ({ expect }) => {
    expect.assertions(2);
    modelInfoMock.mockRejectedValue(new Error("boom"));
    const progress = runDestroyModels([abc123], connection, false, 1);

    await progress.next(); // Loading
    await expect(progress.next()).rejects.toThrowError("boom");
    expect(modelInfoMock).toHaveBeenCalledTimes(1);
  });
});

describe("handleDestroyFailure", () => {
  let abc123: ModelDestructionParams;
  let def456: ModelDestructionParams;

  beforeEach(() => {
    abc123 = modelDestructionParamsFactory.build({
      "model-tag": "model-abc123",
      modelUUID: "abc123",
      modelName: "model-abc123",
    });
    def456 = modelDestructionParamsFactory.build({
      "model-tag": "model-def456",
      modelUUID: "def456",
      modelName: "model-def456",
    });
    vi.spyOn(logger, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs and reports the error for a single model, leaving it to the toaster", ({
    expect,
  }) => {
    expect.assertions(3);
    const error = new Error("boom");
    const progress = handleDestroyFailure(error, [abc123]);

    expect(progress.next()).toEqual({
      done: false,
      value: { type: "errors", errors: [["abc123", Label.ERROR_DESTROY]] },
    });
    expect(progress.next()).toEqual({
      done: true,
      value: [],
    });
    expect(logger.error).toHaveBeenCalledExactlyOnceWith(
      "Could not destroy model",
      error,
    );
  });

  it("shows a single toast and clears all the models for a bulk destruction", ({
    expect,
  }) => {
    expect.assertions(2);
    const progress = handleDestroyFailure(new Error("boom"), [abc123, def456]);

    expect(progress.next()).toEqual({
      done: false,
      value: {
        type: "toast",
        message: `${Label.ERROR_DESTROY}. Failed to destroy 2 models.`,
        severity: "negative",
      },
    });
    expect(progress.next()).toEqual({
      done: true,
      value: ["abc123", "def456"],
    });
  });

  it("only clears the models when the destruction was started from the CLI", ({
    expect,
  }) => {
    expect.assertions(1);
    const progress = handleDestroyFailure(new Error("boom"), [abc123], true);

    expect(progress.next()).toEqual({
      done: true,
      value: ["abc123"],
    });
  });
});

describe("process", () => {
  let payload: Payload;
  let dispatch: MockInstance;
  let meta: Record<string, unknown>;
  let destroyModelsMock: Mock;
  let modelInfoMock: Mock;

  beforeEach(() => {
    const abc123 = modelDestructionParamsFactory.build({
      "model-tag": "model-abc123",
      modelUUID: "abc123",
      modelName: "model-abc123",
    });
    const def456 = modelDestructionParamsFactory.build({
      "model-tag": "model-def456",
      modelUUID: "def456",
      modelName: "model-def456",
    });
    payload = { wsControllerURL, models: [abc123, def456] };
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(true);
    vi.spyOn(logger, "error").mockImplementation(() => undefined);
    dispatch = vi.fn();
    destroyModelsMock = vi.fn().mockResolvedValue({ results: [{}, {}] });
    modelInfoMock = vi
      .fn()
      .mockImplementation(async ({ entities }: { entities: unknown[] }) => ({
        results: entities.map(() => ({ result: undefined })),
      }));
    meta = {
      connections: {
        wsControllerURL: {
          facades: {
            modelManager: {
              destroyModels: destroyModelsMock,
              modelInfo: modelInfoMock,
            },
          },
        },
      },
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stores the outcome", async ({ expect }) => {
    await destroyModelsProcess.start({ ...payload, meta }, dispatch as never);
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({ ...payload, cliTriggered: undefined }),
      createToast({
        message: "Destroying 2 models...",
        severity: "information",
      }),
      createToast({ message: "2 models destroyed", severity: "positive" }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("clears the models when the connection is missing", async ({ expect }) => {
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(false);
    await destroyModelsProcess.start(
      { ...payload, meta: {} },
      dispatch as never,
    );
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({ ...payload, cliTriggered: undefined }),
      createToast({
        message: `${Label.ERROR_DESTROY}. Failed to destroy 2 models.`,
        severity: "negative",
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("clears the models if the destroy request fails", async ({ expect }) => {
    destroyModelsMock.mockRejectedValue(new Error("boom"));
    await destroyModelsProcess.start({ ...payload, meta }, dispatch as never);
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({ ...payload, cliTriggered: undefined }),
      createToast({
        message: `${Label.ERROR_DESTROY}. Failed to destroy 2 models.`,
        severity: "negative",
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("reports the error for a single model that fails", async ({ expect }) => {
    destroyModelsMock.mockRejectedValue(new Error("boom"));
    const models = payload.models.slice(0, 1);
    await destroyModelsProcess.start(
      { ...payload, models, meta },
      dispatch as never,
    );
    // The toaster displays this error and then clears the model.
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({
        ...payload,
        models,
        cliTriggered: undefined,
      }),
      jujuActions.destroyModelErrors({
        errors: [["abc123", Label.ERROR_DESTROY]],
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: [],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("clears the models if checking them fails", async ({ expect }) => {
    modelInfoMock.mockRejectedValue(new Error("boom"));
    await destroyModelsProcess.start({ ...payload, meta }, dispatch as never);
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({ ...payload, cliTriggered: undefined }),
      createToast({
        message: "Destroying 2 models...",
        severity: "information",
      }),
      createToast({
        message: `${Label.ERROR_DESTROY}. Failed to destroy 2 models.`,
        severity: "negative",
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("clears the models without an error if tracking the CLI fails", async ({
    expect,
  }) => {
    modelInfoMock.mockRejectedValue(new Error("boom"));
    const models = payload.models.slice(0, 1);
    await destroyModelsProcess.start(
      { ...payload, models, cliTriggered: true, meta },
      dispatch as never,
    );
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setDestroyModels({ ...payload, models, cliTriggered: true }),
      jujuActions.updateDestroyModelsLoading({
        modelUUIDs: ["abc123"],
        wsControllerURL,
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123"],
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });
});

describe("action", () => {
  it("contains meta properties", ({ expect }) => {
    const action = destroyModelsProcess.actions.run({
      wsControllerURL,
      models: [modelDestructionParamsFactory.build()],
    });

    expect(action).toEqual(
      expect.objectContaining({
        meta: {
          withConnection: true,
          connectionList: ["wsControllerURL"],
        },
      }),
    );
  });
});

describe("process actions", () => {
  let payload: Payload;

  beforeEach(() => {
    payload = {
      wsControllerURL,
      models: [
        modelDestructionParamsFactory.build({
          "model-tag": "model-abc123",
          modelUUID: "abc123",
          modelName: "model-abc123",
        }),
      ],
    };
  });

  it("stores errors", ({ expect }) => {
    expect(
      processActions.setStatus(payload, {
        type: "errors",
        errors: [["abc123", "nope"]],
      }),
    ).toEqual(jujuActions.destroyModelErrors({ errors: [["abc123", "nope"]] }));
  });

  it("stores the loading models", ({ expect }) => {
    expect(
      processActions.setStatus(payload, {
        type: "loading",
        modelUUIDs: ["abc123"],
      }),
    ).toEqual(
      jujuActions.updateDestroyModelsLoading({
        modelUUIDs: ["abc123"],
        wsControllerURL,
      }),
    );
  });

  it("stores the destroyed models", ({ expect }) => {
    expect(
      processActions.setStatus(payload, {
        type: "destroyed",
        modelUUIDs: ["abc123"],
      }),
    ).toEqual(
      jujuActions.updateModelsDestroyed({
        modelUUIDs: ["abc123"],
        wsControllerURL,
      }),
    );
  });

  it("creates a toast", ({ expect }) => {
    expect(
      processActions.setStatus(payload, {
        type: "toast",
        message: "Destroying 2 models...",
        severity: "information",
      }),
    ).toEqual(
      createToast({
        message: "Destroying 2 models...",
        severity: "information",
      }),
    );
  });

  it("seeds the destruction state when it starts running", ({ expect }) => {
    expect(processActions.setRunning(payload, true)).toEqual(
      jujuActions.setDestroyModels(payload),
    );
  });

  it("doesn't include the connections when seeding the destruction state", ({
    expect,
  }) => {
    const action = processActions.setRunning(
      { ...payload, meta: { connections: {} } } as Payload,
      true,
    );
    expect(action).toEqual(jujuActions.setDestroyModels(payload));
    expect(action.payload).not.toHaveProperty("meta");
  });

  it("invalidates the model list when it stops running", ({ expect }) => {
    expect(processActions.setRunning(payload, false)).toEqual(
      modelList.actions.invalidate({ wsControllerURL }),
    );
  });

  it("clears the destroyed models if the outcome is successful", ({
    expect,
  }) => {
    expect(processActions.setOutcome(payload, { result: ["abc123"] })).toEqual(
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123"],
        wsControllerURL,
      }),
    );
  });

  it("creates a toast if the outcome is an error", ({ expect }) => {
    const error = vi.spyOn(logger, "error").mockImplementation(() => undefined);
    expect(
      processActions.setOutcome(payload, {
        error: { message: "Uh oh", source: "none" },
      }),
    ).toEqual(
      createToast({ message: Label.ERROR_DESTROY, severity: "negative" }),
    );
    expect(error).toHaveBeenCalledExactlyOnceWith("Could not destroy models", {
      message: "Uh oh",
      source: "none",
    });
  });
});

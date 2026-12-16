import type { Mock, MockInstance } from "vitest";

import { createToast } from "store/app/actions";
import { actions as jujuActions } from "store/juju";
import * as connectionUtil from "store/middleware/connection/util";
import modelList from "store/middleware/source/model-list";
import userCredentials from "store/middleware/source/user-credentials";
import { modelDestructionParamsFactory } from "testing/factories/juju/juju";
import { logger } from "utils/logger";

import { Label as DestroyLabel } from "../model-destroy/destroy-models";

import type { Payload } from "./remove-credential-with-models";
import {
  default as removeCredentialWithModelsProcess,
  Label,
} from "./remove-credential-with-models";

const wsControllerURL = "wss://example.com/api";
const credentialTag = "cloudcred-aws_admin_default";

describe("process", () => {
  let payload: Payload;
  let dispatch: MockInstance;
  let meta: Record<string, unknown>;
  let destroyModelsMock: Mock;
  let modelInfoMock: Mock;
  let revokeMock: Mock;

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
    payload = {
      wsControllerURL,
      credentialTag,
      credentialName: "default",
      cloudTags: ["cloud-aws"],
      models: [abc123, def456],
    };
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(true);
    vi.spyOn(logger, "error").mockImplementation(() => undefined);
    dispatch = vi.fn();
    destroyModelsMock = vi.fn().mockResolvedValue({ results: [{}, {}] });
    // By default every requested model has been destroyed.
    modelInfoMock = vi
      .fn()
      .mockImplementation(async ({ entities }: { entities: unknown[] }) => ({
        results: entities.map(() => ({ result: undefined })),
      }));
    revokeMock = vi.fn().mockResolvedValue({ results: [{}] });
    meta = {
      connections: {
        wsControllerURL: {
          facades: {
            cloud: { revokeCredentialsCheckModels: revokeMock },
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

  it("destroys the models and then removes the credential", async ({
    expect,
  }) => {
    await removeCredentialWithModelsProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setRemoveCredentialWithModelsRunning({
        credentialTag,
        running: true,
        wsControllerURL,
      }),
      jujuActions.setDestroyModels({
        models: payload.models,
        wsControllerURL,
      }),
      createToast({
        message: "Destroying 2 models...",
        severity: "information",
      }),
      createToast({ message: "2 models destroyed", severity: "positive" }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      createToast({
        message: "Credential default removed",
        severity: "positive",
      }),
      userCredentials.actions.invalidate({
        wsControllerURL,
        cloudTags: ["cloud-aws"],
      }),
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: { result: {} },
        wsControllerURL,
      }),
      jujuActions.setRemoveCredentialWithModelsRunning({
        credentialTag,
        running: false,
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
    expect(revokeMock).toHaveBeenCalledExactlyOnceWith({
      credentials: [{ tag: credentialTag, force: false }],
    });
  });

  it("doesn't remove the credential when a model fails to destroy", async ({
    expect,
  }) => {
    destroyModelsMock.mockResolvedValue({
      results: [{ error: { message: "nope" } }, {}],
    });
    await removeCredentialWithModelsProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(revokeMock).not.toHaveBeenCalled();
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: { result: { abc123: "nope" } },
        wsControllerURL,
      }),
    );
  });

  it("clears the models and doesn't remove the credential when destroying them throws", async ({
    expect,
  }) => {
    destroyModelsMock.mockRejectedValue(new Error("boom"));
    await removeCredentialWithModelsProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(revokeMock).not.toHaveBeenCalled();
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setRemoveCredentialWithModelsRunning({
        credentialTag,
        running: true,
        wsControllerURL,
      }),
      jujuActions.setDestroyModels({
        models: payload.models,
        wsControllerURL,
      }),
      createToast({
        message: `${DestroyLabel.ERROR_DESTROY}. Failed to destroy 2 models.`,
        severity: "negative",
      }),
      jujuActions.clearDestroyedModels({
        modelUUIDs: ["abc123", "def456"],
        wsControllerURL,
      }),
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: { error: { message: "boom", source: new Error("boom") } },
        wsControllerURL,
      }),
      jujuActions.setRemoveCredentialWithModelsRunning({
        credentialTag,
        running: false,
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
  });

  it("stores the error when removing the credential fails", async ({
    expect,
  }) => {
    revokeMock.mockResolvedValue({
      results: [{ error: { message: "still in use" } }],
    });
    await removeCredentialWithModelsProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: {
          error: { message: "still in use", source: new Error("still in use") },
        },
        wsControllerURL,
      }),
    );
  });

  it("only removes the credential when there are no models left to destroy", async ({
    expect,
  }) => {
    await removeCredentialWithModelsProcess.start(
      { ...payload, models: [], meta },
      dispatch as never,
    );
    expect(destroyModelsMock).not.toHaveBeenCalled();
    expect(revokeMock).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: { result: {} },
        wsControllerURL,
      }),
    );
  });

  it("stores an error when the connection is missing", async ({ expect }) => {
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(false);
    await removeCredentialWithModelsProcess.start(
      { ...payload, meta: {} },
      dispatch as never,
    );
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setRemoveCredentialWithModelsOutcome({
        credentialTag,
        outcome: {
          error: {
            message: Label.MISSING_CONNECTION_ERROR,
            source: new Error(Label.MISSING_CONNECTION_ERROR),
          },
        },
        wsControllerURL,
      }),
    );
  });
});

describe("action", () => {
  it("contains meta properties", ({ expect }) => {
    const action = removeCredentialWithModelsProcess.actions.run({
      wsControllerURL,
      credentialTag,
      credentialName: "default",
      cloudTags: [],
      models: [],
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

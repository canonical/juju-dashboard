import type { Mock, MockInstance } from "vitest";

import { createToast } from "store/app/actions";
import { actions as jujuActions } from "store/juju";
import * as connectionUtil from "store/middleware/connection/util";
import modelList from "store/middleware/source/model-list";
import userCredentials from "store/middleware/source/user-credentials";
import { modelInfoFactory } from "testing/factories/juju/ModelManagerV11";
import { logger } from "utils/logger";

import type { Payload } from "./replace-credential";
import {
  default as replaceCredentialProcess,
  Label,
} from "./replace-credential";

const wsControllerURL = "wss://example.com/api";
const credentialTag = "cloudcred-aws_admin_default";
const newCredentialTag = "cloudcred-aws_admin_other";

describe("process", () => {
  let payload: Payload;
  let dispatch: MockInstance;
  let meta: Record<string, unknown>;
  let changeModelCredentialMock: Mock;
  let revokeMock: Mock;
  let modelInfoMock: Mock;

  beforeEach(() => {
    payload = {
      wsControllerURL,
      credentialTag,
      credentialName: "default",
      cloudTags: ["cloud-aws"],
      models: [
        { modelUUID: "abc123", newCredentialTag },
        { modelUUID: "def456", newCredentialTag },
      ],
    };
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(true);
    dispatch = vi.fn();
    changeModelCredentialMock = vi
      .fn()
      .mockResolvedValue({ results: [{}, {}] });
    revokeMock = vi.fn().mockResolvedValue({ results: [{}] });
    // Each model's info is requested on its own.
    modelInfoMock = vi
      .fn()
      .mockImplementation(
        async ({ entities }: { entities: { tag: string }[] }) => ({
          results: [
            {
              result: modelInfoFactory.build({
                uuid: entities[0].tag.replace("model-", ""),
                "cloud-credential-tag": newCredentialTag,
              }),
            },
          ],
        }),
      );
    meta = {
      connections: {
        wsControllerURL: {
          facades: {
            cloud: { revokeCredentialsCheckModels: revokeMock },
            modelManager: {
              changeModelCredential: changeModelCredentialMock,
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

  it("moves the models, refreshes their info and then removes the credential", async ({
    expect,
  }) => {
    await replaceCredentialProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(dispatch.mock.calls.map(([action]) => action)).toStrictEqual([
      jujuActions.setReplaceCredentialRunning({
        credentialTag,
        running: true,
        wsControllerURL,
      }),
      jujuActions.updateModelInfo({
        modelInfo: {
          results: [
            {
              result: modelInfoFactory.build({
                uuid: "abc123",
                "cloud-credential-tag": newCredentialTag,
              }),
            },
          ],
        },
        wsControllerURL,
      }),
      jujuActions.updateModelInfo({
        modelInfo: {
          results: [
            {
              result: modelInfoFactory.build({
                uuid: "def456",
                "cloud-credential-tag": newCredentialTag,
              }),
            },
          ],
        },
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
      jujuActions.setReplaceCredentialOutcome({
        credentialTag,
        outcome: { result: {} },
        wsControllerURL,
      }),
      jujuActions.setReplaceCredentialRunning({
        credentialTag,
        running: false,
        wsControllerURL,
      }),
      modelList.actions.invalidate({ wsControllerURL }),
    ]);
    expect(changeModelCredentialMock).toHaveBeenCalledExactlyOnceWith({
      "model-credentials": [
        { "model-tag": "model-abc123", "credential-tag": newCredentialTag },
        { "model-tag": "model-def456", "credential-tag": newCredentialTag },
      ],
    });
    expect(revokeMock).toHaveBeenCalledExactlyOnceWith({
      credentials: [{ tag: credentialTag, force: false }],
    });
  });

  it("keeps the credential and refreshes only the moved models when a model fails to move", async ({
    expect,
  }) => {
    changeModelCredentialMock.mockResolvedValue({
      results: [{ error: { message: "nope" } }, {}],
    });
    await replaceCredentialProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(revokeMock).not.toHaveBeenCalled();
    expect(modelInfoMock).toHaveBeenCalledExactlyOnceWith({
      entities: [{ tag: "model-def456" }],
    });
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setReplaceCredentialOutcome({
        credentialTag,
        outcome: { result: { abc123: "nope" } },
        wsControllerURL,
      }),
    );
  });

  it("still removes the credential when the models' info can't be refreshed", async ({
    expect,
  }) => {
    vi.spyOn(logger, "error").mockImplementation(() => {});
    modelInfoMock.mockRejectedValue(new Error("timeout"));
    await replaceCredentialProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(revokeMock).toHaveBeenCalledOnce();
  });

  it("stores the error when removing the credential fails", async ({
    expect,
  }) => {
    revokeMock.mockResolvedValue({
      results: [{ error: { message: "still in use" } }],
    });
    await replaceCredentialProcess.start(
      { ...payload, meta },
      dispatch as never,
    );
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setReplaceCredentialOutcome({
        credentialTag,
        outcome: {
          error: { message: "still in use", source: new Error("still in use") },
        },
        wsControllerURL,
      }),
    );
  });

  it("only removes the credential when there are no models left to move", async ({
    expect,
  }) => {
    await replaceCredentialProcess.start(
      { ...payload, models: [], meta },
      dispatch as never,
    );
    expect(changeModelCredentialMock).not.toHaveBeenCalled();
    expect(revokeMock).toHaveBeenCalledOnce();
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setReplaceCredentialOutcome({
        credentialTag,
        outcome: { result: {} },
        wsControllerURL,
      }),
    );
  });

  it("stores an error when the connection is missing", async ({ expect }) => {
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(false);
    await replaceCredentialProcess.start(
      { ...payload, meta: {} },
      dispatch as never,
    );
    expect(dispatch).toHaveBeenCalledWith(
      jujuActions.setReplaceCredentialOutcome({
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
    const action = replaceCredentialProcess.actions.run({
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

import { actions as jujuActions } from "store/juju";
import type { ManagedConnection } from "store/middleware/connection/connection-manager";

import * as connectionUtil from "../../connection/util";

import changeModelCredentialProcess, {
  Label,
  runChangeModelCredential,
} from "./change-model-credential";

const credentialTag = "cloudcred-aws_eggman@external_old-cred";
const models = [
  {
    modelUUID: "abc123",
    newCredentialTag: "cloudcred-aws_eggman@external_new-cred",
  },
  {
    modelUUID: "def456",
    newCredentialTag: "cloudcred-aws_eggman@external_other-cred",
  },
];

describe("runChangeModelCredential", () => {
  let connection: ManagedConnection;
  let setModelManagerFacade: (
    changeModelCredential: ReturnType<typeof vi.fn>,
  ) => void;

  beforeEach(() => {
    connection = { facades: {} } as ManagedConnection;
    setModelManagerFacade = (changeModelCredential): void => {
      (connection.facades as Record<string, unknown>).modelManager = {
        changeModelCredential,
      };
    };
    setModelManagerFacade(vi.fn());
  });

  it("calls changeModelCredential with each model's new credential and yields pending then initiated", async ({
    expect,
  }) => {
    expect.assertions(4);
    const changeModelCredential = vi
      .fn()
      .mockResolvedValue({ results: [{}, {}] });
    setModelManagerFacade(changeModelCredential);
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "pending" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "initiated" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: {},
    });

    expect(changeModelCredential).toHaveBeenCalledExactlyOnceWith({
      "model-credentials": [
        {
          "model-tag": "model-abc123",
          "credential-tag": "cloudcred-aws_eggman@external_new-cred",
        },
        {
          "model-tag": "model-def456",
          "credential-tag": "cloudcred-aws_eggman@external_other-cred",
        },
      ],
    });
  });

  it("returns the models that failed with the server's messages", async ({
    expect,
  }) => {
    expect.assertions(3);
    setModelManagerFacade(
      vi.fn().mockResolvedValue({
        results: [
          { error: { code: "", message: "credential is not valid" } },
          { error: { code: "", message: "model is being migrated" } },
        ],
      }),
    );
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "pending" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "initiated" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: {
        abc123: "credential is not valid",
        def456: "model is being migrated",
      },
    });
  });

  it("treats models with no result as changed", async ({ expect }) => {
    expect.assertions(3);
    setModelManagerFacade(
      vi.fn().mockResolvedValue({
        results: [{ error: { code: "", message: "credential is not valid" } }],
      }),
    );
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "pending" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "initiated" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: { abc123: "credential is not valid" },
    });
  });

  it("handles no results returned", async ({ expect }) => {
    expect.assertions(3);
    setModelManagerFacade(vi.fn().mockResolvedValue({}));
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "pending" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "initiated" },
    });
    await expect(progress.next()).resolves.toEqual({
      done: true,
      value: {},
    });
  });

  it("throws an error when changeModelCredential rejects", async ({
    expect,
  }) => {
    expect.assertions(2);
    setModelManagerFacade(vi.fn().mockRejectedValue(new Error("boom")));
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).resolves.toEqual({
      done: false,
      value: { status: "pending" },
    });
    await expect(progress.next()).rejects.toThrowError("boom");
  });

  it("throws an error when the ModelManager facade is missing", async ({
    expect,
  }) => {
    expect.assertions(1);
    connection.facades = {};
    const progress = runChangeModelCredential(models, connection);

    await expect(progress.next()).rejects.toThrowError(
      Label.NO_MODEL_MANAGER_FACADE_ERROR,
    );
  });
});

describe("process", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stores the statuses and the outcome", async ({ expect }) => {
    vi.spyOn(connectionUtil, "hasConnections").mockReturnValue(true);
    const dispatch = vi.fn();
    const wsControllerURL = "wss://example.com/api";
    const meta = {
      connections: {
        wsControllerURL: {
          facades: {
            modelManager: {
              changeModelCredential: vi
                .fn()
                .mockResolvedValue({ results: [{}, {}] }),
            },
          },
        },
      },
    };

    await changeModelCredentialProcess.start(
      { wsControllerURL, credentialTag, models, meta },
      dispatch,
    );

    expect(dispatch.mock.calls).toEqual([
      [
        jujuActions.setChangeModelCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialStatus({
          credentialTag,
          status: "pending",
          wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialStatus({
          credentialTag,
          status: "initiated",
          wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialOutcome({
          credentialTag,
          outcome: { result: {} },
          wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialRunning({
          credentialTag,
          running: false,
          wsControllerURL,
        }),
      ],
    ]);
  });

  it("stores an error when the connection is missing", async ({ expect }) => {
    const dispatch = vi.fn();
    const payload = {
      wsControllerURL: "wss://example.com/api",
      credentialTag,
      models,
    };

    await changeModelCredentialProcess.start(
      { ...payload, meta: {} },
      dispatch,
    );

    expect(dispatch.mock.calls).toEqual([
      [
        jujuActions.setChangeModelCredentialRunning({
          credentialTag,
          running: true,
          wsControllerURL: payload.wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialOutcome({
          credentialTag,
          outcome: {
            error: {
              message: Label.MISSING_CONNECTION_ERROR,
              source: new Error(Label.MISSING_CONNECTION_ERROR),
            },
          },
          wsControllerURL: payload.wsControllerURL,
        }),
      ],
      [
        jujuActions.setChangeModelCredentialRunning({
          credentialTag,
          running: false,
          wsControllerURL: payload.wsControllerURL,
        }),
      ],
    ]);
  });
});

describe("action", () => {
  it("contains meta properties", ({ expect }) => {
    const action = changeModelCredentialProcess.actions.run({
      wsControllerURL: "wss://example.com/api",
      credentialTag,
      models,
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

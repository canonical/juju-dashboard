import type { ConnectionWithFacades } from "juju/types";
import { actions as jujuActions } from "store/juju";

import { hasConnections } from "../../connection/util";
import { createProcess } from "../createProcess";

const REQUIRED_CONNECTIONS = ["wsControllerURL"];

export enum Label {
  NO_MODEL_MANAGER_FACADE_ERROR = "ModelManager facade is not available on the connection",
  MISSING_CONNECTION_ERROR = "connection not provided",
}

export type Payload = {
  wsControllerURL: string;
  credentialTag: string;
  models: { modelUUID: string; newCredentialTag: string }[];
};

export type ChangeModelCredentialStatus = { status: "pending" };

// The models that couldn't be changed, with the server's message for each.
export type FailedModels = Record<string, string>;

export async function* runChangeModelCredential(
  models: Payload["models"],
  connection: ConnectionWithFacades,
): AsyncGenerator<ChangeModelCredentialStatus, FailedModels, void> {
  if (!connection.facades.modelManager) {
    throw new Error(Label.NO_MODEL_MANAGER_FACADE_ERROR);
  }
  const request = connection.facades.modelManager.changeModelCredential({
    "model-credentials": models.map(({ modelUUID, newCredentialTag }) => ({
      "model-tag": `model-${modelUUID}`,
      "credential-tag": newCredentialTag,
    })),
  });
  yield { status: "pending" };
  const response = await request;
  // Each model succeeds or fails on its own, so collect every failure instead
  // of stopping at the first one. The results are in the order of the request.
  const failedModels: FailedModels = {};
  models.forEach(({ modelUUID }, index) => {
    const error = response.results[index]?.error;
    if (error) {
      failedModels[modelUUID] = error.message;
    }
  });
  return failedModels;
}

export default createProcess<
  Payload,
  ChangeModelCredentialStatus,
  FailedModels
>(
  "credential/change-model-credential",
  async function* ({
    models,
    meta,
  }): AsyncGenerator<ChangeModelCredentialStatus, FailedModels, void> {
    if (!hasConnections(meta, REQUIRED_CONNECTIONS)) {
      throw new Error(Label.MISSING_CONNECTION_ERROR);
    }
    const connection = meta.connections.wsControllerURL;
    return yield* runChangeModelCredential(models, connection);
  },
  {
    setStatus: (payload, status) =>
      jujuActions.setChangeModelCredentialStatus({
        credentialTag: payload.credentialTag,
        status: status.status,
        wsControllerURL: payload.wsControllerURL,
      }),
    setRunning: (payload, running) =>
      jujuActions.setChangeModelCredentialRunning({
        credentialTag: payload.credentialTag,
        running,
        wsControllerURL: payload.wsControllerURL,
      }),
    setOutcome: (payload, outcome) =>
      jujuActions.setChangeModelCredentialOutcome({
        credentialTag: payload.credentialTag,
        outcome,
        wsControllerURL: payload.wsControllerURL,
      }),
  },
  {
    addActionMeta: (_payload) => ({
      withConnection: true,
      connectionList: REQUIRED_CONNECTIONS,
    }),
  },
);

import { NotificationSeverity } from "@canonical/react-components";

import type { ConnectionWithFacades } from "juju/types";
import { actions as jujuActions } from "store/juju";
import type { FailedModels, ModelDestructionParams } from "store/juju/types";
import modelList from "store/middleware/source/model-list";
import userCredentials from "store/middleware/source/user-credentials";

import { hasConnections } from "../../connection/util";
import { createProcess } from "../createProcess";
import type { DestroyStatus } from "../model-destroy/destroy-models";
import {
  handleDestroyFailure,
  processActions as destroyModelsActions,
  runDestroyModels,
} from "../model-destroy/destroy-models";

import type { RemoveCredentialStatus } from "./remove-credential";
import { runRemoveCredential } from "./remove-credential";

const REQUIRED_CONNECTIONS = ["wsControllerURL"];

export enum Label {
  MISSING_CONNECTION_ERROR = "connection not provided",
}

export type Payload = {
  wsControllerURL: string;
  credentialTag: string;
  credentialName: string;
  cloudTags: string[];
  models: ModelDestructionParams[];
};

export type RemoveCredentialWithModelsStatus =
  | { type: "clear"; modelUUIDs: string[] }
  | { type: "removed" }
  | { type: "seed" }
  | DestroyStatus
  | RemoveCredentialStatus;

/**
 * Destroy the models, wait for them to be gone and then remove the credential.
 * Throws if the models can't be destroyed or the credential can't be removed.
 *
 * @returns The models that failed to destroy, in which case the credential isn't removed.
 */
export async function* runRemoveCredentialWithModels(
  credentialTag: string,
  credentialName: string,
  models: ModelDestructionParams[],
  connection: ConnectionWithFacades,
): AsyncGenerator<RemoveCredentialWithModelsStatus, FailedModels, void> {
  // A retry after the removal failed has no models left to destroy.
  if (models.length) {
    yield { type: "seed" };
    const failedModels: FailedModels = {};
    try {
      const destroy = runDestroyModels(models, connection);
      let next = await destroy.next();
      while (!next.done) {
        if (next.value.type === "errors") {
          next.value.errors.forEach(([modelUUID, message]) => {
            failedModels[modelUUID] = message;
          });
        }
        yield next.value;
        next = await destroy.next();
      }
      yield { type: "clear", modelUUIDs: next.value };
    } catch (error) {
      const modelUUIDs = yield* handleDestroyFailure(error, models);
      yield { type: "clear", modelUUIDs };
      throw error;
    }
    if (Object.keys(failedModels).length) {
      return failedModels;
    }
  }
  yield* runRemoveCredential(credentialTag, connection);
  yield {
    type: "toast",
    message: `Credential ${credentialName} removed`,
    severity: NotificationSeverity.POSITIVE,
  };
  yield { type: "removed" };
  return {};
}

export default createProcess<
  Payload,
  RemoveCredentialWithModelsStatus,
  FailedModels
>(
  "credential/remove-credential-with-models",
  async function* ({
    credentialTag,
    credentialName,
    models,
    meta,
  }): AsyncGenerator<RemoveCredentialWithModelsStatus, FailedModels, void> {
    if (!hasConnections(meta, REQUIRED_CONNECTIONS)) {
      throw new Error(Label.MISSING_CONNECTION_ERROR);
    }
    const connection = meta.connections.wsControllerURL;
    return yield* runRemoveCredentialWithModels(
      credentialTag,
      credentialName,
      models,
      connection,
    );
  },
  {
    setStatus: (payload, status) => {
      // The removal's progress isn't displayed.
      if ("status" in status) {
        return;
      }
      const { wsControllerURL } = payload;
      switch (status.type) {
        case "seed":
          return jujuActions.setDestroyModels({
            models: payload.models,
            wsControllerURL,
          });
        case "clear":
          return jujuActions.clearDestroyedModels({
            modelUUIDs: status.modelUUIDs,
            wsControllerURL,
          });
        case "removed":
          return userCredentials.actions.invalidate({
            wsControllerURL,
            cloudTags: payload.cloudTags,
          });
        default:
          return destroyModelsActions.setStatus(payload, status);
      }
    },
    setRunning: (payload, running) =>
      jujuActions.setRemoveCredentialWithModelsRunning({
        credentialTag: payload.credentialTag,
        running,
        wsControllerURL: payload.wsControllerURL,
      }),
    setOutcome: (payload, outcome) =>
      jujuActions.setRemoveCredentialWithModelsOutcome({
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
    // The models may have changed, so refresh the list.
    after: ({ wsControllerURL }, dispatch) => {
      dispatch(modelList.actions.invalidate({ wsControllerURL }));
    },
  },
);

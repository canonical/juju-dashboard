import { NotificationSeverity } from "@canonical/react-components";

import type { ConnectionWithFacades, ModelInfoResults } from "juju/types";
import { createToast } from "store/app/actions";
import { actions as jujuActions } from "store/juju";
import type { FailedModels } from "store/juju/types";
import modelList from "store/middleware/source/model-list";
import userCredentials from "store/middleware/source/user-credentials";
import { logger } from "utils/logger";
import type { NotificationSeverity as ToastSeverity } from "utils/toastNotification";

import { hasConnections } from "../../connection/util";
import { createProcess } from "../createProcess";

import type { ChangeModelCredentialStatus } from "./change-model-credential";
import { runChangeModelCredential } from "./change-model-credential";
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
  models: { modelUUID: string; newCredentialTag: string }[];
};

export type ReplaceCredentialStatus =
  | { message: string; severity: ToastSeverity; type: "toast" }
  | { type: "model-info"; modelInfo: ModelInfoResults }
  | { type: "removed" }
  | ChangeModelCredentialStatus
  | RemoveCredentialStatus;

/**
 * Move each model to its new credential and then remove the credential.
 * Throws if the models can't be moved or the credential can't be removed.
 *
 * @returns The models that failed to move, in which case the credential isn't removed.
 */
export async function* runReplaceCredential(
  credentialTag: string,
  credentialName: string,
  models: Payload["models"],
  connection: ConnectionWithFacades,
): AsyncGenerator<ReplaceCredentialStatus, FailedModels, void> {
  // A retry after the removal failed has no models left to move.
  if (models.length) {
    const failedModels = yield* runChangeModelCredential(models, connection);
    const movedUUIDs = models
      .map(({ modelUUID }) => modelUUID)
      .filter((modelUUID) => !(modelUUID in failedModels));
    // The models' stored info still has the old credential until the poller reaches them, so
    // refresh it now for the table of models using a credential. Each model is requested on
    // its own, as the poller does, so each response is stored by updateModelInfo unchanged.
    const { modelManager } = connection.facades;
    if (movedUUIDs.length && modelManager) {
      try {
        const modelInfos = await Promise.all(
          movedUUIDs.map(async (modelUUID) =>
            modelManager.modelInfo({
              entities: [{ tag: `model-${modelUUID}` }],
            }),
          ),
        );
        for (const modelInfo of modelInfos) {
          yield { type: "model-info", modelInfo };
        }
      } catch (error) {
        // The poller refreshes the info later, so the credential is still removed.
        logger.error("Could not refresh the moved models' info", error);
      }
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

export default createProcess<Payload, ReplaceCredentialStatus, FailedModels>(
  "credential/replace-credential",
  async function* ({
    credentialTag,
    credentialName,
    models,
    meta,
  }): AsyncGenerator<ReplaceCredentialStatus, FailedModels, void> {
    if (!hasConnections(meta, REQUIRED_CONNECTIONS)) {
      throw new Error(Label.MISSING_CONNECTION_ERROR);
    }
    const connection = meta.connections.wsControllerURL;
    return yield* runReplaceCredential(
      credentialTag,
      credentialName,
      models,
      connection,
    );
  },
  {
    setStatus: (payload, status) => {
      // The progress of moving the models and removing the credential isn't displayed.
      if ("status" in status) {
        return;
      }
      const { wsControllerURL } = payload;
      switch (status.type) {
        case "model-info":
          return jujuActions.updateModelInfo({
            modelInfo: status.modelInfo,
            wsControllerURL,
          });
        case "removed":
          return userCredentials.actions.invalidate({
            wsControllerURL,
            cloudTags: payload.cloudTags,
          });
        case "toast":
          return createToast({
            message: status.message,
            severity: status.severity,
          });
      }
    },
    setRunning: (payload, running) =>
      jujuActions.setReplaceCredentialRunning({
        credentialTag: payload.credentialTag,
        running,
        wsControllerURL: payload.wsControllerURL,
      }),
    setOutcome: (payload, outcome) =>
      jujuActions.setReplaceCredentialOutcome({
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
    // The models' credentials changed, so refresh the list.
    after: ({ wsControllerURL }, dispatch) => {
      dispatch(modelList.actions.invalidate({ wsControllerURL }));
    },
  },
);

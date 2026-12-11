import { NotificationSeverity } from "@canonical/react-components";

import { createPollingSource } from "data/pollingSource";
import type { ConnectionWithFacades, DestroyModelErrors } from "juju/types";
import { createToast } from "store/app/actions";
import { actions as jujuActions } from "store/juju";
import type { ModelDestructionParams } from "store/juju/types";
import { pluralize } from "store/juju/utils/models";
import { hasConnections } from "store/middleware/connection/util";
import modelList from "store/middleware/source/model-list";
import { logger } from "utils/logger";
import type { NotificationSeverity as ToastSeverity } from "utils/toastNotification";

import { createProcess } from "../createProcess";
import type { ProcessActions } from "../types";

export enum Label {
  ERROR_DESTROY = "Something went wrong during the model destruction process",
  MISSING_CONNECTION_ERROR = "connection not provided",
  NO_MODEL_MANAGER_FACADE_ERROR = "ModelManager facade is not available on the connection",
}

const REQUIRED_CONNECTIONS = ["wsControllerURL"];
/**
 * Time to wait between checking whether the models have been destroyed.
 */
export const POLL_INTERVAL_MS = 10000;

export type Payload = {
  models: ModelDestructionParams[];
  wsControllerURL: string;
  /**
   * The destruction was started from the CLI, so only track it.
   */
  cliTriggered?: boolean;
};

export type DestroyStatus =
  | { type: "destroyed"; modelUUIDs: string[] }
  | { type: "errors"; errors: DestroyModelErrors }
  | { type: "loading"; modelUUIDs: string[] }
  | { type: "toast"; message: string; severity: ToastSeverity };

/**
 * Report that destroying the models failed, so that the models seeded in the destruction state
 * are never left waiting.
 *
 * @param models The models that were being destroyed.
 * @param cliTriggered Whether the destruction was started from the CLI.
 * @returns The models that should be cleared from the destruction state. A single model is left
 * for the destruction toaster to clear once it has displayed the error.
 */
export function* handleDestroyFailure(
  error: unknown,
  models: ModelDestructionParams[],
  cliTriggered = false,
): Generator<DestroyStatus, string[], void> {
  logger.error("Could not destroy model", error);
  if (cliTriggered) {
    // The dashboard didn't start this destruction so don't report it as failed. The models are
    // only cleared, and are picked up again while they're still being destroyed.
    return models.map(({ modelUUID }) => modelUUID);
  }
  // A single model's error is displayed (and cleared) by the destruction toaster. For bulk
  // destructions report a single toast and clear the models from the state.
  if (models.length === 1) {
    yield {
      type: "errors",
      errors: [[models[0].modelUUID, Label.ERROR_DESTROY]],
    };
    return [];
  }
  yield {
    type: "toast",
    message: `${Label.ERROR_DESTROY}. Failed to destroy ${models.length} models.`,
    severity: NotificationSeverity.NEGATIVE,
  };
  return models.map(({ modelUUID }) => modelUUID);
}

/**
 * Destroy the models (unless the destruction was started elsewhere) and wait for them to be gone.
 * Throws if the models can't be destroyed or checked.
 *
 * @returns The models that should be cleared from the destruction state. Single models are left
 * for the destruction toaster to clear once it has displayed the outcome.
 */
export async function* runDestroyModels(
  models: ModelDestructionParams[],
  connection: ConnectionWithFacades,
  cliTriggered = false,
  pollInterval = POLL_INTERVAL_MS,
): AsyncGenerator<DestroyStatus, string[], void> {
  const { modelManager } = connection.facades;
  if (!modelManager) {
    throw new Error(Label.NO_MODEL_MANAGER_FACADE_ERROR);
  }
  const isSingle = models.length === 1;
  const errors: DestroyModelErrors = [];
  let modelUUIDs: string[] = [];

  if (cliTriggered) {
    modelUUIDs = models.map(({ modelUUID }) => modelUUID);
  } else {
    const result = await modelManager.destroyModels({
      models,
    });
    result?.results.forEach((errorResult, index) => {
      if (errorResult.error) {
        errors.push([models[index].modelUUID, errorResult.error.message]);
      } else {
        modelUUIDs.push(models[index].modelUUID);
      }
    });
  }

  // Report partial errors, and continue with the successful destructions.
  if (errors.length > 0) {
    yield { type: "errors", errors };
  }
  if (errors.length >= models.length) {
    return [];
  }

  if (isSingle) {
    yield { type: "loading", modelUUIDs };
  } else if (modelUUIDs.length > 0) {
    yield {
      type: "toast",
      message: `Destroying ${modelUUIDs.length} ${pluralize(modelUUIDs.length, "model")}...`,
      severity: NotificationSeverity.INFORMATION,
    };
  }

  // The data of this source is the models that haven't been destroyed yet, or the error if they
  // couldn't be checked.
  const source = createPollingSource(
    async (): Promise<{ error: unknown } | { remaining: string[] }> => {
      try {
        const modelInfos = await modelManager.modelInfo({
          entities: modelUUIDs.map((modelUUID) => ({
            tag: `model-${modelUUID}`,
          })),
        });
        // A model without a `life` has been destroyed. A model without a result hasn't been
        // checked, so it still remains.
        return {
          remaining: modelUUIDs.filter((_, index) => {
            const info = modelInfos.results[index];
            return !info || info.result?.life;
          }),
        };
      } catch (error) {
        return { error };
      }
    },
    { interval: { milliseconds: pollInterval } },
  );
  try {
    for await (const result of source) {
      if ("error" in result) {
        throw result.error;
      }
      if (result.remaining.length === 0) {
        break;
      }
    }
  } finally {
    source.done();
  }

  if (isSingle) {
    yield { type: "destroyed", modelUUIDs };
    return [];
  }
  const succeededCount = models.length - errors.length;
  yield {
    type: "toast",
    message: `${succeededCount} ${pluralize(succeededCount, "model")} destroyed`,
    severity: NotificationSeverity.POSITIVE,
  };
  return modelUUIDs;
}

export const processActions: ProcessActions<Payload, DestroyStatus, string[]> =
  {
    setStatus: ({ wsControllerURL }, status) => {
      switch (status.type) {
        case "errors":
          return jujuActions.destroyModelErrors({ errors: status.errors });
        case "loading":
          return jujuActions.updateDestroyModelsLoading({
            modelUUIDs: status.modelUUIDs,
            wsControllerURL,
          });
        case "destroyed":
          return jujuActions.updateModelsDestroyed({
            modelUUIDs: status.modelUUIDs,
            wsControllerURL,
          });
        case "toast":
          return createToast({
            message: status.message,
            severity: status.severity,
          });
      }
    },
    // Seed the destruction state when starting, which the models table and toaster rely on.
    setRunning: ({ models, cliTriggered, wsControllerURL }, running) =>
      running
        ? // Don't pass the whole payload on, as it also contains the connections.
          jujuActions.setDestroyModels({
            models,
            cliTriggered,
            wsControllerURL,
          })
        : // The process may have changed the models, so refresh the list.
          modelList.actions.invalidate({ wsControllerURL }),
    setOutcome: ({ wsControllerURL }, outcome) => {
      if ("error" in outcome) {
        // Errors from destroying the models are handled in the process. This is a fallback for
        // anything else that fails, such as a status being stored.
        logger.error("Could not destroy models", outcome.error);
        return createToast({
          message: Label.ERROR_DESTROY,
          severity: NotificationSeverity.NEGATIVE,
        });
      }
      return jujuActions.clearDestroyedModels({
        modelUUIDs: outcome.result,
        wsControllerURL,
      });
    },
  };

export default createProcess<Payload, DestroyStatus, string[]>(
  "model/destroy-models",
  async function* ({
    models,
    cliTriggered,
    meta,
  }): AsyncGenerator<DestroyStatus, string[], void> {
    // Handle everything that can go wrong here so that the models that were seeded in the
    // destruction state are never left waiting.
    try {
      if (!hasConnections(meta, REQUIRED_CONNECTIONS)) {
        throw new Error(Label.MISSING_CONNECTION_ERROR);
      }
      return yield* runDestroyModels(
        models,
        meta.connections.wsControllerURL,
        cliTriggered,
      );
    } catch (error) {
      return yield* handleDestroyFailure(error, models, cliTriggered);
    }
  },
  processActions,
  {
    addActionMeta: () => ({
      withConnection: true,
      connectionList: REQUIRED_CONNECTIONS,
    }),
  },
);

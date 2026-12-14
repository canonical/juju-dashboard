import disableCommandProcess from "./block/disable-command";
import {
  addCredentialProcess,
  changeModelCredentialProcess,
  removeCredentialProcess,
  removeCredentialWithModelsProcess,
  replaceCredentialProcess,
} from "./credential";
import createMiddleware from "./middleware";
import { destroyModelsProcess } from "./model-destroy";
import { upgradeModelProcess, upgradeToProcess } from "./model-upgrade";
import type { Process } from "./types";

export type { ProcessOutcome, ProcessActions, Process } from "./types";

// Re-export actions to trigger processes.
export const disableCommand = disableCommandProcess.actions;
export const upgradeTo = upgradeToProcess.actions;
export const upgradeModel = upgradeModelProcess.actions;
export const destroyModels = destroyModelsProcess.actions;
export const removeCredential = removeCredentialProcess.actions;
export const addCredential = addCredentialProcess.actions;
export const changeModelCredential = changeModelCredentialProcess.actions;
export const removeCredentialWithModels =
  removeCredentialWithModelsProcess.actions;
export const replaceCredential = replaceCredentialProcess.actions;

// Construct the middleware with process handlers.
export default createMiddleware([
  disableCommandProcess as Process<unknown>,
  upgradeToProcess as Process<unknown>,
  upgradeModelProcess as Process<unknown>,
  removeCredentialProcess as Process<unknown>,
  addCredentialProcess as Process<unknown>,
  changeModelCredentialProcess as Process<unknown>,
  destroyModelsProcess as Process<unknown>,
  removeCredentialWithModelsProcess as Process<unknown>,
  replaceCredentialProcess as Process<unknown>,
]);

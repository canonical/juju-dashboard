import {
  Button,
  ConfirmationModal,
  Input,
  Notification as ReactNotification,
  RadioInput,
} from "@canonical/react-components";
import type { JSX } from "react";
import { useEffect, useState } from "react";
import { shallowEqual } from "react-redux";

import useModelDestructionData from "hooks/useModelDestructionData";
import { useQueryParams } from "hooks/useQueryParams";
import useSyncModelsCanConfigure from "hooks/useSyncModelsCanConfigure";
import { Label as DestroyModelsLabel } from "panels/DestroyModelsPanel/types";
import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getCloudTags,
  getCredentialContentsState,
  getDestructionState,
  getModelData,
  getModelList,
  getModelsByCredential,
  getRemoveCredentialWithModels,
  getSelectedModelsForDestruction,
} from "store/juju/selectors";
import { DestroyBlockedReason } from "store/juju/types";
import { getDestroyBlockedReason, pluralize } from "store/juju/utils/models";
import { removeCredentialWithModels } from "store/middleware/process";
import { useAppDispatch, useAppSelector } from "store/store";
import { formatBulkDestructionData } from "utils/formatBulkDestructionData";

import { Label } from "../types";

const blockedReasons: Record<DestroyBlockedReason, string> = {
  [DestroyBlockedReason.IS_CONTROLLER]:
    DestroyModelsLabel.TOOLTIP_CONTROLLER_MODEL,
  [DestroyBlockedReason.NO_ACCESS]: DestroyModelsLabel.TOOLTIP_NO_ACCESS,
  [DestroyBlockedReason.CONNECTED_OFFERS]:
    DestroyModelsLabel.TOOLTIP_CONNECTED_OFFERS,
};

type Props = {
  credentialTag: string;
  credentialName: string;
  closePortal: () => void;
};

export default function RemoveCredentialWithModelsDialog({
  credentialTag,
  credentialName,
  closePortal,
}: Props): JSX.Element {
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const models = useAppSelector((state) =>
    getModelsByCredential(state, credentialTag),
  );
  const modelData = useAppSelector(getModelData);
  const modelList = useAppSelector(getModelList);
  const selectedModels = useAppSelector(getSelectedModelsForDestruction);
  const { contents } = useAppSelector(getCredentialContentsState);
  const cloudTags = useAppSelector(getCloudTags, shallowEqual);
  const destructionState = useAppSelector(getDestructionState);
  // Removing the credential is run by a process, so it keeps going if this
  // dialog is closed.
  const { running, outcome } = useAppSelector((state) =>
    getRemoveCredentialWithModels(state, credentialTag),
  );
  const destructionDataByUUID = useModelDestructionData(
    models.map(({ modelUUID }) => modelUUID),
  );
  const [panelQs, setPanelQs] = useQueryParams<{
    panel: null | string;
    credentialTag: null | string;
  }>({
    panel: null,
    credentialTag: null,
  });
  const [confirmInput, setConfirmInput] = useState("");
  const [option, setOption] = useState<"delete-models" | null>(null);
  const reviewOpen =
    panelQs.panel === "destroy-models" &&
    panelQs.credentialTag === credentialTag;
  const { destroyable, reviewed } = formatBulkDestructionData(selectedModels);
  // The number of models that Juju says use the credential.
  const modelCount = contents[credentialTag]?.result?.models?.length ?? 0;
  const allReviewed = reviewed.length === modelCount;
  const modelWord = pluralize(modelCount, "model");
  const expectedConfirmString = `destroy ${modelCount} ${modelWord}`;
  const isConfirmValid = confirmInput === expectedConfirmString;
  // Seeding before every model's access is known would block it as "no access".
  const canReview =
    // modelCount comes from Juju and models from what's loaded, so this waits
    // until every model is loaded and can be seen by the user.
    models.length === modelCount &&
    models.every(
      ({ modelUUID }) => modelList[modelUUID]?.canConfigure !== undefined,
    );
  // Each model's blocked reason, known once every model's access has loaded.
  const reviewModels = models.map(({ modelUUID, modelName }) => ({
    modelUUID,
    modelName,
    destroyBlockedReason: getDestroyBlockedReason(
      modelData[modelUUID],
      modelList[modelUUID]?.canConfigure,
    ),
  }));
  // Models using the credential that the user can't access, so they never load.
  const hiddenModels = (contents[credentialTag]?.result?.models ?? []).filter(
    ({ access }) => !access,
  );
  const blockedModels = canReview
    ? reviewModels.filter(
        (
          model,
        ): model is {
          destroyBlockedReason: DestroyBlockedReason;
        } & typeof model => model.destroyBlockedReason !== null,
      )
    : [];
  const failedModels = outcome && "result" in outcome ? outcome.result : {};
  const succeeded =
    !!outcome && "result" in outcome && !Object.keys(outcome.result).length;
  const destroying = models.some(
    ({ modelUUID }) => modelUUID in destructionState,
  );
  const started = running || destroying || !!outcome;
  const canRetry = !running && !destroying && !!outcome && !succeeded;
  // A removal that is already running was started from the delete option.
  const selectedOption = started ? "delete-models" : option;
  const canSubmit =
    !started &&
    models.length === modelCount &&
    blockedModels.length === 0 &&
    allReviewed &&
    isConfirmValid;
  // The selection is cleared once the models are being destroyed, and every
  // model had to be reviewed to start.
  const reviewedCount = started ? modelCount : reviewed.length;

  // Store whether each model can be configured, so the review knows which are
  // blocked.
  useSyncModelsCanConfigure(models.map(({ modelUUID }) => modelUUID));

  useEffect(() => {
    if (succeeded) {
      closePortal();
    }
  }, [succeeded, closePortal]);

  const handleReview = (): void => {
    if (!wsControllerURL) {
      return;
    }
    // Seed only once, so reopening the review keeps the models already
    // reviewed.
    if (!selectedModels.length) {
      dispatch(
        jujuActions.selectModelsForDestruction({
          models: reviewModels.map((model) => ({
            ...model,
            skipped: model.destroyBlockedReason !== null,
          })),
          wsControllerURL,
        }),
      );
    }
    setPanelQs({ panel: "destroy-models", credentialTag }, { replace: true });
  };

  const handleClose = (): void => {
    // Escape, × and Cancel all call this, so close the review panel first.
    if (reviewOpen) {
      setPanelQs({ panel: null, credentialTag: null }, { replace: true });
      return;
    }
    // The review panel keeps the selection for this dialog, so clear it here.
    dispatch(jujuActions.clearSelectedModelsForDestruction());
    closePortal();
  };

  const startRemoval = (
    toDestroy: { modelUUID: string; modelName: string }[],
  ): void => {
    if (!wsControllerURL) {
      return;
    }
    dispatch(
      jujuActions.clearRemoveCredentialWithModels({
        credentialTag,
        wsControllerURL,
      }),
    );
    dispatch(
      removeCredentialWithModels.run({
        wsControllerURL,
        credentialTag,
        credentialName,
        cloudTags,
        models: toDestroy.map(({ modelUUID, modelName }) => ({
          "model-tag": `model-${modelUUID}`,
          ...(destructionDataByUUID[modelUUID]?.hasStorage
            ? { "destroy-storage": true }
            : {}),
          modelUUID,
          modelName,
        })),
      }),
    );
  };

  const handleRemoveWithModels = (): void => {
    startRemoval(destroyable);
    dispatch(jujuActions.clearSelectedModelsForDestruction());
  };

  const handleRetry = (): void => {
    // The run waited for the other models to be gone, so only the models that
    // failed to destroy are still here.
    startRemoval(models.filter(({ modelUUID }) => modelUUID in modelList));
  };

  return (
    <ConfirmationModal
      className="remove-credential-dialog prevent-panel-close"
      closeOnOutsideClick={!reviewOpen}
      title={
        <>
          {Label.TITLE} <b>{credentialName}</b>
        </>
      }
      confirmButtonLabel={
        selectedOption === "delete-models"
          ? Label.REMOVE_WITH_MODELS
          : Label.REMOVE
      }
      cancelButtonLabel={Label.CANCEL}
      confirmButtonDisabled={!canSubmit && !canRetry}
      confirmButtonLoading={started && !canRetry}
      onConfirm={canRetry ? handleRetry : handleRemoveWithModels}
      close={handleClose}
    >
      {Object.keys(failedModels).length ? (
        <ReactNotification
          severity="negative"
          title={Label.DESTROY_FAILED}
          messageElement="div"
        >
          <ul className="u-no-margin--bottom">
            {Object.entries(failedModels).map(([modelUUID, message]) => (
              <li key={modelUUID}>
                {modelList[modelUUID]?.name ?? modelUUID}: {message}
              </li>
            ))}
          </ul>
        </ReactNotification>
      ) : null}
      {outcome && "error" in outcome ? (
        <ReactNotification severity="negative">
          {outcome.error.message}
        </ReactNotification>
      ) : null}
      {blockedModels.length > 0 || hiddenModels.length > 0 ? (
        <ReactNotification
          severity="caution"
          title={Label.MODELS_BLOCKED}
          messageElement="div"
        >
          <ul className="u-no-margin--bottom">
            {hiddenModels.map(({ model }, index) => (
              <li key={`${model}-${index}`}>
                {model}: {DestroyModelsLabel.TOOLTIP_NO_ACCESS}
              </li>
            ))}
            {blockedModels.map(
              ({ modelUUID, modelName, destroyBlockedReason }) => (
                <li key={modelUUID}>
                  {modelName}: {blockedReasons[destroyBlockedReason]}
                </li>
              ),
            )}
          </ul>
        </ReactNotification>
      ) : null}
      <p>
        You cannot remove a credential that is being used by a model. This
        credential is used by {modelCount} {modelWord}.
      </p>
      <p>{Label.PICK_OPTION}</p>
      <div role="radiogroup" aria-label={Label.PICK_OPTION}>
        <RadioInput
          label={Label.SET_NEW_CREDENTIAL}
          name="remove-credential-option"
          value="set-new-credential"
          disabled
        />
        <RadioInput
          label={Label.DELETE_MODELS_AND_CREDENTIAL}
          name="remove-credential-option"
          value="delete-models"
          checked={selectedOption === "delete-models"}
          disabled={started}
          onChange={() => {
            setOption("delete-models");
          }}
        />
      </div>
      {selectedOption === "delete-models" ? (
        <>
          <p>
            By destroying{" "}
            <b>
              {modelCount} {modelWord}
            </b>{" "}
            you will also be destroying all applications, machines and storage
            within. Review before continuing
          </p>
          <hr className="p-rule" />
          <ol className="u-no-margin--left">
            <li>
              {Label.REVIEW_MODELS_STEP}
              <div>
                <Button
                  appearance={started || allReviewed ? "positive" : ""}
                  disabled={!canReview || started}
                  onClick={handleReview}
                >
                  {started || reviewed.length > 0
                    ? `${reviewedCount}/${modelCount} Reviewed`
                    : `Review ${modelCount} ${modelWord}`}
                </Button>
              </div>
              <hr className="p-rule" />
            </li>
            <li>
              {Label.CONFIRM_REMOVAL_STEP}
              <Input
                label={`To destroy the models above, enter "${expectedConfirmString}".`}
                placeholder={expectedConfirmString}
                type="text"
                disabled={started}
                value={confirmInput}
                onChange={(ev) => {
                  setConfirmInput(ev.target.value);
                }}
                error={
                  confirmInput.length > 0 && !isConfirmValid
                    ? `Incorrect confirmation, enter "${expectedConfirmString}" to destroy`
                    : undefined
                }
              />
            </li>
          </ol>
        </>
      ) : null}
    </ConfirmationModal>
  );
}

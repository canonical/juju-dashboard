import {
  Button,
  ConfirmationModal,
  Input,
  RadioInput,
} from "@canonical/react-components";
import type { JSX } from "react";
import { useState } from "react";

import { useQueryParams } from "hooks/useQueryParams";
import useSyncModelsCanConfigure from "hooks/useSyncModelsCanConfigure";
import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getCredentialContentsState,
  getModelData,
  getModelList,
  getModelsByCredential,
  getSelectedModelsForDestruction,
} from "store/juju/selectors";
import { getDestroyBlockedReason, pluralize } from "store/juju/utils/models";
import { useAppDispatch, useAppSelector } from "store/store";
import { formatBulkDestructionData } from "utils/formatBulkDestructionData";

import { Label } from "../types";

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
  const [panelQs, setPanelQs] = useQueryParams<{
    panel: null | string;
    credentialTag: null | string;
  }>({
    panel: null,
    credentialTag: null,
  });
  const [confirmInput, setConfirmInput] = useState("");
  const reviewOpen =
    panelQs.panel === "destroy-models" &&
    panelQs.credentialTag === credentialTag;
  const { reviewed } = formatBulkDestructionData(selectedModels);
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

  // Store whether each model can be configured, so the review knows which are
  // blocked.
  useSyncModelsCanConfigure(models.map(({ modelUUID }) => modelUUID));

  const handleReview = (): void => {
    if (!wsControllerURL) {
      return;
    }
    // Seed only once, so reopening the review keeps the models already
    // reviewed.
    if (!selectedModels.length) {
      dispatch(
        jujuActions.selectModelsForDestruction({
          models: models.map(({ modelUUID, modelName }) => {
            const destroyBlockedReason = getDestroyBlockedReason(
              modelData[modelUUID],
              modelList[modelUUID]?.canConfigure,
            );
            return {
              modelUUID,
              modelName,
              destroyBlockedReason,
              skipped: destroyBlockedReason !== null,
            };
          }),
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

  return (
    <ConfirmationModal
      className="remove-credential-dialog prevent-panel-close"
      closeOnOutsideClick={!reviewOpen}
      title={
        <>
          {Label.TITLE} <b>{credentialName}</b>
        </>
      }
      confirmButtonLabel={Label.REMOVE_WITH_MODELS}
      cancelButtonLabel={Label.CANCEL}
      confirmButtonDisabled
      onConfirm={handleClose}
      close={handleClose}
    >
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
          defaultChecked
        />
      </div>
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
              appearance={allReviewed ? "positive" : ""}
              disabled={!canReview}
              onClick={handleReview}
            >
              {reviewed.length > 0
                ? `${reviewed.length}/${modelCount} Reviewed`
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
    </ConfirmationModal>
  );
}

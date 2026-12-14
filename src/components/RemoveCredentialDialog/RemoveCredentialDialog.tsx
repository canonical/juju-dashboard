import {
  ConfirmationModal,
  Notification as ReactNotification,
} from "@canonical/react-components";
import type { JSX } from "react";
import { useEffect } from "react";
import { shallowEqual } from "react-redux";

import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getCloudTags,
  getCredentialContentsState,
  getRemoveCredential,
  getRemoveCredentialWithModels,
  getReplaceCredential,
} from "store/juju/selectors";
import { removeCredential } from "store/middleware/process";
import userCredentialsMiddleware from "store/middleware/source/user-credentials";
import { useAppDispatch, useAppSelector } from "store/store";
import { toastNotification } from "utils/toastNotification";

import RemoveCredentialWithModelsDialog from "./RemoveCredentialWithModelsDialog";
import { Label } from "./types";

type Props = {
  credentialTag: string;
  credentialName: string;
  closePortal: () => void;
};

export default function RemoveCredentialDialog({
  credentialTag,
  credentialName,
  closePortal,
}: Props): JSX.Element {
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const cloudTags = useAppSelector(getCloudTags, shallowEqual);
  const { running, outcome } = useAppSelector((state) =>
    getRemoveCredential(state, credentialTag),
  );
  const withModels = useAppSelector((state) =>
    getRemoveCredentialWithModels(state, credentialTag),
  );
  const replace = useAppSelector((state) =>
    getReplaceCredential(state, credentialTag),
  );
  const { contents } = useAppSelector(getCredentialContentsState);
  const modelCount = contents[credentialTag]?.result?.models?.length;
  const succeeded = !!outcome && "result" in outcome;

  useEffect(() => {
    if (succeeded) {
      closePortal();
      toastNotification(`Credential ${credentialName} removed`, "positive");
      if (wsControllerURL) {
        dispatch(
          userCredentialsMiddleware.actions.invalidate({
            wsControllerURL,
            cloudTags,
          }),
        );
      }
    }
  }, [
    succeeded,
    closePortal,
    credentialName,
    dispatch,
    wsControllerURL,
    cloudTags,
  ]);

  const handleConfirm = (): void => {
    if (!wsControllerURL) {
      return;
    }
    dispatch(
      jujuActions.clearRemoveCredential({ credentialTag, wsControllerURL }),
    );
    dispatch(removeCredential.run({ wsControllerURL, credentialTag }));
  };

  // A run destroys or moves the models, so keep its dialog after the count
  // drops to 0.
  const runStarted =
    withModels.running ||
    !!withModels.outcome ||
    replace.running ||
    !!replace.outcome;

  return modelCount || runStarted ? (
    <RemoveCredentialWithModelsDialog
      credentialTag={credentialTag}
      credentialName={credentialName}
      closePortal={closePortal}
    />
  ) : (
    <ConfirmationModal
      className="remove-credential-dialog"
      title={
        <>
          {Label.TITLE} <b>{credentialName}</b>
        </>
      }
      confirmButtonLabel={Label.REMOVE}
      cancelButtonLabel={Label.CANCEL}
      confirmButtonLoading={running}
      onConfirm={handleConfirm}
      close={closePortal}
    >
      {outcome && "error" in outcome ? (
        <ReactNotification severity="negative">
          {outcome.error.message}
        </ReactNotification>
      ) : null}
      <p>Are you sure you want to remove {credentialName}?</p>
    </ConfirmationModal>
  );
}

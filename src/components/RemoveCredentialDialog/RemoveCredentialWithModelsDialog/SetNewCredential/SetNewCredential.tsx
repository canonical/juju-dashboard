import {
  Form,
  Notification as ReactNotification,
  Switch,
} from "@canonical/react-components";
import type { FormEvent, JSX } from "react";
import { useEffect, useState } from "react";
import { shallowEqual } from "react-redux";

import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getCloudTags,
  getCredentialContentsState,
  getCredentialsWithContents,
  getModelList,
  getModelsByCredential,
  getReplaceCredential,
} from "store/juju/selectors";
import { extractCredentialName } from "store/juju/utils/models";
import { replaceCredential } from "store/middleware/process";
import { useAppDispatch, useAppSelector } from "store/store";

import { Label } from "../../types";
import ReplaceCredentialTable from "../ReplaceCredentialTable";

type Props = {
  credentialTag: string;
  credentialName: string;
  formId: string;
  onValidate: (canReplace: boolean) => void;
};

export default function SetNewCredential({
  credentialTag,
  credentialName,
  formId,
  onValidate,
}: Props): JSX.Element {
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const models = useAppSelector((state) =>
    getModelsByCredential(state, credentialTag),
  );
  const modelList = useAppSelector(getModelList);
  const { contents } = useAppSelector(getCredentialContentsState);
  const cloudTags = useAppSelector(getCloudTags, shallowEqual);
  const replace = useAppSelector((state) =>
    getReplaceCredential(state, credentialTag),
  );
  const { cloud } = extractCredentialName(credentialTag);
  const otherCredentials = useAppSelector(getCredentialsWithContents).filter(
    (row) => row.cloud === cloud && row.credential !== credentialTag,
  );
  const [useSameCredential, setUseSameCredential] = useState(false);
  // The credential tag picked for each model, keyed by model UUID.
  const [newCredentials, setNewCredentials] = useState<Record<string, string>>(
    {},
  );
  // The credential picked for all models, kept apart so each model's own pick
  // comes back when the same credential is turned off.
  const [sameCredential, setSameCredential] = useState("");
  // The number of models that Juju says use the credential.
  const modelCount = contents[credentialTag]?.result?.models?.length ?? 0;
  const modelsToReplace = models.map(({ modelUUID }) => ({
    modelUUID,
    newCredentialTag: useSameCredential
      ? sameCredential
      : (newCredentials[modelUUID] ?? ""),
  }));
  // Every model shows the credential it will be moved to, so with the same
  // credential the picker on each page shows the one picked for all.
  const shownCredentials = Object.fromEntries(
    modelsToReplace.map(({ modelUUID, newCredentialTag }) => [
      modelUUID,
      newCredentialTag,
    ]),
  );
  const canReplace =
    !replace.running &&
    models.length === modelCount &&
    modelsToReplace.every(({ newCredentialTag }) => newCredentialTag);
  const failedModels =
    replace.outcome && "result" in replace.outcome
      ? replace.outcome.result
      : {};

  // The dialog's confirm button submits this form, so it needs to know when
  // every model has a credential.
  useEffect(() => {
    onValidate(canReplace);
  }, [canReplace, onValidate]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    // A form can be submitted without the confirm button (e.g. Enter in a
    // field), and an empty credential fails the replace for every model.
    if (!wsControllerURL || !canReplace) {
      return;
    }
    dispatch(
      jujuActions.clearReplaceCredential({
        credentialTag,
        wsControllerURL,
      }),
    );
    dispatch(
      replaceCredential.run({
        wsControllerURL,
        credentialTag,
        credentialName,
        cloudTags,
        models: modelsToReplace,
      }),
    );
  };

  const handleSelectCredential = (
    modelUUID: string,
    newCredentialTag: string,
  ): void => {
    if (useSameCredential) {
      setSameCredential(newCredentialTag);
    } else {
      setNewCredentials({
        ...newCredentials,
        [modelUUID]: newCredentialTag,
      });
    }
  };

  return (
    <Form id={formId} onSubmit={handleSubmit}>
      {replace.outcome && "error" in replace.outcome ? (
        <ReactNotification severity="negative">
          {replace.outcome.error.message}
        </ReactNotification>
      ) : null}
      {Object.keys(failedModels).length ? (
        <ReactNotification
          severity="negative"
          title={Label.CHANGE_FAILED}
          messageElement="div"
        >
          <ul className="u-no-margin--bottom">
            {Object.entries(failedModels).map(([modelUUID, message]) => (
              // A model being destroyed may no longer be loaded, so fall back
              // to its UUID.
              <li key={modelUUID}>
                {modelList[modelUUID]?.name ?? modelUUID}: {message}
              </li>
            ))}
          </ul>
        </ReactNotification>
      ) : null}
      <Switch
        label={Label.USE_SAME_CREDENTIAL}
        checked={useSameCredential}
        disabled={replace.running}
        onChange={() => {
          setUseSameCredential(!useSameCredential);
        }}
      />
      <ReplaceCredentialTable
        models={models}
        currentCredentialName={credentialName}
        credentials={otherCredentials}
        useSameCredential={useSameCredential}
        newCredentials={shownCredentials}
        onSelect={handleSelectCredential}
      />
    </Form>
  );
}

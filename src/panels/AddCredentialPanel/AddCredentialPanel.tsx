import { ActionButton, Button } from "@canonical/react-components";
import { Formik } from "formik";
import type { FC } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { shallowEqual } from "react-redux";

import FormikFormData from "components/FormikFormData";
import Panel from "components/Panel";
import PanelInlineErrors from "panels/PanelInlineErrors";
import { usePanelQueryParams } from "panels/hooks";
import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getAddCredential,
  getCloudInfoState,
  getCloudTags,
} from "store/juju/selectors";
import { extractCloudName } from "store/juju/utils/models";
import { addCredential } from "store/middleware/process";
import userCredentialsMiddleware from "store/middleware/source/user-credentials";
import { useAppDispatch, useAppSelector } from "store/store";
import { testId } from "testing/utils";
import { toastNotification } from "utils/toastNotification";

import Fields from "./Fields/Fields";
import { FieldName, type FormFields } from "./Fields/types";
import { Label, TestId } from "./types";
import {
  EMPTY_FORM_FIELDS,
  getCredentialAttrs,
  getValidationSchema,
} from "./utils";

const AddCredentialPanel: FC = () => {
  const formId = useId();
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const { clouds } = useAppSelector(getCloudInfoState);
  const validationSchema = useMemo(() => getValidationSchema(clouds), [clouds]);
  const [isValid, setIsValid] = useState<boolean>(false);
  const [, , handleRemovePanelQueryParams] = usePanelQueryParams<{
    panel: null | string;
  }>({ panel: null });
  const scrollArea = useRef<HTMLDivElement>(null);
  // Compare the tags by value. The cloud info is polled, and the selector returns a new array each
  // time it is updated, even when the tags are the same, which would re-render the panel and re-run
  // the effects that depend on the tags.
  const cloudTags = useAppSelector(getCloudTags, shallowEqual);
  const [submitted, setSubmitted] = useState<{
    cloud: string;
    name: string;
  } | null>(null);
  const [inlineError, setInlineError] = useState<null | string>(null);
  const { running: saving, outcome } = useAppSelector((state) =>
    getAddCredential(state, submitted),
  );

  // Keep the panel open until the outcome is known: close it on success, or display the error so
  // that the form can be corrected and resubmitted.
  useEffect(() => {
    if (!outcome || !submitted || !wsControllerURL) {
      return;
    }
    // The outcome is being handled here so the entry is no longer needed.
    dispatch(jujuActions.clearAddCredential({ ...submitted, wsControllerURL }));
    if ("error" in outcome) {
      setInlineError(outcome.error.message);
      return;
    }
    // TODO: Once implemented, link the newly added credential's details page here.
    toastNotification(<b>Credential {submitted.name} added</b>, "positive");
    // Invalidate the user credentials to ensure we have the most up-to-date information.
    dispatch(
      userCredentialsMiddleware.actions.invalidate({
        wsControllerURL,
        cloudTags,
      }),
    );
    handleRemovePanelQueryParams();
  }, [
    cloudTags,
    dispatch,
    handleRemovePanelQueryParams,
    outcome,
    submitted,
    wsControllerURL,
  ]);

  // Closing is blocked while the credential is being added, otherwise the outcome would be lost.
  const handleClose = (): void => {
    if (!saving) {
      handleRemovePanelQueryParams();
    }
  };

  const handleSubmit = (values: FormFields): void => {
    const cloudType = clouds?.[values[FieldName.CLOUD]]?.type;
    if (!wsControllerURL || !cloudType) {
      return;
    }
    const cloud = extractCloudName(values[FieldName.CLOUD]);
    const name = values[FieldName.NAME];
    setInlineError(null);
    setSubmitted({ cloud, name });
    dispatch(
      addCredential.run({
        wsControllerURL,
        cloud,
        name,
        authType: values[FieldName.AUTH_TYPE],
        attrs: getCredentialAttrs(values, cloudType),
      }),
    );
  };

  return (
    <Panel
      {...testId(TestId.PANEL)}
      drawer={
        <>
          <Button disabled={saving} onClick={handleClose}>
            {Label.CANCEL}
          </Button>
          <ActionButton
            appearance="positive"
            disabled={!isValid || saving}
            form={formId}
            loading={saving}
            type="submit"
          >
            {Label.SUBMIT}
          </ActionButton>
        </>
      }
      className="add-credential-panel"
      contentClassName="u-no-padding"
      onRemovePanelQueryParams={handleClose}
      ref={scrollArea}
      title={Label.TITLE}
      width="unset"
    >
      <PanelInlineErrors
        inlineErrors={[inlineError]}
        scrollArea={scrollArea.current}
      />
      <Formik<FormFields>
        initialValues={EMPTY_FORM_FIELDS}
        validateOnMount
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
      >
        <FormikFormData onValidate={setIsValid} id={formId}>
          <Fields />
        </FormikFormData>
      </Formik>
    </Panel>
  );
};

export default AddCredentialPanel;

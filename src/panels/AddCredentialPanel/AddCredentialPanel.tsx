import { ActionButton, Button } from "@canonical/react-components";
import { Formik } from "formik";
import type { FC } from "react";
import { useId, useMemo, useState } from "react";

import FormikFormData from "components/FormikFormData";
import Panel from "components/Panel";
import { usePanelQueryParams } from "panels/hooks";
import { getWSControllerURL } from "store/general/selectors";
import { getCloudInfoState } from "store/juju/selectors";
import { extractCloudName } from "store/juju/utils/models";
import { addCredential } from "store/middleware/process";
import { useAppDispatch, useAppSelector } from "store/store";
import { testId } from "testing/utils";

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

  return (
    <Panel
      {...testId(TestId.PANEL)}
      drawer={
        <>
          <Button onClick={handleRemovePanelQueryParams}>{Label.CANCEL}</Button>
          <ActionButton
            appearance="positive"
            disabled={!isValid}
            form={formId}
            type="submit"
          >
            {Label.SUBMIT}
          </ActionButton>
        </>
      }
      className="add-credential-panel"
      contentClassName="u-no-padding"
      onRemovePanelQueryParams={handleRemovePanelQueryParams}
      title={Label.TITLE}
      width="unset"
    >
      <Formik<FormFields>
        initialValues={EMPTY_FORM_FIELDS}
        validateOnMount
        validationSchema={validationSchema}
        onSubmit={(values) => {
          const cloudType = clouds?.[values[FieldName.CLOUD]]?.type;
          if (!wsControllerURL || !cloudType) {
            return;
          }
          dispatch(
            addCredential.run({
              wsControllerURL,
              cloud: extractCloudName(values[FieldName.CLOUD]),
              name: values[FieldName.NAME],
              authType: values[FieldName.AUTH_TYPE],
              attrs: getCredentialAttrs(values, cloudType),
            }),
          );
          handleRemovePanelQueryParams();
        }}
      >
        <FormikFormData onValidate={setIsValid} id={formId}>
          <Fields />
        </FormikFormData>
      </Formik>
    </Panel>
  );
};

export default AddCredentialPanel;

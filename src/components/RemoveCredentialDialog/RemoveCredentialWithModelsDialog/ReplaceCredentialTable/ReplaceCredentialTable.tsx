import { CustomSelect, Icon, MainTable } from "@canonical/react-components";
import type { JSX } from "react";

import { Label } from "../../types";

type Props = {
  models: { modelUUID: string; modelName: string }[];
  currentCredentialName: string;
  credentials: { credential: string; name: string }[];
  useSameCredential: boolean;
  newCredentials: Record<string, string>;
  onSelect: (modelUUID: string, credentialTag: string) => void;
};

export default function ReplaceCredentialTable({
  models,
  currentCredentialName,
  credentials,
  useSameCredential,
  newCredentials,
  onSelect,
}: Props): JSX.Element {
  const options = credentials.map(({ credential, name }) => ({
    label: name,
    value: credential,
  }));

  return (
    <MainTable
      className="replace-credential-table"
      headers={[
        {
          content: Label.MODEL_NAME,
          className: "replace-credential-table__model",
        },
        {
          content: Label.CURRENT_CREDENTIAL,
          className: "replace-credential-table__current-credential",
        },
        { content: "", className: "replace-credential-table__arrow" },
        {
          content: Label.NEW_CREDENTIAL,
          className: "replace-credential-table__new-credential",
        },
      ]}
      rows={models.map(({ modelUUID, modelName }) => ({
        key: modelUUID,
        columns: [
          { content: modelName, className: "replace-credential-table__cell" },
          {
            content: currentCredentialName,
            className: "replace-credential-table__cell",
          },
          {
            content: <Icon name="arrow-right" />,
            className: "replace-credential-table__cell u-align--center",
          },
          {
            className:
              "replace-credential-table__cell replace-credential-table__new-credential-cell",
            content:
              useSameCredential && modelUUID !== models[0]?.modelUUID ? (
                <Icon name="arrow-up" />
              ) : (
                <CustomSelect
                  label={`New credential for ${modelName}`}
                  labelClassName="u-off-screen"
                  defaultToggleLabel={Label.SELECT_CREDENTIAL}
                  toggleClassName="u-no-margin--bottom replace-credential-table__picker"
                  searchable="never"
                  options={options}
                  value={newCredentials[modelUUID] ?? ""}
                  onChange={(credentialTag) => {
                    onSelect(modelUUID, credentialTag);
                  }}
                />
              ),
          },
        ],
      }))}
    />
  );
}

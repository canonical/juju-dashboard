import type { CloudState } from "store/juju/types";
import { extractCloudName } from "store/juju/utils/models";
import { externalURLs } from "urls";

import { AUTH_TYPE_SCHEMAS } from "./authTypeSchemas";
import type { AuthTypeField, AuthTypeSchema, SelectOption } from "./types";

const EMPTY_OPTION: SelectOption = {
  label: "",
  value: "",
};

export const toCloudOptions = (
  clouds: CloudState["clouds"],
): SelectOption[] => [
  EMPTY_OPTION,
  ...Object.keys(clouds ?? {}).map((cloudTag) => ({
    value: cloudTag,
    label: extractCloudName(cloudTag),
  })),
];

export const toRegionOptions = (
  clouds: CloudState["clouds"],
  cloudTag: string,
): SelectOption[] => [
  EMPTY_OPTION,
  ...(clouds?.[cloudTag]?.regions ?? []).map(({ name }) => ({
    value: name,
    label: name,
  })),
];

/**
 * Whether there is a field schema for the auth type in the cloud type's schema.
 */
const hasAuthType = (schema: AuthTypeSchema, authType: string): boolean =>
  Object.hasOwn(schema.authTypes, authType);

/**
 * The auth types the cloud supports, limited to those there is a field schema for.
 */
export const toAuthTypeOptions = (
  clouds: CloudState["clouds"],
  cloudTag: string,
): SelectOption[] => {
  const cloud = clouds?.[cloudTag];
  // The cloud type (e.g. "ec2" for an AWS cloud) is what the auth type schemas are keyed on.
  const schema = cloud ? AUTH_TYPE_SCHEMAS[cloud.type] : undefined;
  if (!cloud || !schema) {
    return [];
  }
  return (cloud["auth-types"] ?? [])
    .filter((authType) => hasAuthType(schema, authType))
    .map((authType) => ({
      label: authType,
      value: authType,
    }));
};

export const getAuthTypeFields = (
  cloudType: string,
  authType: string,
): AuthTypeField[] => {
  return AUTH_TYPE_SCHEMAS[cloudType]?.authTypes[authType] ?? [];
};

/**
 * The docs link for an auth type, if there is one. e.g. "AWS access key docs".
 */
export const getAuthTypeDocsLink = (
  cloudType: string,
  authType: string,
): { url: string; label: string } | null => {
  const schema = AUTH_TYPE_SCHEMAS[cloudType];
  if (!schema?.docs || !hasAuthType(schema, authType)) {
    return null;
  }
  const { docs } = schema;
  const anchorPrefix = docs.shared ? "" : `${cloudType}-credential-`;
  return {
    url: externalURLs.cloudAuthType(docs.page, authType, anchorPrefix),
    label: `${docs.name} ${authType.replaceAll("-", " ")} docs`,
  };
};

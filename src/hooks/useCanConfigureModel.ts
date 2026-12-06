import { useParams } from "react-router";

import type { EntityDetailsRoute } from "components/Routes";
import useModelStatus from "hooks/useModelStatus";
import { useCheckPermissions } from "juju/api-hooks";
import type { PermittedResult } from "juju/api-hooks/permissions";
import { JIMMRelation } from "juju/jimm/JIMMV4";
import { getIsJuju, getControllerUserTag } from "store/general/selectors";
import { getActiveUser, getModelUUIDFromList } from "store/juju/selectors";
import { canAdministerModel } from "store/juju/utils/models";
import { useAppSelector } from "store/store";

const useCheckJujuPermissions = (
  modelUUID?: null | string,
  enabled: boolean = false,
): PermittedResult => {
  const activeUser = useAppSelector((state) => getActiveUser(state, modelUUID));
  const modelStatusData = useModelStatus(modelUUID);
  return {
    permitted:
      enabled &&
      !!activeUser &&
      canAdministerModel(activeUser, modelStatusData?.info?.users),
    // This check reads data the model poller fetches, so it never has a request of its own in progress.
    loading: false,
    loaded: !!activeUser && !!modelStatusData?.info,
  };
};

const useCheckJIMMPermissions = (
  modelUUID?: null | string,
  enabled: boolean = false,
  cleanup: boolean = false,
): PermittedResult => {
  const controllerUser = useAppSelector(getControllerUserTag);
  return useCheckPermissions(
    enabled && controllerUser && modelUUID
      ? {
          object: controllerUser,
          relation: JIMMRelation.WRITER,
          target_object: `model-${modelUUID}`,
        }
      : null,
    cleanup,
  );
};

export const useCanConfigureModelWithUUID = (
  cleanup?: boolean,
  modelUUID: null | string = null,
): PermittedResult => {
  const isJuju = useAppSelector(getIsJuju);
  const jujuPermissions = useCheckJujuPermissions(modelUUID, isJuju);
  const jimmPermissions = useCheckJIMMPermissions(modelUUID, !isJuju, cleanup);
  return isJuju ? jujuPermissions : jimmPermissions;
};

const useCanConfigureModel = (
  cleanup?: boolean,
  modelName?: null | string,
  qualifier?: null | string,
): boolean => {
  const params = useParams<EntityDetailsRoute>();
  qualifier ||= params.qualifier;
  modelName ||= params.modelName;
  const modelUUID = useAppSelector((state) =>
    getModelUUIDFromList(state, modelName, qualifier),
  );
  const { permitted } = useCanConfigureModelWithUUID(cleanup, modelUUID);
  return permitted;
};

export default useCanConfigureModel;

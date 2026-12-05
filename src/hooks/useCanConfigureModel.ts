import { useParams } from "react-router";

import type { EntityDetailsRoute } from "components/Routes";
import useModelStatus from "hooks/useModelStatus";
import { useCheckPermissions } from "juju/api-hooks";
import { JIMMRelation } from "juju/jimm/JIMMV4";
import { getIsJuju, getControllerUserTag } from "store/general/selectors";
import { getActiveUser, getModelUUIDFromList } from "store/juju/selectors";
import { canAdministerModel } from "store/juju/utils/models";
import { useAppSelector } from "store/store";

type CanConfigureStatus = {
  canConfigure: boolean;
  loaded: boolean;
};

const useCheckJujuPermissions = (
  modelUUID?: null | string,
  enabled: boolean = false,
): CanConfigureStatus => {
  const activeUser = useAppSelector((state) => getActiveUser(state, modelUUID));
  const modelStatusData = useModelStatus(modelUUID);
  return {
    canConfigure:
      enabled &&
      !!activeUser &&
      canAdministerModel(activeUser, modelStatusData?.info?.users),
    loaded: !!activeUser && !!modelStatusData?.info,
  };
};

const useCheckJIMMPermissions = (
  modelUUID?: null | string,
  enabled: boolean = false,
  cleanup: boolean = false,
): CanConfigureStatus => {
  const controllerUser = useAppSelector(getControllerUserTag);
  const { permitted, loaded } = useCheckPermissions(
    enabled && controllerUser && modelUUID
      ? {
          object: controllerUser,
          relation: JIMMRelation.WRITER,
          target_object: `model-${modelUUID}`,
        }
      : null,
    cleanup,
  );
  return { canConfigure: permitted, loaded };
};

export const useCanConfigureModelStatus = (
  cleanup?: boolean,
  modelUUID: null | string = null,
): CanConfigureStatus => {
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
  return useCanConfigureModelStatus(cleanup, modelUUID).canConfigure;
};

export default useCanConfigureModel;

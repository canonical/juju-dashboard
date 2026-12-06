import { useEffect, useId } from "react";

import { useCheckRelations } from "juju/api-hooks/permissions";
import { JIMMRelation } from "juju/jimm/JIMMV4";
import {
  getActiveUserTag,
  getControllerUserTag,
  getIsJuju,
  getWSControllerURL,
} from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getModelData,
  getModelList,
  getReBACPermissions,
} from "store/juju/selectors";
import { canAdministerModel } from "store/juju/utils/models";
import { useAppDispatch, useAppSelector } from "store/store";
import { getUserName } from "utils";

const useSyncModelsCanConfigure = (modelUUIDs: string[]): void => {
  const dispatch = useAppDispatch();
  const isJuju = useAppSelector(getIsJuju);
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const controllerUser = useAppSelector(getControllerUserTag);
  // The credentials page works on the current controller, so its user is the
  // one to check (getActiveUser looks it up per model instead).
  const activeUserTag = useAppSelector((state) =>
    getActiveUserTag(state, wsControllerURL),
  );
  const modelData = useAppSelector(getModelData);
  const modelList = useAppSelector(getModelList);
  const relations =
    !isJuju && controllerUser && modelUUIDs.length
      ? modelUUIDs.map((modelUUID) => ({
          object: controllerUser,
          relation: JIMMRelation.WRITER,
          target_object: `model-${modelUUID}`,
        }))
      : null;
  const permissions = useAppSelector((state) =>
    getReBACPermissions(state, relations),
  );
  // Each place the relations are checked needs to use a unique ID. The useId
  // hook should return an ID that is unique across the app, but this may need to
  // be replaced with a more robust implementation if there are conflicts.
  const requestId = useId();
  useCheckRelations(requestId, relations, true);

  useEffect(() => {
    if (!wsControllerURL) {
      return;
    }
    modelUUIDs.forEach((modelUUID) => {
      let canConfigure: boolean | null = null;
      if (isJuju) {
        const info = modelData[modelUUID]?.info;
        canConfigure =
          activeUserTag && info
            ? canAdministerModel(getUserName(activeUserTag), info.users)
            : null;
      } else {
        const permission = permissions?.find(
          ({ tuple }) => tuple.target_object === `model-${modelUUID}`,
        );
        // A pending or failed check, or a tuple that returned an error, has no
        // allowed value.
        canConfigure = permission?.loaded ? (permission.allowed ?? null) : null;
      }
      // relations and permissions are rebuilt on every render, so only store
      // values that have changed.
      if (
        canConfigure !== null &&
        canConfigure !== modelList[modelUUID]?.canConfigure
      ) {
        dispatch(
          jujuActions.setModelCanConfigure({
            modelUUID,
            canConfigure,
            wsControllerURL,
          }),
        );
      }
    });
  }, [
    activeUserTag,
    dispatch,
    isJuju,
    modelData,
    modelList,
    modelUUIDs,
    permissions,
    wsControllerURL,
  ]);
};

export default useSyncModelsCanConfigure;

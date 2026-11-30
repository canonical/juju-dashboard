import { useEffect } from "react";
import { shallowEqual } from "react-redux";

import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import { getAddCredentialState, getCloudTags } from "store/juju/selectors";
import userCredentialsMiddleware from "store/middleware/source/user-credentials";
import { useAppDispatch, useAppSelector } from "store/store";
import { toastNotification } from "utils/toastNotification";

export default function useAddCredentialToaster(): void {
  const addCredentialState = useAppSelector(getAddCredentialState);
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const cloudTags = useAppSelector(getCloudTags, shallowEqual);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!wsControllerURL) {
      return;
    }
    // Iterate over all entries in the addCredential state.
    Object.values(addCredentialState).forEach(({ cloud, name, outcome }) => {
      if (!outcome) {
        return;
      }

      // Handle a failed credential addition.
      if ("error" in outcome) {
        toastNotification(
          <>
            <b>Adding credential {name} failed</b>
            <div className="u-capitalise--first-letter">
              {outcome.error.message}
            </div>
          </>,
          "negative",
        );
      } else {
        // Handle a successful credential addition.
        // TODO: Once implemented, link the newly added credential's details page here.
        toastNotification(<b>Credential {name} added</b>, "positive");

        // Invalidate the user credentials to ensure we have the most up-to-date information.
        dispatch(
          userCredentialsMiddleware.actions.invalidate({
            wsControllerURL,
            cloudTags,
          }),
        );
      }

      // The outcome has been handled so the entry is no longer needed.
      dispatch(
        jujuActions.clearAddCredential({ cloud, name, wsControllerURL }),
      );
    });
  }, [addCredentialState, wsControllerURL, cloudTags, dispatch]);
}

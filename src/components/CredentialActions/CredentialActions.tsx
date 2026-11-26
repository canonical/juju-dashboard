import {
  Button,
  ContextualMenu,
  Icon,
  usePortal,
} from "@canonical/react-components";
import type { FC } from "react";

import RemoveCredentialDialog from "components/RemoveCredentialDialog";
import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import { useAppDispatch, useAppSelector } from "store/store";

import { Label } from "./types";

type Props = {
  credentialTag: string;
  credentialName: string;
  modelCount?: number;
};

const CredentialActions: FC<Props> = ({
  credentialTag,
  credentialName,
  modelCount,
}: Props) => {
  // The dialog closes itself, so it can close the review panel first on Escape
  // and stay open while the panel is used.
  const { openPortal, closePortal, isOpen, Portal } = usePortal({
    closeOnOutsideClick: false,
    closeOnEsc: false,
  });
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);

  return (
    <>
      {isOpen && (
        <Portal>
          <RemoveCredentialDialog
            credentialTag={credentialTag}
            credentialName={credentialName}
            modelCount={modelCount}
            closePortal={closePortal}
          />
        </Portal>
      )}
      <ContextualMenu
        toggleAppearance="base"
        toggleClassName="u-no-margin--bottom is-dense"
        toggleLabel={
          <Icon
            name="contextual-menu"
            className="p-contextual-menu__indicator"
          />
        }
        toggleProps={{
          hasIcon: true,
          "aria-label": Label.TOGGLE,
        }}
        children={(handleClose) => (
          <Button
            className="p-contextual-menu__link"
            role="menuitem"
            hasIcon
            onClick={(event) => {
              event.stopPropagation();
              handleClose();
              if (wsControllerURL) {
                dispatch(
                  jujuActions.clearRemoveCredential({
                    credentialTag,
                    wsControllerURL,
                  }),
                );
              }
              dispatch(jujuActions.clearSelectedModelsForDestruction());
              openPortal(event);
            }}
          >
            <Icon name="delete" />
            <span>{Label.REMOVE}</span>
          </Button>
        )}
      />
    </>
  );
};

export default CredentialActions;

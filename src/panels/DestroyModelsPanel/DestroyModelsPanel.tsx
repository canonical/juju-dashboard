import {
  Accordion,
  Button,
  Switch,
  usePortal,
} from "@canonical/react-components";
import { type FC, useRef, useState } from "react";

import BulkDestroyModelDialog from "components/BulkDestroyModelDialog/BulkDestroyModelDialog";
import DestroyModelDialog from "components/DestroyModelDialog";
import Panel from "components/Panel";
import useModelDestructionData from "hooks/useModelDestructionData";
import { usePanelQueryParams } from "panels/hooks";
import { getWSControllerURL } from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import { getSelectedModelsForDestruction } from "store/juju/selectors";
import type { ModelSelectionParams } from "store/juju/types";
import { pluralize } from "store/juju/utils/models";
import { useAppDispatch, useAppSelector } from "store/store";
import { formatBulkDestructionData } from "utils/formatBulkDestructionData";
import { isModelEmpty } from "utils/isModelEmpty";

import AccordionContent from "./AccordionContent/AccordionContent";
import AccordionTitle from "./AccordionTitle/AccordionTitle";
import { Label } from "./types";

const DestroyModelsPanel: FC = () => {
  const dispatch = useAppDispatch();
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const selectedModels = useAppSelector(getSelectedModelsForDestruction);
  const selectedModelUUIDs = selectedModels.map(({ modelUUID }) => modelUUID);
  const destructionData = useModelDestructionData(selectedModelUUIDs);
  const [expandedKey, setExpandedKey] = useState<string>("model-0");
  const [markEmptyReviewed, setMarkEmptyReviewed] = useState(false);
  // Empty models that were already reviewed before the auto-review toggle was switched on.
  const [manuallyReviewedEmptyModels, setManuallyReviewedEmptyModels] =
    useState<ModelSelectionParams[]>([]);
  const [, , handleRemovePanelQueryParams] = usePanelQueryParams<{
    panel: null | string;
  }>({ panel: null });
  const panelRef = useRef<HTMLDivElement>(null);
  const {
    openPortal,
    closePortal,
    isOpen: showDestroyDialog,
    Portal,
  } = usePortal();

  const handleClose = (): void => {
    dispatch(jujuActions.clearSelectedModelsForDestruction());
    handleRemovePanelQueryParams();
  };

  const modelWord = pluralize(selectedModels.length, "model");
  const { destroyable, skipped, reviewed } =
    formatBulkDestructionData(selectedModels);
  const emptyModelUUIDs = selectedModelUUIDs.filter((modelUUID) =>
    isModelEmpty(destructionData[modelUUID]),
  );

  const handleMarkEmptyModelsReviewed = (): void => {
    if (!wsControllerURL) {
      return;
    }

    // Only act on empty models that weren't already reviewed.
    const modelsToToggle = emptyModelUUIDs.filter(
      (uuid) =>
        !manuallyReviewedEmptyModels.some(
          ({ modelUUID }) => modelUUID === uuid,
        ),
    );

    // Save the list of manually reviewed empty models locally if the toggle is switched ON.
    if (!markEmptyReviewed) {
      setManuallyReviewedEmptyModels(
        reviewed.filter(({ modelUUID }) =>
          isModelEmpty(destructionData[modelUUID]),
        ),
      );
    } else {
      // Clear the locally stored list of manually reviewed empty models.
      setManuallyReviewedEmptyModels([]);
    }

    dispatch(
      jujuActions.toggleModelsReviewedForDestruction({
        modelUUIDs: modelsToToggle,
        reviewed: !markEmptyReviewed,
        wsControllerURL,
      }),
    );
    setMarkEmptyReviewed((prev) => !prev);
  };

  return (
    <>
      {showDestroyDialog && (
        <Portal>
          {destroyable.length === 1 ? (
            <DestroyModelDialog
              modelName={destroyable[0].modelName}
              modelUUID={destroyable[0].modelUUID}
              closePortal={closePortal}
              afterConfirmClicked={handleClose}
              cancelButtonLabel="Back to review"
            />
          ) : (
            <BulkDestroyModelDialog
              closePortal={closePortal}
              afterConfirmClicked={handleClose}
            />
          )}
        </Portal>
      )}
      <Panel
        ref={panelRef}
        onRemovePanelQueryParams={handleClose}
        checkCanClose={() => !showDestroyDialog}
        title={`Review ${selectedModels.length} ${modelWord}`}
        width="unset"
        contentClassName="no-indent u-no-padding--bottom"
        className="destroy-models-panel"
        drawer={
          <div className="destroy-models-panel__actions">
            <div className="u-align--left">
              {`${reviewed.length}/${destroyable.length} Reviewed`}
              {skipped.length > 0 ? `, ${skipped.length} Skipped.` : null}
            </div>
            <span>
              <Button
                appearance="base"
                className="u-no-margin--bottom"
                type="button"
                onClick={handleClose}
              >
                {Label.CANCEL}
              </Button>
              <Button
                appearance="negative"
                className="u-no-margin--bottom"
                type="submit"
                disabled={destroyable.length === 0}
                onClick={openPortal}
              >
                {Label.COMPLETE_REVIEW_DESTROY}
              </Button>
            </span>
          </div>
        }
      >
        <div className="destroy-models-panel__review-warning">
          By destroying {selectedModels.length} {modelWord} you will also be
          destroying all applications, machines and storage within. Review
          before continuing
        </div>
        {emptyModelUUIDs.length > 0 ? (
          <Switch
            label={Label.MARK_EMPTY_REVIEWED}
            checked={markEmptyReviewed}
            onChange={handleMarkEmptyModelsReviewed}
          />
        ) : null}
        <Accordion
          className="destroy-models-panel__accordion"
          expanded={expandedKey}
          externallyControlled
          onExpandedChange={setExpandedKey}
          sections={selectedModels.map(({ modelUUID, modelName }, index) => ({
            key: `model-${index}`,
            title: (
              <AccordionTitle
                modelUUID={modelUUID}
                modelName={modelName}
                destructionData={destructionData[modelUUID]}
              />
            ),
            content: (
              <AccordionContent
                modelUUID={modelUUID}
                destructionData={destructionData[modelUUID]}
                onModelReviewed={() => {
                  const nextIndex = index + 1;
                  setExpandedKey(
                    nextIndex < selectedModels.length
                      ? `model-${nextIndex}`
                      : "",
                  );
                  // The reviewed section is now hidden, so move focus to the
                  // next model's title, or this one's if it was the last.
                  const titles =
                    panelRef.current?.querySelectorAll<HTMLButtonElement>(
                      '[role="tab"]',
                    );
                  (titles?.[nextIndex] ?? titles?.[index])?.focus();
                }}
              />
            ),
          }))}
        />
      </Panel>
    </>
  );
};

export default DestroyModelsPanel;

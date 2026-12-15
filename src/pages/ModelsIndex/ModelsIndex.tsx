import {
  Button,
  ContextualMenu,
  EmptyState,
  Icon,
  Notification as ReactNotification,
  SearchAndFilter,
  Tooltip,
  usePortal,
} from "@canonical/react-components";
import type { SearchAndFilterChip } from "@canonical/react-components/dist/components/SearchAndFilter/types";
import classNames from "classnames";
import type { JSX, ReactNode } from "react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import ChipGroup from "components/ChipGroup";
import DestroyModelDialog from "components/DestroyModelDialog";
import LoadingSpinner from "components/LoadingSpinner";
import ModelTable from "components/ModelTable";
import { VALID_MODEL_GROUPINGS } from "consts";
import { useCanAddModel } from "hooks/useCanAddModel";
import useModelAttributes from "hooks/useModelAttributes";
import { useQueryParams } from "hooks/useQueryParams";
import useWindowTitle from "hooks/useWindowTitle";
import { useCheckRelations } from "juju/api-hooks/permissions";
import { JIMMRelation } from "juju/jimm/JIMMV4";
import MainContent from "layout/MainContent";
import {
  getControllerUserTag,
  getWSControllerURL,
} from "store/general/selectors";
import { actions as jujuActions } from "store/juju";
import {
  getFilteredModelData,
  getGroupedModelStatusCounts,
  getModelData,
  getModelList,
  getModelListLoaded,
  getModelsError,
  getModelUUIDs,
  getSelectedModelsForDestruction,
  hasModels,
} from "store/juju/selectors";
import { DestroyBlockedReason } from "store/juju/types";
import { getDestroyBlockedReason, pluralize } from "store/juju/utils/models";
import { useAppDispatch, useAppSelector } from "store/store";
import { testId } from "testing/utils";
import type { ModelsGroupedBy } from "urls";
import urls, { externalURLs } from "urls";

import { Label, TestId } from "./types";

// spell-checker:words groupedby

export default function Models(): JSX.Element {
  useWindowTitle("Models");
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [selectedModelUUIDs, setSelectedModelUUIDs] = useState<string[]>([]);
  const selectedModelsForDestruction = useAppSelector(
    getSelectedModelsForDestruction,
  );
  const [, setPanelQs] = useQueryParams<{ panel: null | string }>({
    panel: null,
  });
  const {
    openPortal,
    closePortal,
    isOpen: showDestroyDialog,
    Portal,
  } = usePortal();

  const [queryParams, setQueryParams] = useQueryParams<{
    groupedby: string;
    cloud: string[];
    owner: string[];
    region: string[];
    credential: string[];
    custom: string[];
  }>({
    groupedby: "status",
    cloud: [],
    owner: [],
    region: [],
    credential: [],
    custom: [],
  });
  const filters = {
    cloud: queryParams.cloud,
    owner: queryParams.owner,
    region: queryParams.region,
    credential: queryParams.credential,
    custom: queryParams.custom,
  };

  const modelsError = useAppSelector(getModelsError);
  const modelsLoaded = useAppSelector(getModelListLoaded);
  const hasSomeModels = useAppSelector(hasModels);
  const modelData = useAppSelector(getModelData);
  const modelList = useAppSelector(getModelList);
  const wsControllerURL = useAppSelector(getWSControllerURL);
  const filteredModelData = useAppSelector((state) =>
    getFilteredModelData(state, filters),
  );
  const modelUUIDs = useAppSelector(getModelUUIDs);
  const { clouds, regions, owners, credentials } =
    useModelAttributes(modelData);
  const controllerUser = useAppSelector(getControllerUserTag);
  // Each place the relations are checked needs to use a unique ID. The useId
  // hook should return an ID that is unique across the app, but this may need to
  // be replaced with a more robust implementation if there are conflicts.
  const requestId = useId();
  const relations =
    controllerUser && modelUUIDs.length
      ? modelUUIDs.map((modelUUID) => ({
          object: controllerUser,
          relation: JIMMRelation.ADMINISTRATOR,
          target_object: `model-${modelUUID}`,
        }))
      : null;
  useCheckRelations(requestId, relations, true);
  const canCreateModels = useCanAddModel();

  const models = useMemo(
    () => Object.values(filteredModelData),
    [filteredModelData],
  );

  // Sync selected model UUIDs with the models selected for destruction in the store.
  // This helps in clearing local state once the store's selection is cleared.
  useEffect(() => {
    if (selectedModelsForDestruction.length === 0) {
      setSelectedModelUUIDs([]);
    }
  }, [selectedModelsForDestruction]);

  const handleReviewAndDestroy = useCallback(() => {
    if (selectedModelUUIDs.length === 1) {
      // Single model: open the existing per-model dialog directly.
      openPortal();
    } else {
      // Multiple models: seed the store and open the destroy models panel.
      if (wsControllerURL) {
        dispatch(
          jujuActions.selectModelsForDestruction({
            models: selectedModelUUIDs.map((modelUUID) => {
              const data = modelData[modelUUID];
              const destroyBlockedReason = getDestroyBlockedReason(
                data,
                modelList[modelUUID]?.canConfigure,
              );
              return {
                modelUUID,
                modelName: data?.model.name ?? modelUUID,
                destroyBlockedReason,
                skipped: destroyBlockedReason !== null,
              };
            }),
            wsControllerURL,
          }),
        );
      }
      setPanelQs({ panel: "destroy-models" }, { replace: true });
    }
  }, [
    selectedModelUUIDs,
    openPortal,
    dispatch,
    setPanelQs,
    wsControllerURL,
    modelData,
    modelList,
  ]);
  const groupBy: ModelsGroupedBy = useMemo(() => {
    if (
      (VALID_MODEL_GROUPINGS as readonly string[]).includes(
        queryParams.groupedby,
      )
    ) {
      return queryParams.groupedby as ModelsGroupedBy;
    }
    return "status";
  }, [queryParams.groupedby]);

  // Generate chips from available model data
  const generateChips = (
    lead: string,
    values: string[],
  ): SearchAndFilterChip[] => {
    const chipValues: SearchAndFilterChip[] = [];
    values.forEach((value) => {
      chipValues.push({ lead, value });
    });
    return chipValues;
  };

  const { blocked, alert, running } = useAppSelector(
    getGroupedModelStatusCounts,
  );

  let activeFilters: Record<string, string[]> = {};

  const isObjectsEqual = (
    obj1: Record<string, unknown>,
    obj2: Record<string, unknown>,
  ): boolean => JSON.stringify(obj1) === JSON.stringify(obj2);

  const existingSearchData: SearchAndFilterChip[] = [];
  for (const [lead, values] of Object.entries(filters)) {
    values.forEach((value) => {
      if (value) {
        existingSearchData.push({ lead, value });
      }
    });
  }

  const modelCount = blocked + alert + running;

  let content: ReactNode = null;
  if (!modelsLoaded && !modelsError) {
    return <LoadingSpinner />;
  } else if (!hasSomeModels) {
    content = (
      <EmptyState
        title={Label.NOT_FOUND}
        image={
          <img src="https://assets.ubuntu.com/v1/b45bdc41-model.svg" alt="" />
        }
      >
        <p className="u-no-margin--bottom u-sv1--top">
          Learn about <a href={externalURLs.addModel}>adding models</a> or{" "}
          <a href={externalURLs.modelAccess}>granting access</a> to existing
          models.
        </p>
      </EmptyState>
    );
  } else {
    content = (
      <>
        <span className="models__controls" data-disabled={modelCount === 0}>
          <SearchAndFilter
            filterPanelData={[
              {
                id: 0,
                heading: "Cloud",
                chips: generateChips("Cloud", clouds),
              },
              {
                id: 1,
                heading: "Region",
                chips: generateChips("Region", regions),
              },
              {
                id: 2,
                heading: "Owner",
                chips: generateChips("Owner", owners),
              },
              {
                id: 3,
                heading: "Credential",
                chips: generateChips("Credential", credentials),
              },
            ]}
            existingSearchData={existingSearchData}
            returnSearchData={(searchData) => {
              // Reset active filters
              activeFilters = {
                cloud: [],
                owner: [],
                region: [],
                credential: [],
                custom: [],
              };

              // Loop search data and pull out each filter
              if (searchData.length) {
                searchData.forEach(({ lead, value }) => {
                  const chipLead = lead ? lead.toLowerCase() : "custom";
                  if (!(chipLead in activeFilters)) {
                    activeFilters[chipLead] = [];
                  }
                  activeFilters[chipLead].push(value);
                });
              }
              if (!isObjectsEqual(activeFilters, filters)) {
                setQueryParams(activeFilters);
              }
            }}
          />
          <span className="u-flex u-flex-items-center u-flex--gap-small">
            <span>{Label.GROUP_BY}</span>
            <ContextualMenu
              constrainPanelWidth
              dropdownClassName="models__group-by-menu"
              hasToggleIcon
              position="left"
              toggleClassName="u-no-margin--bottom u-capitalise"
              toggleLabel={groupBy}
              toggleProps={{
                "aria-label": `${Label.GROUP_BY} ${groupBy}`,
              }}
              links={VALID_MODEL_GROUPINGS.map((group) => ({
                children: group,
                key: group,
                onClick: (): void => {
                  setQueryParams({ groupedby: group });
                },
                role: "menuitemradio",
                "aria-checked": group === groupBy,
                className: "u-capitalise",
              }))}
            />
          </span>
        </span>
        <div className={classNames("models", `${groupBy}-group`)}>
          <ChipGroup chips={{ blocked, alert, running }} />
          <ModelTable
            models={models}
            groupBy={groupBy}
            onSelectionChange={setSelectedModelUUIDs}
          />
        </div>
      </>
    );
  }

  // We don't show the tooltip for models with CMRs as a detailed reason is provided in the modal.
  let reviewAndDestroyTooltip: null | string = null;
  if (selectedModelUUIDs.length === 1) {
    const destroyBlockedReason = getDestroyBlockedReason(
      modelData[selectedModelUUIDs[0]],
      modelList[selectedModelUUIDs[0]]?.canConfigure,
    );
    if (destroyBlockedReason === DestroyBlockedReason.IS_CONTROLLER) {
      reviewAndDestroyTooltip = Label.TOOLTIP_CONTROLLER_MODEL;
    } else if (destroyBlockedReason === DestroyBlockedReason.NO_ACCESS) {
      reviewAndDestroyTooltip = Label.TOOLTIP_NO_ACCESS;
    }
  }

  const reviewAndDestroyButton: ReactNode = (
    <Button
      appearance="secondary"
      className="u-no-margin--bottom"
      hasIcon
      disabled={
        selectedModelUUIDs.length === 0 || reviewAndDestroyTooltip !== null
      }
      onClick={handleReviewAndDestroy}
    >
      <Icon name="delete" />
      <span>
        {selectedModelUUIDs.length > 1
          ? `${Label.REVIEW_AND_DESTROY} ${selectedModelUUIDs.length} ${pluralize(selectedModelUUIDs.length, "model")}`
          : Label.DESTROY_MODEL}
      </span>
    </Button>
  );

  return (
    <MainContent
      {...testId(TestId.COMPONENT)}
      contentClassName="models__content"
      title={
        <div className="models__header">
          <span className="u-show--large">{Label.TITLE}</span>
          <span>
            {reviewAndDestroyTooltip ? (
              <Tooltip
                message={reviewAndDestroyTooltip}
                position="btm-center"
                className="u-sh2--right"
              >
                {reviewAndDestroyButton}
              </Tooltip>
            ) : (
              reviewAndDestroyButton
            )}
            <Button
              appearance="positive"
              className="u-no-margin--bottom"
              hasIcon
              disabled={!canCreateModels}
              onClick={() => void navigate(urls.models.addModel)}
            >
              <Icon name="plus" light />
              <span>Add model</span>
            </Button>
          </span>
        </div>
      }
      titleComponent="div"
      titleClassName="u-no-max-width u-full-width"
    >
      {showDestroyDialog && selectedModelUUIDs.length === 1 && (
        <Portal>
          <DestroyModelDialog
            modelUUID={selectedModelUUIDs[0]}
            modelName={
              modelData[selectedModelUUIDs[0]]?.model.name ??
              selectedModelUUIDs[0]
            }
            closePortal={closePortal}
          />
        </Portal>
      )}
      {modelsError ? (
        <ReactNotification severity="negative" title="Error">
          {modelsError} Try{" "}
          <Button
            appearance="link"
            onClick={() => {
              window.location.reload();
            }}
          >
            refreshing
          </Button>{" "}
          the page.
        </ReactNotification>
      ) : null}
      {content}
    </MainContent>
  );
}

import {
  Button,
  CustomSelect,
  Icon,
  Input,
  MainTable,
  useListener,
} from "@canonical/react-components";
import type { ChangeEvent, JSX } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { pluralize } from "store/juju/utils/models";

import { Label } from "../../types";

// The page size until the dialog has been measured.
const UNMEASURED_ROWS = 3;
// The dialog mustn't scroll, so a page only holds the rows that fit, but it
// always shows at least one.
const MIN_ROWS = 1;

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
  const tableRef = useRef<HTMLTableElement>(null);
  const [pageSize, setPageSize] = useState(UNMEASURED_ROWS);
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(models.length / pageSize));
  // A taller page size or a typed page can leave the page past the end, so move
  // it back to the last page and keep it there if the pages grow again.
  if (page > pageCount) {
    setPage(pageCount);
  }
  const pageModels = models.slice((page - 1) * pageSize, page * pageSize);
  const options = credentials.map(({ credential, name }) => ({
    label: name,
    value: credential,
  }));

  // Fit as many rows as the dialog has room for once the rest of it is taken
  // out, so the dialog doesn't overflow.
  const fitPageSize = useCallback(() => {
    const dialog = tableRef.current?.closest<HTMLElement>('[role="dialog"]');
    const tbody = tableRef.current?.tBodies[0];
    const rowHeight = tbody?.querySelector("tr")?.offsetHeight;
    if (!dialog || !tbody || !rowHeight) {
      return;
    }
    const otherParts = dialog.scrollHeight - tbody.offsetHeight;
    // The dialog's max-height is a calc() that the browser can't give back in
    // pixels, so let the dialog grow to it for a moment and measure it.
    dialog.style.height = "100vh";
    const maxHeight = dialog.getBoundingClientRect().height;
    dialog.style.removeProperty("height");
    setPageSize(
      Math.max(MIN_ROWS, Math.floor((maxHeight - otherParts) / rowHeight)),
    );
  }, []);

  // Fit the rows again when part of the dialog changes size.
  const resizeObserver = useMemo(
    () => new ResizeObserver(fitPageSize),
    [fitPageSize],
  );

  // Fit the rows again when the window is resized. This isn't throttled, as the
  // throttle can drop the last resize event and fitting the rows is cheap.
  useListener(window, fitPageSize, "resize", false, true);

  useEffect(() => {
    fitPageSize();
    // Notifications shown or hidden in the dialog change the room left for
    // rows. The dialog's parts are watched rather than the dialog, which stops
    // resizing once it reaches its max-height.
    const dialog = tableRef.current?.closest('[role="dialog"]');
    Array.from(dialog?.children ?? []).forEach((part) => {
      resizeObserver.observe(part);
    });
    return (): void => {
      resizeObserver.disconnect();
    };
  }, [fitPageSize, resizeObserver]);

  const handlePageInput = (event: ChangeEvent<HTMLInputElement>): void => {
    const typedPage = parseInt(event.target.value);
    // Clearing the page number gives NaN, which would show an empty page.
    if (!Number.isNaN(typedPage)) {
      setPage(Math.max(typedPage, 1));
    }
  };

  const handlePageKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>,
  ): void => {
    // The page changes as it's typed, so Enter mustn't submit a form around the
    // table, such as the one that replaces the credential.
    if (event.key === "Enter") {
      event.preventDefault();
    }
  };

  return (
    <>
      <MainTable
        ref={tableRef}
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
        rows={pageModels.map(({ modelUUID, modelName }, index) => ({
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
                useSameCredential && index > 0 ? (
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
      {models.length ? (
        <nav
          aria-label={Label.PAGINATION}
          className="replace-credential-table__pagination"
        >
          <span className="replace-credential-table__pagination-description">
            Showing {pageModels.length} out of {models.length}{" "}
            {pluralize(models.length, "item")}
          </span>
          <Button
            appearance="base"
            aria-label={Label.PREVIOUS_PAGE}
            className="u-no-margin"
            disabled={page === 1}
            hasIcon
            onClick={() => {
              setPage(page - 1);
            }}
            type="button"
          >
            <Icon name="chevron-left" />
          </Button>
          <Input
            className="u-no-margin--bottom replace-credential-table__page-input"
            disabled={pageCount === 1}
            label={Label.PAGE}
            labelClassName="u-no-margin--bottom"
            max={pageCount}
            min={1}
            onChange={handlePageInput}
            onKeyDown={handlePageKeyDown}
            type="number"
            value={page}
            wrapperClassName="replace-credential-table__page"
          />
          <span>of {pageCount}</span>
          <Button
            appearance="base"
            aria-label={Label.NEXT_PAGE}
            className="u-no-margin replace-credential-table__next-page"
            disabled={page === pageCount}
            hasIcon
            onClick={() => {
              setPage(page + 1);
            }}
            type="button"
          >
            <Icon name="chevron-right" />
          </Button>
        </nav>
      ) : null}
    </>
  );
}

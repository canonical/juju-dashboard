import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FormEvent } from "react";

import { renderComponent } from "testing/utils";

import { Label } from "../../types";

import ReplaceCredentialTable from "./ReplaceCredentialTable";

describe("ReplaceCredentialTable", () => {
  const models = [
    { modelUUID: "abc123", modelName: "model1" },
    { modelUUID: "def456", modelName: "model2" },
  ];
  const credentials = [
    { credential: "cloudcred-aws_admin_other", name: "other" },
    { credential: "cloudcred-aws_eggman@external_shared", name: "shared" },
  ];
  // Without a dialog to measure, a page holds three rows, so ten
  // models make four pages.
  const tenModels = Array.from({ length: 10 }, (_, index) => ({
    modelUUID: `uuid${index + 1}`,
    modelName: `model${index + 1}`,
  }));

  it("lists each model with its current credential and the credential picked for it", () => {
    renderComponent(
      <ReplaceCredentialTable
        models={models}
        currentCredentialName="default"
        credentials={credentials}
        useSameCredential={false}
        newCredentials={{ def456: "cloudcred-aws_admin_other" }}
        onSelect={vi.fn()}
      />,
    );
    const rows = screen.getAllByRole("row");
    expect(within(rows[0]).getAllByRole("columnheader")).toHaveLength(4);
    expect(rows[0]).toHaveTextContent(
      `${Label.MODEL_NAME}${Label.CURRENT_CREDENTIAL}${Label.NEW_CREDENTIAL}`,
    );
    expect(rows[1]).toHaveTextContent("model1default");
    expect(
      within(rows[1]).getByRole("button", {
        name: "New credential for model1",
      }),
    ).toHaveTextContent(Label.SELECT_CREDENTIAL);
    expect(rows[2]).toHaveTextContent("model2default");
    expect(
      within(rows[2]).getByRole("button", {
        name: "New credential for model2",
      }),
    ).toHaveTextContent("other");
  });

  it("reports the credential picked for a model", async () => {
    const onSelect = vi.fn();
    renderComponent(
      <ReplaceCredentialTable
        models={models}
        currentCredentialName="default"
        credentials={credentials}
        useSameCredential={false}
        newCredentials={{}}
        onSelect={onSelect}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", {
        name: "New credential for model2",
      }),
    );
    await userEvent.click(screen.getByRole("option", { name: "shared" }));
    expect(onSelect).toHaveBeenCalledExactlyOnceWith(
      "def456",
      "cloudcred-aws_eggman@external_shared",
    );
  });

  it("shows a picker in the first row of every page when using the same credential for all", async () => {
    renderComponent(
      <ReplaceCredentialTable
        models={tenModels.slice(0, 6)}
        currentCredentialName="default"
        credentials={credentials}
        useSameCredential={true}
        newCredentials={{}}
        onSelect={vi.fn()}
      />,
    );
    expect(
      screen.getAllByRole("button", { name: /New credential for/ }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "New credential for model1" }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: Label.NEXT_PAGE }),
    );
    expect(
      screen.getAllByRole("button", { name: /New credential for/ }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: "New credential for model4" }),
    ).toBeInTheDocument();
  });

  describe("fitting the rows to the dialog", () => {
    const { innerHeight } = window;
    const resizeObserver = globalThis.ResizeObserver;
    const { getBoundingClientRect } = Element.prototype;
    // The space the dialog's max-height leaves around it in the window.
    let dialogGap: number;
    const twentyModels = Array.from({ length: 20 }, (_, index) => ({
      modelUUID: `uuid${index + 1}`,
      modelName: `model${index + 1}`,
    }));

    beforeEach(() => {
      // As on a narrow screen, the dialog's max-height leaves a 32px gap, so
      // with each row 50px and the rest of the dialog 300px, a page holds
      // (window height - 32px gap - 300px) / 50px rows.
      dialogGap = 32;
      // The dialog only reaches its max-height while it is stretched to be
      // measured.
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function (this: Element) {
          const rect = getBoundingClientRect.call(this);
          if (
            this instanceof HTMLElement &&
            this.getAttribute("role") === "dialog" &&
            this.style.height === "100vh"
          ) {
            return { ...rect.toJSON(), height: window.innerHeight - dialogGap };
          }
          return rect;
        },
      );
      vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this instanceof HTMLTableRowElement ? 50 : 0;
        },
      );
      // A notification in the dialog adds 100px to the rest of the dialog.
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(
        function (this: Element) {
          if (this.getAttribute("role") !== "dialog") {
            return 0;
          }
          return this.textContent?.includes("Notification") ? 400 : 300;
        },
      );
    });

    afterEach(() => {
      window.innerHeight = innerHeight;
      globalThis.ResizeObserver = resizeObserver;
      vi.restoreAllMocks();
    });

    it("fits as many rows as the window has room for", async () => {
      window.innerHeight = 1000;
      renderComponent(
        <div role="dialog">
          <div>
            <ReplaceCredentialTable
              models={twentyModels}
              currentCredentialName="default"
              credentials={credentials}
              useSameCredential={false}
              newCredentials={{}}
              onSelect={vi.fn()}
            />
          </div>
        </div>,
      );
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(13);
      // A shorter window fits fewer rows.
      window.innerHeight = 600;
      fireEvent(window, new Event("resize"));
      await waitFor(() => {
        expect(
          within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
        ).toHaveLength(5);
      });
    });

    it("fits the rows to the dialog's real max height, not the window's", () => {
      // As on a wide screen, the dialog's max-height leaves a 64px gap.
      dialogGap = 64;
      window.innerHeight = 1000;
      renderComponent(
        <div role="dialog">
          <div>
            <ReplaceCredentialTable
              models={twentyModels}
              currentCredentialName="default"
              credentials={credentials}
              useSameCredential={false}
              newCredentials={{}}
              onSelect={vi.fn()}
            />
          </div>
        </div>,
      );
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(12);
    });

    it("shows one row when nothing fits", () => {
      window.innerHeight = 200;
      renderComponent(
        <div role="dialog">
          <div>
            <ReplaceCredentialTable
              models={twentyModels}
              currentCredentialName="default"
              credentials={credentials}
              useSameCredential={false}
              newCredentials={{}}
              onSelect={vi.fn()}
            />
          </div>
        </div>,
      );
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(1);
    });

    it("fits the rows again when the dialog's content grows", () => {
      let resized: () => void = vi.fn();
      const observed: Element[] = [];
      globalThis.ResizeObserver = vi.fn(function (callback: () => void) {
        resized = callback;
        return {
          observe: (element: Element): void => {
            observed.push(element);
          },
          unobserve: vi.fn(),
          disconnect: vi.fn(),
        };
      }) as unknown as typeof ResizeObserver;
      window.innerHeight = 700;
      renderComponent(
        <div role="dialog">
          <div>
            <ReplaceCredentialTable
              models={twentyModels}
              currentCredentialName="default"
              credentials={credentials}
              useSameCredential={false}
              newCredentials={{}}
              onSelect={vi.fn()}
            />
          </div>
        </div>,
      );
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(7);
      // A notification is shown inside the dialog's content.
      const dialog = screen.getByRole("dialog");
      const notification = document.createElement("p");
      notification.textContent = "Notification";
      act(() => {
        dialog.firstElementChild?.prepend(notification);
      });
      // The dialog is at its max-height, so the browser only reports the
      // resize to an observer watching the part inside it that grew.
      act(() => {
        if (
          observed.some(
            (element) => element !== dialog && element.contains(notification),
          )
        ) {
          resized();
        }
      });
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(5);
    });

    it("keeps the page in range when the number of pages changes", async () => {
      window.innerHeight = 600;
      renderComponent(
        <div role="dialog">
          <div>
            <ReplaceCredentialTable
              models={twentyModels}
              currentCredentialName="default"
              credentials={credentials}
              useSameCredential={false}
              newCredentials={{}}
              onSelect={vi.fn()}
            />
          </div>
        </div>,
      );
      const pageInput = screen.getByRole("spinbutton", { name: Label.PAGE });
      // Ask for page 9 of 4, which shows page 4.
      await userEvent.type(pageInput, "9", {
        initialSelectionStart: 0,
        initialSelectionEnd: 1,
      });
      expect(pageInput).toHaveValue(4);
      // Grow the pages to 13 rows, which leaves two pages.
      window.innerHeight = 1000;
      fireEvent(window, new Event("resize"));
      await waitFor(() => {
        expect(pageInput).toHaveValue(2);
      });
      // Shrinking back to four pages stays on page 2.
      window.innerHeight = 600;
      fireEvent(window, new Event("resize"));
      await waitFor(() => {
        expect(screen.getByText("of 4")).toBeInTheDocument();
      });
      expect(pageInput).toHaveValue(2);
    });
  });

  describe("paging", () => {
    it("shows the first page in a pagination landmark", () => {
      renderComponent(
        <ReplaceCredentialTable
          models={tenModels}
          currentCredentialName="default"
          credentials={credentials}
          useSameCredential={false}
          newCredentials={{}}
          onSelect={vi.fn()}
        />,
      );
      const pagination = screen.getByRole("navigation", {
        name: Label.PAGINATION,
      });
      expect(pagination).toHaveTextContent("Showing 3 out of 10 items");
      expect(
        within(pagination).getByRole("spinbutton", { name: Label.PAGE }),
      ).toHaveValue(1);
      expect(within(pagination).getByText("of 4")).toBeInTheDocument();
      expect(
        within(pagination).getByRole("button", { name: Label.PREVIOUS_PAGE }),
      ).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.queryByRole("combobox", { name: /items per page/i }),
      ).not.toBeInTheDocument();
    });

    it("counts a single model as one item and shows its page number", () => {
      renderComponent(
        <ReplaceCredentialTable
          models={tenModels.slice(0, 1)}
          currentCredentialName="default"
          credentials={credentials}
          useSameCredential={false}
          newCredentials={{}}
          onSelect={vi.fn()}
        />,
      );
      expect(screen.getByText("Showing 1 out of 1 item")).toBeInTheDocument();
      expect(screen.getByRole("spinbutton", { name: Label.PAGE })).toHaveValue(
        1,
      );
    });

    it("goes forward to the last page, where the next page button is disabled", async () => {
      renderComponent(
        <ReplaceCredentialTable
          models={tenModels}
          currentCredentialName="default"
          credentials={credentials}
          useSameCredential={false}
          newCredentials={{}}
          onSelect={vi.fn()}
        />,
      );
      const next = screen.getByRole("button", { name: Label.NEXT_PAGE });
      await userEvent.click(next);
      await userEvent.click(next);
      await userEvent.click(next);
      expect(screen.getByRole("spinbutton", { name: Label.PAGE })).toHaveValue(
        4,
      );
      expect(next).toHaveAttribute("aria-disabled", "true");
    });

    it("goes to the page typed, from the first page up, and ignores a cleared page number", async () => {
      renderComponent(
        <ReplaceCredentialTable
          models={tenModels}
          currentCredentialName="default"
          credentials={credentials}
          useSameCredential={false}
          newCredentials={{}}
          onSelect={vi.fn()}
        />,
      );
      const pageInput = screen.getByRole("spinbutton", { name: Label.PAGE });
      await userEvent.type(pageInput, "3", {
        initialSelectionStart: 0,
        initialSelectionEnd: 1,
      });
      expect(
        within(screen.getAllByRole("rowgroup")[1])
          .getAllByRole("row")
          .map((row) => within(row).getAllByRole("gridcell")[0].textContent),
      ).toStrictEqual(["model7", "model8", "model9"]);
      // A page before the first goes to the first page.
      await userEvent.type(pageInput, "0", {
        initialSelectionStart: 0,
        initialSelectionEnd: 1,
      });
      expect(pageInput).toHaveValue(1);
      // Clearing the page number keeps the page.
      await userEvent.clear(pageInput);
      expect(
        within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row"),
      ).toHaveLength(3);
    });

    it("doesn't submit a form around the table when changing page with the buttons", async () => {
      const onSubmit = vi.fn((event: FormEvent) => {
        event.preventDefault();
      });
      renderComponent(
        <form onSubmit={onSubmit}>
          <ReplaceCredentialTable
            models={tenModels}
            currentCredentialName="default"
            credentials={credentials}
            useSameCredential={false}
            newCredentials={{}}
            onSelect={vi.fn()}
          />
        </form>,
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.NEXT_PAGE }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.PREVIOUS_PAGE }),
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("doesn't submit a form around the table when Enter is pressed in the page number", async () => {
      const onSubmit = vi.fn((event: FormEvent) => {
        event.preventDefault();
      });
      renderComponent(
        <form onSubmit={onSubmit}>
          <ReplaceCredentialTable
            models={tenModels}
            currentCredentialName="default"
            credentials={credentials}
            useSameCredential={false}
            newCredentials={{}}
            onSelect={vi.fn()}
          />
          <button type="submit">Submit</button>
        </form>,
      );
      await userEvent.type(
        screen.getByRole("spinbutton", { name: Label.PAGE }),
        "2{Enter}",
        { initialSelectionStart: 0, initialSelectionEnd: 1 },
      );
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});

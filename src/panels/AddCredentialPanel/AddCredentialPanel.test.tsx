import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ToastCardTestId } from "components/ToastCard";
import { actions as jujuActions } from "store/juju";
import { addCredential } from "store/middleware/process";
import userCredentialsMiddleware from "store/middleware/source/user-credentials";
import type { RootState } from "store/store";
import { rootStateFactory } from "testing/factories";
import { generalStateFactory, configFactory } from "testing/factories/general";
import {
  cloudInfoStateFactory,
  jujuStateFactory,
} from "testing/factories/juju/juju";
import { findNotificationByText } from "testing/queries/notifications";
import { createStore, renderComponent } from "testing/utils";

import AddCredentialPanel from "./AddCredentialPanel";
import { Label as FieldsLabel } from "./Fields/types";
import { Label } from "./types";

describe("AddCredentialPanel", () => {
  let state: RootState;

  beforeEach(() => {
    state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com/api",
        }),
      }),
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: {
            "cloud-aws": {
              type: "ec2",
              "auth-types": ["access-key"],
              regions: [
                { name: "us-east-1", endpoint: "" },
                { name: "us-west-2", endpoint: "" },
              ],
            },
            "cloud-manual": {
              type: "manual",
              "auth-types": ["empty"],
              regions: [],
            },
            "cloud-gce": {
              type: "gce",
              "auth-types": ["oauth2", "jsonfile"],
              regions: [
                { name: "us-central1", endpoint: "" },
                { name: "us-east1", endpoint: "" },
              ],
            },
          },
        }),
      }),
    });
  });

  it("renders the submit button disabled initially", () => {
    renderComponent(<AddCredentialPanel />, {
      state,
      url: "/?panel=add-credential",
    });

    const submitButton = screen.getByRole("button", { name: Label.SUBMIT });
    expect(submitButton).toHaveAttribute("aria-disabled", "true");
  });

  it("disables the region field until a cloud is selected", () => {
    renderComponent(<AddCredentialPanel />, {
      state,
      url: "/?panel=add-credential",
    });

    const regionField = screen.getByRole("combobox", {
      name: FieldsLabel.REGION,
    });
    expect(regionField).toBeDisabled();
  });

  it("enables the submit button when required fields are filled", async () => {
    renderComponent(<AddCredentialPanel />, {
      state,
      url: "/?panel=add-credential",
    });

    const regionDropdown = screen.getByRole("combobox", {
      name: FieldsLabel.REGION,
    });
    const submitButton = screen.getByRole("button", { name: Label.SUBMIT });

    // The region dropdown and submit button are initially disabled
    expect(regionDropdown).toBeDisabled();
    expect(submitButton).toHaveAttribute("aria-disabled", "true");

    // Fill in the required fields
    await userEvent.type(
      screen.getByRole("textbox", { name: FieldsLabel.NAME }),
      "my-credential",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.CLOUD }),
      "cloud-aws",
    );

    // Selecting a cloud enables region, but submit stays disabled until the required auth fields
    // are filled.
    expect(regionDropdown).not.toBeDisabled();
    expect(submitButton).toHaveAttribute("aria-disabled", "true");

    // Fill in the newly required auth fields
    const secretKey = screen.getByLabelText(/Secret Key/);
    await userEvent.type(screen.getByLabelText(/Access Key/), "key");
    await userEvent.type(secretKey, "secret");

    // The submit button should now be enabled
    expect(submitButton).not.toHaveAttribute("aria-disabled", "true");
  });

  it("enables auth type dropdown when cloud is selected", async () => {
    renderComponent(<AddCredentialPanel />, {
      state,
      url: "/?panel=add-credential",
    });

    const authTypeDropdown = screen.getByRole("combobox", {
      name: FieldsLabel.AUTH_TYPE,
    });

    // Auth type should be disabled initially
    expect(authTypeDropdown).toBeDisabled();

    // Select a cloud
    await userEvent.selectOptions(
      screen.getByRole("combobox", {
        name: FieldsLabel.CLOUD,
      }),
      "cloud-aws",
    );

    // Auth type dropdown should now be enabled
    await waitFor(() => {
      expect(authTypeDropdown).not.toBeDisabled();
    });
  });

  it("enables the submit button for a cloud that only needs a credential name", async () => {
    renderComponent(<AddCredentialPanel />, {
      state,
      url: "/?panel=add-credential",
    });

    const nameField = screen.getByRole("textbox", { name: FieldsLabel.NAME });
    await userEvent.type(nameField, "my-credential");
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.CLOUD }),
      "cloud-manual",
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: Label.SUBMIT }),
      ).not.toHaveAttribute("aria-disabled", "true");
    });
  });

  it("adds the credential and closes the panel", async () => {
    const [store, actions] = createStore(state, { trackActions: true });
    const { router } = renderComponent(<AddCredentialPanel />, {
      store,
      url: "/?panel=add-credential",
    });

    // Fill in and submit the form for an AWS credential.
    await userEvent.type(
      screen.getByRole("textbox", { name: FieldsLabel.NAME }),
      "my-credential",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.CLOUD }),
      "cloud-aws",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.REGION }),
      "us-east-1",
    );
    await userEvent.type(screen.getByLabelText(/Access Key/), "my-key");
    await userEvent.type(screen.getByLabelText(/Secret Key/), "my-secret");
    await userEvent.click(screen.getByRole("button", { name: Label.SUBMIT }));

    const expected = addCredential.run({
      wsControllerURL: "wss://example.com/api",
      cloud: "aws",
      name: "my-credential",
      authType: "access-key",
      attrs: {
        "access-key": "my-key",
        "secret-key": "my-secret",
        region: "us-east-1",
      },
    });
    await waitFor(() => {
      expect(
        actions.find((dispatch) => dispatch.type === expected.type),
      ).toMatchObject(expected);
    });
    // The process middleware isn't run in these tests so create the entry that it would have made.
    act(() => {
      store.dispatch(
        jujuActions.setAddCredentialRunning({
          wsControllerURL: "wss://example.com/api",
          cloud: "aws",
          name: "my-credential",
          running: true,
        }),
      );
      store.dispatch(
        jujuActions.setAddCredentialOutcome({
          wsControllerURL: "wss://example.com/api",
          cloud: "aws",
          name: "my-credential",
          outcome: { result: undefined },
        }),
      );
    });

    // The panel is closed after the credential is successfully added.
    await waitFor(() => {
      expect(router.state.location.search).toBe("");
    });

    // A success toast is displayed.
    const card = await screen.findByTestId(ToastCardTestId.TOAST_CARD);
    expect(
      await findNotificationByText(card, "Credential my-credential added", {
        appearance: "toast",
        severity: "positive",
      }),
    ).toBeInTheDocument();
    expect(
      actions.find(
        (dispatch) =>
          dispatch.type === userCredentialsMiddleware.actions.invalidate.type,
      ),
    ).toBeDefined();
    expect(store.getState().juju.addCredentialState).toStrictEqual({});
  });

  it("can't be closed while the credential is being added", async () => {
    const [store] = createStore(state, { trackActions: true });
    const { router } = renderComponent(<AddCredentialPanel />, {
      store,
      url: "/?panel=add-credential",
    });

    // Fill in and submit the form for an AWS credential.
    await userEvent.type(
      screen.getByRole("textbox", { name: FieldsLabel.NAME }),
      "my-credential",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.CLOUD }),
      "cloud-aws",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.REGION }),
      "us-east-1",
    );
    await userEvent.type(screen.getByLabelText(/Access Key/), "my-key");
    await userEvent.type(screen.getByLabelText(/Secret Key/), "my-secret");
    await userEvent.click(screen.getByRole("button", { name: Label.SUBMIT }));

    // The process middleware isn't run in these tests so mark the entry as running.
    act(() => {
      store.dispatch(
        jujuActions.setAddCredentialRunning({
          wsControllerURL: "wss://example.com/api",
          cloud: "aws",
          name: "my-credential",
          running: true,
        }),
      );
    });

    expect(screen.getByRole("button", { name: Label.CANCEL })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.keyboard("{Escape}");
    expect(router.state.location.search).toBe("?panel=add-credential");
  });

  it("keeps the panel open and displays the error on failure", async () => {
    const [store] = createStore(state, { trackActions: true });
    const { router } = renderComponent(<AddCredentialPanel />, {
      store,
      url: "/?panel=add-credential",
    });

    // Fill in and submit the form for an AWS credential. A name with whitespace is not valid in
    // the credential tag, so the controller rejects it.
    await userEvent.type(
      screen.getByRole("textbox", { name: FieldsLabel.NAME }),
      "my credential",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.CLOUD }),
      "cloud-aws",
    );
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: FieldsLabel.REGION }),
      "us-east-1",
    );
    await userEvent.type(screen.getByLabelText(/Access Key/), "my-key");
    await userEvent.type(screen.getByLabelText(/Secret Key/), "my-secret");
    await userEvent.click(screen.getByRole("button", { name: Label.SUBMIT }));

    // The process middleware isn't run in these tests so create the entry that it would have made.
    act(() => {
      store.dispatch(
        jujuActions.setAddCredentialRunning({
          wsControllerURL: "wss://example.com/api",
          cloud: "aws",
          name: "my credential",
          running: true,
        }),
      );
      store.dispatch(
        jujuActions.setAddCredentialOutcome({
          wsControllerURL: "wss://example.com/api",
          cloud: "aws",
          name: "my credential",
          outcome: {
            error: { message: "invalid cloudcred tag", source: null },
          },
        }),
      );
    });

    expect(
      await screen.findByText("invalid cloudcred tag"),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe("?panel=add-credential");
    expect(store.getState().juju.addCredentialState).toStrictEqual({});

    // The form can be resubmitted.
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: Label.SUBMIT }),
      ).not.toHaveAttribute("aria-disabled", "true");
    });
  });
});

import { renderHook, screen, waitFor } from "@testing-library/react";

import { ToastCardTestId } from "components/ToastCard";
import { actions as jujuActions } from "store/juju";
import userCredentialsMiddleware from "store/middleware/source/user-credentials";
import type { RootState } from "store/store";
import { jujuStateFactory, rootStateFactory } from "testing/factories";
import { configFactory, generalStateFactory } from "testing/factories/general";
import { cloudInfoStateFactory } from "testing/factories/juju/juju";
import { findNotificationByText } from "testing/queries/notifications";
import { createStore, wrapComponent } from "testing/utils";

import useAddCredentialToaster from "./useAddCredentialToaster";

describe("useAddCredentialToaster", () => {
  let state: RootState;

  beforeEach(() => {
    // A credential is being added to the "aws" cloud. It doesn't have an outcome yet, each test sets
    // the outcome that it needs.
    state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
      juju: jujuStateFactory.build({
        cloudInfo: cloudInfoStateFactory.build({
          clouds: {
            "cloud-aws": { type: "ec2", regions: [] },
          },
        }),
        addCredentialState: {
          "aws_my-credential": {
            cloud: "aws",
            name: "my-credential",
            running: false,
            outcome: null,
          },
        },
      }),
    });
  });

  it("shows a positive toast, refreshes the credentials and clears the state when a credential is added", async () => {
    // The credential was added successfully.
    state.juju.addCredentialState["aws_my-credential"].outcome = {
      result: undefined,
    };
    const [store, actions] = createStore(state, { trackActions: true });
    renderHook(useAddCredentialToaster, {
      wrapper: wrapComponent(null, { store }).Wrapper,
    });

    // The actions that should be dispatched once the outcome has been handled.
    const clearAction = jujuActions.clearAddCredential({
      cloud: "aws",
      name: "my-credential",
      wsControllerURL: "wss://example.com:17070/api",
    });
    const invalidateAction = userCredentialsMiddleware.actions.invalidate({
      wsControllerURL: "wss://example.com:17070/api",
      cloudTags: ["cloud-aws"],
    });

    // A success toast is displayed.
    const card = await screen.findByTestId(ToastCardTestId.TOAST_CARD);
    expect(
      await findNotificationByText(card, "Credential my-credential added", {
        appearance: "toast",
        severity: "positive",
      }),
    ).toBeInTheDocument();

    // The outcome is cleared from the state and the credentials are refreshed so that the new
    // credential is listed.
    await waitFor(() => {
      expect(
        actions.find((dispatch) => dispatch.type === clearAction.type),
      ).toMatchObject(clearAction);
      expect(
        actions.find((dispatch) => dispatch.type === invalidateAction.type),
      ).toMatchObject(invalidateAction);
    });
  });

  it("shows a negative toast with the error and clears the state when adding a credential fails", async () => {
    // Adding the credential failed.
    state.juju.addCredentialState["aws_my-credential"].outcome = {
      error: { message: "invalid cloudcred tag", source: null },
    };
    const [store, actions] = createStore(state, { trackActions: true });
    renderHook(useAddCredentialToaster, {
      wrapper: wrapComponent(null, { store }).Wrapper,
    });

    const clearAction = jujuActions.clearAddCredential({
      cloud: "aws",
      name: "my-credential",
      wsControllerURL: "wss://example.com:17070/api",
    });

    // A failure toast is displayed, with the error message.
    const card = await screen.findByTestId(ToastCardTestId.TOAST_CARD);
    expect(
      await findNotificationByText(
        card,
        "Adding credential my-credential failed",
        { appearance: "toast", severity: "negative" },
      ),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent("invalid cloudcred tag");

    // The outcome is cleared from the state.
    await waitFor(() => {
      expect(
        actions.find((dispatch) => dispatch.type === clearAction.type),
      ).toMatchObject(clearAction);
    });
    // The credentials only change if the credential was added.
    expect(
      actions.find(
        (dispatch) =>
          dispatch.type === userCredentialsMiddleware.actions.invalidate.type,
      ),
    ).toBeUndefined();
  });

  it("handles multiple entries", async () => {
    // Two credentials finished at the same time: one was added and the other failed.
    state.juju.addCredentialState["aws_my-credential"].outcome = {
      result: undefined,
    };
    state.juju.addCredentialState["gce_other-credential"] = {
      cloud: "gce",
      name: "other-credential",
      running: false,
      outcome: { error: { message: "permission denied", source: null } },
    };

    const [store, actions] = createStore(state, { trackActions: true });
    renderHook(useAddCredentialToaster, {
      wrapper: wrapComponent(null, { store }).Wrapper,
    });

    // There is a toast for each credential.
    const cards = await screen.findAllByTestId(ToastCardTestId.TOAST_CARD);
    expect(cards).toHaveLength(2);
    expect(
      await findNotificationByText(
        document.body,
        "Credential my-credential added",
        { appearance: "toast", severity: "positive" },
      ),
    ).toBeInTheDocument();
    expect(
      await findNotificationByText(
        document.body,
        "Adding credential other-credential failed",
        { appearance: "toast", severity: "negative" },
      ),
    ).toBeInTheDocument();

    // Each entry is cleared, using its own cloud and name.
    await waitFor(() => {
      const clearActions = actions.filter(
        (dispatch) => dispatch.type === jujuActions.clearAddCredential.type,
      );
      expect(clearActions).toHaveLength(2);
      expect(clearActions).toStrictEqual([
        jujuActions.clearAddCredential({
          cloud: "aws",
          name: "my-credential",
          wsControllerURL: "wss://example.com:17070/api",
        }),
        jujuActions.clearAddCredential({
          cloud: "gce",
          name: "other-credential",
          wsControllerURL: "wss://example.com:17070/api",
        }),
      ]);
    });
    expect(store.getState().juju.addCredentialState).toStrictEqual({});
  });

  it("does not show a toast until there is an outcome", () => {
    // The credential is still being added, so there is no outcome to handle.
    state.juju.addCredentialState["aws_my-credential"].running = true;
    const [store, actions] = createStore(state, { trackActions: true });
    renderHook(useAddCredentialToaster, {
      wrapper: wrapComponent(null, { store }).Wrapper,
    });

    // Nothing is displayed and the entry is kept in the state.
    expect(
      screen.queryByTestId(ToastCardTestId.TOAST_CARD),
    ).not.toBeInTheDocument();
    expect(
      actions.find(
        (dispatch) => dispatch.type === jujuActions.clearAddCredential.type,
      ),
    ).toBeUndefined();
  });
});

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
    state.juju.addCredentialState["aws_my-credential"].outcome = {
      result: undefined,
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
    const invalidateAction = userCredentialsMiddleware.actions.invalidate({
      wsControllerURL: "wss://example.com:17070/api",
      cloudTags: ["cloud-aws"],
    });

    const card = await screen.findByTestId(ToastCardTestId.TOAST_CARD);
    expect(
      await findNotificationByText(card, "Credential my-credential added", {
        appearance: "toast",
        severity: "positive",
      }),
    ).toBeInTheDocument();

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

    const card = await screen.findByTestId(ToastCardTestId.TOAST_CARD);
    expect(
      await findNotificationByText(
        card,
        "Adding credential my-credential failed",
        { appearance: "toast", severity: "negative" },
      ),
    ).toBeInTheDocument();
    expect(card).toHaveTextContent("invalid cloudcred tag");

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

  it("does not show a toast until there is an outcome", () => {
    state.juju.addCredentialState["aws_my-credential"].running = true;
    const [store, actions] = createStore(state, { trackActions: true });
    renderHook(useAddCredentialToaster, {
      wrapper: wrapComponent(null, { store }).Wrapper,
    });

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

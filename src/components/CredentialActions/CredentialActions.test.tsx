import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { RemoveCredentialDialogLabel } from "components/RemoveCredentialDialog";
import { actions as jujuActions } from "store/juju";
import { configFactory, generalStateFactory } from "testing/factories/general";
import {
  jujuStateFactory,
  modelSelectionParamsFactory,
} from "testing/factories/juju/juju";
import { rootStateFactory } from "testing/factories/root";
import { createStore, renderComponent } from "testing/utils";

import CredentialActions from "./CredentialActions";
import { Label } from "./types";

describe("CredentialActions", () => {
  const TAG = "cloudcred-aws_admin_default";
  const NAME = "default";

  it("renders properly", async () => {
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
    );
    const toggle = screen.getByRole("button");
    expect(toggle).toHaveAccessibleName(Label.TOGGLE);
    await userEvent.click(toggle);
    expect(
      screen.getByRole("menuitem", { name: Label.REMOVE }),
    ).toBeInTheDocument();
  });

  it("opens the remove credential dialog", async () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
    });
    const [store, actions] = createStore(state, { trackActions: true });
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state, store },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    const clearAction = jujuActions.clearRemoveCredential({
      credentialTag: TAG,
      wsControllerURL: "wss://example.com:17070/api",
    });
    expect(
      actions.find((action) => action.type === clearAction.type),
    ).toMatchObject(clearAction);
    expect(
      screen.getByRole("dialog", {
        name: `${RemoveCredentialDialogLabel.TITLE} ${NAME}`,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: Label.REMOVE }),
    ).not.toBeInTheDocument();
  });

  it("clears the previous removal of the credential and its models when opened", async () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
    });
    const [store, actions] = createStore(state, { trackActions: true });
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state, store },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    const clearAction = jujuActions.clearRemoveCredentialWithModels({
      credentialTag: TAG,
      wsControllerURL: "wss://example.com:17070/api",
    });
    expect(
      actions.find((action) => action.type === clearAction.type),
    ).toMatchObject(clearAction);
  });

  it("keeps the dialog locked when reopened while the models are being removed", async () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
    });
    state.juju.removeCredentialWithModels[TAG] = {
      running: true,
      outcome: null,
    };
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    expect(
      within(
        screen.getByRole("dialog", {
          name: `${RemoveCredentialDialogLabel.TITLE} ${NAME}`,
        }),
      ).getByRole("textbox"),
    ).toBeDisabled();
  });

  it("clears the previous replacement of the credential when opened", async () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
    });
    const [store, actions] = createStore(state, { trackActions: true });
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state, store },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    const clearAction = jujuActions.clearReplaceCredential({
      credentialTag: TAG,
      wsControllerURL: "wss://example.com:17070/api",
    });
    expect(
      actions.find((action) => action.type === clearAction.type),
    ).toMatchObject(clearAction);
  });

  it("keeps the dialog locked when reopened while the credential is replaced", async () => {
    const state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: "wss://example.com:17070/api",
        }),
      }),
    });
    state.juju.replaceCredential[TAG] = { running: true, outcome: null };
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    expect(
      within(
        screen.getByRole("dialog", {
          name: `${RemoveCredentialDialogLabel.TITLE} ${NAME}`,
        }),
      ).getByRole("switch"),
    ).toBeDisabled();
  });

  it("clears the modelsSelectedForDestruction state when opened", async () => {
    const state = rootStateFactory.build({
      juju: jujuStateFactory.build({
        modelsSelectedForDestruction: [
          modelSelectionParamsFactory.build({ modelUUID: "ghi789" }),
        ],
      }),
    });
    const store = createStore(state);
    renderComponent(
      <CredentialActions credentialTag={TAG} credentialName={NAME} />,
      { state, store },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.TOGGLE }));
    await userEvent.click(screen.getByRole("menuitem", { name: Label.REMOVE }));
    expect(store.getState().juju.modelsSelectedForDestruction).toStrictEqual(
      [],
    );
  });
});

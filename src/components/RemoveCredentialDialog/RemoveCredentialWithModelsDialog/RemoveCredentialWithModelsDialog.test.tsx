import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { JIMMRelation } from "juju/jimm/JIMMV4";
import { Label as DestroyModelsLabel } from "panels/DestroyModelsPanel/types";
import Panels from "panels/Panels";
import { actions as jujuActions } from "store/juju";
import { DestroyBlockedReason } from "store/juju/types";
import {
  removeCredentialWithModels,
  replaceCredential,
} from "store/middleware/process";
import type { RootState } from "store/store";
import {
  authUserInfoFactory,
  configFactory,
  generalStateFactory,
} from "testing/factories/general";
import { modelStatusInfoFactory } from "testing/factories/juju/ClientV8";
import { modelInfoFactory } from "testing/factories/juju/ModelManagerV11";
import {
  cloudInfoStateFactory,
  credentialContentsStateFactory,
  jujuStateFactory,
  modelDataFactory,
  modelListInfoFactory,
  modelSelectionParamsFactory,
  userCredentialsStateFactory,
} from "testing/factories/juju/juju";
import { rootStateFactory } from "testing/factories/root";
import { createStore, renderComponent } from "testing/utils";

import { Label } from "../types";

import RemoveCredentialWithModelsDialog from "./RemoveCredentialWithModelsDialog";

describe("RemoveCredentialWithModelsDialog", () => {
  const TAG = "cloudcred-aws_admin_default";
  const NAME = "default";
  const TITLE = `${Label.TITLE} ${NAME}`;
  const WS_CONTROLLER_URL = "wss://example.com:17070/api";
  let state: RootState;

  beforeEach(() => {
    state = rootStateFactory.build({
      general: generalStateFactory.build({
        config: configFactory.build({
          controllerAPIEndpoint: WS_CONTROLLER_URL,
        }),
      }),
      juju: jujuStateFactory.build({
        credentialContents: credentialContentsStateFactory.build({
          contents: {
            [TAG]: {
              result: {
                content: {
                  "auth-type": "access-key",
                  cloud: "aws",
                  name: NAME,
                },
                models: [
                  { model: "model1", access: "admin" },
                  { model: "model2", access: "admin" },
                ],
              },
            },
          },
        }),
        modelData: {
          abc123: modelDataFactory.build({
            uuid: "abc123",
            model: modelStatusInfoFactory.build({ name: "model1" }),
            info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
          }),
          def456: modelDataFactory.build({
            uuid: "def456",
            model: modelStatusInfoFactory.build({ name: "model2" }),
            info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
          }),
        },
        models: {
          abc123: modelListInfoFactory.build({
            uuid: "abc123",
            canConfigure: true,
          }),
          def456: modelListInfoFactory.build({
            uuid: "def456",
            canConfigure: true,
          }),
        },
      }),
    });
  });

  it("shows the delete steps for a credential in use", async () => {
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    const dialog = screen.getByRole("dialog", { name: TITLE });
    expect(dialog).toHaveTextContent(
      "You cannot remove a credential that is being used by a model. This credential is used by 2 models.",
    );
    expect(dialog).toHaveTextContent(
      "By destroying 2 models you will also be destroying all applications, machines and storage within. Review before continuing",
    );
    expect(
      within(dialog).getByText(Label.REVIEW_MODELS_STEP),
    ).toBeInTheDocument();
    const options = within(dialog).getByRole("radiogroup", {
      name: Label.PICK_OPTION,
    });
    expect(
      within(options).getByRole("radio", {
        name: Label.DELETE_MODELS_AND_CREDENTIAL,
      }),
    ).toBeChecked();
    expect(
      within(options).getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
    ).toBeDisabled();
  });

  it("enables the review once every model using the credential has loaded", async () => {
    state.juju.modelData.def456.info = undefined;
    const store = createStore(state);
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state, store },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    const reviewButton = screen.getByRole("button", {
      name: "Review 2 models",
    });
    expect(reviewButton).toHaveAttribute("aria-disabled");
    act(() => {
      store.dispatch(
        jujuActions.updateModelInfo({
          modelInfo: {
            results: [
              {
                result: modelInfoFactory.build({
                  uuid: "def456",
                  "cloud-credential-tag": TAG,
                }),
              },
            ],
          },
          wsControllerURL: WS_CONTROLLER_URL,
        }),
      );
    });
    await waitFor(() => {
      expect(reviewButton).not.toHaveAttribute("aria-disabled");
    });
  });

  it("opens the review panel once each model's access has loaded", async () => {
    state.general.controllerConnections = {
      [WS_CONTROLLER_URL]: { user: authUserInfoFactory.build() },
    };
    state.juju.models.abc123.canConfigure = undefined;
    state.juju.models.def456.canConfigure = undefined;
    const [store, actions] = createStore(state, { trackActions: true });
    const { router } = renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state, store },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    const reviewButton = screen.getByRole("button", {
      name: "Review 2 models",
    });
    expect(reviewButton).toHaveAttribute("aria-disabled");
    act(() => {
      store.dispatch(
        jujuActions.addCheckRelation({
          tuple: {
            object: "user-eggman@external",
            relation: JIMMRelation.WRITER,
            target_object: "model-abc123",
          },
          allowed: true,
        }),
      );
    });
    act(() => {
      store.dispatch(
        jujuActions.addCheckRelation({
          tuple: {
            object: "user-eggman@external",
            relation: JIMMRelation.WRITER,
            target_object: "model-def456",
          },
          allowed: false,
        }),
      );
    });
    await waitFor(() => {
      expect(reviewButton).not.toHaveAttribute("aria-disabled");
    });
    await userEvent.click(reviewButton);
    expect(
      actions.find(
        (action) => action.type === jujuActions.selectModelsForDestruction.type,
      ),
    ).toMatchObject(
      jujuActions.selectModelsForDestruction({
        models: [
          {
            modelUUID: "abc123",
            modelName: "model1",
            destroyBlockedReason: null,
            skipped: false,
          },
          {
            modelUUID: "def456",
            modelName: "model2",
            destroyBlockedReason: DestroyBlockedReason.NO_ACCESS,
            skipped: true,
          },
        ],
        wsControllerURL: WS_CONTROLLER_URL,
      }),
    );
    expect(router?.state.location.search).toBe(
      `?panel=destroy-models&credentialTag=${TAG}`,
    );
  });

  it("shows the reviewed count and reopens the review without resetting it", async () => {
    state.juju.modelsSelectedForDestruction = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "model1",
        reviewed: true,
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "model2",
      }),
    ];
    const [store, actions] = createStore(state, { trackActions: true });
    const { router } = renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state, store },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    expect(
      screen.getByRole("button", { name: "1/2 Reviewed" }),
    ).toBeInTheDocument();
    act(() => {
      store.dispatch(
        jujuActions.toggleModelReviewedForDestruction({
          modelUUID: "def456",
          wsControllerURL: WS_CONTROLLER_URL,
        }),
      );
    });
    const reviewedButton = await screen.findByRole("button", {
      name: "2/2 Reviewed",
    });
    await userEvent.click(reviewedButton);
    expect(
      actions.find(
        (action) => action.type === jujuActions.selectModelsForDestruction.type,
      ),
    ).toBeUndefined();
    expect(router?.state.location.search).toBe(
      `?panel=destroy-models&credentialTag=${TAG}`,
    );
  });

  it("counts the reviewed models against every model using the credential", async () => {
    state.juju.modelsSelectedForDestruction = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "model1",
        reviewed: true,
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "model2",
        destroyBlockedReason: DestroyBlockedReason.NO_ACCESS,
        skipped: true,
      }),
    ];
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    expect(
      screen.getByRole("button", { name: "1/2 Reviewed" }),
    ).toBeInTheDocument();
  });

  it("clears its own review selection when closed", async () => {
    state.juju.modelsSelectedForDestruction = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "model1",
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "model2",
      }),
    ];
    const closePortal = vi.fn();
    const [store, actions] = createStore(state, { trackActions: true });
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={closePortal}
      />,
      { state, store },
    );
    await userEvent.click(screen.getByRole("button", { name: Label.CANCEL }));
    expect(
      actions.find(
        (action) =>
          action.type === jujuActions.clearSelectedModelsForDestruction.type,
      ),
    ).toBeDefined();
    expect(closePortal).toHaveBeenCalledTimes(1);
  });

  it("closes the review panel first while it is open", async () => {
    state.juju.modelsSelectedForDestruction = [
      modelSelectionParamsFactory.build({
        modelUUID: "abc123",
        modelName: "model1",
      }),
      modelSelectionParamsFactory.build({
        modelUUID: "def456",
        modelName: "model2",
      }),
    ];
    const closePortal = vi.fn();
    const [store, actions] = createStore(state, { trackActions: true });
    const { router } = renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={closePortal}
      />,
      { state, store, url: `/?panel=destroy-models&credentialTag=${TAG}` },
    );
    await userEvent.keyboard("{Escape}");
    expect(router?.state.location.search).toBe("");
    expect(closePortal).not.toHaveBeenCalled();
    expect(
      actions.find(
        (action) =>
          action.type === jujuActions.clearSelectedModelsForDestruction.type,
      ),
    ).toBeUndefined();
    await userEvent.keyboard("{Escape}");
    expect(closePortal).toHaveBeenCalledTimes(1);
  });

  it("moves focus into the review panel", async () => {
    renderComponent(
      <>
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />
        <Panels />
      </>,
      { state },
    );
    await userEvent.click(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    );
    const reviewButton = screen.getByRole("button", {
      name: "Review 2 models",
    });
    await userEvent.click(reviewButton);
    const panel = await screen.findByRole("dialog", {
      name: "Review 2 models",
    });
    await waitFor(() => {
      expect(panel).toContainElement(document.activeElement as HTMLElement);
    });
  });

  it("shows no steps until an option is picked", () => {
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state },
    );
    expect(
      screen.getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
    ).not.toBeChecked();
    expect(
      screen.queryByText(Label.REVIEW_MODELS_STEP),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: Label.REMOVE })).toHaveAttribute(
      "aria-disabled",
    );
  });

  it("disables the options while a removal is running", () => {
    state.juju.removeCredentialWithModels = {
      [TAG]: { running: true, outcome: null },
    };
    renderComponent(
      <RemoveCredentialWithModelsDialog
        credentialTag={TAG}
        credentialName={NAME}
        closePortal={vi.fn()}
      />,
      { state },
    );
    expect(
      screen.getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
    ).toBeDisabled();
    const deleteOption = screen.getByRole("radio", {
      name: Label.DELETE_MODELS_AND_CREDENTIAL,
    });
    expect(deleteOption).toBeDisabled();
    expect(deleteOption).toBeChecked();
    expect(screen.getByText(Label.REVIEW_MODELS_STEP)).toBeInTheDocument();
  });

  describe("setting a new credential for the models", () => {
    const OTHER_TAG = "cloudcred-aws_admin_other";
    const THIRD_TAG = "cloudcred-aws_admin_third";

    beforeEach(() => {
      state.juju.cloudInfo = cloudInfoStateFactory.build({
        clouds: { "cloud-aws": { type: "ec2" }, "cloud-gce": { type: "gce" } },
      });
      state.juju.userCredentials = userCredentialsStateFactory.build({
        credentials: {
          "cloud-aws": [TAG, OTHER_TAG, THIRD_TAG],
          "cloud-gce": ["cloudcred-gce_admin_gce"],
        },
        loaded: true,
      });
    });

    it("clears the previous outcome, then moves each model to the credential picked for it instead of destroying it", async () => {
      state.juju.replaceCredential[TAG] = {
        running: false,
        outcome: { result: { abc123: "boom" } },
      };
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model2" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "third" }));
      await userEvent.click(
        screen.getByRole("button", { name: Label.REPLACE_CREDENTIAL }),
      );
      const runAction = replaceCredential.run({
        wsControllerURL: WS_CONTROLLER_URL,
        credentialTag: TAG,
        credentialName: NAME,
        cloudTags: ["cloud-aws", "cloud-gce"],
        models: [
          { modelUUID: "abc123", newCredentialTag: OTHER_TAG },
          { modelUUID: "def456", newCredentialTag: THIRD_TAG },
        ],
      });
      const clearIndex = actions.findIndex(
        (action) => action.type === jujuActions.clearReplaceCredential.type,
      );
      const runIndex = actions.findIndex(
        (action) => action.type === runAction.type,
      );
      expect(actions[clearIndex]).toMatchObject(
        jujuActions.clearReplaceCredential({
          credentialTag: TAG,
          wsControllerURL: WS_CONTROLLER_URL,
        }),
      );
      expect(actions[runIndex]).toMatchObject(runAction);
      expect(clearIndex).toBeLessThan(runIndex);
      expect(
        actions.find(
          (action) => action.type === removeCredentialWithModels.run.type,
        ),
      ).toBeUndefined();
    });

    it("enables replacing once a credential is picked for all, then moves every model to it", async () => {
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
      );
      await userEvent.click(
        screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
      );
      const replaceButton = screen.getByRole("button", {
        name: Label.REPLACE_CREDENTIAL,
      });
      expect(replaceButton).toHaveAttribute("aria-disabled", "true");
      await userEvent.click(
        screen.getByRole("button", {
          name: "New credential for model1",
        }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      await userEvent.click(replaceButton);
      const runAction = replaceCredential.run({
        wsControllerURL: WS_CONTROLLER_URL,
        credentialTag: TAG,
        credentialName: NAME,
        cloudTags: ["cloud-aws", "cloud-gce"],
        models: [
          { modelUUID: "abc123", newCredentialTag: OTHER_TAG },
          { modelUUID: "def456", newCredentialTag: OTHER_TAG },
        ],
      });
      expect(
        actions.find((action) => action.type === runAction.type),
      ).toMatchObject(runAction);
    });

    it("keeps replacing disabled while a model can't be moved", async () => {
      state.juju.modelData.def456.info = modelInfoFactory.build({
        "cloud-credential-tag": TAG,
        "is-controller": true,
      });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
      );
      // Give every model the same credential.
      await userEvent.click(
        screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      expect(
        screen.getByRole("button", { name: Label.REPLACE_CREDENTIAL }),
      ).toHaveAttribute("aria-disabled", "true");
    });

    it("enables replacing only once every model's access has loaded", async () => {
      state.juju.models.def456.canConfigure = undefined;
      const store = createStore(state);
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.SET_NEW_CREDENTIAL }),
      );
      // Give every model the same credential.
      await userEvent.click(
        screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      const replaceButton = screen.getByRole("button", {
        name: Label.REPLACE_CREDENTIAL,
      });
      expect(replaceButton).toHaveAttribute("aria-disabled", "true");
      act(() => {
        store.dispatch(
          jujuActions.setModelCanConfigure({
            modelUUID: "def456",
            canConfigure: true,
            wsControllerURL: WS_CONTROLLER_URL,
          }),
        );
      });
      expect(replaceButton).not.toHaveAttribute("aria-disabled");
    });

    it("closes once the credential is replaced", () => {
      state.juju.replaceCredential[TAG] = {
        running: false,
        outcome: { result: {} },
      };
      const closePortal = vi.fn();
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={closePortal}
        />,
        { state },
      );
      expect(closePortal).toHaveBeenCalledTimes(1);
    });
  });

  describe("removing the credential and its models", () => {
    const MODELS = [
      { modelUUID: "abc123", modelName: "model1" },
      { modelUUID: "def456", modelName: "model2" },
    ];

    it("only allows removal when every model is reviewed and none is blocked", async () => {
      state.juju.modelsSelectedForDestruction = MODELS.map((model) =>
        modelSelectionParamsFactory.build({ ...model, reviewed: true }),
      );
      const store = createStore(state);
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
      );
      const removeButton = screen.getByRole("button", {
        name: Label.REMOVE_WITH_MODELS,
      });
      expect(removeButton).toHaveAttribute("aria-disabled");
      await userEvent.type(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
        "destroy 2 models",
      );
      expect(removeButton).not.toHaveAttribute("aria-disabled");
      act(() => {
        store.dispatch(
          jujuActions.setModelCanConfigure({
            modelUUID: "def456",
            canConfigure: false,
            wsControllerURL: WS_CONTROLLER_URL,
          }),
        );
      });
      expect(removeButton).toHaveAttribute("aria-disabled");
    });

    it("keeps removal disabled while a model skipped in the review is unreviewed", async () => {
      // model2 was blocked when the review was seeded, and has since been
      // given access.
      state.juju.modelsSelectedForDestruction = [
        modelSelectionParamsFactory.build({ ...MODELS[0], reviewed: true }),
        modelSelectionParamsFactory.build({
          ...MODELS[1],
          destroyBlockedReason: DestroyBlockedReason.NO_ACCESS,
          skipped: true,
        }),
      ];
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
      );
      await userEvent.type(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
        "destroy 2 models",
      );
      expect(
        screen.getByRole("button", { name: Label.REMOVE_WITH_MODELS }),
      ).toHaveAttribute("aria-disabled");
    });

    it("lists the blocked models and why before the review is opened", () => {
      state.juju.models.def456.canConfigure = false;
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(screen.getByText(Label.MODELS_BLOCKED)).toBeInTheDocument();
      expect(
        screen.getByText(`model2: ${DestroyModelsLabel.TOOLTIP_NO_ACCESS}`),
      ).toBeInTheDocument();
    });

    it("lists the models using the credential that the user can't access", () => {
      state.juju.credentialContents.contents[TAG].result?.models?.push({
        model: "model3",
        access: "",
      });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(
        screen.getByText(`model3: ${DestroyModelsLabel.TOOLTIP_NO_ACCESS}`),
      ).toBeInTheDocument();
    });

    it("doesn't list blocked models until every model's access has loaded", () => {
      delete state.juju.models.def456.canConfigure;
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(screen.queryByText(Label.MODELS_BLOCKED)).not.toBeInTheDocument();
    });

    it("only allows removal once every model using the credential has loaded", async () => {
      state.juju.modelsSelectedForDestruction = MODELS.map((model) =>
        modelSelectionParamsFactory.build({ ...model, reviewed: true }),
      );
      state.juju.modelData.def456.info = undefined;
      const store = createStore(state);
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
      );
      await userEvent.type(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
        "destroy 2 models",
      );
      const removeButton = screen.getByRole("button", {
        name: Label.REMOVE_WITH_MODELS,
      });
      expect(removeButton).toHaveAttribute("aria-disabled");
      act(() => {
        store.dispatch(
          jujuActions.updateModelInfo({
            modelInfo: {
              results: [
                {
                  result: modelInfoFactory.build({
                    uuid: "def456",
                    "cloud-credential-tag": TAG,
                  }),
                },
              ],
            },
            wsControllerURL: WS_CONTROLLER_URL,
          }),
        );
      });
      await waitFor(() => {
        expect(removeButton).not.toHaveAttribute("aria-disabled");
      });
    });

    it("starts removing the credential and destroying its models", async () => {
      state.juju.modelsSelectedForDestruction = MODELS.map((model) =>
        modelSelectionParamsFactory.build({ ...model, reviewed: true }),
      );
      state.juju.modelData.abc123.storage = [];
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("radio", { name: Label.DELETE_MODELS_AND_CREDENTIAL }),
      );
      await userEvent.type(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
        "destroy 2 models",
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.REMOVE_WITH_MODELS }),
      );
      const runAction = removeCredentialWithModels.run({
        wsControllerURL: WS_CONTROLLER_URL,
        credentialTag: TAG,
        credentialName: NAME,
        cloudTags: [],
        models: [
          {
            "model-tag": "model-abc123",
            "destroy-storage": true,
            ...MODELS[0],
          },
          { "model-tag": "model-def456", ...MODELS[1] },
        ],
      });
      expect(
        actions.find((action) => action.type === runAction.type),
      ).toMatchObject(runAction);
    });

    it("locks the confirmation while the removal runs", () => {
      state.juju.removeCredentialWithModels[TAG] = {
        running: true,
        outcome: null,
      };
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
      ).toBeDisabled();
    });

    it("locks the confirmation while a model is being destroyed", () => {
      state.juju.destroyModel.abc123 = {
        loading: true,
        errors: null,
        loaded: false,
        modelName: "model1",
        totalCount: 1,
      };
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(
        screen.getByRole("textbox", {
          name: 'To destroy the models above, enter "destroy 2 models".',
        }),
      ).toBeDisabled();
    });

    it("closes once the credential is removed", () => {
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { result: {} },
      };
      const closePortal = vi.fn();
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={closePortal}
        />,
        { state },
      );
      expect(closePortal).toHaveBeenCalledTimes(1);
    });

    it("lists the models that failed to destroy", () => {
      state.juju.models.abc123.name = "model1";
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { result: { abc123: "boom" } },
      };
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(screen.getByText(Label.DESTROY_FAILED)).toBeInTheDocument();
      expect(screen.getByText("model1: boom")).toBeInTheDocument();
    });

    it("retries with the models that are still present", async () => {
      delete state.juju.models.def456;
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { result: { abc123: "boom" } },
      };
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.REMOVE_WITH_MODELS }),
      );
      expect(
        actions.find(
          (action) => action.type === removeCredentialWithModels.run.type,
        ),
      ).toMatchObject({
        payload: {
          models: [{ "model-tag": "model-abc123", modelUUID: "abc123" }],
        },
      });
    });

    it("clears the previous outcome before a retry", async () => {
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { error: { message: "still in use", source: null } },
      };
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.REMOVE_WITH_MODELS }),
      );
      const clearAction = jujuActions.clearRemoveCredentialWithModels({
        credentialTag: TAG,
        wsControllerURL: WS_CONTROLLER_URL,
      });
      const clearIndex = actions.findIndex(
        (action) => action.type === clearAction.type,
      );
      const runIndex = actions.findIndex(
        (action) => action.type === removeCredentialWithModels.run.type,
      );
      expect(actions[clearIndex]).toMatchObject(clearAction);
      expect(clearIndex).toBeLessThan(runIndex);
    });

    it("shows why removing the credential failed", () => {
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { error: { message: "still in use", source: null } },
      };
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state },
      );
      expect(screen.getByText("still in use")).toBeInTheDocument();
    });

    it("retries only the removal when it was refused", async () => {
      state.juju.models = {};
      state.juju.removeCredentialWithModels[TAG] = {
        running: false,
        outcome: { error: { message: "still in use", source: null } },
      };
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <RemoveCredentialWithModelsDialog
          credentialTag={TAG}
          credentialName={NAME}
          closePortal={vi.fn()}
        />,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("button", { name: Label.REMOVE_WITH_MODELS }),
      );
      expect(
        actions.find(
          (action) => action.type === removeCredentialWithModels.run.type,
        ),
      ).toMatchObject({ payload: { models: [] } });
    });
  });
});

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { replaceCredential } from "store/middleware/process";
import type { RootState } from "store/store";
import { configFactory, generalStateFactory } from "testing/factories/general";
import { modelStatusInfoFactory } from "testing/factories/juju/ClientV8";
import { modelInfoFactory } from "testing/factories/juju/ModelManagerV11";
import {
  cloudInfoStateFactory,
  credentialContentsStateFactory,
  jujuStateFactory,
  modelDataFactory,
  modelListInfoFactory,
  userCredentialsStateFactory,
} from "testing/factories/juju/juju";
import { rootStateFactory } from "testing/factories/root";
import { createStore, renderComponent } from "testing/utils";

import { Label } from "../../types";

import SetNewCredential from "./SetNewCredential";

describe("SetNewCredential", () => {
  const TAG = "cloudcred-aws_admin_default";
  const OTHER_TAG = "cloudcred-aws_admin_other";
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
            "cloud-aws": { type: "ec2" },
            "cloud-gce": { type: "gce" },
          },
        }),
        credentialContents: credentialContentsStateFactory.build({
          contents: {
            [TAG]: {
              result: {
                content: {
                  "auth-type": "access-key",
                  cloud: "aws",
                  name: "default",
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
            name: "model1",
          }),
        },
        userCredentials: userCredentialsStateFactory.build({
          credentials: {
            "cloud-aws": [TAG, OTHER_TAG],
            "cloud-gce": ["cloudcred-gce_admin_gce"],
          },
          loaded: true,
        }),
      }),
    });
  });

  it("lists only the other credentials for the cloud, by name", async () => {
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={vi.fn()}
      />,
      { state },
    );
    await userEvent.click(
      screen.getByRole("button", { name: "New credential for model1" }),
    );
    expect(
      within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toStrictEqual(["other"]);
  });

  it("reports whether every model has a credential picked", async () => {
    const onValidate = vi.fn();
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={onValidate}
      />,
      { state },
    );
    expect(onValidate).toHaveBeenLastCalledWith(false);
    await userEvent.click(
      screen.getByRole("button", { name: "New credential for model1" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "other" }));
    expect(onValidate).toHaveBeenLastCalledWith(false);
    await userEvent.click(
      screen.getByRole("button", { name: "New credential for model2" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "other" }));
    expect(onValidate).toHaveBeenLastCalledWith(true);
  });

  it("doesn't start replacing when submitted before every model has a credential picked", async () => {
    const [store, actions] = createStore(state, { trackActions: true });
    renderComponent(
      <>
        <SetNewCredential
          credentialTag={TAG}
          credentialName="default"
          formId="set-new-credential"
          onValidate={vi.fn()}
        />
        <button type="submit" form="set-new-credential">
          Submit
        </button>
      </>,
      { state, store },
    );
    await userEvent.click(
      screen.getByRole("button", { name: "New credential for model1" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "other" }));
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(
      actions.find((action) => action.type === replaceCredential.run.type),
    ).toBeUndefined();
  });

  it("keeps the picked credentials when changing page", async () => {
    // A page holds three rows without a dialog to measure, so four models make
    // two pages.
    state.juju.credentialContents.contents[TAG].result?.models?.push(
      { model: "model3", access: "admin" },
      { model: "model4", access: "admin" },
    );
    state.juju.modelData.ghi789 = modelDataFactory.build({
      uuid: "ghi789",
      model: modelStatusInfoFactory.build({ name: "model3" }),
      info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
    });
    state.juju.modelData.jkl012 = modelDataFactory.build({
      uuid: "jkl012",
      model: modelStatusInfoFactory.build({ name: "model4" }),
      info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
    });
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={vi.fn()}
      />,
      { state },
    );
    await userEvent.click(
      screen.getByRole("button", { name: "New credential for model1" }),
    );
    await userEvent.click(screen.getByRole("option", { name: "other" }));
    await userEvent.click(
      screen.getByRole("button", { name: Label.NEXT_PAGE }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: Label.PREVIOUS_PAGE }),
    );
    expect(
      screen.getByRole("button", { name: "New credential for model1" }),
    ).toHaveTextContent("other");
  });

  describe("using the same credential for all models", () => {
    const THIRD_TAG = "cloudcred-aws_admin_third";

    beforeEach(() => {
      // A page holds three rows without a dialog to measure, so four models
      // make two pages.
      state.juju.credentialContents.contents[TAG].result?.models?.push(
        { model: "model3", access: "admin" },
        { model: "model4", access: "admin" },
      );
      state.juju.modelData.ghi789 = modelDataFactory.build({
        uuid: "ghi789",
        model: modelStatusInfoFactory.build({ name: "model3" }),
        info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
      });
      state.juju.modelData.jkl012 = modelDataFactory.build({
        uuid: "jkl012",
        model: modelStatusInfoFactory.build({ name: "model4" }),
        info: modelInfoFactory.build({ "cloud-credential-tag": TAG }),
      });
      state.juju.userCredentials.credentials["cloud-aws"].push(THIRD_TAG);
    });

    it("shows the credential picked for all models on the first row of every page", async () => {
      renderComponent(
        <SetNewCredential
          credentialTag={TAG}
          credentialName="default"
          formId="set-new-credential"
          onValidate={vi.fn()}
        />,
        { state },
      );
      await userEvent.click(
        screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      await userEvent.click(
        screen.getByRole("button", { name: Label.NEXT_PAGE }),
      );
      expect(
        screen.getByRole("button", { name: "New credential for model4" }),
      ).toHaveTextContent("other");
    });

    it("moves every model to the credential picked for all on any page", async () => {
      const [store, actions] = createStore(state, { trackActions: true });
      renderComponent(
        <>
          <SetNewCredential
            credentialTag={TAG}
            credentialName="default"
            formId="set-new-credential"
            onValidate={vi.fn()}
          />
          <button type="submit" form="set-new-credential">
            Submit
          </button>
        </>,
        { state, store },
      );
      await userEvent.click(
        screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
      );
      // Pick a credential on the first page, then change it on the second.
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      await userEvent.click(
        screen.getByRole("button", { name: Label.NEXT_PAGE }),
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model4" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "third" }));
      await userEvent.click(screen.getByRole("button", { name: "Submit" }));
      const runAction = replaceCredential.run({
        wsControllerURL: "wss://example.com:17070/api",
        credentialTag: TAG,
        credentialName: "default",
        cloudTags: ["cloud-aws", "cloud-gce"],
        models: [
          { modelUUID: "abc123", newCredentialTag: THIRD_TAG },
          { modelUUID: "def456", newCredentialTag: THIRD_TAG },
          { modelUUID: "ghi789", newCredentialTag: THIRD_TAG },
          { modelUUID: "jkl012", newCredentialTag: THIRD_TAG },
        ],
      });
      expect(
        actions.find((action) => action.type === runAction.type),
      ).toMatchObject(runAction);
    });

    it("keeps each model's own pick apart from the credential picked for all", async () => {
      renderComponent(
        <SetNewCredential
          credentialTag={TAG}
          credentialName="default"
          formId="set-new-credential"
          onValidate={vi.fn()}
        />,
        { state },
      );
      await userEvent.click(
        screen.getByRole("button", { name: "New credential for model1" }),
      );
      await userEvent.click(screen.getByRole("option", { name: "other" }));
      const sameCredential = screen.getByRole("switch", {
        name: Label.USE_SAME_CREDENTIAL,
      });
      // Turning the same credential on starts without a pick.
      await userEvent.click(sameCredential);
      const picker = screen.getByRole("button", {
        name: "New credential for model1",
      });
      expect(picker).toHaveTextContent(Label.SELECT_CREDENTIAL);
      // Turning it off again brings back the model's own pick.
      await userEvent.click(picker);
      await userEvent.click(screen.getByRole("option", { name: "third" }));
      await userEvent.click(sameCredential);
      expect(
        screen.getByRole("button", { name: "New credential for model1" }),
      ).toHaveTextContent("other");
    });
  });

  it("lists each model that couldn't be moved, by name where it's loaded", () => {
    state.juju.replaceCredential = {
      [TAG]: {
        running: false,
        outcome: {
          result: {
            abc123: "model is busy",
            ghi789: "model is being destroyed",
          },
        },
      },
    };
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={vi.fn()}
      />,
      { state },
    );
    expect(screen.getByText("model1: model is busy")).toBeInTheDocument();
    expect(
      screen.getByText("ghi789: model is being destroyed"),
    ).toBeInTheDocument();
  });

  it("shows why replacing the credential failed", () => {
    state.juju.replaceCredential = {
      [TAG]: {
        running: false,
        outcome: { error: { message: "still in use", source: null } },
      },
    };
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={vi.fn()}
      />,
      { state },
    );
    expect(screen.getByText("still in use")).toBeInTheDocument();
  });

  it("disables the same credential switch while the credential is replaced", () => {
    state.juju.replaceCredential = { [TAG]: { running: true, outcome: null } };
    renderComponent(
      <SetNewCredential
        credentialTag={TAG}
        credentialName="default"
        formId="set-new-credential"
        onValidate={vi.fn()}
      />,
      { state },
    );
    expect(
      screen.getByRole("switch", { name: Label.USE_SAME_CREDENTIAL }),
    ).toBeDisabled();
  });
});

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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

  it("shows a picker only in the first row when using the same credential for all", () => {
    renderComponent(
      <ReplaceCredentialTable
        models={models}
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
  });
});

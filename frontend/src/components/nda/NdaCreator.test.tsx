import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { standardTerms } from "@/lib/nda/test-fixtures";
import { NdaCreator } from "./NdaCreator";

afterEach(cleanup);

async function renderCreator() {
  render(
    <Suspense fallback="Loading">
      <NdaCreator standardTerms={standardTerms} />
    </Suspense>,
  );
  const form = await screen.findByRole("region", { name: "Key information" });
  const coverPage = screen.getByRole("region", { name: "Cover Page" });
  const terms = screen.getByRole("region", { name: "Standard Terms" });
  return {
    user: userEvent.setup(),
    form: within(form),
    coverPage: within(coverPage),
    terms: within(terms),
  };
}

describe("NdaCreator", () => {
  it("shows the Mutual NDA with the Common Paper defaults", async () => {
    const { coverPage, terms } = await renderCreator();

    expect(
      coverPage.getByText(
        "Evaluating whether to enter into a business relationship with the other party.",
      ),
    ).toBeDefined();
    expect(coverPage.getByText("[State]")).toBeDefined();
    expect(terms.getByRole("heading", { name: "Standard Terms" })).toBeDefined();
    expect(terms.getByText("Introduction")).toBeDefined();
    expect(screen.getByText("Still to fill in: Governing Law, Jurisdiction.")).toBeDefined();
    expect(screen.getByRole("button", { name: "Download PDF" })).toBeDefined();
  });

  it("updates the document as the key information is entered", async () => {
    const { user, form, coverPage } = await renderCreator();

    await user.type(form.getByLabelText("Governing Law"), "Delaware");
    await user.type(form.getByLabelText("Jurisdiction"), "New Castle, DE");

    expect(coverPage.getByText("Delaware")).toBeDefined();
    expect(coverPage.getByText("New Castle, DE")).toBeDefined();
    expect(coverPage.queryByText("[State]")).toBeNull();
    expect(screen.getByText("All agreement terms are filled in.")).toBeDefined();
  });

  it("applies the selected term options", async () => {
    const { user, form, coverPage } = await renderCreator();

    const years = form.getByLabelText("MNDA Term in years");
    await user.clear(years);
    await user.type(years, "3");
    expect(coverPage.getByText("3 years")).toBeDefined();

    await user.click(form.getByLabelText("Continues until terminated"));
    expect(coverPage.queryByText("3 years")).toBeNull();
    expect(form.getByLabelText<HTMLInputElement>("MNDA Term in years").disabled).toBe(true);

    const [mndaTerm] = coverPage.getAllByRole("list");
    const [expires, untilTerminated] = within(mndaTerm).getAllByRole("listitem");
    expect(expires.textContent).toBe("Not selected: Expires ___ year(s) from Effective Date.");
    expect(untilTerminated.textContent).toBe(
      "✓Selected: Continues until terminated in accordance with the terms of the MNDA.",
    );
  });

  it("puts each party's details in the signature block", async () => {
    const { user, form, coverPage } = await renderCreator();

    const [company1, company2] = form.getAllByLabelText("Company");
    await user.type(company1, "Acme Corp");
    await user.type(company2, "Globex LLC");

    const companyRow = within(coverPage.getByRole("row", { name: /^Company/ }));
    expect(companyRow.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Acme Corp",
      "Globex LLC",
    ]);
  });

  it("blocks the download while the PDF could not show what was typed", async () => {
    const { user, form } = await renderCreator();
    const download = screen.getByRole<HTMLButtonElement>("button", { name: "Download PDF" });
    expect(download.disabled).toBe(false);

    const [company] = form.getAllByLabelText("Company");
    await user.type(company, "Łódź Sp. z o.o.");

    expect(download.disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe(
      "The PDF cannot show these characters: Ł ź. Please replace them.",
    );

    await user.clear(company);
    await user.type(company, "Société Générale");
    expect(download.disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains each defined term of the Standard Terms with its Cover Page value", async () => {
    const { terms } = await renderCreator();

    const [purpose] = terms.getAllByRole("link", { name: "Purpose" });
    expect(purpose.getAttribute("href")).toBe("#nda-purpose");
    expect(document.getElementById("nda-purpose")?.textContent).toBe("Purpose");

    const tooltip = document.getElementById(purpose.getAttribute("aria-describedby")!);
    expect(tooltip?.textContent).toBe(
      "Evaluating whether to enter into a business relationship with the other party.",
    );
  });
});

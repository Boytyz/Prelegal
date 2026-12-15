import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { NdaUpdate } from "@/lib/nda/chat";
import { standardTerms } from "@/lib/nda/test-fixtures";
import { NdaCreator } from "./NdaCreator";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const NO_PARTY_CHANGE = { company: null, name: null, title: null, noticeAddress: null };

const NO_CHANGE: NdaUpdate = {
  purpose: null,
  effectiveDate: null,
  mndaTermKind: null,
  mndaTermYears: null,
  confidentialityKind: null,
  confidentialityYears: null,
  governingLaw: null,
  jurisdiction: null,
  modifications: null,
  party1: NO_PARTY_CHANGE,
  party2: NO_PARTY_CHANGE,
};

/** Makes the assistant answer the next message with this reply and these new values. */
function assistantAnswers(reply: string, update: Partial<NdaUpdate>) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () =>
    Response.json({ reply, update: { ...NO_CHANGE, ...update } }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function renderCreator() {
  render(
    <Suspense fallback="Loading">
      <NdaCreator standardTerms={standardTerms} />
    </Suspense>,
  );
  const chat = within(await screen.findByRole("region", { name: "Assistant" }));
  const user = userEvent.setup();
  return {
    chat,
    coverPage: within(screen.getByRole("region", { name: "Cover Page" })),
    terms: within(screen.getByRole("region", { name: "Standard Terms" })),
    async say(message: string) {
      await user.type(chat.getByLabelText("Your message"), message);
      await user.click(chat.getByRole("button", { name: "Send" }));
    },
  };
}

describe("NdaCreator", () => {
  it("shows the Mutual NDA with the Common Paper defaults, and greets the user", async () => {
    const { chat, coverPage, terms } = await renderCreator();

    expect(chat.getByText(/I'll help you prepare a Mutual NDA/)).toBeDefined();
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

  it("fills in the document from what the user tells the assistant", async () => {
    const fetch = assistantAnswers("Noted. Who signs for each company?", {
      governingLaw: "Delaware",
      jurisdiction: "New Castle, DE",
    });
    const { chat, coverPage, say } = await renderCreator();

    await say("Delaware law, courts of New Castle, DE");

    expect(await chat.findByText("Noted. Who signs for each company?")).toBeDefined();
    expect(chat.getByText("Delaware law, courts of New Castle, DE")).toBeDefined();
    expect(chat.getByLabelText<HTMLTextAreaElement>("Your message").value).toBe("");
    expect(coverPage.getByText("Delaware")).toBeDefined();
    expect(coverPage.getByText("New Castle, DE")).toBeDefined();
    expect(coverPage.queryByText("[State]")).toBeNull();
    expect(screen.getByText("All agreement terms are filled in.")).toBeDefined();

    const [url, request] = fetch.mock.calls[0];
    const sent = JSON.parse(request!.body as string);
    expect(url).toBe("/api/chat");
    expect(sent.messages.at(-1)).toEqual({
      role: "user",
      content: "Delaware law, courts of New Castle, DE",
    });
    expect(sent.values.governingLaw).toBe("");
  });

  it("applies the term options chosen in the conversation", async () => {
    const { chat, coverPage, say } = await renderCreator();

    assistantAnswers("Three years it is.", { mndaTermKind: "expires", mndaTermYears: 3 });
    await say("Make it last three years");
    await chat.findByText("Three years it is.");
    expect(coverPage.getByText("3 years")).toBeDefined();

    assistantAnswers("It now runs until terminated.", { mndaTermKind: "untilTerminated" });
    await say("Actually, no end date");
    await chat.findByText("It now runs until terminated.");
    expect(coverPage.queryByText("3 years")).toBeNull();

    const [mndaTerm] = coverPage.getAllByRole("list");
    const [expires, untilTerminated] = within(mndaTerm).getAllByRole("listitem");
    expect(expires.textContent).toBe("Not selected: Expires ___ year(s) from Effective Date.");
    expect(untilTerminated.textContent).toBe(
      "✓Selected: Continues until terminated in accordance with the terms of the MNDA.",
    );
  });

  it("puts each party's details in the signature block", async () => {
    assistantAnswers("Thanks!", {
      party1: { ...NO_PARTY_CHANGE, company: "Acme Corp" },
      party2: { ...NO_PARTY_CHANGE, company: "Globex LLC" },
    });
    const { chat, coverPage, say } = await renderCreator();

    await say("It is between Acme Corp and Globex LLC");
    await chat.findByText("Thanks!");

    const companyRow = within(coverPage.getByRole("row", { name: /^Company/ }));
    expect(companyRow.getAllByRole("cell").map((cell) => cell.textContent)).toEqual([
      "Acme Corp",
      "Globex LLC",
    ]);
  });

  it("blocks the download while the PDF could not show a value", async () => {
    const { chat, say } = await renderCreator();
    const download = screen.getByRole<HTMLButtonElement>("button", { name: "Download PDF" });
    expect(download.disabled).toBe(false);

    assistantAnswers("Added.", { party1: { ...NO_PARTY_CHANGE, company: "Łódź Sp. z o.o." } });
    await say("We are Łódź Sp. z o.o.");
    await chat.findByText("Added.");

    expect(download.disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe(
      "The PDF cannot show these characters: Ł ź. Please replace them.",
    );

    assistantAnswers("Changed.", { party1: { ...NO_PARTY_CHANGE, company: "Société Générale" } });
    await say("Sorry, we are Société Générale");
    await chat.findByText("Changed.");

    expect(download.disabled).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("hands the message back when the assistant cannot answer", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 500 })),
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { chat, say } = await renderCreator();

    await say("Delaware law");

    expect((await chat.findByRole("alert")).textContent).toBe(
      "The assistant could not answer. Please try again.",
    );
    expect(chat.getByLabelText<HTMLTextAreaElement>("Your message").value).toBe("Delaware law");
    expect(
      within(chat.getByRole("list", { name: "Conversation" })).getAllByRole("listitem"),
    ).toHaveLength(1);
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

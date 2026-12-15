// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildNdaDocument,
  createDefaultValues,
  inlinesToText,
  listMissingTerms,
  pdfFileName,
} from "./document";
import { completedValues, standardTerms } from "./test-fixtures";
import type { Block, NdaFormValues } from "./types";

/** The plain text of each block, for readable assertions. */
function blockTexts(blocks: Block[]): string[] {
  return blocks.flatMap((block) => {
    switch (block.kind) {
      case "heading":
        return [block.text];
      case "paragraph":
      case "clause":
        return [inlinesToText(block.content)];
      case "options":
        return block.options.map(
          (option) => `${option.selected ? "[x]" : "[ ]"} ${inlinesToText(option.content)}`,
        );
      case "signatures":
        return [
          block.statement,
          ...block.rows.map((row) => [row.label, ...row.values].join(" | ")),
        ];
    }
  });
}

const withValues = (changes: Partial<NdaFormValues>) => ({ ...completedValues, ...changes });

describe("buildNdaDocument", () => {
  it("fills the Cover Page with the entered information", () => {
    const cover = blockTexts(buildNdaDocument(completedValues, standardTerms).coverPage);

    expect(cover).toContain("Evaluating a potential partnership.");
    expect(cover).toContain("December 15, 2026");
    expect(cover).toContain("[x] Expires 2 years from Effective Date.");
    expect(cover).toContain(
      "[ ] Continues until terminated in accordance with the terms of the MNDA.",
    );
    expect(cover).toContain(
      "[x] 1 year from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.",
    );
    expect(cover).toContain("[ ] In perpetuity.");
    expect(cover).toContain("Governing Law: Delaware");
    expect(cover).toContain("Jurisdiction: New Castle, DE");
    expect(cover).toContain("None.");
    expect(cover).toContain(
      "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
    );
    expect(cover).toContain("Signature |  | ");
    expect(cover).toContain("Print Name | Ada Lovelace | Grace Hopper");
    expect(cover).toContain("Title | CEO | General Counsel");
    expect(cover).toContain("Company | Acme Corp | Globex LLC");
    expect(cover).toContain("Notice Address | legal@acme.example | 1 Main Street, Dover, DE");
    expect(cover).toContain("Date |  | ");
  });

  it("reflects the other MNDA Term and Term of Confidentiality choices", () => {
    const cover = blockTexts(
      buildNdaDocument(
        withValues({ mndaTermKind: "untilTerminated", confidentialityKind: "perpetuity" }),
        standardTerms,
      ).coverPage,
    );

    expect(cover).toContain("[ ] Expires ___ year(s) from Effective Date.");
    expect(cover).toContain(
      "[x] Continues until terminated in accordance with the terms of the MNDA.",
    );
    expect(cover).toContain("[x] In perpetuity.");
  });

  it("marks information that has not been entered yet", () => {
    const cover = blockTexts(
      buildNdaDocument(
        withValues({ purpose: "  ", effectiveDate: "", mndaTermYears: "", governingLaw: "" }),
        standardTerms,
      ).coverPage,
    );

    expect(cover).toContain("[Purpose]");
    expect(cover).toContain("[Effective Date]");
    expect(cover).toContain("[x] Expires [number of years] from Effective Date.");
    expect(cover).toContain("Governing Law: [State]");
  });

  it("lists each modification as its own paragraph", () => {
    const cover = blockTexts(
      buildNdaDocument(
        withValues({ modifications: "Section 5 is deleted.\n\nSection 9 is replaced." }),
        standardTerms,
      ).coverPage,
    );

    expect(cover).toContain("Section 5 is deleted.");
    expect(cover).toContain("Section 9 is replaced.");
    expect(cover).not.toContain("None.");
  });

  it("appends the Standard Terms unchanged", () => {
    const blocks = buildNdaDocument(completedValues, standardTerms).standardTerms;

    expect(blocks[0]).toEqual({ kind: "heading", level: 1, text: "Standard Terms" });
    expect(blocks.filter((block) => block.kind === "clause")).toEqual(
      standardTerms.clauses.map((clause) => ({ kind: "clause", ...clause })),
    );
  });

  it("points every defined term of the Standard Terms at a Cover Page section", () => {
    const nda = buildNdaDocument(completedValues, standardTerms);
    const anchors = nda.coverPage.flatMap((block) =>
      block.kind === "heading" && block.id ? [block.id] : [],
    );
    const termNames = standardTerms.clauses
      .flatMap((clause) => clause.content)
      .flatMap((inline) => (inline.kind === "term" ? [inline.name] : []));

    expect(termNames.length).toBeGreaterThan(0);
    for (const name of termNames) {
      expect(anchors).toContain(nda.terms[name]?.anchor);
    }
    expect(nda.terms["Purpose"].value).toBe("Evaluating a potential partnership.");
    expect(nda.terms["Effective Date"].value).toBe("December 15, 2026");
    expect(nda.terms["MNDA Term"].value).toBe("Expires 2 years from Effective Date.");
    expect(nda.terms["Governing Law"].value).toBe("Delaware");
    expect(nda.terms["Jurisdiction"].value).toBe("New Castle, DE");
  });
});

describe("createDefaultValues", () => {
  it("starts from the Common Paper defaults, dated today", () => {
    const values = createDefaultValues(new Date(2026, 11, 15));

    expect(values.effectiveDate).toBe("2026-12-15");
    expect(values.mndaTermKind).toBe("expires");
    expect(values.mndaTermYears).toBe("1");
    expect(listMissingTerms(values)).toEqual(["Governing Law", "Jurisdiction"]);
  });
});

describe("listMissingTerms", () => {
  it("is empty once every agreement term has a value", () => {
    expect(listMissingTerms(completedValues)).toEqual([]);
  });

  it("names the terms that still need a value", () => {
    expect(
      listMissingTerms(
        withValues({ purpose: "", effectiveDate: "", mndaTermYears: "0", jurisdiction: " " }),
      ),
    ).toEqual(["Purpose", "Effective Date", "MNDA Term", "Jurisdiction"]);
  });

  it("does not ask for a number of years the selected option does not use", () => {
    expect(
      listMissingTerms(
        withValues({
          mndaTermKind: "untilTerminated",
          mndaTermYears: "",
          confidentialityKind: "perpetuity",
          confidentialityYears: "",
        }),
      ),
    ).toEqual([]);
  });
});

describe("pdfFileName", () => {
  it("names the file after the two companies", () => {
    expect(pdfFileName(completedValues)).toBe("Mutual-NDA-Acme-Corp-Globex-LLC.pdf");
  });

  it("keeps the name safe for any file system", () => {
    const values = withValues({
      party1: { ...completedValues.party1, company: "Société Générale / Paris" },
      party2: { ...completedValues.party2, company: "  " },
    });

    expect(pdfFileName(values)).toBe("Mutual-NDA-Societe-Generale-Paris.pdf");
  });

  it("falls back to a generic name", () => {
    const blank = { company: "", name: "", title: "", noticeAddress: "" };
    expect(pdfFileName(withValues({ party1: blank, party2: blank }))).toBe("Mutual-NDA.pdf");
  });
});

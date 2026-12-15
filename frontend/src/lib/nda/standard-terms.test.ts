// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseInline, parseStandardTerms } from "./standard-terms";
import type { Inline } from "./types";

const template = readFileSync(path.join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf8");

/** Writes parsed content back out as the markdown it came from. */
function toMarkdown(content: Inline[]): string {
  return content
    .map((inline) => {
      switch (inline.kind) {
        case "text":
          return inline.bold ? `**${inline.text}**` : inline.text;
        case "link":
          return `[${inline.text}](${inline.href})`;
        case "term":
          return `<span class="coverpage_link">${inline.name}</span>`;
        case "field":
          throw new Error("The Standard Terms contain no form fields.");
      }
    })
    .join("");
}

describe("parseStandardTerms", () => {
  const terms = parseStandardTerms(template);

  it("reads the title and the eleven clauses of the Common Paper template", () => {
    expect(terms.title).toBe("Standard Terms");
    expect(terms.clauses.map((clause) => clause.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
  });

  it("keeps every word of the template", () => {
    const rebuilt = [
      `# ${terms.title}`,
      ...terms.clauses.map((clause) => `${clause.number}. ${toMarkdown(clause.content)}`),
      toMarkdown(terms.attribution),
    ];
    const original = template
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== "");

    expect(rebuilt).toEqual(original);
  });

  it("identifies the terms defined on the Cover Page", () => {
    const names = terms.clauses
      .flatMap((clause) => clause.content)
      .flatMap((inline) => (inline.kind === "term" ? [inline.name] : []));

    expect([...new Set(names)].sort()).toEqual([
      "Effective Date",
      "Governing Law",
      "Jurisdiction",
      "MNDA Term",
      "Purpose",
      "Term of Confidentiality",
    ]);
  });

  it("rejects a template it cannot read faithfully", () => {
    expect(() => parseStandardTerms("1. No title")).toThrow(/Title/);
    expect(() => parseStandardTerms("# Terms\n\n1. One\n\n3. Three\n\nFooter")).toThrow(
      /out of sequence/,
    );
    expect(() => parseStandardTerms("# Terms\n\nNot a clause\n\nFooter")).toThrow(
      /unexpected line/,
    );
    expect(() => parseStandardTerms("# Terms\n\nFooter")).toThrow(/no clauses/);
  });
});

describe("parseInline", () => {
  it("splits bold text, links and Cover Page terms", () => {
    expect(
      parseInline(
        '**Term**. Ends on the <span class="coverpage_link">Effective Date</span>, see [the site](https://example.com).',
      ),
    ).toEqual([
      { kind: "text", text: "Term", bold: true },
      { kind: "text", text: ". Ends on the " },
      { kind: "term", name: "Effective Date" },
      { kind: "text", text: ", see " },
      { kind: "link", text: "the site", href: "https://example.com" },
      { kind: "text", text: "." },
    ]);
  });

  it("rejects markup it does not support", () => {
    expect(() => parseInline('A <span class="orderform_link">Fee</span>')).toThrow(
      /unsupported markup/,
    );
    expect(() => parseInline("An **unclosed bold")).toThrow(/unsupported markup/);
  });
});

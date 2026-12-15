import { formatDate, formatYears, toIsoDate } from "./format";
import { parseInline } from "./standard-terms";
import { cleanText } from "./text";
import type {
  Block,
  Inline,
  NdaDocument,
  NdaFormValues,
  PartyDetails,
  StandardTerms,
} from "./types";

const EMPTY_PARTY: PartyDetails = { company: "", name: "", title: "", noticeAddress: "" };

/** Starting values, taken from the defaults suggested on the Common Paper Cover Page. */
export function createDefaultValues(today: Date): NdaFormValues {
  return {
    purpose: "Evaluating whether to enter into a business relationship with the other party.",
    effectiveDate: toIsoDate(today),
    mndaTermKind: "expires",
    mndaTermYears: "1",
    confidentialityKind: "years",
    confidentialityYears: "1",
    governingLaw: "",
    jurisdiction: "",
    modifications: "",
    party1: { ...EMPTY_PARTY },
    party2: { ...EMPTY_PARTY },
  };
}

/**
 * Cover Page sections that the Standard Terms refer to, keyed by the defined
 * term used in the Standard Terms. Several terms can share one section.
 */
const TERM_ANCHORS: Record<string, string> = {
  Purpose: "nda-purpose",
  "Effective Date": "nda-effective-date",
  "MNDA Term": "nda-mnda-term",
  "Term of Confidentiality": "nda-term-of-confidentiality",
  "Governing Law": "nda-governing-law-and-jurisdiction",
  Jurisdiction: "nda-governing-law-and-jurisdiction",
};

const text = (value: string): Inline => ({ kind: "text", text: value });

const field = (value: string, placeholder: string): Inline => ({
  kind: "field",
  value: cleanText(value),
  placeholder,
});

/** Plain-text reading of inline content; unfilled fields read as "[placeholder]". */
export function inlinesToText(content: Inline[]): string {
  return content
    .map((inline) => {
      switch (inline.kind) {
        case "text":
        case "link":
          return inline.text;
        case "field":
          return inline.value || `[${inline.placeholder}]`;
        case "term":
          return inline.name;
      }
    })
    .join("");
}

/** A number of years: the entered value when the option is selected, a blank otherwise. */
function years(selected: boolean, value: string): Inline {
  return selected ? field(formatYears(value), "number of years") : text("___ year(s)");
}

function mndaTermOptions(values: NdaFormValues) {
  const expires = values.mndaTermKind === "expires";
  return [
    {
      selected: expires,
      content: [
        text("Expires "),
        years(expires, values.mndaTermYears),
        text(" from Effective Date."),
      ],
    },
    {
      selected: !expires,
      content: [text("Continues until terminated in accordance with the terms of the MNDA.")],
    },
  ];
}

function confidentialityOptions(values: NdaFormValues) {
  const limited = values.confidentialityKind === "years";
  return [
    {
      selected: limited,
      content: [
        years(limited, values.confidentialityYears),
        text(
          " from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.",
        ),
      ],
    },
    { selected: !limited, content: [text("In perpetuity.")] },
  ];
}

function selectedText(options: { selected: boolean; content: Inline[] }[]): string {
  const selected = options.find((option) => option.selected);
  return selected ? inlinesToText(selected.content) : "";
}

function modificationParagraphs(modifications: string): Block[] {
  const paragraphs = cleanText(modifications)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");

  return (paragraphs.length > 0 ? paragraphs : ["None."]).map((paragraph) => ({
    kind: "paragraph",
    content: [text(paragraph)],
  }));
}

/** Builds the completed agreement: the filled-in Cover Page followed by the Standard Terms. */
export function buildNdaDocument(values: NdaFormValues, standardTerms: StandardTerms): NdaDocument {
  const { party1, party2 } = values;
  const effectiveDate = formatDate(values.effectiveDate);
  const mndaTerm = mndaTermOptions(values);
  const confidentiality = confidentialityOptions(values);

  const coverPage: Block[] = [
    { kind: "heading", level: 1, text: "Mutual Non-Disclosure Agreement" },
    { kind: "heading", level: 2, text: "USING THIS MUTUAL NON-DISCLOSURE AGREEMENT" },
    {
      kind: "paragraph",
      content: parseInline(
        "This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“**Cover Page**”) and (2) the Common Paper Mutual NDA Standard Terms Version 1.0 (“**Standard Terms**”) identical to those posted at [commonpaper.com/standards/mutual-nda/1.0](https://commonpaper.com/standards/mutual-nda/1.0). Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.",
      ),
    },

    {
      kind: "heading",
      level: 3,
      text: "Purpose",
      id: TERM_ANCHORS.Purpose,
      hint: "How Confidential Information may be used",
    },
    { kind: "paragraph", content: [field(values.purpose, "Purpose")] },

    { kind: "heading", level: 3, text: "Effective Date", id: TERM_ANCHORS["Effective Date"] },
    { kind: "paragraph", content: [field(effectiveDate, "Effective Date")] },

    {
      kind: "heading",
      level: 3,
      text: "MNDA Term",
      id: TERM_ANCHORS["MNDA Term"],
      hint: "The length of this MNDA",
    },
    { kind: "options", options: mndaTerm },

    {
      kind: "heading",
      level: 3,
      text: "Term of Confidentiality",
      id: TERM_ANCHORS["Term of Confidentiality"],
      hint: "How long Confidential Information is protected",
    },
    { kind: "options", options: confidentiality },

    {
      kind: "heading",
      level: 3,
      text: "Governing Law & Jurisdiction",
      id: TERM_ANCHORS["Governing Law"],
    },
    {
      kind: "paragraph",
      content: [text("Governing Law: "), field(values.governingLaw, "State")],
    },
    {
      kind: "paragraph",
      content: [text("Jurisdiction: "), field(values.jurisdiction, "City or county and state")],
    },

    { kind: "heading", level: 3, text: "MNDA Modifications" },
    ...modificationParagraphs(values.modifications),

    {
      kind: "signatures",
      statement:
        "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
      rows: [
        { label: "Signature", values: ["", ""], tall: true },
        { label: "Print Name", values: [cleanText(party1.name), cleanText(party2.name)] },
        { label: "Title", values: [cleanText(party1.title), cleanText(party2.title)] },
        { label: "Company", values: [cleanText(party1.company), cleanText(party2.company)] },
        {
          label: "Notice Address",
          hint: "Use either email or postal address",
          values: [cleanText(party1.noticeAddress), cleanText(party2.noticeAddress)],
        },
        { label: "Date", values: ["", ""] },
      ],
    },
    {
      kind: "paragraph",
      content: parseInline(
        "Common Paper Mutual Non-Disclosure Agreement (Version 1.0) free to use under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).",
      ),
    },
  ];

  const termValues: Record<string, string> = {
    Purpose: cleanText(values.purpose),
    "Effective Date": effectiveDate,
    "MNDA Term": selectedText(mndaTerm),
    "Term of Confidentiality": selectedText(confidentiality),
    "Governing Law": cleanText(values.governingLaw),
    Jurisdiction: cleanText(values.jurisdiction),
  };

  return {
    coverPage,
    standardTerms: [
      { kind: "heading", level: 1, text: standardTerms.title },
      ...standardTerms.clauses.map((clause): Block => ({
        kind: "clause",
        number: clause.number,
        content: clause.content,
      })),
      { kind: "paragraph", content: standardTerms.attribution },
    ],
    terms: Object.fromEntries(
      Object.entries(TERM_ANCHORS).map(([name, anchor]) => [
        name,
        { anchor, value: termValues[name] },
      ]),
    ),
  };
}

/** Labels of the agreement terms that still need a value before the NDA is complete. */
export function listMissingTerms(values: NdaFormValues): string[] {
  const checks: [label: string, filled: boolean][] = [
    ["Purpose", values.purpose.trim() !== ""],
    ["Effective Date", formatDate(values.effectiveDate) !== ""],
    ["MNDA Term", values.mndaTermKind !== "expires" || formatYears(values.mndaTermYears) !== ""],
    [
      "Term of Confidentiality",
      values.confidentialityKind !== "years" || formatYears(values.confidentialityYears) !== "",
    ],
    ["Governing Law", values.governingLaw.trim() !== ""],
    ["Jurisdiction", values.jurisdiction.trim() !== ""],
  ];

  return checks.filter(([, filled]) => !filled).map(([label]) => label);
}

/** "Mutual-NDA-Acme-Globex.pdf", or "Mutual-NDA.pdf" when no company is named. */
export function pdfFileName(values: NdaFormValues): string {
  const companies = [values.party1.company, values.party2.company]
    .map((company) =>
      company
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "") // accents: "Société" -> "Societe"
        .replace(/[^A-Za-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, ""),
    )
    .filter((company) => company !== "");

  return ["Mutual-NDA", ...companies].join("-") + ".pdf";
}

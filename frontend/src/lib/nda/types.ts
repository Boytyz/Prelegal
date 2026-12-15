/** What the user enters in the form. */

export type PartyDetails = {
  company: string;
  name: string;
  title: string;
  noticeAddress: string;
};

export type MndaTermKind = "expires" | "untilTerminated";
export type ConfidentialityKind = "years" | "perpetuity";

export type NdaFormValues = {
  purpose: string;
  /** ISO date (yyyy-mm-dd), or "" when not set. */
  effectiveDate: string;
  mndaTermKind: MndaTermKind;
  /** Kept as typed, so the input can be empty while editing. */
  mndaTermYears: string;
  confidentialityKind: ConfidentialityKind;
  confidentialityYears: string;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  party1: PartyDetails;
  party2: PartyDetails;
};

/**
 * The completed agreement as data. The on-screen preview and the PDF are two
 * renderings of this one model, so they cannot drift apart.
 */

export type Inline =
  | { kind: "text"; text: string; bold?: boolean }
  | { kind: "link"; text: string; href: string }
  /** A value entered by the user. `value` is "" until it is filled in. */
  | { kind: "field"; value: string; placeholder: string }
  /** A defined term of the Standard Terms that refers to the Cover Page. */
  | { kind: "term"; name: string };

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3; text: string; id?: string; hint?: string }
  | { kind: "paragraph"; content: Inline[] }
  | { kind: "options"; options: { selected: boolean; content: Inline[] }[] }
  | { kind: "clause"; number: number; content: Inline[] }
  /** The signing statement and the signature table, which stay together on one page. */
  | { kind: "signatures"; statement: string; rows: SignatureRow[] };

export type SignatureRow = {
  label: string;
  hint?: string;
  /** One value per party; "" leaves the cell blank to be completed by hand. */
  values: [string, string];
  /** Extra height for a handwritten signature. */
  tall?: boolean;
};

/** Where a defined term points to on the Cover Page, and what it currently says. */
export type TermReference = { anchor: string; value: string };

export type NdaDocument = {
  coverPage: Block[];
  standardTerms: Block[];
  terms: Record<string, TermReference>;
};

/** The Standard Terms as parsed from templates/Mutual-NDA.md. */
export type StandardTerms = {
  title: string;
  clauses: { number: number; content: Inline[] }[];
  attribution: Inline[];
};

import { loadStandardTerms } from "./load-standard-terms";
import type { NdaFormValues } from "./types";

/** The real Standard Terms from templates/Mutual-NDA.md. Tests run from frontend/. */
export const standardTerms = loadStandardTerms();

export const completedValues: NdaFormValues = {
  purpose: "Evaluating a potential partnership.",
  effectiveDate: "2026-12-15",
  mndaTermKind: "expires",
  mndaTermYears: "2",
  confidentialityKind: "years",
  confidentialityYears: "1",
  governingLaw: "Delaware",
  jurisdiction: "New Castle, DE",
  modifications: "",
  party1: {
    company: "Acme Corp",
    name: "Ada Lovelace",
    title: "CEO",
    noticeAddress: "legal@acme.example",
  },
  party2: {
    company: "Globex LLC",
    name: "Grace Hopper",
    title: "General Counsel",
    noticeAddress: "1 Main Street, Dover, DE",
  },
};

import { describe, expect, it } from "vitest";
import { applyNdaUpdate, type NdaUpdate } from "./chat";
import { completedValues } from "./test-fixtures";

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

describe("applyNdaUpdate", () => {
  it("leaves every value as it is when nothing is set", () => {
    expect(applyNdaUpdate(completedValues, NO_CHANGE)).toEqual(completedValues);
  });

  it("sets the fields that carry a value, and keeps the others", () => {
    const updated = applyNdaUpdate(completedValues, {
      ...NO_CHANGE,
      governingLaw: "California",
      mndaTermKind: "untilTerminated",
      party2: { ...NO_PARTY_CHANGE, name: "Katherine Johnson" },
    });

    expect(updated).toEqual({
      ...completedValues,
      governingLaw: "California",
      mndaTermKind: "untilTerminated",
      party2: { ...completedValues.party2, name: "Katherine Johnson" },
    });
  });

  it("holds a number of years as text, like the rest of the values", () => {
    const updated = applyNdaUpdate(completedValues, { ...NO_CHANGE, confidentialityYears: 5 });

    expect(updated.confidentialityYears).toBe("5");
  });

  it("clears a field set to an empty string", () => {
    const updated = applyNdaUpdate(completedValues, { ...NO_CHANGE, jurisdiction: "" });

    expect(updated.jurisdiction).toBe("");
  });
});

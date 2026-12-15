// @vitest-environment node
import { describe, expect, it } from "vitest";
import { completedValues } from "./test-fixtures";
import { cleanText, findUnsupportedCharacters } from "./text";

describe("cleanText", () => {
  it("trims, and keeps line breaks as plain newlines", () => {
    expect(cleanText("  first\r\nsecond\tthird \n")).toBe("first\nsecond third");
  });

  it("composes accents typed as separate marks", () => {
    expect(cleanText("Socie\u0301te\u0301")).toBe("Société");
  });
});

describe("findUnsupportedCharacters", () => {
  const withCompany = (company: string) => ({
    ...completedValues,
    party1: { ...completedValues.party1, company },
  });

  it("accepts Western European text and typographic punctuation", () => {
    expect(findUnsupportedCharacters(completedValues)).toEqual([]);
    expect(
      findUnsupportedCharacters(withCompany("Société Œuvres & Straße – “Año” €5 ‘n’ co…")),
    ).toEqual([]);
    expect(findUnsupportedCharacters(withCompany("Socie\u0301te\u0301"))).toEqual([]);
  });

  it("reports each character the PDF fonts do not contain, once", () => {
    expect(findUnsupportedCharacters(withCompany("Łódź Łódź 株式会社 🚀"))).toEqual([
      "Ł",
      "ź",
      "株",
      "式",
      "会",
      "社",
      "🚀",
    ]);
  });

  it("checks every free-text field", () => {
    expect(
      findUnsupportedCharacters({
        ...completedValues,
        purpose: "α",
        governingLaw: "β",
        jurisdiction: "γ",
        modifications: "δ",
        party2: { company: "ε", name: "ζ", title: "η", noticeAddress: "θ" },
      }),
    ).toEqual(["α", "β", "γ", "δ", "ε", "ζ", "η", "θ"]);
  });
});

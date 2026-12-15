// @vitest-environment node
import { describe, expect, it } from "vitest";
import { formatDate, formatYears, toIsoDate } from "./format";

describe("formatDate", () => {
  it("writes an ISO date out in full", () => {
    expect(formatDate("2026-12-15")).toBe("December 15, 2026");
    expect(formatDate("2028-02-29")).toBe("February 29, 2028");
  });

  it("returns nothing for a missing or impossible date", () => {
    expect(formatDate("")).toBe("");
    expect(formatDate("15/12/2026")).toBe("");
    expect(formatDate("2026-02-30")).toBe("");
    expect(formatDate("2026-13-01")).toBe("");
  });
});

describe("toIsoDate", () => {
  it("uses the local calendar date", () => {
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("formatYears", () => {
  it("pluralises the unit", () => {
    expect(formatYears("1")).toBe("1 year");
    expect(formatYears(" 3 ")).toBe("3 years");
  });

  it("returns nothing unless given a whole number of at least one", () => {
    for (const value of ["", "0", "-1", "1.5", "two", "1e2"]) {
      expect(formatYears(value)).toBe("");
    }
  });
});

// @vitest-environment node
import { inflateSync } from "node:zlib";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { buildNdaDocument, createDefaultValues } from "@/lib/nda/document";
import { completedValues, standardTerms } from "@/lib/nda/test-fixtures";
import { NdaPdf } from "./NdaPdf";

/** Page objects in the file. Their dictionaries are not compressed, unlike page content. */
const countPages = (pdf: Buffer) => pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;

/** The drawing instructions of every page, decompressed. */
function pageContents(pdf: Buffer): string[] {
  const contents: string[] = [];
  let position = 0;
  for (;;) {
    const start = pdf.indexOf("stream\n", position);
    const end = pdf.indexOf("endstream", start);
    if (start < 0 || end < 0) return contents;
    position = end + "endstream".length;
    try {
      const content = inflateSync(pdf.subarray(start + "stream\n".length, end)).toString("latin1");
      if (/\bBT\b/.test(content)) contents.push(content);
    } catch {
      // Not a compressed stream (a font or image, for example).
    }
  }
}

describe("NdaPdf", () => {
  it("renders the completed agreement as a multi-page PDF", async () => {
    const pdf = await renderToBuffer(
      <NdaPdf nda={buildNdaDocument(completedValues, standardTerms)} />,
    );

    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    // Two pages for the Cover Page and its signature block, two for the
    // Standard Terms. More pages would mean the line spacing has grown.
    expect(countPages(pdf)).toBe(4);
  });

  it("keeps everything it draws, page numbers included, on the page", async () => {
    const pdf = await renderToBuffer(
      <NdaPdf nda={buildNdaDocument(completedValues, standardTerms)} />,
    );
    const pages = pageContents(pdf);
    expect(pages.length).toBe(countPages(pdf));

    for (const page of pages) {
      // Each element is placed with a translation: "1 0 0 1 <x> <y> cm".
      const offsets = [...page.matchAll(/^1 0 0 1 (-?[\d.]+) (-?[\d.]+) cm$/gm)].flatMap((move) => [
        Number(move[1]),
        Number(move[2]),
      ]);
      expect(offsets.length).toBeGreaterThan(0);
      // US Letter is 612 x 792 points.
      expect(Math.max(...offsets.map(Math.abs))).toBeLessThanOrEqual(792);
    }
  });

  it("renders an agreement that still has blanks", async () => {
    const pdf = await renderToBuffer(
      <NdaPdf nda={buildNdaDocument(createDefaultValues(new Date(2026, 11, 15)), standardTerms)} />,
    );

    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });
});

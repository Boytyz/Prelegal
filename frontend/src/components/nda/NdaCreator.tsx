"use client";

import { use, useState } from "react";
import { browser } from "react-dom";
import {
  buildNdaDocument,
  createDefaultValues,
  listMissingTerms,
  pdfFileName,
} from "@/lib/nda/document";
import { findUnsupportedCharacters } from "@/lib/nda/text";
import type { StandardTerms } from "@/lib/nda/types";
import { DownloadPdfButton } from "./DownloadPdfButton";
import { NdaChat } from "./NdaChat";
import { NdaPreview } from "./NdaPreview";

/**
 * The Mutual NDA creator: a chat with the AI assistant on the left and, on the
 * right, the completed agreement, which updates as the assistant fills it in
 * and can be downloaded as a PDF.
 *
 * Must be rendered inside a <Suspense> boundary: see `use(browser())` below.
 */
export function NdaCreator({ standardTerms }: { standardTerms: StandardTerms }) {
  // The Effective Date defaults to today in the visitor's time zone, which only
  // the browser knows, so this component is left out of server rendering.
  use(browser("The default Effective Date is today's date in the visitor's time zone."));

  const [values, setValues] = useState(() => createDefaultValues(new Date()));

  const nda = buildNdaDocument(values, standardTerms);
  const missingTerms = listMissingTerms(values);
  const unsupportedCharacters = findUnsupportedCharacters(values);

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[26rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]">
      <section
        aria-label="Assistant"
        className="h-[70dvh] border-slate-200 bg-white lg:h-auto lg:min-h-0 lg:border-r"
      >
        <NdaChat values={values} onChange={setValues} />
      </section>

      <section aria-label="Your Mutual NDA" className="flex min-h-0 flex-col bg-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 bg-white px-6 py-3 lg:border-t-0">
          <p className="text-sm text-slate-600" aria-live="polite">
            {missingTerms.length === 0
              ? "All agreement terms are filled in."
              : `Still to fill in: ${missingTerms.join(", ")}.`}
          </p>
          <DownloadPdfButton
            nda={nda}
            fileName={pdfFileName(values)}
            blockedReason={
              unsupportedCharacters.length > 0
                ? `The PDF cannot show these characters: ${unsupportedCharacters.join(" ")}. Please replace them.`
                : undefined
            }
          />
        </div>
        <div className="min-h-0 flex-1 p-4 sm:p-6 lg:overflow-y-auto">
          <NdaPreview nda={nda} />
        </div>
      </section>
    </div>
  );
}

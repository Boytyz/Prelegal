import { useState } from "react";
import type { NdaDocument } from "@/lib/nda/types";

type Status = "idle" | "generating" | "failed";

type Props = {
  nda: NdaDocument;
  fileName: string;
  /** When set, the download is unavailable and this explains why. */
  blockedReason?: string;
};

/** Generates the PDF in the browser and saves it to the user's device. */
export function DownloadPdfButton({ nda, fileName, blockedReason }: Props) {
  const [status, setStatus] = useState<Status>("idle");

  async function download() {
    setStatus("generating");
    try {
      // The PDF library is large, so it is only loaded when a download is requested.
      const { renderNdaPdf } = await import("./NdaPdf");
      saveFile(await renderNdaPdf(nda), fileName);
      setStatus("idle");
    } catch (error) {
      console.error("Could not generate the PDF", error);
      setStatus("failed");
    }
  }

  const problem =
    blockedReason ??
    (status === "failed" ? "The PDF could not be generated. Please try again." : undefined);

  return (
    <div className="flex items-center gap-3">
      {problem && (
        <p role="alert" className="text-sm text-red-700">
          {problem}
        </p>
      )}
      <button
        type="button"
        onClick={download}
        disabled={status === "generating" || blockedReason !== undefined}
        className="rounded-md bg-sky-700 px-4 py-2 text-sm font-semibold whitespace-nowrap text-white shadow-xs hover:bg-sky-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "generating" ? "Preparing PDF…" : "Download PDF"}
      </button>
    </div>
  );
}

function saveFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start the download before releasing the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

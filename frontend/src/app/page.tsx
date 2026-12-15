import { Suspense } from "react";
import { NdaCreator } from "@/components/nda/NdaCreator";
import { loadStandardTerms } from "@/lib/nda/load-standard-terms";

export default function Home() {
  const standardTerms = loadStandardTerms();

  return (
    <main className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900">Mutual NDA Creator</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter the key information to complete a{" "}
          <a
            href="https://commonpaper.com/standards/mutual-nda/1.0"
            target="_blank"
            rel="noreferrer"
            className="text-sky-700 underline"
          >
            Common Paper Mutual NDA
          </a>
          , then download it as a PDF. This tool does not provide legal advice.
        </p>
      </header>

      <Suspense fallback={<p className="p-6 text-sm text-slate-500">Loading the NDA creator…</p>}>
        <NdaCreator standardTerms={standardTerms} />
      </Suspense>
    </main>
  );
}

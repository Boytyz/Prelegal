import { useId } from "react";
import type { Block, Inline, NdaDocument, TermReference } from "@/lib/nda/types";

type Terms = NdaDocument["terms"];

/** The completed agreement as it will appear in the PDF, rendered as HTML. */
export function NdaPreview({ nda }: { nda: NdaDocument }) {
  return (
    <article className="nda-paper">
      <section aria-label="Cover Page">
        <Blocks blocks={nda.coverPage} terms={nda.terms} />
      </section>
      <hr className="my-10 border-slate-300" />
      <section aria-label="Standard Terms">
        <Blocks blocks={nda.standardTerms} terms={nda.terms} />
      </section>
    </article>
  );
}

function Blocks({ blocks, terms }: { blocks: Block[]; terms: Terms }) {
  // The block list has a fixed order for a given form, so indexes are stable keys.
  return blocks.map((block, index) => <BlockView key={index} block={block} terms={terms} />);
}

const HEADING_STYLES = {
  1: "mb-4 text-2xl font-bold",
  2: "mt-6 mb-2 text-sm font-bold tracking-wide",
  3: "mt-6 mb-1 text-base font-bold",
} as const;

function BlockView({ block, terms }: { block: Block; terms: Terms }) {
  switch (block.kind) {
    case "heading": {
      // The page itself owns <h1>, so document headings start at <h2>.
      const Heading = `h${block.level + 1}` as "h2" | "h3" | "h4";
      return (
        <>
          <Heading id={block.id} className={`scroll-mt-4 ${HEADING_STYLES[block.level]}`}>
            {block.text}
          </Heading>
          {block.hint && <p className="mb-1 font-sans text-xs text-slate-500">{block.hint}</p>}
        </>
      );
    }

    case "paragraph":
      return (
        <p className="my-2">
          <Inlines content={block.content} terms={terms} />
        </p>
      );

    case "options":
      return (
        <ul className="my-2 space-y-1">
          {block.options.map((option, index) => (
            <li key={index} className="flex gap-2">
              <span
                aria-hidden
                className="mt-1 flex size-3.5 shrink-0 items-center justify-center border border-slate-700 font-sans text-[0.65rem] leading-none"
              >
                {option.selected && "✓"}
              </span>
              <span>
                <span className="sr-only">{option.selected ? "Selected: " : "Not selected: "}</span>
                <Inlines content={option.content} terms={terms} />
              </span>
            </li>
          ))}
        </ul>
      );

    case "clause":
      return (
        <p className="my-3 flex gap-2">
          <span className="w-6 shrink-0 text-right">{block.number}.</span>
          <span>
            <Inlines content={block.content} terms={terms} />
          </span>
        </p>
      );

    case "signatures":
      return (
        <>
          <p className="mt-6 mb-2">{block.statement}</p>
          <table className="mb-4 w-full table-fixed border-collapse text-sm">
            <thead>
              <tr>
                <td className="w-1/4 border border-slate-400 p-2" />
                <th scope="col" className="border border-slate-400 p-2">
                  PARTY 1
                </th>
                <th scope="col" className="border border-slate-400 p-2">
                  PARTY 2
                </th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.label} className={row.tall ? "h-14" : undefined}>
                  <th scope="row" className="border border-slate-400 p-2 text-left font-normal">
                    {row.label}
                    {row.hint && (
                      <span className="block font-sans text-xs text-slate-500">{row.hint}</span>
                    )}
                  </th>
                  {row.values.map((value, party) => (
                    <td
                      key={party}
                      className="border border-slate-400 p-2 text-center break-words whitespace-pre-line"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      );
  }
}

function Inlines({ content, terms }: { content: Inline[]; terms: Terms }) {
  return content.map((inline, index) => <InlineView key={index} inline={inline} terms={terms} />);
}

function InlineView({ inline, terms }: { inline: Inline; terms: Terms }) {
  switch (inline.kind) {
    case "text":
      return inline.bold ? <strong>{inline.text}</strong> : inline.text;

    case "link":
      return (
        <a href={inline.href} target="_blank" rel="noreferrer" className="text-blue-700 underline">
          {inline.text}
        </a>
      );

    case "field":
      return inline.value ? (
        <span className="nda-field">{inline.value}</span>
      ) : (
        <span className="nda-field-missing">[{inline.placeholder}]</span>
      );

    case "term":
      return <TermView name={inline.name} reference={terms[inline.name]} />;
  }
}

/**
 * A defined term in the Standard Terms. It links to the Cover Page section
 * that gives it its meaning and shows the current value on hover or focus.
 */
function TermView({ name, reference }: { name: string; reference?: TermReference }) {
  const tooltipId = useId();

  if (!reference) {
    return <span className="nda-term">{name}</span>;
  }

  return (
    <span className="relative">
      <a href={`#${reference.anchor}`} className="nda-term" aria-describedby={tooltipId}>
        {name}
      </a>
      <span role="tooltip" id={tooltipId} className="nda-tooltip">
        {reference.value || "Not filled in yet"}
      </span>
    </span>
  );
}

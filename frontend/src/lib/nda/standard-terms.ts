import type { Inline, StandardTerms } from "./types";

/**
 * Parses the Common Paper Mutual NDA Standard Terms (templates/Mutual-NDA.md).
 *
 * The template uses a small, regular subset of markdown: a title, numbered
 * clauses, and a closing attribution line. Inline markup is limited to bold,
 * links, and `<span class="coverpage_link">` around terms defined on the
 * Cover Page. Anything else is rejected, so a change to the template fails the
 * build instead of silently dropping or garbling legal text.
 */
export function parseStandardTerms(markdown: string): StandardTerms {
  const lines = markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");

  const [titleLine, ...body] = lines;
  const title = titleLine?.match(/^#\s+(.+)$/)?.[1];
  if (!title) {
    throw new Error("Standard Terms: expected a '# Title' line first.");
  }

  const attributionLine = body.pop();
  if (!attributionLine || CLAUSE.test(attributionLine)) {
    throw new Error("Standard Terms: expected a closing attribution line.");
  }

  const clauses = body.map((line, index) => {
    const match = line.match(CLAUSE);
    if (!match) {
      throw new Error(`Standard Terms: unexpected line "${line.slice(0, 60)}".`);
    }
    const number = Number(match[1]);
    if (number !== index + 1) {
      throw new Error(`Standard Terms: clause ${number} is out of sequence.`);
    }
    return { number, content: parseInline(match[2]) };
  });

  if (clauses.length === 0) {
    throw new Error("Standard Terms: no clauses found.");
  }

  return { title, clauses, attribution: parseInline(attributionLine) };
}

const CLAUSE = /^(\d+)\.\s+(.+)$/;

/** Groups: 1 = bold text, 2 = Cover Page term, 3 and 4 = link text and URL. */
const INLINE_MARKUP =
  /\*\*(.+?)\*\*|<span class="coverpage_link">(.+?)<\/span>|\[(.+?)\]\((.+?)\)/g;

/** Markup the parser does not understand, left over in what should be plain text. */
const UNSUPPORTED_MARKUP = /\*\*|<\/?[a-z]|\]\(/i;

export function parseInline(source: string): Inline[] {
  const inlines: Inline[] = [];

  const pushText = (text: string) => {
    if (text === "") return;
    if (UNSUPPORTED_MARKUP.test(text)) {
      throw new Error(`Standard Terms: unsupported markup in "${text.slice(0, 60)}".`);
    }
    inlines.push({ kind: "text", text });
  };

  let cursor = 0;
  for (const match of source.matchAll(INLINE_MARKUP)) {
    pushText(source.slice(cursor, match.index));
    cursor = match.index + match[0].length;

    const [, bold, term, linkText, href] = match;
    if (bold !== undefined) {
      inlines.push({ kind: "text", text: bold, bold: true });
    } else if (term !== undefined) {
      inlines.push({ kind: "term", name: term });
    } else {
      inlines.push({ kind: "link", text: linkText, href });
    }
  }
  pushText(source.slice(cursor));

  return inlines;
}

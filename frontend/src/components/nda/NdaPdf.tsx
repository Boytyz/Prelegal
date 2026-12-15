import {
  Document,
  Font,
  Link,
  Page,
  Path,
  StyleSheet,
  Svg,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { Block, Inline, NdaDocument } from "@/lib/nda/types";

type Terms = NdaDocument["terms"];

const INK = "#111827";
const MUTED = "#6b7280";
const RULE = "#9ca3af";
const ACCENT = "#0c4a6e";

/** Shown where a Cover Page value is missing, so it can be completed by hand. */
const BLANK = "________________";

// Never split a word across lines: legal text should read exactly as written.
Font.registerHyphenationCallback((word) => [word]);

const LINE_HEIGHT = 1.4;

/**
 * Body text. Font size and line height always go together: react-pdf 4.9
 * works out a relative line height from the font size set in the same style
 * (18 when there is none), not from the inherited one. Nothing sets a line
 * height on the page either, because the page number would inherit it and be
 * drawn far outside the page.
 */
const BODY = { fontSize: 11, lineHeight: LINE_HEIGHT };

const styles = StyleSheet.create({
  page: {
    paddingTop: 64,
    paddingBottom: 72,
    paddingHorizontal: 68,
    fontFamily: "Times-Roman",
    color: INK,
  },
  bold: { fontFamily: "Times-Bold" },
  heading1: { fontFamily: "Times-Bold", fontSize: 20, lineHeight: LINE_HEIGHT, marginBottom: 12 },
  heading2: {
    fontFamily: "Times-Bold",
    fontSize: 10,
    lineHeight: LINE_HEIGHT,
    letterSpacing: 0.5,
    marginTop: 12,
  },
  heading3: { fontFamily: "Times-Bold", fontSize: 12, lineHeight: LINE_HEIGHT, marginTop: 14 },
  hint: {
    fontFamily: "Helvetica",
    fontSize: 8,
    lineHeight: LINE_HEIGHT,
    color: MUTED,
    marginTop: 1,
  },
  paragraph: { ...BODY, marginTop: 5 },
  option: { flexDirection: "row", marginTop: 5 },
  checkbox: {
    width: 9,
    height: 9,
    borderWidth: 0.8,
    borderColor: INK,
    marginTop: 2.5,
    marginRight: 7,
  },
  optionText: { ...BODY, flex: 1 },
  clause: { ...BODY, marginTop: 8, textAlign: "justify" },
  link: { color: "#1d4ed8", textDecoration: "underline" },
  term: { fontFamily: "Times-Bold", color: ACCENT, textDecoration: "none" },
  signatures: { marginTop: 14, marginBottom: 8 },
  table: { marginTop: 10, borderTopWidth: 0.8, borderLeftWidth: 0.8, borderColor: RULE },
  row: { flexDirection: "row" },
  cell: {
    flex: 3,
    padding: 5,
    borderRightWidth: 0.8,
    borderBottomWidth: 0.8,
    borderColor: RULE,
  },
  labelCell: { flex: 2 },
  tallCell: { minHeight: 44 },
  cellText: { ...BODY, textAlign: "center" },
  labelText: BODY,
  pageNumber: {
    position: "absolute",
    bottom: 36,
    left: 0,
    right: 0,
    textAlign: "center",
    fontFamily: "Helvetica",
    fontSize: 8,
    color: MUTED,
  },
});

/** The completed agreement as a PDF: the Cover Page, then the Standard Terms on a new page. */
export function NdaPdf({ nda }: { nda: NdaDocument }) {
  return (
    <Document title="Mutual Non-Disclosure Agreement" creator="Prelegal" producer="Prelegal">
      <Page size="LETTER" style={styles.page}>
        <Blocks blocks={nda.coverPage} terms={nda.terms} />
        <View break>
          <Blocks blocks={nda.standardTerms} terms={nda.terms} />
        </View>
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

/** Renders the agreement to a PDF file in the browser. */
export function renderNdaPdf(nda: NdaDocument): Promise<Blob> {
  return pdf(<NdaPdf nda={nda} />).toBlob();
}

function Blocks({ blocks, terms }: { blocks: Block[]; terms: Terms }) {
  return blocks.map((block, index) => <BlockView key={index} block={block} terms={terms} />);
}

function BlockView({ block, terms }: { block: Block; terms: Terms }) {
  switch (block.kind) {
    case "heading":
      // Keep a heading on the same page as the text that follows it.
      return (
        <View id={block.id} minPresenceAhead={40}>
          <Text style={styles[`heading${block.level}`]}>{block.text}</Text>
          {block.hint && <Text style={styles.hint}>{block.hint}</Text>}
        </View>
      );

    case "paragraph":
      return (
        <Text style={styles.paragraph}>
          <Inlines content={block.content} terms={terms} />
        </Text>
      );

    case "options":
      return block.options.map((option, index) => (
        <View key={index} style={styles.option} wrap={false}>
          <View style={styles.checkbox}>{option.selected && <CheckMark />}</View>
          <Text style={styles.optionText}>
            <Inlines content={option.content} terms={terms} />
          </Text>
        </View>
      ));

    case "clause":
      // One run of text, number included, so a page break can never leave the
      // number on one page and its clause on the next.
      return (
        <Text style={styles.clause}>
          {block.number}. <Inlines content={block.content} terms={terms} />
        </Text>
      );

    case "signatures":
      return (
        <View style={styles.signatures} wrap={false}>
          <Text style={styles.labelText}>{block.statement}</Text>
          <View style={styles.table}>
            <View style={styles.row}>
              <View style={[styles.cell, styles.labelCell]} />
              {["PARTY 1", "PARTY 2"].map((party) => (
                <View key={party} style={styles.cell}>
                  <Text style={[styles.cellText, styles.bold]}>{party}</Text>
                </View>
              ))}
            </View>
            {block.rows.map((row) => (
              <View key={row.label} style={styles.row}>
                <View style={[styles.cell, styles.labelCell, row.tall ? styles.tallCell : {}]}>
                  <Text style={styles.labelText}>{row.label}</Text>
                  {row.hint && <Text style={styles.hint}>{row.hint}</Text>}
                </View>
                {row.values.map((value, party) => (
                  <View key={party} style={styles.cell}>
                    <Text style={styles.cellText}>{value}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </View>
      );
  }
}

function CheckMark() {
  return (
    <Svg viewBox="0 0 10 10" width={7.4} height={7.4}>
      <Path d="M1.5 5.2 L4 7.8 L8.6 2" stroke={INK} strokeWidth={1.6} fill="none" />
    </Svg>
  );
}

function Inlines({ content, terms }: { content: Inline[]; terms: Terms }) {
  return content.map((inline, index) => <InlineView key={index} inline={inline} terms={terms} />);
}

function InlineView({ inline, terms }: { inline: Inline; terms: Terms }) {
  switch (inline.kind) {
    case "text":
      return inline.bold ? <Text style={styles.bold}>{inline.text}</Text> : inline.text;

    case "link":
      return (
        <Link src={inline.href} style={styles.link}>
          {inline.text}
        </Link>
      );

    case "field":
      return inline.value ? <Text style={styles.bold}>{inline.value}</Text> : BLANK;

    case "term": {
      // A defined term links to the Cover Page section that gives it its meaning.
      const reference = terms[inline.name];
      return reference ? (
        <Link src={`#${reference.anchor}`} style={styles.term}>
          {inline.name}
        </Link>
      ) : (
        <Text style={styles.term}>{inline.name}</Text>
      );
    }
  }
}

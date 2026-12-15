import type { NdaFormValues } from "./types";

/**
 * Tidies text typed or pasted by the user before it goes into the agreement:
 * composed accents (so "é" is one character), plain line breaks and spaces,
 * and no surrounding whitespace.
 */
export function cleanText(value: string): string {
  return value.normalize("NFC").replace(/\r\n?/g, "\n").replace(/\t/g, " ").trim();
}

/**
 * The PDF is set in the standard PDF fonts, which only contain the characters
 * of Windows-1252: ASCII, Latin-1, and the few extras listed here. Anything
 * else would come out as a wrong glyph, with no warning.
 */
const WINDOWS_1252_EXTRAS = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const PRINTABLE = new RegExp(`^[\\n\\x20-\\x7E\\xA0-\\xFF${WINDOWS_1252_EXTRAS}]$`);

/** The distinct characters entered by the user that the PDF cannot display. */
export function findUnsupportedCharacters(values: NdaFormValues): string[] {
  const entered = [
    values.purpose,
    values.governingLaw,
    values.jurisdiction,
    values.modifications,
    ...Object.values(values.party1),
    ...Object.values(values.party2),
  ];

  const unsupported = new Set<string>();
  for (const value of entered) {
    for (const character of cleanText(value)) {
      if (!PRINTABLE.test(character)) unsupported.add(character);
    }
  }
  return [...unsupported];
}

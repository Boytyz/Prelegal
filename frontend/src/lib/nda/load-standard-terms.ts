import { readFileSync } from "node:fs";
import path from "node:path";
import { parseStandardTerms } from "./standard-terms";
import type { StandardTerms } from "./types";

/**
 * The template lives in the repository's shared `templates/` directory, next
 * to `frontend/`. It is read on the server while the page is prerendered, so
 * the app must be built and run from the `frontend/` directory.
 */
const TEMPLATE_PATH = path.join(process.cwd(), "..", "templates", "Mutual-NDA.md");

export function loadStandardTerms(): StandardTerms {
  return parseStandardTerms(readFileSync(TEMPLATE_PATH, "utf8"));
}

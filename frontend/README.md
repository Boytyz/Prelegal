# Prelegal frontend

A [Next.js](https://nextjs.org) application. Its first feature is the **Mutual NDA Creator**: the
user enters the key information of a Mutual Non-Disclosure Agreement in a form, sees the completed
agreement update as they type, and downloads it as a PDF.

The agreement is the [Common Paper Mutual NDA](https://commonpaper.com/standards/mutual-nda/1.0),
used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Getting started

Requires Node.js 24.15 or later. Run every command from this `frontend/` directory: the app reads
the Standard Terms from `../templates/Mutual-NDA.md`.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

| Command          | What it does                             |
| ---------------- | ---------------------------------------- |
| `npm run dev`    | Starts the development server            |
| `npm run build`  | Builds the app to static files in `out/` |
| `npm test`       | Runs the unit and component tests once   |
| `npm run lint`   | Checks the code with ESLint              |
| `npm run format` | Formats the code with Prettier           |

## How it works

The NDA Creator runs entirely in the browser: nothing the user types leaves their device. The app is
built to static files, which the [backend](../README.md) serves in production.

```text
form values ──► buildNdaDocument() ──► NdaDocument ──┬─► NdaPreview  (HTML, on screen)
                       ▲                             └─► NdaPdf      (PDF, on download)
     templates/Mutual-NDA.md (Standard Terms)
```

- **`src/lib/nda/`** holds the logic, with no React in it. `buildNdaDocument()` turns the form
  values and the Standard Terms into an `NdaDocument`: a plain description of the agreement as
  headings, paragraphs, options, clauses and a signature block.
- **`src/components/nda/`** holds the form and the two renderings of that one document, so the
  preview and the PDF cannot drift apart. The PDF is produced with
  [`@react-pdf/renderer`](https://react-pdf.org), loaded only when a download is requested.
- **The Cover Page** is filled in with the user's values. **The Standard Terms** are parsed from
  `templates/Mutual-NDA.md` when the page is built and are reproduced word for word, as Common Paper
  requires. Their defined terms (Purpose, Effective Date, and so on) are highlighted and link back
  to the Cover Page section that sets them.

## Known limits

- The PDF uses the standard PDF fonts, which cover Western European characters only. If the user
  types anything else (for example `Ł` or `株`), the download is disabled and the characters are
  listed, rather than producing a PDF with wrong glyphs. Embedding a Unicode font would lift this.
- The form is not saved: reloading the page starts again from the defaults.

# Prelegal
Platform for drafting common legal agreements.

## Status

🚧 **This project is in progress.** It is expected to be completed in one week, by December 21, 2026.

## What's here

- [`frontend/`](frontend/README.md): the web application. Its first feature is the Mutual NDA
  Creator: fill in a form, preview the completed agreement, and download it as a PDF.
- [`templates/`](templates/): legal agreement templates from [Common Paper](https://commonpaper.com),
  under CC BY 4.0 (see [`templates/LICENSE.txt`](templates/LICENSE.txt)).
- [`catalog.json`](catalog.json): the name, description and file name of each template.

To run the application:

```bash
cd frontend
npm install
npm run dev
```

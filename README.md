# PDFStudio · Upload preparation

A local tool for assembling a PDF under a portal's file-size and page-count limits. This independent prototype uses a temporary name. Choose a distinct name before public release.

## Run locally

Download PDFStudio.html and open it in a current desktop Chrome or Edge browser. The HTML contains the JavaScript and PDF libraries. There is no server, account or external download at runtime.

1. Choose **Try a sample** or add ordinary PDFs, JPEGs or PNGs. Each input can be up to 30 MB. The workspace accepts up to 30 pages total.
2. Use the arrows to reorder, rotate pages or remove unwanted ones. Selecting a subset extracts those pages. Click a thumbnail for a larger preview.
3. Enter the upload limit in decimal KB or MB. Optionally set the maximum number of pages.
4. Choose **Prepare PDF**. Check the exact output size and preview the finished pages. If the file is too large, enable image compression and prepare it again.
5. Zoom in on small print, stamps and numbers before downloading. Keep your originals.

## What the size check means

The tool compares the actual output byte count with your limit. It keeps an unmodified PDF intact if the original pages remain unchanged and fit the limit. Otherwise it first assembles the required pages. Optional image conversion tries decreasing resolution and JPEG quality. It stops at the first candidate within the limit or reports the smallest attempted result as over limit. A4 mode centres each page on a portrait sheet and always converts to images. The size and page checks cannot guarantee that a particular website will accept a file.

## Limits

- Use ordinary documents and scans. Editing or converting pages can lose form fields, signatures, bookmarks, links, annotations and accessibility information. Image conversion also removes text search and selection. Do not use it on signed or interactive documents.
- Encrypted PDFs are unsupported. Some complex PDFs, uncommon fonts, colour profiles and image encodings may render incorrectly. The offline bundle omits supplementary PDF.js resources. Large inputs can exhaust browser memory. Use trusted files.
- This is not a redaction or sanitisation tool. Copied pages may retain embedded information. Check each output locally before sharing.
- This is an early prototype. The automated tests cover the processing engine. Verify the interface and downloads in the target browsers before releasing.

## Development

Use Node.js 24 with npm. The build script creates one self-contained HTML file from the shell, app, engine and bundled dependency code. PDF.js uses its legacy distribution for broader compatibility.

```sh
npm install
npm run build
npm test
```

The tests generate fictional samples in memory. They exercise page extraction, rotation, JPEG and PNG import, mixed document assembly, A4 conversion and both feasible and infeasible size limits. The test process uses a temporary folder for bundled PDF.js modules and removes it on exit. No sample files are needed.

## Manual checks before publishing

- Disconnect from the network. Open the HTML, load the three-page sample, move page 3 to the front, rotate it, remove one page and preview the result.
- Set the page limit to one. Confirm the message about removing a page. Increase it to two and prepare again.
- Select A4 and use a 1 KB target. Verify the over-limit warning. Raise the limit to 500 KB and compare the downloaded file size with the report.
- Check keyboard controls, a narrow screen and a fresh browser profile. Verify non-Latin scripts and fine print with fictional examples.
- Report issues using synthetic reproductions only. Never attach private documents.

## Release status

Third-party licences are included in NOTICE.txt and the HTML. The author should choose a licence for the original code before publishing this project as open source. The repository has no built-in analytics.

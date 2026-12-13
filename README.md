# OpenPDFDesk

[Open the app](https://xyzsamir805-sudo.github.io/OpenPDFDesk/) · [Report an issue](https://github.com/xyzsamir805-sudo/OpenPDFDesk/issues)

Combine PDFs and images into a single file that fits an upload form. Set a size or page limit, check the final byte count and preview the result before downloading. Document processing runs in your browser.

## Try it in a minute

1. Select **Try a sample** to load a fictional three-page PDF.
2. Move the last page to the front. Tap a thumbnail for a larger view.
3. Set **Maximum file size** to **500 KB** and press **Prepare PDF**.
4. Select **Preview output** to check the order, then **Download PDF**.

For offline use, download [index.html](https://github.com/xyzsamir805-sudo/OpenPDFDesk/raw/refs/heads/main/index.html) and open it in a current desktop browser. The single file includes the app and its PDF libraries. No account or API key is required.

## What you can do

| Task | How it works |
| --- | --- |
| Combine scans and documents | Add PDF, PNG and JPEG files up to 30 MB each. The workspace accepts up to 30 pages. |
| Extract pages | Keep only the pages you need, reorder them and rotate individual pages. |
| Check an upload limit | Choose a preset or set a custom limit in decimal KB or MB. See the actual byte count before download. |
| Reduce file size | Enable image compression. If the original is too large, the app tries progressively smaller images. It warns you when the limit is still out of reach. |
| Standardise paper size | Fit each page to portrait A4 with margins where needed. This converts every page into an image. |

## Before submitting a document

Image conversion removes text selection and can make small print hard to read. Check names, numbers, signatures and fine print at full zoom. Keep your originals. The app only checks the limits you enter.

Use ordinary scans and documents. Encrypted PDFs are unsupported. Editing may affect signatures, forms, annotations, links and accessibility information. Some uncommon fonts and image formats may display incorrectly. On devices with limited memory, work with a few pages at a time.

The app does not upload your documents. Copied pages may retain embedded information. Do not rely on page removal for secure redaction.

## Development

Use Node.js 24 and npm in the project folder.

```sh
npm install
npm run build
npm test
```

Edit the source files and rebuild before publishing. The test suite uses synthetic data and requires no private documents.

| File | Purpose |
| --- | --- |
| shell.html | Layout, logo, styling and accessibility labels |
| app.js | File selection, page controls, previews and download |
| engine.js | PDF assembly, rendering, image conversion and sample data |
| build.cjs | Generates the self-contained homepage and legacy redirect |
| test.cjs | Checks the homepage, old URL, mixed imports, rotation, A4 and file-size limits |
| index.html | Ready-to-use application and GitHub Pages entry point |
| PDFStudio.html | Compatibility redirect for existing links |

## Contributing

For a bug report, include the browser, operating system, steps to reproduce and expected result. Use the built-in sample or a fictional document. Keep personal files out of public issues.

The app uses [pdf-lib](https://github.com/Hopding/pdf-lib) and [PDF.js](https://github.com/mozilla/pdf.js). See [NOTICE.txt](NOTICE.txt) for third-party licence notices.

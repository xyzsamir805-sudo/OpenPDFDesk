[![OpenPDFDesk • v0.1.1 • MIT licence](openpdfdesk-header.png)](https://xyzsamir805-sudo.github.io/OpenPDFDesk/)

**[Open the app](https://xyzsamir805-sudo.github.io/OpenPDFDesk/)** · **[Download for offline use](https://github.com/xyzsamir805-sudo/OpenPDFDesk/releases/download/v0.1.1/index.html)** · [Release notes](https://github.com/xyzsamir805-sudo/OpenPDFDesk/releases/tag/v0.1.1) · [Report a problem](https://github.com/xyzsamir805-sudo/OpenPDFDesk/issues/new)

# OpenPDFDesk

Need to submit several scans as one PDF under 500 KB? Combine your files, put the pages in order and check the exact size before you submit. Your browser processes the files on your device.

## Try it with a sample

1. [Open OpenPDFDesk](https://xyzsamir805-sudo.github.io/OpenPDFDesk/) and choose **Try a sample**.
2. Set **Maximum file size** to **500 KB** and select **Fit pages to A4 portrait**.
3. Choose **Prepare PDF**. Check the final byte count and number of pages.
4. Open **Preview output**, zoom in to check small print and select **Download PDF** when you're satisfied.

[![OpenPDFDesk showing three sample pages, A4 settings and a 282,699-byte PDF within a 500 KB limit](openpdfdesk-example.jpg)](openpdfdesk-example.jpg)

*The built-in sample produced a three-page A4 PDF of about 283 KB in Chrome. The exact size can vary by browser and document.*

## Prepare your own files

| Goal | What to do |
| --- | --- |
| Combine PDFs and photos | Choose PDF, JPG or PNG files. Use **Add files** to include more. |
| Extract a few pages | Remove unwanted pages with **×**. Use the arrows to reorder and **↻** to rotate. |
| Keep text selectable | Leave both image conversion options off when working with text PDFs. |
| Reduce file size | Set the limit and enable **Allow image compression**. The app tries progressively smaller images if needed. |
| Make pages the same size | Select **Fit pages to A4 portrait**. This centres each page without cropping and converts it to an image. |
| Check a page limit | Enter the maximum number of pages. If you have too many, remove pages before exporting. |

**Limits** · Up to 30 MB per input file and 30 pages in total. One KB is 1,000 bytes. An over-limit warning means the result still exceeds your target. Try fewer pages if the portal allows separate uploads.

## Work offline

Download the **index.html** asset from the [v0.1.1 release](https://github.com/xyzsamir805-sudo/OpenPDFDesk/releases/tag/v0.1.1). Open the saved file in a current desktop browser. It includes the PDF libraries and works without an account, installation or internet connection.

## Before you submit

- Keep your original files. Image conversion removes text selection and may blur fine print. Check names, numbers and stamps at full zoom.
- Use ordinary scans and documents. Encrypted PDFs are unsupported. Editing may affect signatures, forms, links, annotations and accessibility information.
- Some uncommon fonts and images may render incorrectly. Try fewer pages at a time on devices with limited memory.
- Copied pages can retain embedded information. Page removal is unsuitable for secure redaction.

## Contribute

[Open an issue](https://github.com/xyzsamir805-sudo/OpenPDFDesk/issues/new) with the browser, operating system, steps to reproduce, expected result and what happened. Use the built-in sample or a fictional document. Keep personal files out of public issues.

For a code change, fork the repository, make a branch and include a test that demonstrates the change. Describe how you verified the result in your pull request.

### Build and test

Use Node.js 24 and npm in the project folder.

```sh
npm install
npm run build
npm test
```

Edit the source files, then rebuild before publishing. The tests use synthetic documents.

| File | Purpose |
| --- | --- |
| `shell.html` | Layout, logo, styles and accessibility labels |
| `app.js` | File selection, page controls, previews and download |
| `engine.js` | PDF assembly, rendering, image conversion and sample data |
| `build.cjs` | Generates the self-contained homepage and legacy redirect |
| `test.cjs` | Checks the homepage, redirect, mixed imports, rotation, A4 and file-size limits |
| `index.html` | Standalone application and GitHub Pages entry point |
| `PDFStudio.html` | Redirect for older links |

## Licence

OpenPDFDesk is available under the [MIT licence](LICENSE). It uses [pdf-lib](https://github.com/Hopding/pdf-lib) and [PDF.js](https://github.com/mozilla/pdf.js). See [NOTICE.txt](NOTICE.txt) for third-party licences.

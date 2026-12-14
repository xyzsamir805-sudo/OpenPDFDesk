[![OpenPDFDesk • v0.2.0 • MIT licence](openpdfdesk-header.png)](https://xyzsamir805-sudo.github.io/OpenPDFDesk/)

**[Open the app](https://xyzsamir805-sudo.github.io/OpenPDFDesk/)** · [Download for offline use](https://github.com/xyzsamir805-sudo/OpenPDFDesk/raw/refs/heads/main/index.html) · [Releases](https://github.com/xyzsamir805-sudo/OpenPDFDesk/releases) · [Report a problem](https://github.com/xyzsamir805-sudo/OpenPDFDesk/issues/new)

# OpenPDFDesk

Prepare documents for an online form. Combine scans into one PDF, resize a photo or signature, split a document or save a page as an image. Check the output before submitting it to the portal.

Your files stay in your browser. You can try the tools with fictional samples, without an account or any personal documents.

## What's new in v0.2.0

- **Photo & signature** supports exact pixel dimensions, crop or fit, and file size checks.
- **Split PDF** and **PDF to images** offer individual downloads and ZIP files.
- **Prepare PDF** adds an optional watermark and page numbers.
- The theme button switches between light and dark mode. The browser remembers your preference when local storage is available.

## Try a photo or signature

1. Choose **Photo & signature** and select **Try a sample** or **Choose image**.
2. Enter the width and height from your form. The example photo sizes are 110 × 140 and 200 × 230 pixels. Signature examples are 200 × 50 and 140 × 60 pixels.
3. Pick **Crop to fill** to zoom and reposition a photo. Choose **Fit with white margins** to keep an entire signature visible.
4. Select JPG or PNG. Enter any minimum and maximum in KB. Clear a field to remove that limit.
5. Select **Prepare image**. Inspect the encoded preview, dimensions and byte count before downloading.

The presets are examples. Check the portal's current requirements. JPG quality adjusts to the maximum while keeping the requested dimensions. PNG size is checked after encoding. If the result falls outside the range, the app shows the difference. It never pads files to reach a minimum. Transparent areas are placed on white.

## Prepare a PDF under a size limit

1. Choose **Prepare PDF** and **Try a sample** to load three fictional pages.
2. Set **Maximum file size** to **500 KB**. Select **Fit pages to A4 portrait** for consistent paper sizes. This converts the pages to images.
3. Open **Watermark & page numbers** if needed. Try `DRAFT` and enable numbering.
4. Choose **Prepare PDF**. Review the byte count, then use **Preview output** to check small print and the placement of any added text.
5. Select **Download PDF** once the file meets your requirements.

<details>
<summary>See the original PDF workflow in v0.1.1</summary>

[![Earlier interface showing three sample pages and an A4 PDF within a 500 KB limit](openpdfdesk-example.jpg)](openpdfdesk-example.jpg)

The screenshot shows v0.1.1. Version 0.2.0 adds a tool menu and more export settings. File sizes vary with the document and browser.

</details>

| Goal | What to do |
| --- | --- |
| Combine PDFs and photos | Choose PDF, JPG or PNG files. Use **Add files** to include more. |
| Change the page order | Use the left and right arrows. Rotate with ↻ or remove a page with ×. |
| Preserve selectable text | Leave image compression and A4 conversion off for text PDFs. |
| Reduce the file size | Set a maximum and enable **Allow image compression**. If needed, the app tries smaller images and reports whether the result fits. |
| Check the page count | Enter **Maximum pages**. Remove surplus pages before exporting. |
| Label pages | Enter up to 60 printable ASCII characters for a diagonal watermark or add bottom-centred page numbers. |

## Split a document or export images

The three PDF tools share the same page list. Ranges use the page order shown on screen. Each page may appear once. Unlisted pages are skipped.

| Tool | Example input | Result with the three-page sample |
| --- | --- | --- |
| Split PDF | Leave blank | Three single-page PDFs |
| Split PDF | `1-2, 3` | A two-page PDF and a single-page PDF |
| PDF to images | `1, 3` | Images of the first and third pages |
| PDF to images | Leave blank | One image per page |

For images, select JPG or PNG and the long edge in pixels. JPG also has a quality control. Multiple results can be downloaded individually or together as a ZIP.

Watermarks, numbering, A4 conversion and PDF size limits apply only to **Prepare PDF**. To split a watermarked PDF, download it first, clear the page list and open the downloaded copy.

## Work offline

Save [index.html](https://github.com/xyzsamir805-sudo/OpenPDFDesk/raw/refs/heads/main/index.html) and open it in a current desktop browser. This single file contains the app and its PDF libraries. If your phone opens HTML files in a document viewer, use the [hosted app](https://xyzsamir805-sudo.github.io/OpenPDFDesk/) in your browser.

## Limits and precautions

- One KB is 1,000 bytes. Each input file can be up to 30 MB. The PDF workspace holds up to 30 pages. Combined output for a split or image batch is capped at 100 MB.
- The photo tool accepts JPG and PNG up to 50 megapixels. Output is limited to 5,000 pixels per side and 12 megapixels in total. Try smaller batches or images on devices with limited memory.
- Keep your originals. Rasterising a page removes text selection and may blur details. Check names, signatures and stamps at full zoom. There is no OCR.
- Use ordinary documents and scans. Password-protected PDFs are unsupported. Editing may affect digital signatures, forms, links, annotations and accessibility information. Uncommon fonts or images may render incorrectly.
- Copied pages can retain embedded information. Never rely on page removal or a watermark for secure redaction.

## Contribute

[Open an issue](https://github.com/xyzsamir805-sudo/OpenPDFDesk/issues/new) with your browser, operating system, steps, expected result and actual result. Use the built-in sample or a fictional file. Keep private documents and personal details out of public reports.

For code changes, fork the repository, create a branch and include a test with your pull request. Use Node.js 24 and npm in the project folder.

```sh
npm install
npm run build
npm test
```

Edit the source files and rebuild before publishing. The automated tests use synthetic files and a simulated interface. Also try the two built-in samples in a real browser before making a release.

| File | Purpose |
| --- | --- |
| `shell.html` | Layout, styles, logo and accessibility labels |
| `app.js` | Controls, previews, file selection and downloads |
| `engine.js` | PDF processing, page ranges, ZIP creation, image framing and encoding |
| `build.cjs` | Bundles the standalone homepage, third-party notices and legacy redirect |
| `test.cjs` | Checks the bundle, mixed imports, rotation, size limits, ranges and image geometry |
| `ui-test.cjs` | Exercises the four workflows using a simulated interface and real PDF and canvas libraries |
| `index.html` | Standalone app and GitHub Pages entry point |
| `PDFStudio.html` | Redirect for older links |

## Licence

OpenPDFDesk is available under the [MIT licence](LICENSE). It uses [pdf-lib](https://github.com/Hopding/pdf-lib) and [PDF.js](https://github.com/mozilla/pdf.js). See [NOTICE.txt](NOTICE.txt) for third-party licences.

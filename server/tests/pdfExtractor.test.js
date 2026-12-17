import assert from "node:assert/strict";
import test from "node:test";
import { InvalidPDFException, PasswordException } from "pdf-parse";
import {
  extractPdfDetails,
  extractPdfText,
  reconstructPageText,
} from "../services/pdfExtractor.js";

function createParser({ result, error }) {
  return () => ({
    async getText() {
      if (error) {
        throw error;
      }
      return result;
    },
    async destroy() {},
  });
}

function createParserError(ErrorType, message) {
  return Object.assign(Object.create(ErrorType.prototype), {
    name: ErrorType.name,
    message,
  });
}

test("reports a PDF with no pages as empty", async () => {
  await assert.rejects(
    extractPdfText(
      Buffer.alloc(0),
      createParser({ result: { total: 0, text: "" } }),
    ),
    {
      statusCode: 422,
      message: "The PDF is empty or has no pages.",
    },
  );
});

test("reports image-only or very low-text PDFs clearly", async () => {
  await assert.rejects(
    extractPdfText(
      Buffer.alloc(0),
      createParser({ result: { total: 1, text: "Riley Example" } }),
    ),
    {
      statusCode: 422,
      message:
        "We couldn't extract enough text. The PDF may be blank, scanned, or image-only.",
    },
  );
});

test("asks for an unlocked copy of password-protected PDFs", async () => {
  const error = createParserError(PasswordException, "Password required.");

  await assert.rejects(
    extractPdfText(Buffer.alloc(0), createParser({ error })),
    {
      statusCode: 422,
      message:
        "This PDF is password-protected. Please upload an unlocked copy.",
    },
  );
});

test("reports corrupted PDFs without exposing parser details", async () => {
  await assert.rejects(extractPdfText(Buffer.from("not pdf")), {
    statusCode: 422,
    message: "This PDF appears to be corrupted. Please try another copy.",
  });

  const error = createParserError(
    InvalidPDFException,
    "Invalid PDF structure.",
  );
  await assert.rejects(
    extractPdfText(Buffer.alloc(0), createParser({ error })),
    {
      statusCode: 422,
      message: "This PDF appears to be corrupted. Please try another copy.",
    },
  );
});

test("falls back to OCR when a PDF has pages with no extractable text", async () => {
  const parserFactory = () => ({
    async getText() {
      return { total: 1, text: "" };
    },
    async getScreenshot() {
      return { pages: [{ data: Buffer.from("fake-png") }] };
    },
    async destroy() {},
  });

  const details = await extractPdfDetails(Buffer.alloc(0), parserFactory, {
    recognizeImages: async (images) => {
      assert.equal(images.length, 1);
      return "Morgan Reed\nSoftware Developer\nmorgan@example.test";
    },
  });

  assert.equal(details.usedOcr, true);
  assert.equal(details.layout, "ocr");
  assert.match(details.text, /Morgan Reed/);
});

test("reconstructs two-column PDF pages in left-then-right reading order", () => {
  const makeItem = (x, y, width, str) => ({
    str,
    width,
    height: 10,
    transform: [1, 0, 0, 1, x, y],
  });

  const items = [
    makeItem(48, 700, 37, "SKILLS"),
    makeItem(320, 700, 71, "EXPERIENCE"),
    makeItem(48, 680, 108, "SQL, Python, Tableau"),
    makeItem(320, 680, 67, "Bright Metrics"),
    makeItem(48, 660, 59, "PROJECTS"),
    makeItem(320, 660, 130, "Data Analyst | 2022 - 2025"),
    makeItem(48, 640, 112, "City Transit Dashboard"),
    makeItem(320, 640, 180, "- Built weekly transit reports."),
  ];

  const reconstructed = reconstructPageText(items, 612);
  assert.equal(reconstructed.isTwoColumn, true);
  assert.ok(
    reconstructed.text.indexOf("City Transit Dashboard") <
      reconstructed.text.indexOf("EXPERIENCE"),
  );
  assert.doesNotMatch(reconstructed.text, /SKILLS EXPERIENCE/);
});

import assert from "node:assert/strict";
import test from "node:test";
import { InvalidPDFException, PasswordException } from "pdf-parse";
import { extractPdfText } from "../services/pdfExtractor.js";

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

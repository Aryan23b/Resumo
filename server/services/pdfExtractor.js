import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
  UnknownErrorException,
} from "pdf-parse";
import { ApiError } from "../utils/apiError.js";

const MIN_EXTRACTABLE_CHARACTERS = 30;

export async function extractPdfText(
  buffer,
  createParser = (data) => new PDFParse({ data }),
) {
  const parser = createParser(buffer);

  try {
    const result = await parser.getText();

    if (result.total === 0) {
      throw new ApiError(422, "The PDF is empty or has no pages.");
    }

    const text = result.text
      .replace(/^\s*--\s+\d+\s+of\s+\d+\s+--\s*$/gm, "")
      .trim();
    const readableCharacterCount = text.replace(/\s/g, "").length;

    if (readableCharacterCount < MIN_EXTRACTABLE_CHARACTERS) {
      throw new ApiError(
        422,
        "We couldn't extract enough text. The PDF may be blank, scanned, or image-only.",
      );
    }

    return text;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof PasswordException) {
      throw new ApiError(
        422,
        "This PDF is password-protected. Please upload an unlocked copy.",
      );
    }

    if (
      error instanceof InvalidPDFException ||
      error instanceof FormatError ||
      error instanceof UnknownErrorException
    ) {
      throw new ApiError(
        422,
        "This PDF appears to be corrupted. Please try another copy.",
      );
    }

    throw error;
  } finally {
    await parser.destroy();
  }
}

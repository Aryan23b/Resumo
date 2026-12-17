import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createWorker } from "tesseract.js";

export const MAX_OCR_PAGES = 5;
const TESSERACT_CACHE_DIR = fileURLToPath(
  new URL("../data/tesseract", import.meta.url),
);

async function defaultRecognizeImages(images) {
  fs.mkdirSync(TESSERACT_CACHE_DIR, { recursive: true });
  const worker = await createWorker("eng", 1, {
    cachePath: TESSERACT_CACHE_DIR,
    logger: () => {},
  });

  try {
    const pageTexts = [];
    for (const imageBuffer of images) {
      const result = await worker.recognize(Buffer.from(imageBuffer));
      const text = result?.data?.text?.trim();
      if (text) {
        pageTexts.push(text);
      }
    }
    return pageTexts.join("\n\n").trim();
  } finally {
    await worker.terminate();
  }
}

export async function extractTextWithOcr(
  parser,
  { maxPages = MAX_OCR_PAGES, recognizeImages = defaultRecognizeImages } = {},
) {
  if (typeof parser?.getScreenshot !== "function") {
    return "";
  }

  const screenshots = await parser.getScreenshot({
    scale: 2,
    first: maxPages,
  });
  const images = (screenshots?.pages ?? [])
    .map((page) => page?.data)
    .filter((data) => data && data.length > 0);

  if (images.length === 0) {
    return "";
  }

  return recognizeImages(images);
}

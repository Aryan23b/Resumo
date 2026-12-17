import {
  FormatError,
  InvalidPDFException,
  PDFParse,
  PasswordException,
  UnknownErrorException,
} from "pdf-parse";
import { ApiError } from "../utils/apiError.js";
import { extractTextWithOcr } from "./ocrExtractor.js";

const MIN_EXTRACTABLE_CHARACTERS = 30;
const LINE_Y_TOLERANCE = 3;

function joinLineItems(items) {
  const sorted = [...items].sort((a, b) => a.x - b.x);
  let line = "";
  let previousRight = null;

  for (const item of sorted) {
    const chunk = item.str;
    if (!chunk.trim()) {
      continue;
    }

    if (previousRight !== null) {
      const gap = item.x - previousRight;
      if (gap > 2 && !line.endsWith(" ") && !chunk.startsWith(" ")) {
        line += " ";
      }
    }
    line += chunk;
    previousRight = item.x + item.width;
  }

  return line.replace(/\s+/g, " ").trim();
}

function buildLinesFromItems(items) {
  const nonEmpty = items
    .filter((item) => typeof item.str === "string" && item.str.trim() !== "")
    .map((item) => ({
      str: item.str,
      x: item.transform?.[4] ?? 0,
      y: item.transform?.[5] ?? 0,
      width: item.width ?? 0,
      height: Math.abs(item.height || item.transform?.[3] || 10),
    }))
    .sort((a, b) => b.y - a.y || a.x - b.x);

  const lines = [];
  for (const item of nonEmpty) {
    const currentLine = lines[lines.length - 1];
    if (currentLine && Math.abs(currentLine.y - item.y) <= LINE_Y_TOLERANCE) {
      currentLine.items.push(item);
      currentLine.y = (currentLine.y + item.y) / 2;
      currentLine.minX = Math.min(currentLine.minX, item.x);
      currentLine.maxX = Math.max(currentLine.maxX, item.x + item.width);
      currentLine.height = Math.max(currentLine.height, item.height);
    } else {
      lines.push({
        y: item.y,
        minX: item.x,
        maxX: item.x + item.width,
        height: item.height,
        items: [item],
      });
    }
  }

  return lines.map((line) => ({
    ...line,
    text: joinLineItems(line.items),
  }));
}

function formatColumnLines(lines) {
  if (lines.length === 0) {
    return "";
  }

  const heights = lines.map((line) => line.height).sort((a, b) => a - b);
  const medianHeight = heights[Math.floor(heights.length / 2)] || 10;
  const gaps = [];
  for (let i = 1; i < lines.length; i += 1) {
    const gap = lines[i - 1].y - lines[i].y;
    if (gap > 0) {
      gaps.push(gap);
    }
  }
  gaps.sort((a, b) => a - b);
  const medianGap =
    gaps.length > 0 ? gaps[Math.floor(gaps.length / 2)] : medianHeight * 1.4;
  const paragraphThreshold = Math.max(medianGap * 1.35, medianHeight * 2.4);

  const output = [];

  for (let i = 0; i < lines.length; i += 1) {
    if (i > 0) {
      const verticalGap = lines[i - 1].y - lines[i].y;
      if (verticalGap > paragraphThreshold) {
        output.push("");
      }
    }
    output.push(lines[i].text);
  }

  return output.join("\n");
}

function findItemColumnSplit(items, pageWidth) {
  if (items.length < 8 || pageWidth <= 0) {
    return null;
  }

  const minSplit = pageWidth * 0.3;
  const maxSplit = pageWidth * 0.7;
  let bestSplit = null;
  let bestScore = 0;

  for (let candidate = minSplit; candidate <= maxSplit; candidate += 6) {
    const leftItems = [];
    const rightItems = [];
    let crossingCount = 0;

    for (const item of items) {
      const rightEdge = item.x + item.width;
      if (rightEdge <= candidate + 2) {
        leftItems.push(item);
      } else if (item.x >= candidate - 2) {
        rightItems.push(item);
      } else {
        crossingCount += 1;
      }
    }

    if (leftItems.length < 4 || rightItems.length < 4) {
      continue;
    }

    // Require most items below the top header to stay inside their column
    const minRightX = Math.min(...rightItems.map((item) => item.x));
    const leftAlignedRightCount = rightItems.filter(
      (item) => Math.abs(item.x - minRightX) <= 24,
    ).length;

    if (
      crossingCount <= 3 &&
      leftAlignedRightCount >= Math.max(3, Math.floor(rightItems.length * 0.5))
    ) {
      const score =
        Math.min(leftItems.length, rightItems.length) * 3 - crossingCount * 5;
      if (score > bestScore) {
        bestScore = score;
        bestSplit = candidate;
      }
    }
  }

  return bestSplit;
}

export function reconstructPageText(items, pageWidth) {
  const positioned = items
    .filter((item) => typeof item.str === "string" && item.str.trim() !== "")
    .map((item) => ({
      str: item.str,
      x: item.transform?.[4] ?? 0,
      y: item.transform?.[5] ?? 0,
      width: item.width ?? 0,
      height: Math.abs(item.height || item.transform?.[3] || 10),
    }));

  if (positioned.length === 0) {
    return { text: "", isTwoColumn: false };
  }

  const splitX = findItemColumnSplit(positioned, pageWidth);
  if (splitX === null) {
    const lines = buildLinesFromItems(items);
    return { text: formatColumnLines(lines), isTwoColumn: false };
  }

  const crossingItems = positioned.filter(
    (item) => item.x < splitX - 2 && item.x + item.width > splitX + 2,
  );
  const topCrossingY =
    crossingItems.length > 0
      ? Math.min(...crossingItems.map((item) => item.y))
      : Infinity;

  const headerItems = [];
  const leftItems = [];
  const rightItems = [];
  const footerItems = [];

  for (const item of positioned) {
    const rightEdge = item.x + item.width;
    const isCrossing = item.x < splitX - 2 && rightEdge > splitX + 2;

    if (isCrossing) {
      if (item.y >= topCrossingY - 3) {
        headerItems.push(item);
      } else {
        footerItems.push(item);
      }
      continue;
    }

    if (crossingItems.length > 0 && item.y > topCrossingY + 3) {
      headerItems.push(item);
    } else if (rightEdge <= splitX + 2) {
      leftItems.push(item);
    } else {
      rightItems.push(item);
    }
  }

  const buildPositionedLines = (subset) => {
    const sorted = [...subset].sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const item of sorted) {
      const currentLine = lines[lines.length - 1];
      if (currentLine && Math.abs(currentLine.y - item.y) <= LINE_Y_TOLERANCE) {
        currentLine.items.push(item);
        currentLine.y = (currentLine.y + item.y) / 2;
        currentLine.height = Math.max(currentLine.height, item.height);
      } else {
        lines.push({
          y: item.y,
          height: item.height,
          items: [item],
        });
      }
    }
    return lines.map((line) => ({
      ...line,
      text: joinLineItems(line.items),
    }));
  };

  const parts = [
    formatColumnLines(buildPositionedLines(headerItems)),
    formatColumnLines(buildPositionedLines(leftItems)),
    formatColumnLines(buildPositionedLines(rightItems)),
    formatColumnLines(buildPositionedLines(footerItems)),
  ].filter(Boolean);

  return { text: parts.join("\n\n"), isTwoColumn: true };
}

async function extractLayoutText(parser) {
  const doc = await parser.load();
  if (doc.numPages === 0) {
    throw new ApiError(422, "The PDF is empty or has no pages.");
  }

  const pages = [];
  let twoColumnPages = 0;

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const reconstructed = reconstructPageText(
      textContent?.items ?? [],
      viewport.width,
    );
    if (reconstructed.isTwoColumn) {
      twoColumnPages += 1;
    }
    if (reconstructed.text) {
      pages.push(reconstructed.text);
    }
    page.cleanup();
  }

  return {
    total: doc.numPages,
    text: pages.join("\n\n").trim(),
    layout: twoColumnPages > 0 ? "two-column" : "single-column",
  };
}

function cleanPageMarkers(text) {
  return String(text ?? "")
    .replace(/^\s*--\s+\d+\s+of\s+\d+\s+--\s*$/gm, "")
    .trim();
}

export async function extractPdfDetails(
  buffer,
  createParser = (data) => new PDFParse({ data }),
  ocrOptions = {},
) {
  const parser = createParser(buffer);

  try {
    let text = "";
    let total = 0;
    let layout = "single-column";

    if (typeof parser.load === "function") {
      const layoutResult = await extractLayoutText(parser);
      total = layoutResult.total;
      text = cleanPageMarkers(layoutResult.text);
      layout = layoutResult.layout;
    } else {
      const result = await parser.getText();
      total = result.total;
      if (total === 0) {
        throw new ApiError(422, "The PDF is empty or has no pages.");
      }
      text = cleanPageMarkers(result.text);
    }

    const readableCharacterCount = text.replace(/\s/g, "").length;
    if (readableCharacterCount >= MIN_EXTRACTABLE_CHARACTERS) {
      return { text, usedOcr: false, layout };
    }

    if (typeof parser.getScreenshot === "function") {
      const ocrText = cleanPageMarkers(
        await extractTextWithOcr(parser, ocrOptions),
      );
      const ocrCharCount = ocrText.replace(/\s/g, "").length;
      if (ocrCharCount >= MIN_EXTRACTABLE_CHARACTERS) {
        return { text: ocrText, usedOcr: true, layout: "ocr" };
      }
    }

    throw new ApiError(
      422,
      "We couldn't extract enough text. The PDF may be blank, scanned, or image-only.",
    );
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

export async function extractPdfText(
  buffer,
  createParser = (data) => new PDFParse({ data }),
  ocrOptions = {},
) {
  const details = await extractPdfDetails(buffer, createParser, ocrOptions);
  return details.text;
}

import { Router } from "express";
import multer from "multer";
import { extractPdfDetails } from "../services/pdfExtractor.js";
import {
  createGeminiProvider,
  parseResumeWithLlm,
} from "../services/llmParser.js";
import {
  generatePortfolioHtml,
  normalizeTemplateId,
} from "../services/portfolioGenerator.js";
import {
  hasResumeContent,
  MAX_PDF_SIZE,
  validatePdfUpload,
} from "../services/validator.js";
import { ApiError } from "../utils/apiError.js";

function formatUploadMessage({ parsingMessage, usedOcr, layout }) {
  const details = [];
  if (usedOcr) {
    details.push("OCR extracted text from scanned pages");
  } else if (layout === "two-column") {
    details.push("Two-column layout reconstructed");
  }

  return details.length > 0
    ? `${details.join(". ")}. ${parsingMessage}`
    : parsingMessage;
}

export function createUploadRouter(db = null) {
  const router = Router();
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_PDF_SIZE },
  });

  router.post("/upload", upload.single("resume"), async (req, res, next) => {
    try {
      validatePdfUpload(req.file);
      const { text, usedOcr, layout } = await extractPdfDetails(req.file.buffer);
      const parsingResult = await parseResumeWithLlm(
        text,
        createGeminiProvider({ apiKey: process.env.GEMINI_API_KEY }),
      );
      if (!hasResumeContent(parsingResult.resume)) {
        throw new ApiError(
          422,
          "We couldn't find enough content in this resume. Please upload a clearer PDF with your name and resume details.",
        );
      }

      const templateId = normalizeTemplateId(req.body?.templateId);
      const portfolioHtml = generatePortfolioHtml(
        parsingResult.resume,
        templateId,
      );

      let saved = null;
      if (db && (req.user?.id || req.workspaceId)) {
        saved = db.createPortfolio({
          userId: req.user?.id ?? null,
          workspaceId: req.workspaceId ?? null,
          title: parsingResult.resume.name || req.file.originalname,
          templateId,
          resume: parsingResult.resume,
          source: usedOcr ? `${parsingResult.source}+ocr` : parsingResult.source,
          fileName: req.file.originalname,
        });
      }

      return res.status(200).json({
        id: saved?.id ?? null,
        templateId,
        usedOcr,
        layout,
        message: formatUploadMessage({
          parsingMessage: parsingResult.message,
          usedOcr,
          layout,
        }),
        source: parsingResult.source,
        fileName: req.file.originalname,
        size: req.file.size,
        textLength: text.length,
        resume: parsingResult.resume,
        portfolioHtml,
      });
    } catch (error) {
      return next(error);
    }
  });

  return router;
}

export default createUploadRouter();

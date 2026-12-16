import { Router } from "express";
import multer from "multer";
import { extractPdfText } from "../services/pdfExtractor.js";
import {
  createGeminiProvider,
  parseResumeWithLlm,
} from "../services/llmParser.js";
import { generatePortfolioHtml } from "../services/portfolioGenerator.js";
import { MAX_PDF_SIZE, validatePdfUpload } from "../services/validator.js";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PDF_SIZE },
});

router.post("/upload", upload.single("resume"), async (req, res, next) => {
  try {
    validatePdfUpload(req.file);
    const text = await extractPdfText(req.file.buffer);
    const parsingResult = await parseResumeWithLlm(
      text,
      createGeminiProvider({ apiKey: process.env.GEMINI_API_KEY }),
    );
    const portfolioHtml = generatePortfolioHtml(parsingResult.resume);

    return res.status(200).json({
      message: parsingResult.message,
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

export default router;

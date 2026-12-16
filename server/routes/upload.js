import { Router } from "express";
import multer from "multer";
import { extractPdfText } from "../services/pdfExtractor.js";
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

    return res.status(200).json({
      message: "Resume PDF extracted.",
      fileName: req.file.originalname,
      textLength: text.length,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;

import { Router } from "express";
import multer from "multer";

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

router.post("/upload", upload.single("resume"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Choose a resume file to upload." });
  }

  return res.status(200).json({
    message: "Upload received.",
    fileName: req.file.originalname,
    size: req.file.size
  });
});

export default router;

import "dotenv/config";
import express from "express";
import multer from "multer";
import uploadRouter from "./routes/upload.js";
import { ApiError } from "./utils/apiError.js";

const app = express();
const port = Number(process.env.PORT) || 3001;

app.use("/api", uploadRouter);

app.use((error, req, res, next) => {
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "The file must be 5 MB or smaller." });
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json({ error: error.message });
  }

  if (error instanceof multer.MulterError) {
    console.error(error.message);
    return res
      .status(400)
      .json({ error: "The upload could not be processed." });
  }

  console.error(error.message);
  return res.status(500).json({ error: "The upload could not be processed." });
});

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});

import dotenv from "dotenv";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { fileURLToPath } from "node:url";
import { createAuthRouter } from "./routes/auth.js";
import { createPortfoliosRouter } from "./routes/portfolios.js";
import { createUploadRouter } from "./routes/upload.js";
import { attachSessionMiddleware } from "./services/authService.js";
import { getDatabase } from "./services/database.js";
import { ApiError } from "./utils/apiError.js";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

export function createApp(db = getDatabase()) {
  const app = express();
  const clientDistPath = fileURLToPath(
    new URL("../client/dist", import.meta.url),
  );

  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.use(attachSessionMiddleware(db));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/api/auth", createAuthRouter(db));
  app.use("/api", createPortfoliosRouter(db));
  app.use("/api", createUploadRouter(db));

  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      return res.sendFile(path.join(clientDistPath, "index.html"));
    });
  }

  app.use((error, _req, res, _next) => {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(413)
        .json({ error: "The file must be 5 MB or smaller." });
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
    return res
      .status(500)
      .json({ error: "The upload could not be processed." });
  });

  return app;
}

const isDirectRun =
  process.argv[1] &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

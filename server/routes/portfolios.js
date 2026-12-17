import { Router } from "express";
import {
  generatePortfolioHtml,
  normalizeTemplateId,
  PORTFOLIO_TEMPLATES,
} from "../services/portfolioGenerator.js";
import { hasResumeContent, validateResumeData } from "../services/validator.js";
import { ApiError } from "../utils/apiError.js";

function getOwnerContext(req) {
  return {
    userId: req.user?.id ?? null,
    workspaceId: req.workspaceId ?? null,
  };
}

export function createPortfoliosRouter(db) {
  const router = Router();

  router.get("/templates", (_req, res) => {
    res.json({ templates: PORTFOLIO_TEMPLATES });
  });

  router.post("/render", (req, res, next) => {
    try {
      const validation = validateResumeData(req.body?.resume);
      if (!validation.success) {
        throw new ApiError(400, "Portfolio data does not match the resume schema.");
      }
      if (!hasResumeContent(validation.data)) {
        throw new ApiError(
          422,
          "Add at least a name, headline, or one portfolio section before rendering.",
        );
      }

      const templateId = normalizeTemplateId(req.body?.templateId);
      const portfolioHtml = generatePortfolioHtml(validation.data, templateId);
      res.json({ templateId, portfolioHtml });
    } catch (error) {
      next(error);
    }
  });

  router.get("/portfolios", (req, res) => {
    const owner = getOwnerContext(req);
    const portfolios = db.listPortfolios(owner).map((item) => ({
      id: item.id,
      title: item.title,
      templateId: item.templateId,
      source: item.source,
      fileName: item.fileName,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      headline: item.resume.headline,
    }));
    res.json({ portfolios });
  });

  router.get("/portfolios/:id", (req, res, next) => {
    try {
      const portfolio = db.getPortfolioById(req.params.id, getOwnerContext(req));
      if (!portfolio) {
        throw new ApiError(404, "Saved portfolio not found.");
      }

      const portfolioHtml = generatePortfolioHtml(
        portfolio.resume,
        portfolio.templateId,
      );
      res.json({ ...portfolio, portfolioHtml });
    } catch (error) {
      next(error);
    }
  });

  router.post("/portfolios", (req, res, next) => {
    try {
      const validation = validateResumeData(req.body?.resume);
      if (!validation.success) {
        throw new ApiError(400, "Portfolio data does not match the resume schema.");
      }
      if (!hasResumeContent(validation.data)) {
        throw new ApiError(
          422,
          "Add at least a name, headline, or one portfolio section before saving.",
        );
      }

      const templateId = normalizeTemplateId(req.body?.templateId);
      const owner = getOwnerContext(req);
      const saved = db.createPortfolio({
        userId: owner.userId,
        workspaceId: owner.workspaceId,
        title:
          typeof req.body?.title === "string" && req.body.title.trim()
            ? req.body.title.trim()
            : validation.data.name || "Untitled Portfolio",
        templateId,
        resume: validation.data,
        source: typeof req.body?.source === "string" ? req.body.source : "manual",
        fileName: typeof req.body?.fileName === "string" ? req.body.fileName : "",
      });

      const portfolioHtml = generatePortfolioHtml(saved.resume, saved.templateId);
      res.status(201).json({ ...saved, portfolioHtml });
    } catch (error) {
      next(error);
    }
  });

  router.put("/portfolios/:id", (req, res, next) => {
    try {
      const validation = validateResumeData(req.body?.resume);
      if (!validation.success) {
        throw new ApiError(400, "Portfolio data does not match the resume schema.");
      }
      if (!hasResumeContent(validation.data)) {
        throw new ApiError(
          422,
          "Add at least a name, headline, or one portfolio section before saving.",
        );
      }

      const templateId = normalizeTemplateId(req.body?.templateId);
      const updated = db.updatePortfolio(req.params.id, getOwnerContext(req), {
        title:
          typeof req.body?.title === "string" && req.body.title.trim()
            ? req.body.title.trim()
            : validation.data.name || "Untitled Portfolio",
        templateId,
        resume: validation.data,
      });

      if (!updated) {
        throw new ApiError(404, "Saved portfolio not found.");
      }

      const portfolioHtml = generatePortfolioHtml(
        updated.resume,
        updated.templateId,
      );
      res.json({ ...updated, portfolioHtml });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/portfolios/:id", (req, res, next) => {
    try {
      const deleted = db.deletePortfolio(req.params.id, getOwnerContext(req));
      if (!deleted) {
        throw new ApiError(404, "Saved portfolio not found.");
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
}

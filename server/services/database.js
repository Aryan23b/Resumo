import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const DEFAULT_DB_PATH = fileURLToPath(
  new URL("../data/resumo.db", import.meta.url),
);

let sharedDb = null;

function mapPortfolioRow(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    userId: row.user_id,
    workspaceId: row.workspace_id,
    title: row.title,
    templateId: row.template_id,
    resume: JSON.parse(row.resume_json),
    source: row.source,
    fileName: row.file_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createDatabase(dbPath = DEFAULT_DB_PATH) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS portfolios (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      workspace_id TEXT,
      title TEXT NOT NULL,
      template_id TEXT NOT NULL,
      resume_json TEXT NOT NULL,
      source TEXT NOT NULL,
      file_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_portfolios_user_id ON portfolios(user_id);
    CREATE INDEX IF NOT EXISTS idx_portfolios_workspace_id ON portfolios(workspace_id);
  `);

  function buildOwnershipClause({ userId, workspaceId }) {
    if (userId && workspaceId) {
      return {
        clause: "(user_id = ? OR workspace_id = ?)",
        params: [userId, workspaceId],
      };
    }
    if (userId) {
      return { clause: "user_id = ?", params: [userId] };
    }
    if (workspaceId) {
      return { clause: "workspace_id = ? AND user_id IS NULL", params: [workspaceId] };
    }
    return null;
  }

  return {
    createUser({ name, email, passwordHash, salt }) {
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const normalizedEmail = email.trim().toLowerCase();
      db.prepare(
        `INSERT INTO users (id, name, email, password_hash, salt, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(id, name.trim(), normalizedEmail, passwordHash, salt, createdAt);

      return { id, name: name.trim(), email: normalizedEmail, createdAt };
    },

    findUserByEmail(email) {
      return (
        db
          .prepare(
            `SELECT id, name, email, password_hash AS passwordHash, salt, created_at AS createdAt
             FROM users WHERE email = ?`,
          )
          .get(email.trim().toLowerCase()) ?? null
      );
    },

    findUserById(id) {
      return (
        db
          .prepare(
            `SELECT id, name, email, created_at AS createdAt
             FROM users WHERE id = ?`,
          )
          .get(id) ?? null
      );
    },

    claimWorkspacePortfolios(workspaceId, userId) {
      if (!workspaceId || !userId) {
        return 0;
      }
      const result = db
        .prepare(
          `UPDATE portfolios
           SET user_id = ?
           WHERE workspace_id = ? AND user_id IS NULL`,
        )
        .run(userId, workspaceId);
      return Number(result.changes ?? 0);
    },

    createPortfolio({
      userId = null,
      workspaceId = null,
      title,
      templateId,
      resume,
      source = "heuristic",
      fileName = "",
    }) {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO portfolios (
          id, user_id, workspace_id, title, template_id, resume_json, source, file_name, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        userId,
        workspaceId,
        title || resume.name || "Untitled Portfolio",
        templateId,
        JSON.stringify(resume),
        source,
        fileName,
        now,
        now,
      );

      return mapPortfolioRow(
        db.prepare("SELECT * FROM portfolios WHERE id = ?").get(id),
      );
    },

    listPortfolios(owner) {
      const ownership = buildOwnershipClause(owner);
      if (!ownership) {
        return [];
      }

      const rows = db
        .prepare(
          `SELECT * FROM portfolios
           WHERE ${ownership.clause}
           ORDER BY updated_at DESC`,
        )
        .all(...ownership.params);

      return rows.map(mapPortfolioRow);
    },

    getPortfolioById(id, owner) {
      const ownership = buildOwnershipClause(owner);
      if (!ownership) {
        return null;
      }

      const row = db
        .prepare(
          `SELECT * FROM portfolios
           WHERE id = ? AND ${ownership.clause}`,
        )
        .get(id, ...ownership.params);

      return mapPortfolioRow(row);
    },

    updatePortfolio(id, owner, { title, templateId, resume }) {
      const existing = this.getPortfolioById(id, owner);
      if (!existing) {
        return null;
      }

      const nextTitle = title ?? (resume?.name || existing.title);
      const nextTemplateId = templateId ?? existing.templateId;
      const nextResume = resume ?? existing.resume;
      const now = new Date().toISOString();

      db.prepare(
        `UPDATE portfolios
         SET title = ?, template_id = ?, resume_json = ?, updated_at = ?
         WHERE id = ?`,
      ).run(
        nextTitle,
        nextTemplateId,
        JSON.stringify(nextResume),
        now,
        id,
      );

      return mapPortfolioRow(
        db.prepare("SELECT * FROM portfolios WHERE id = ?").get(id),
      );
    },

    deletePortfolio(id, owner) {
      const ownership = buildOwnershipClause(owner);
      if (!ownership) {
        return false;
      }

      const result = db
        .prepare(
          `DELETE FROM portfolios WHERE id = ? AND ${ownership.clause}`,
        )
        .run(id, ...ownership.params);
      return Number(result.changes ?? 0) > 0;
    },

    close() {
      db.close();
    },
  };
}

export function getDatabase() {
  if (!sharedDb) {
    sharedDb = createDatabase();
  }
  return sharedDb;
}

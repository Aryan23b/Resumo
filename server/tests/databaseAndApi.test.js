import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { createApp } from "../index.js";
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from "../services/authService.js";
import { createDatabase } from "../services/database.js";

const sampleResume = {
  name: "Casey Lane",
  headline: "Data Analyst",
  about: "",
  email: "casey@example.test",
  phone: "",
  location: "Austin, TX",
  links: { linkedin: "", github: "", website: "", other: [] },
  education: [],
  experience: [],
  skills: { technical: ["SQL", "Python"], other: [] },
  projects: [],
  certifications: [],
  achievements: [],
};

test("hashes passwords and verifies signed session tokens", () => {
  const { salt, hash } = hashPassword("secret123");
  assert.equal(verifyPassword("secret123", salt, hash), true);
  assert.equal(verifyPassword("wrong", salt, hash), false);

  const token = createSessionToken("user-42", "test-secret");
  assert.equal(verifySessionToken(token, "test-secret"), "user-42");
  assert.equal(verifySessionToken(token, "other-secret"), null);
});

test("persists workspace portfolios and claims them on user sign-in", () => {
  const db = createDatabase(":memory:");
  try {
    const guestPortfolio = db.createPortfolio({
      workspaceId: "ws-guest-1234",
      title: "Casey Lane",
      templateId: "modern",
      resume: sampleResume,
      source: "heuristic",
      fileName: "casey.pdf",
    });

    assert.equal(db.listPortfolios({ workspaceId: "ws-guest-1234" }).length, 1);

    const { salt, hash } = hashPassword("password123");
    const user = db.createUser({
      name: "Casey",
      email: "casey@example.test",
      passwordHash: hash,
      salt,
    });
    const claimed = db.claimWorkspacePortfolios("ws-guest-1234", user.id);
    assert.equal(claimed, 1);

    const userPortfolios = db.listPortfolios({ userId: user.id });
    assert.equal(userPortfolios.length, 1);
    assert.equal(userPortfolios[0].id, guestPortfolio.id);

    const updated = db.updatePortfolio(
      guestPortfolio.id,
      { userId: user.id },
      {
        title: "Casey Updated",
        templateId: "minimal",
        resume: { ...sampleResume, headline: "Senior Data Analyst" },
      },
    );
    assert.equal(updated.templateId, "minimal");
    assert.equal(updated.resume.headline, "Senior Data Analyst");

    assert.equal(db.deletePortfolio(guestPortfolio.id, { userId: user.id }), true);
    assert.equal(db.listPortfolios({ userId: user.id }).length, 0);
  } finally {
    db.close();
  }
});

test("supports full upload, auth, template rendering, and persistence API flow", async () => {
  const prevGeminiKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "";
  const db = createDatabase(":memory:");
  const app = createApp(db);
  const server = app.listen(0);

  try {
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;
    const workspaceId = "ws-integration-test-01";

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const homeRes = await fetch(`${baseUrl}/`);
    assert.equal(homeRes.status, 200);
    assert.match(await homeRes.text(), /<div id="root"><\/div>/);

    const pdfBytes = fs.readFileSync(
      new URL("../../samples/two-column-resume.pdf", import.meta.url),
    );
    const form = new FormData();
    form.append(
      "resume",
      new Blob([pdfBytes], { type: "application/pdf" }),
      "two-column-resume.pdf",
    );
    form.append("templateId", "modern");

    const uploadRes = await fetch(`${baseUrl}/api/upload`, {
      method: "POST",
      headers: { "X-Workspace-Id": workspaceId },
      body: form,
    });
    assert.equal(uploadRes.status, 200);
    const uploaded = await uploadRes.json();
    assert.equal(uploaded.layout, "two-column");
    assert.equal(uploaded.resume.name, "Casey Lane");
    assert.equal(uploaded.resume.location, "Austin, TX");
    assert.match(uploaded.portfolioHtml, /class="theme-modern"/);
    assert.ok(uploaded.id);

    const regRes = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Workspace-Id": workspaceId,
      },
      body: JSON.stringify({
        name: "Casey Lane",
        email: "casey.lane@example.test",
        password: "password123",
      }),
    });
    assert.equal(regRes.status, 201);
    const cookie = regRes.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);

    const listRes = await fetch(`${baseUrl}/api/portfolios`, {
      headers: { Cookie: cookie },
    });
    const listData = await listRes.json();
    assert.equal(listData.portfolios.length, 1);
    assert.equal(listData.portfolios[0].id, uploaded.id);

    const updateRes = await fetch(`${baseUrl}/api/portfolios/${uploaded.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify({
        templateId: "minimal",
        resume: { ...uploaded.resume, headline: "Lead Data Analyst" },
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.templateId, "minimal");
    assert.match(updated.portfolioHtml, /class="theme-minimal"/);
    assert.match(updated.portfolioHtml, /Lead Data Analyst/);
  } finally {
    process.env.GEMINI_API_KEY = prevGeminiKey;
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
});

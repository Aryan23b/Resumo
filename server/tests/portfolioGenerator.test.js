import assert from "node:assert/strict";
import test from "node:test";
import {
  escapeHtml,
  generatePortfolioHtml,
  PORTFOLIO_TEMPLATES,
} from "../services/portfolioGenerator.js";

function createEmptyResume() {
  return {
    name: "",
    headline: "",
    about: "",
    email: "",
    phone: "",
    location: "",
    links: { linkedin: "", github: "", website: "", other: [] },
    education: [],
    experience: [],
    skills: { technical: [], other: [] },
    projects: [],
    certifications: [],
    achievements: [],
  };
}

test("escapes HTML characters in resume text", () => {
  assert.equal(
    escapeHtml(`<script>alert("resume") & 'data'</script>`),
    "&lt;script&gt;alert(&quot;resume&quot;) &amp; &#39;data&#39;&lt;/script&gt;",
  );
});

test("does not render sections without data", () => {
  const html = generatePortfolioHtml(createEmptyResume());

  assert.doesNotMatch(html, /<section\b/);
  assert.doesNotMatch(html, /<header\b/);
  assert.doesNotMatch(html, /<h2\b/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 0);
});

test("renders populated sections in order with one named h1", () => {
  const resume = createEmptyResume();
  resume.name = "Taylor Example";
  resume.headline = "Data Analyst";
  resume.about = "Analyst focused on clear reporting.";
  resume.experience = [
    {
      company: "Example Labs",
      role: "Analyst",
      duration: "2022 - 2024",
      points: [],
    },
  ];
  resume.education = [
    {
      institution: "Example University",
      degree: "BSc",
      years: "2018 - 2022",
      grade: "",
    },
  ];
  resume.skills.technical = ["SQL"];
  resume.projects = [
    {
      title: "Data Dashboard",
      description: "A reporting dashboard.",
      tech: ["SQL"],
      link: "",
    },
  ];
  resume.certifications = ["Data Foundations"];
  resume.achievements = ["Dean's List"];
  resume.email = "taylor@example.test";

  const html = generatePortfolioHtml(resume);
  const sectionIds = [
    "top",
    "about",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
    "contact",
  ];
  const positions = sectionIds.map((id) => html.indexOf(`id="${id}"`));

  assert.match(html, /<title>Taylor Example<\/title>/);
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.ok(positions.every((position) => position !== -1));
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
  );
});

test("escapes resume content and omits unsafe link protocols", () => {
  const resume = createEmptyResume();
  resume.name = `<img src=x onerror=alert(1)>`;
  resume.about = `<script>alert("xss")</script>`;
  resume.links.website = "javascript:alert(1)";
  resume.projects = [
    {
      title: `<svg onload=alert(1)>`,
      description: "A safely rendered project.",
      tech: ["HTML"],
      link: "data:text/html,unsafe",
    },
  ];

  const html = generatePortfolioHtml(resume);

  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /&lt;script&gt;alert\(&quot;xss&quot;\)&lt;\/script&gt;/);
  assert.match(html, /&lt;svg onload=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /href="(?:javascript|data):/i);
  assert.doesNotMatch(html, /<img src=x onerror=/i);
});

test("supports rendering all configured portfolio templates", () => {
  const resume = createEmptyResume();
  resume.name = "Alex Sharma";
  resume.headline = "Full Stack Developer";

  assert.equal(PORTFOLIO_TEMPLATES.length, 3);
  for (const template of PORTFOLIO_TEMPLATES) {
    const html = generatePortfolioHtml(resume, template.id);
    assert.match(html, new RegExp(`class="theme-${template.id}"`));
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { parseResumeHeuristically } from "../services/heuristicParser.js";
import { validateResumeData } from "../services/validator.js";

const singleColumnResume = `
Jordan Example
Software Engineer
jordan@example.test | +1 (415) 555-0182
linkedin.com/in/jordan-example | github.com/jordan-example
Location: Portland, OR

SUMMARY
Software engineer focused on accessible web applications.

EXPERIENCE
Northwind Labs
Software Engineer | Jan 2022 - Present
- Built a support dashboard used by the operations team.
- Improved page load times by 20 percent.

EDUCATION
Example State University
Bachelor of Science in Computer Science
2018 - 2022
GPA: 3.8

SKILLS
Languages: JavaScript, TypeScript, SQL
Soft Skills: Communication, Mentoring

PROJECTS
Campus Map
An accessible map for student services.
Tech: React, Node.js
Link: https://example.test/campus-map

CERTIFICATIONS
AWS Cloud Practitioner

ACHIEVEMENTS
Dean's List
`;

const compactResume = `
Maya Chen
maya.chen@example.test

PROFILE
Designer creating clear mobile experiences.

EDUCATION
River College
Associate Degree, Design
2020 - 2022

SKILLS: Figma; User Research; Prototyping

PROJECTS
Transit Companion
Prototype for planning accessible bus journeys.
`;

test("parses contact details and sections from a single-column resume", () => {
  const result = parseResumeHeuristically(singleColumnResume);

  assert.equal(result.name, "Jordan Example");
  assert.equal(result.headline, "Software Engineer");
  assert.equal(result.email, "jordan@example.test");
  assert.equal(result.phone, "+1 (415) 555-0182");
  assert.equal(result.location, "Portland, OR");
  assert.equal(result.links.linkedin, "https://linkedin.com/in/jordan-example");
  assert.equal(result.links.github, "https://github.com/jordan-example");
  assert.equal(result.education[0].institution, "Example State University");
  assert.equal(result.experience[0].company, "Northwind Labs");
  assert.equal(result.experience[0].role, "Software Engineer");
  assert.deepEqual(result.experience[0].points, [
    "Built a support dashboard used by the operations team.",
    "Improved page load times by 20 percent.",
  ]);
  assert.deepEqual(result.skills.technical, [
    "JavaScript",
    "TypeScript",
    "SQL",
  ]);
  assert.deepEqual(result.skills.other, ["Communication", "Mentoring"]);
  assert.equal(result.projects[0].title, "Campus Map");
  assert.deepEqual(result.certifications, ["AWS Cloud Practitioner"]);
  assert.deepEqual(result.achievements, ["Dean's List"]);
  assert.equal(validateResumeData(result).success, true);
});

test("keeps missing fields empty when parsing a compact resume", () => {
  const result = parseResumeHeuristically(compactResume);

  assert.equal(result.name, "Maya Chen");
  assert.equal(result.headline, "");
  assert.equal(result.about, "Designer creating clear mobile experiences.");
  assert.equal(result.phone, "");
  assert.deepEqual(result.experience, []);
  assert.deepEqual(result.skills.technical, [
    "Figma",
    "User Research",
    "Prototyping",
  ]);
  assert.deepEqual(result.skills.other, []);
  assert.equal(result.projects[0].link, "");
  assert.equal(validateResumeData(result).success, true);
});

test("extracts city-state location and separates entries without blank lines", () => {
  const denseResume = `
Casey Lane
Data Analyst
casey.lane@example.test | Austin, TX

EXPERIENCE
Bright Metrics
Data Analyst | 2022 - 2025
- Prepared weekly service reports.
Harbor Data
Junior Analyst | 2020 - 2022
- Built automated SQL quality checks.

EDUCATION
Lakeview University
Bachelor of Science in Statistics
2018 - 2022
`;
  const result = parseResumeHeuristically(denseResume);

  assert.equal(result.location, "Austin, TX");
  assert.equal(result.experience.length, 2);
  assert.equal(result.experience[0].company, "Bright Metrics");
  assert.equal(result.experience[1].company, "Harbor Data");
  assert.equal(result.education.length, 1);
  assert.equal(validateResumeData(result).success, true);
});

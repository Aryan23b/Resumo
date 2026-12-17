import assert from "node:assert/strict";
import test from "node:test";
import {
  hasResumeContent,
  MAX_PDF_SIZE,
  validatePdfUpload,
  validateResumeData,
} from "../services/validator.js";

const emptyResume = {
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

function assertUploadError(file, statusCode, message) {
  assert.throws(
    () => validatePdfUpload(file),
    (error) => {
      assert.equal(error.statusCode, statusCode);
      assert.equal(error.message, message);
      return true;
    },
  );
}

test("rejects data that does not match the resume schema", () => {
  const result = validateResumeData({ ...emptyResume, name: 42 });

  assert.equal(result.success, false);
});

test("rejects missing and empty PDF uploads with clear errors", () => {
  assertUploadError(undefined, 400, "Choose a resume file to upload.");
  assertUploadError(
    { mimetype: "application/pdf", size: 0, buffer: Buffer.alloc(0) },
    422,
    "The PDF is empty.",
  );
});

test("rejects wrong MIME types and invalid PDF signatures", () => {
  assertUploadError(
    { mimetype: "text/plain", size: 4, buffer: Buffer.from("%PDF") },
    415,
    "Please upload a PDF file.",
  );
  assertUploadError(
    { mimetype: "application/pdf", size: 4, buffer: Buffer.from("nope") },
    415,
    "This file does not appear to be a valid PDF.",
  );
});

test("rejects uploads larger than the configured limit", () => {
  assertUploadError(
    {
      mimetype: "application/pdf",
      size: MAX_PDF_SIZE + 1,
      buffer: Buffer.from("%PDF"),
    },
    413,
    "The file must be 5 MB or smaller.",
  );
});

test("requires a name, headline, or populated resume section", () => {
  const contactOnlyResume = {
    ...emptyResume,
    email: "riley@example.test",
  };
  const skillsOnlyResume = {
    ...emptyResume,
    skills: { technical: ["JavaScript"], other: [] },
  };

  assert.equal(hasResumeContent(contactOnlyResume), false);
  assert.equal(hasResumeContent(skillsOnlyResume), true);
});

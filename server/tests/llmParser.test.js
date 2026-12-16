import assert from "node:assert/strict";
import test from "node:test";
import {
  createGeminiProvider,
  parseResumeWithLlm,
} from "../services/llmParser.js";

const resumeText = `
Riley Example
Software Developer
riley@example.test
`;

const validResume = {
  name: "Riley Example",
  headline: "Software Developer",
  about: "",
  email: "riley@example.test",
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

test("uses basic parsing when no Gemini provider is configured", async () => {
  const result = await parseResumeWithLlm(resumeText, null);

  assert.equal(result.source, "heuristic");
  assert.match(result.message, /basic parsing was used/i);
  assert.equal(result.resume.name, "Riley Example");
});

test("retries an invalid response once before accepting valid data", async () => {
  let attempts = 0;
  const provider = {
    async parseResume() {
      attempts += 1;
      if (attempts === 1) {
        throw new SyntaxError("Invalid JSON");
      }
      return validResume;
    },
  };

  const result = await parseResumeWithLlm(resumeText, provider);

  assert.equal(attempts, 2);
  assert.equal(result.source, "gemini");
  assert.deepEqual(result.resume, validResume);
});

test("falls back after two provider failures", async () => {
  let attempts = 0;
  const provider = {
    async parseResume() {
      attempts += 1;
      throw new Error("Provider unavailable");
    },
  };

  const result = await parseResumeWithLlm(resumeText, provider);

  assert.equal(attempts, 2);
  assert.equal(result.source, "heuristic");
  assert.match(result.message, /basic parsing was used/i);
});

test("sends a structured-output request to the Gemini Interactions API", async () => {
  let requestUrl = "";
  let requestOptions;
  const provider = createGeminiProvider({
    apiKey: "test-key",
    fetchImplementation: async (url, options) => {
      requestUrl = url;
      requestOptions = options;
      return new Response(
        JSON.stringify({
          steps: [
            {
              type: "model_output",
              content: [{ type: "text", text: JSON.stringify(validResume) }],
            },
          ],
        }),
        { status: 200 },
      );
    },
  });

  const result = await provider.parseResume(resumeText);
  const requestBody = JSON.parse(requestOptions.body);

  assert.equal(
    requestUrl,
    "https://generativelanguage.googleapis.com/v1beta/interactions",
  );
  assert.equal(requestOptions.headers["x-goog-api-key"], "test-key");
  assert.equal(requestBody.model, "gemini-3.8-flash");
  assert.equal(requestBody.response_format.mime_type, "application/json");
  assert.equal(result.name, "Riley Example");
});

import { z } from "zod";
import { ApiError } from "../utils/apiError.js";

export const MAX_PDF_SIZE = 5 * 1024 * 1024;

export const resumeSchema = z
  .object({
    name: z.string(),
    headline: z.string(),
    about: z.string(),
    email: z.string(),
    phone: z.string(),
    location: z.string(),
    links: z
      .object({
        linkedin: z.string(),
        github: z.string(),
        website: z.string(),
        other: z.array(z.string()),
      })
      .strict(),
    education: z.array(
      z
        .object({
          institution: z.string(),
          degree: z.string(),
          years: z.string(),
          grade: z.string(),
        })
        .strict(),
    ),
    experience: z.array(
      z
        .object({
          company: z.string(),
          role: z.string(),
          duration: z.string(),
          points: z.array(z.string()),
        })
        .strict(),
    ),
    skills: z
      .object({
        technical: z.array(z.string()),
        other: z.array(z.string()),
      })
      .strict(),
    projects: z.array(
      z
        .object({
          title: z.string(),
          description: z.string(),
          tech: z.array(z.string()),
          link: z.string(),
        })
        .strict(),
    ),
    certifications: z.array(z.string()),
    achievements: z.array(z.string()),
  })
  .strict();

export function validateResumeData(data) {
  return resumeSchema.safeParse(data);
}

export function validatePdfUpload(file) {
  if (!file) {
    throw new ApiError(400, "Choose a resume file to upload.");
  }

  if (file.mimetype !== "application/pdf") {
    throw new ApiError(415, "Please upload a PDF file.");
  }

  if (file.size === 0) {
    throw new ApiError(422, "The PDF is empty.");
  }

  if (file.size > MAX_PDF_SIZE) {
    throw new ApiError(413, "The file must be 5 MB or smaller.");
  }

  if (file.buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
    throw new ApiError(415, "This file does not appear to be a valid PDF.");
  }
}

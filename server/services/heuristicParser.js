const SECTION_NAMES = new Map([
  ["about", "about"],
  ["about me", "about"],
  ["summary", "about"],
  ["professional summary", "about"],
  ["profile", "about"],
  ["objective", "about"],
  ["experience", "experience"],
  ["work experience", "experience"],
  ["work experience and internships", "experience"],
  ["internships", "experience"],
  ["professional experience", "experience"],
  ["employment", "experience"],
  ["employment history", "experience"],
  ["career history", "experience"],
  ["education", "education"],
  ["academic background", "education"],
  ["academic history", "education"],
  ["academic qualifications", "education"],
  ["skills", "skills"],
  ["technical skills", "skills"],
  ["technical and professional skills", "skills"],
  ["skills and tools", "skills"],
  ["technologies", "skills"],
  ["core skills", "skills"],
  ["key skills", "skills"],
  ["projects", "projects"],
  ["selected projects", "projects"],
  ["personal projects", "projects"],
  ["academic projects", "projects"],
  ["key projects", "projects"],
  ["projects and publications", "projects"],
  ["certifications", "certifications"],
  ["certificates", "certifications"],
  ["licenses and certifications", "certifications"],
  ["certifications and licenses", "certifications"],
  ["achievements", "achievements"],
  ["awards", "achievements"],
  ["honors", "achievements"],
  ["honors and awards", "achievements"],
  ["awards and honors", "achievements"],
  ["awards and achievements", "achievements"],
  ["accomplishments", "achievements"],
  ["certifications and achievements", "combined"],
  ["awards and certifications", "combined"],
]);

const ROLE_WORDS =
  /\b(engineer|developer|designer|student|analyst|manager|scientist|architect|consultant|specialist|intern|researcher|founder|director|lead)\b/i;
const DEGREE_WORDS =
  /\b(bachelor|master|associate|doctorate|ph\.?d|b\.?s\.?|b\.?a\.?|m\.?s\.?|m\.?a\.?|b\.?tech|m\.?tech|diploma|degree)\b/i;
const DATE_RANGE =
  /\b(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:19|20)\d{2}\s*(?:[-–—]|\bto\b)\s*(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+)?(?:(?:19|20)\d{2}|present|current)\b/i;
const YEAR = /\b(?:19|20)\d{2}\b/;

function normalizeHeading(line) {
  return line
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSectionHeading(line) {
  const colonIndex = line.indexOf(":");
  const headingText = colonIndex === -1 ? line : line.slice(0, colonIndex);
  const sectionName = SECTION_NAMES.get(normalizeHeading(headingText));

  if (!sectionName) {
    return null;
  }

  return {
    sectionName,
    inlineContent: colonIndex === -1 ? "" : line.slice(colonIndex + 1).trim(),
  };
}

function splitIntoSections(text) {
  const sections = new Map();
  const header = [];
  let currentSection = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\u00a0/g, " ").trim();
    const heading = getSectionHeading(line);

    if (heading) {
      currentSection = heading.sectionName;
      if (!sections.has(currentSection)) {
        sections.set(currentSection, []);
      }
      if (heading.inlineContent) {
        sections.get(currentSection).push(heading.inlineContent);
      }
      continue;
    }

    if (currentSection) {
      sections.get(currentSection).push(line);
    } else {
      header.push(line);
    }
  }

  return { header, sections };
}

function cleanListItem(line) {
  return line.replace(/^\s*(?:[-*•▪◦]+|\d+[.)])\s*/, "").trim();
}

function getContentLines(lines) {
  return lines.map(cleanListItem).filter(Boolean);
}

function splitBlocks(lines) {
  const blocks = [];
  let currentBlock = [];

  for (const line of lines) {
    if (!line.trim()) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
        currentBlock = [];
      }
      continue;
    }
    currentBlock.push(line);
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  return blocks;
}

function uniqueItems(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function findEmail(text) {
  return text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i)?.[0] ?? "";
}

function findPhone(text, headerLines) {
  const labeledPhone = text.match(
    /\b(?:phone|mobile|telephone|tel)\b\s*[:|]?\s*(\+?[\d][\d\s().-]{5,}\d)/i,
  )?.[1];
  if (labeledPhone && hasReasonablePhoneLength(labeledPhone)) {
    return labeledPhone.trim();
  }

  for (const line of [...headerLines, ...text.split(/\r?\n/)]) {
    if (DATE_RANGE.test(line)) {
      continue;
    }

    const candidates = line.match(/(?:\+?\d[\d\s().-]{5,}\d)/g) ?? [];
    const phone = candidates.find(hasReasonablePhoneLength);
    if (phone) {
      return phone.trim();
    }
  }

  return "";
}

function hasReasonablePhoneLength(value) {
  const digitCount = value.replace(/\D/g, "").length;
  return digitCount >= 7 && digitCount <= 15;
}

function normalizeUrl(value) {
  const url = value.replace(/[),.;]+$/, "");
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function findProfileUrl(text, domain) {
  const pattern = new RegExp(
    `(?:https?:\\/\\/)?(?:www\\.)?${domain}\\.com\\/[^\\s,;|<>]+`,
    "i",
  );
  const value = text.match(pattern)?.[0];
  return value ? normalizeUrl(value) : "";
}

function findLinks(text) {
  const linkedin = findProfileUrl(text, "linkedin");
  const github = findProfileUrl(text, "github");
  const urls = uniqueItems(
    (text.match(/(?:https?:\/\/|www\.)[^\s,;<>]+/gi) ?? []).map(normalizeUrl),
  ).filter((url) => !/linkedin\.com/i.test(url) && !/github\.com/i.test(url));
  const website = urls.shift() ?? "";

  return { linkedin, github, website, other: urls };
}

function findLocation(text, headerLines = []) {
  for (const line of text.split(/\r?\n/)) {
    const value = line.match(/^\s*(?:location|address)\s*[:|]\s*(.+)$/i)?.[1];
    if (value) {
      return value.trim();
    }
  }

  for (const line of headerLines) {
    for (const part of line.split(/\s*[|·•]\s*/)) {
      const candidate = part.trim();
      if (
        !candidate ||
        candidate.includes("@") ||
        /(?:https?:\/\/|www\.|\.(?:com|dev|io|org|net)\b)/i.test(candidate) ||
        /\d{3,}/.test(candidate) ||
        ROLE_WORDS.test(candidate) ||
        DEGREE_WORDS.test(candidate)
      ) {
        continue;
      }
      if (
        /^[A-Z][\p{L}.'-]+(?:\s+[A-Z][\p{L}.'-]+)*,\s*[A-Z][\p{L}.'-]+(?:\s+[A-Z][\p{L}.'-]+)*$/u.test(
          candidate,
        )
      ) {
        return candidate;
      }
    }
  }

  return "";
}

function isNameCandidate(value) {
  const trimmed = value.trim();
  if (/^(?:resume|curriculum vitae|cv)$/i.test(trimmed)) {
    return false;
  }

  const words = trimmed.split(/\s+/);
  if (words.length < 2 || words.length > 5 || ROLE_WORDS.test(trimmed)) {
    return false;
  }

  return words.every((word) => /^[\p{L}][\p{L}'’.-]*$/u.test(word));
}

function findName(headerLines) {
  for (let index = 0; index < Math.min(headerLines.length, 8); index += 1) {
    const parts = headerLines[index].split(/\s+(?:[|·•]|—)\s+/);
    const name = parts.find((part) => isNameCandidate(part));
    if (name) {
      return {
        name,
        index,
        inlineHeadline: parts.slice(parts.indexOf(name) + 1),
      };
    }
  }

  return { name: "", index: -1, inlineHeadline: [] };
}

function findHeadline(headerLines, nameDetails) {
  const candidates = [
    ...nameDetails.inlineHeadline,
    ...headerLines.slice(nameDetails.index + 1),
  ];

  return (
    candidates
      .map((line) => line.trim())
      .find((line) => ROLE_WORDS.test(line) && !line.includes("@")) ?? ""
  );
}

function findAbout(lines) {
  return getContentLines(lines ?? []).join(" ");
}

function splitSkillLine(line) {
  const cleanLine = cleanListItem(line);
  const colonIndex = cleanLine.indexOf(":");
  let category = "";
  let values = cleanLine;

  if (colonIndex !== -1) {
    category = cleanLine.slice(0, colonIndex).trim().toLowerCase();
    values = cleanLine.slice(colonIndex + 1);
  }

  return {
    category,
    values: values
      .split(/[,;|]/)
      .map((value) => value.trim())
      .filter(Boolean),
  };
}

function parseSkills(lines) {
  const technical = [];
  const other = [];

  for (const line of getContentLines(lines ?? [])) {
    const { category, values } = splitSkillLine(line);
    const destination = /\b(soft|other|interpersonal|communication)\b/.test(
      category,
    )
      ? other
      : technical;
    destination.push(...values);
  }

  return {
    technical: uniqueItems(technical),
    other: uniqueItems(other),
  };
}

function findDateRange(lines) {
  for (const line of lines) {
    const match = line.match(DATE_RANGE);
    if (match) {
      return { value: match[0], line };
    }
  }
  return null;
}

function splitSubBlocks(lines, shouldStartNewBlock) {
  const result = [];
  for (const block of splitBlocks(lines ?? [])) {
    let current = [];
    for (let i = 0; i < block.length; i += 1) {
      const line = block[i];
      if (current.length > 0 && shouldStartNewBlock(current, line, block, i)) {
        result.push(current);
        current = [];
      }
      current.push(line);
    }
    if (current.length > 0) {
      result.push(current);
    }
  }
  return result;
}

function parseEducation(lines) {
  const blocks = splitSubBlocks(lines, (current, line) => {
    const hasYearOrDegree = current.some(
      (item) => YEAR.test(item) || DEGREE_WORDS.test(item),
    );
    const looksLikeNewInstitution =
      !isBulletLine(line) &&
      /\b(university|college|institute|school)\b/i.test(line);
    return hasYearOrDegree && looksLikeNewInstitution;
  });

  return blocks.map((block) => {
    const entries = getContentLines(block);
    const dateLine = findDateRange(entries);
    const yearLine =
      dateLine?.line ?? entries.find((line) => YEAR.test(line)) ?? "";
    const years = dateLine?.value ?? yearLine.match(YEAR)?.[0] ?? "";
    const gradeLine =
      entries.find((line) =>
        /\b(gpa|cgpa|grade|percentage|honors|honours)\b/i.test(line),
      ) ?? "";
    const degreeLine = entries.find((line) => DEGREE_WORDS.test(line)) ?? "";
    const institutionLine =
      entries.find((line) =>
        /\b(university|college|institute|school)\b/i.test(line),
      ) ??
      entries.find(
        (line) =>
          line !== degreeLine &&
          line !== yearLine &&
          line !== gradeLine &&
          !DEGREE_WORDS.test(line) &&
          !YEAR.test(line),
      ) ??
      "";

    return {
      institution: institutionLine,
      degree:
        degreeLine ||
        entries.find(
          (line) =>
            line !== institutionLine && line !== yearLine && line !== gradeLine,
        ) ||
        "",
      years,
      grade: gradeLine,
    };
  });
}

function removeDateRange(line) {
  return line
    .replace(DATE_RANGE, "")
    .replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, "")
    .trim();
}

function isBulletLine(line) {
  return /^\s*(?:[-*•▪◦]+|\d+[.)])\s*/.test(line);
}

function parseExperience(lines) {
  const blocks = splitSubBlocks(lines, (current, line, block, index) => {
    if (isBulletLine(line)) {
      return false;
    }
    const hadBulletsOrDate = current.some(
      (item) => isBulletLine(item) || DATE_RANGE.test(item),
    );
    if (!hadBulletsOrDate) {
      return false;
    }
    const nextLine = block[index + 1] ?? "";
    return (
      DATE_RANGE.test(line) ||
      /\bat\b/i.test(line) ||
      line.includes("|") ||
      (!isBulletLine(nextLine) && DATE_RANGE.test(nextLine))
    );
  });

  return blocks.map((block) => {
    const sourceLines = block.filter((line) => line.trim());
    const entries = sourceLines.map(cleanListItem);
    const usedLines = new Set();
    const firstLineParts = (entries[0] ?? "").split(/\s+[|]\s+/);
    let company = firstLineParts[0] ?? "";
    let role = firstLineParts[1] ? removeDateRange(firstLineParts[1]) : "";
    let roleIndex = firstLineParts[1] ? 0 : -1;

    if (firstLineParts.length === 1 && /\bat\b/i.test(company)) {
      const match = company.match(/^(.+?)\s+at\s+(.+)$/i);
      if (match) {
        role = match[1].trim();
        company = match[2].trim();
      }
    }

    const durationDetails = findDateRange(entries);
    const duration = durationDetails?.value ?? "";

    if (entries.length > 0) {
      usedLines.add(0);
    }

    if (!role) {
      roleIndex = sourceLines.findIndex(
        (line, index) =>
          index > 0 &&
          !isBulletLine(line) &&
          removeDateRange(entries[index]) !== "",
      );
      if (roleIndex !== -1) {
        role = removeDateRange(entries[roleIndex]);
        usedLines.add(roleIndex);
      }
    } else {
      usedLines.add(roleIndex);
    }

    if (durationDetails) {
      usedLines.add(entries.indexOf(durationDetails.line));
    }

    const points = entries.filter((line, index) => {
      return !usedLines.has(index) && !DATE_RANGE.test(line);
    });

    return { company, role, duration, points };
  });
}

function parseProjects(lines) {
  const blocks = splitSubBlocks(lines, (current, line) => {
    if (isBulletLine(line)) {
      return false;
    }
    const isMetaLine =
      /^(?:tech(?:nologies)?|stack|link|url|description)\s*:/i.test(line) ||
      /(?:https?:\/\/|www\.)/i.test(line);
    if (isMetaLine) {
      return false;
    }
    const currentHasDetails = current.some((item) =>
      /^(?:tech(?:nologies)?|stack|link|url)\s*:/i.test(item),
    );
    const looksLikeTitle =
      line.split(/\s+/).length <= 7 && !/[.!?]$/.test(line.trim());
    return currentHasDetails && looksLikeTitle;
  });

  return blocks.map((block) => {
    const entries = getContentLines(block);
    const title = entries[0] ?? "";
    const tech = [];
    const descriptionLines = [];
    let link = "";

    for (const line of entries.slice(1)) {
      const techDetails = line.match(
        /^(?:tech(?:nologies)?|stack)\s*:\s*(.+)$/i,
      );
      const linkDetails = line.match(/^(?:link|url)\s*:\s*(.+)$/i);

      if (techDetails) {
        tech.push(...splitSkillLine(techDetails[1]).values);
      } else if (linkDetails) {
        link = normalizeUrl(linkDetails[1]);
      } else if (/(?:https?:\/\/|www\.)/i.test(line)) {
        link = normalizeUrl(line);
      } else {
        descriptionLines.push(line.replace(/^description\s*:\s*/i, ""));
      }
    }

    return {
      title,
      description: descriptionLines.join(" "),
      tech: uniqueItems(tech),
      link,
    };
  });
}

function parseSimpleList(lines) {
  return uniqueItems(getContentLines(lines ?? []));
}

function parseCombinedCertificatesAndAchievements(lines) {
  const certifications = [];
  const achievements = [];

  for (const item of parseSimpleList(lines)) {
    if (/\b(award|honou?r|achievement|winner|scholarship)\b/i.test(item)) {
      achievements.push(item);
    } else {
      certifications.push(item);
    }
  }

  return { certifications, achievements };
}

export function parseResumeHeuristically(text) {
  const { header, sections } = splitIntoSections(text);
  const nameDetails = findName(header);
  const combined = parseCombinedCertificatesAndAchievements(
    sections.get("combined"),
  );
  const certificationItems = [
    ...parseSimpleList(sections.get("certifications")),
    ...combined.certifications,
  ];
  const achievementItems = [
    ...parseSimpleList(sections.get("achievements")),
    ...combined.achievements,
  ];

  return {
    name: nameDetails.name,
    headline: findHeadline(header, nameDetails),
    about: findAbout(sections.get("about")),
    email: findEmail(text),
    phone: findPhone(text, header),
    location: findLocation(text, header),
    links: findLinks(text),
    education: parseEducation(sections.get("education")),
    experience: parseExperience(sections.get("experience")),
    skills: parseSkills(sections.get("skills")),
    projects: parseProjects(sections.get("projects")),
    certifications: uniqueItems(certificationItems),
    achievements: uniqueItems(achievementItems),
  };
}

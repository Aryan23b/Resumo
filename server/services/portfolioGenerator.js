import { portfolioTemplate } from "../templates/portfolioTemplate.js";
import { validateResumeData } from "./validator.js";

export const DEFAULT_TEMPLATE_ID = "editorial";

export const PORTFOLIO_TEMPLATES = [
  {
    id: "editorial",
    name: "Editorial",
    description: "Warm serif headings, timeline accents, and pill skill tags.",
  },
  {
    id: "modern",
    name: "Modern Studio",
    description: "Crisp slate-and-blue hero card, elevated grids, and glass header.",
  },
  {
    id: "minimal",
    name: "Minimal Mono",
    description: "High-contrast monochrome layout with monospace developer accents.",
  },
];

export function isValidTemplateId(templateId) {
  return PORTFOLIO_TEMPLATES.some((template) => template.id === templateId);
}

export function normalizeTemplateId(templateId) {
  return isValidTemplateId(templateId) ? templateId : DEFAULT_TEMPLATE_ID;
}

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function getText(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    return HTML_ESCAPES[character];
  });
}

function getSafeUrl(value) {
  const text = getText(value);
  if (!text) {
    return "";
  }

  try {
    const url = new URL(text);
    if (!["http:", "https:", "mailto:"].includes(url.protocol)) {
      return "";
    }
    return url.href;
  } catch {
    return "";
  }
}

function renderLink(url, label, className = "") {
  const safeUrl = getSafeUrl(url);
  if (!safeUrl) {
    return "";
  }

  const isWebLink =
    safeUrl.startsWith("http://") || safeUrl.startsWith("https://");
  const externalAttributes = isWebLink
    ? ' target="_blank" rel="noopener noreferrer"'
    : "";
  const classAttribute = className ? ` class="${escapeHtml(className)}"` : "";

  return `<a${classAttribute} href="${escapeHtml(safeUrl)}"${externalAttributes}>${escapeHtml(label)}</a>`;
}

function renderHero(resume) {
  const name = getText(resume.name);
  const headline = getText(resume.headline);
  const heading = name || headline;

  if (!heading) {
    return "";
  }

  const headlineMarkup =
    name && headline
      ? `<p class="hero-headline">${escapeHtml(headline)}</p>`
      : "";

  return `<section id="top" class="hero reveal" aria-labelledby="hero-title">
      <h1 id="hero-title">${escapeHtml(heading)}</h1>
      ${headlineMarkup}
    </section>`;
}

function renderAbout(about) {
  const text = getText(about);
  if (!text) {
    return "";
  }

  return `<section id="about" class="content-section reveal" aria-labelledby="about-heading">
      <h2 id="about-heading">About</h2>
      <p class="about-copy">${escapeHtml(text)}</p>
    </section>`;
}

function renderExperience(experience) {
  const entries = experience.filter((entry) => {
    return (
      getText(entry.company) ||
      getText(entry.role) ||
      getText(entry.duration) ||
      entry.points.some((point) => getText(point))
    );
  });

  if (entries.length === 0) {
    return "";
  }

  const items = entries
    .map((entry) => {
      const company = getText(entry.company);
      const role = getText(entry.role);
      const duration = getText(entry.duration);
      const points = entry.points.filter((point) => getText(point));
      const title = role || company;
      const companyMarkup =
        role && company
          ? `<p class="entry-company">${escapeHtml(company)}</p>`
          : "";
      const durationMarkup = duration
        ? `<p class="entry-meta">${escapeHtml(duration)}</p>`
        : "";
      const pointsMarkup =
        points.length > 0
          ? `<ul class="entry-points">${points
              .map((point) => `<li>${escapeHtml(point)}</li>`)
              .join("")}</ul>`
          : "";

      return `<li class="timeline-item">
          <article>
            ${title ? `<h3>${escapeHtml(title)}</h3>` : ""}
            ${companyMarkup}
            ${durationMarkup}
            ${pointsMarkup}
          </article>
        </li>`;
    })
    .join("");

  return `<section id="experience" class="content-section reveal" aria-labelledby="experience-heading">
      <h2 id="experience-heading">Experience</h2>
      <ol class="timeline">${items}</ol>
    </section>`;
}

function renderEducation(education) {
  const entries = education.filter((entry) => {
    return (
      getText(entry.institution) ||
      getText(entry.degree) ||
      getText(entry.years) ||
      getText(entry.grade)
    );
  });

  if (entries.length === 0) {
    return "";
  }

  const items = entries
    .map((entry) => {
      const institution = getText(entry.institution);
      const degree = getText(entry.degree);
      const years = getText(entry.years);
      const grade = getText(entry.grade);
      const heading = institution || degree;
      const degreeMarkup =
        institution && degree ? `<p>${escapeHtml(degree)}</p>` : "";
      const meta = [years, grade]
        .filter(Boolean)
        .map((item) => `<span>${escapeHtml(item)}</span>`)
        .join('<span aria-hidden="true"> · </span>');
      const metaMarkup = meta ? `<p class="education-meta">${meta}</p>` : "";

      return `<article class="education-item">
          ${heading ? `<h3>${escapeHtml(heading)}</h3>` : ""}
          ${degreeMarkup}
          ${metaMarkup}
        </article>`;
    })
    .join("");

  return `<section id="education" class="content-section reveal" aria-labelledby="education-heading">
      <h2 id="education-heading">Education</h2>
      <div class="education-list">${items}</div>
    </section>`;
}

function renderSkills(skills) {
  const groups = [
    { title: "Technical", items: skills.technical },
    { title: "Other", items: skills.other },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => getText(item)),
    }))
    .filter((group) => group.items.length > 0);

  if (groups.length === 0) {
    return "";
  }

  const groupMarkup = groups
    .map(
      (group) => `<div class="skill-group">
          <h3>${group.title}</h3>
          <ul class="chip-list">${group.items
            .map((item) => `<li class="chip">${escapeHtml(item)}</li>`)
            .join("")}</ul>
        </div>`,
    )
    .join("");

  return `<section id="skills" class="content-section reveal" aria-labelledby="skills-heading">
      <h2 id="skills-heading">Skills</h2>
      <div class="skill-groups">${groupMarkup}</div>
    </section>`;
}

function renderProjects(projects) {
  const entries = projects.filter((project) => {
    return (
      getText(project.title) ||
      getText(project.description) ||
      project.tech.some((item) => getText(item)) ||
      getText(project.link)
    );
  });

  if (entries.length === 0) {
    return "";
  }

  const cards = entries
    .map((project) => {
      const title = getText(project.title);
      const description = getText(project.description);
      const tech = project.tech.filter((item) => getText(item));
      const linkMarkup = renderLink(
        project.link,
        "View project",
        "project-link",
      );
      const techMarkup =
        tech.length > 0
          ? `<ul class="project-tech" aria-label="Project technologies">${tech
              .map((item) => `<li class="chip">${escapeHtml(item)}</li>`)
              .join("")}</ul>`
          : "";

      return `<article class="project-card">
          ${title ? `<h3>${escapeHtml(title)}</h3>` : ""}
          ${description ? `<p class="project-description">${escapeHtml(description)}</p>` : ""}
          ${techMarkup}
          ${linkMarkup}
        </article>`;
    })
    .join("");

  return `<section id="projects" class="content-section reveal" aria-labelledby="projects-heading">
      <h2 id="projects-heading">Projects</h2>
      <div class="project-grid">${cards}</div>
    </section>`;
}

function renderPlainList(items) {
  const values = items.filter((item) => getText(item));
  if (values.length === 0) {
    return "";
  }

  return `<ul class="plain-list">${values
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("")}</ul>`;
}

function renderCertificationsAndAchievements(resume) {
  const certifications = resume.certifications.filter((item) => getText(item));
  const achievements = resume.achievements.filter((item) => getText(item));

  if (certifications.length === 0 && achievements.length === 0) {
    return "";
  }

  const certificationMarkup =
    certifications.length > 0
      ? `<div class="list-group">
          <h3>Certifications</h3>
          ${renderPlainList(certifications)}
        </div>`
      : "";
  const achievementMarkup =
    achievements.length > 0
      ? `<div class="list-group">
          <h3>Achievements</h3>
          ${renderPlainList(achievements)}
        </div>`
      : "";

  return `<section id="certifications" class="content-section reveal" aria-labelledby="certifications-heading">
      <h2 id="certifications-heading">Certifications &amp; Achievements</h2>
      <div class="list-groups">${certificationMarkup}${achievementMarkup}</div>
    </section>`;
}

function renderContact(resume) {
  const items = [];
  const email = getText(resume.email);
  const phone = getText(resume.phone);
  const location = getText(resume.location);
  const emailLink = email ? renderLink(`mailto:${email}`, email) : "";

  if (email) {
    items.push(
      `<li><span class="contact-label">Email</span><span>${emailLink || escapeHtml(email)}</span></li>`,
    );
  }
  if (phone) {
    items.push(
      `<li><span class="contact-label">Phone</span><span>${escapeHtml(phone)}</span></li>`,
    );
  }
  if (location) {
    items.push(
      `<li><span class="contact-label">Location</span><span>${escapeHtml(location)}</span></li>`,
    );
  }

  const profileLinks = [
    ["LinkedIn", resume.links.linkedin],
    ["GitHub", resume.links.github],
    ["Website", resume.links.website],
  ];
  profileLinks.forEach(([label, url]) => {
    const link = renderLink(url, label);
    if (link) {
      items.push(
        `<li><span class="contact-label">${label}</span><span>${link}</span></li>`,
      );
    }
  });

  resume.links.other.forEach((url, index) => {
    const link = renderLink(url, url);
    if (link) {
      items.push(
        `<li><span class="contact-label">Other link ${index + 1}</span><span>${link}</span></li>`,
      );
    }
  });

  if (items.length === 0) {
    return "";
  }

  return `<section id="contact" class="content-section reveal" aria-labelledby="contact-heading">
      <h2 id="contact-heading">Contact</h2>
      <ul class="contact-list">${items.join("")}</ul>
    </section>`;
}

function renderHeader(resume, sections) {
  if (sections.length === 0) {
    return "";
  }

  const homeId = sections.some((section) => section.id === "top")
    ? "top"
    : "main-content";
  const brand = getText(resume.name) || "Portfolio";
  const links = sections
    .map(
      (section) => `<li><a href="#${section.id}">${section.navLabel}</a></li>`,
    )
    .join("");

  return `<header class="site-header">
      <div class="header-inner">
        <a class="brand" href="#${homeId}">${escapeHtml(brand)}</a>
        <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-navigation">
          <span>Menu</span>
          <span class="menu-icon" aria-hidden="true"></span>
        </button>
        <nav id="primary-navigation" class="site-nav" aria-label="Portfolio navigation">
          <ul>${links}</ul>
        </nav>
      </div>
    </header>`;
}

export function generatePortfolioHtml(
  resumeData,
  templateId = DEFAULT_TEMPLATE_ID,
) {
  const validation = validateResumeData(resumeData);
  if (!validation.success) {
    throw new TypeError("Portfolio data does not match the resume schema.");
  }

  const theme = normalizeTemplateId(templateId);
  const resume = validation.data;
  const sections = [
    { id: "top", navLabel: "Home", html: renderHero(resume) },
    { id: "about", navLabel: "About", html: renderAbout(resume.about) },
    {
      id: "experience",
      navLabel: "Experience",
      html: renderExperience(resume.experience),
    },
    {
      id: "education",
      navLabel: "Education",
      html: renderEducation(resume.education),
    },
    { id: "skills", navLabel: "Skills", html: renderSkills(resume.skills) },
    {
      id: "projects",
      navLabel: "Projects",
      html: renderProjects(resume.projects),
    },
    {
      id: "certifications",
      navLabel: "Certifications",
      html: renderCertificationsAndAchievements(resume),
    },
    { id: "contact", navLabel: "Contact", html: renderContact(resume) },
  ].filter((section) => section.html);

  const title = getText(resume.name) || "Portfolio";
  const description =
    getText(resume.about) ||
    getText(resume.headline) ||
    `Portfolio for ${title}`;
  const replacements = {
    TITLE: escapeHtml(title),
    DESCRIPTION: escapeHtml(description),
    THEME: escapeHtml(theme),
    HEADER: renderHeader(resume, sections),
    SECTIONS: sections.map((section) => section.html).join("\n"),
  };

  return portfolioTemplate.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => {
    return replacements[key] ?? "";
  });
}

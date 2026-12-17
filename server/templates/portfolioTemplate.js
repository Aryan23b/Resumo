export const portfolioTemplate = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="{{DESCRIPTION}}" />
    <meta property="og:title" content="{{TITLE}}" />
    <meta property="og:description" content="{{DESCRIPTION}}" />
    <meta name="color-scheme" content="light dark" />
    <title>{{TITLE}}</title>
    <style>
      :root {
        color-scheme: light dark;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #242520;
        background: #f7f6f1;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
        --page: #f7f6f1;
        --surface: #fffefa;
        --text: #242520;
        --muted: #5d5e56;
        --line: #deddd5;
        --accent: #705b2e;
        --accent-soft: #eee9dc;
        --space-1: 8px;
        --space-2: 16px;
        --space-3: 24px;
        --space-4: 32px;
        --space-6: 48px;
        --space-8: 64px;
        --space-12: 96px;
      }

      @media (prefers-color-scheme: dark) {
        :root {
          color: #eeede6;
          background: #191a17;
          --page: #191a17;
          --surface: #20211d;
          --text: #eeede6;
          --muted: #c1c0b7;
          --line: #3a3b35;
          --accent: #d7bf80;
          --accent-soft: #343025;
        }
      }

      *,
      *::before,
      *::after {
        box-sizing: border-box;
      }

      html {
        scroll-behavior: smooth;
        scroll-padding-top: 88px;
      }

      body {
        min-width: 320px;
        margin: 0;
        color: var(--text);
        background: var(--page);
        line-height: 1.65;
      }

      a {
        color: var(--accent);
        text-decoration-thickness: 1px;
        text-underline-offset: 4px;
      }

      a:hover {
        text-decoration-thickness: 2px;
      }

      a:focus-visible,
      button:focus-visible {
        outline: 3px solid var(--accent);
        outline-offset: 4px;
      }

      .skip-link {
        position: absolute;
        z-index: 30;
        top: var(--space-2);
        left: var(--space-2);
        padding: var(--space-1) var(--space-2);
        transform: translateY(-160%);
        background: var(--surface);
        color: var(--text);
      }

      .skip-link:focus {
        transform: translateY(0);
      }

      .site-header {
        position: sticky;
        z-index: 20;
        top: 0;
        border-bottom: 1px solid var(--line);
        background: var(--page);
      }

      .header-inner {
        position: relative;
        display: flex;
        width: min(100% - 32px, 1120px);
        min-height: 64px;
        align-items: center;
        justify-content: space-between;
        margin-inline: auto;
      }

      .brand {
        overflow: hidden;
        max-width: 55%;
        color: var(--text);
        font-weight: 700;
        text-overflow: ellipsis;
        text-decoration: none;
        white-space: nowrap;
      }

      .menu-toggle {
        display: inline-flex;
        min-height: 44px;
        align-items: center;
        gap: var(--space-1);
        padding: 8px 12px;
        border: 1px solid var(--line);
        background: var(--surface);
        color: var(--text);
        font: inherit;
        cursor: pointer;
      }

      .menu-icon,
      .menu-icon::before,
      .menu-icon::after {
        display: block;
        width: 16px;
        height: 2px;
        background: currentColor;
      }

      .menu-icon {
        position: relative;
      }

      .menu-icon::before,
      .menu-icon::after {
        position: absolute;
        left: 0;
        content: "";
      }

      .menu-icon::before {
        top: -5px;
      }

      .menu-icon::after {
        top: 5px;
      }

      .site-nav {
        position: absolute;
        top: calc(100% + 1px);
        right: 0;
        left: 0;
        display: none;
        padding: var(--space-2);
        border: 1px solid var(--line);
        background: var(--surface);
      }

      .site-nav.is-open {
        display: block;
      }

      .site-nav ul {
        display: grid;
        gap: var(--space-1);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .site-nav a {
        display: block;
        padding: 8px;
        color: var(--text);
        text-decoration: none;
      }

      .site-nav a:hover {
        color: var(--accent);
      }

      .site-main {
        width: min(100% - 40px, 920px);
        margin-inline: auto;
      }

      .hero {
        display: flex;
        min-height: min(68vh, 680px);
        flex-direction: column;
        justify-content: center;
        padding-block: var(--space-12);
      }

      .hero h1,
      h2,
      h3 {
        font-family: Georgia, Cambria, "Times New Roman", serif;
        font-weight: 500;
        line-height: 1.15;
      }

      .hero h1 {
        max-width: 16ch;
        margin: 0;
        font-size: clamp(2.8rem, 11vw, 6.5rem);
        letter-spacing: -0.055em;
        overflow-wrap: anywhere;
      }

      .hero-headline {
        max-width: 42rem;
        margin: var(--space-3) 0 0;
        color: var(--muted);
        font-size: clamp(1.15rem, 3vw, 1.5rem);
      }

      .content-section {
        padding-block: var(--space-8);
        border-top: 1px solid var(--line);
        scroll-margin-top: 80px;
      }

      .content-section h2 {
        margin: 0 0 var(--space-4);
        font-size: clamp(1.9rem, 5vw, 2.6rem);
        letter-spacing: -0.035em;
      }

      .content-section h3 {
        margin: 0;
        font-size: 1.35rem;
      }

      .about-copy {
        max-width: 68ch;
        margin: 0;
        color: var(--muted);
        font-size: 1.1rem;
        white-space: pre-line;
      }

      .timeline {
        display: grid;
        gap: var(--space-4);
        margin: 0;
        padding: 0 0 0 var(--space-3);
        border-left: 1px solid var(--line);
        list-style: none;
      }

      .timeline-item {
        position: relative;
        padding-left: var(--space-2);
      }

      .timeline-item::before {
        position: absolute;
        top: 7px;
        left: calc(var(--space-3) * -1 - 5px);
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: var(--accent);
        content: "";
      }

      .entry-company,
      .entry-meta {
        margin: var(--space-1) 0 0;
        color: var(--muted);
      }

      .entry-meta {
        font-size: 0.9rem;
      }

      .entry-points {
        display: grid;
        gap: var(--space-1);
        margin: var(--space-2) 0 0;
        padding-left: 20px;
      }

      .education-list,
      .project-grid {
        display: grid;
        gap: var(--space-3);
      }

      .education-item,
      .project-card {
        padding: var(--space-3);
        border: 1px solid var(--line);
        background: var(--surface);
      }

      .education-item p,
      .project-description {
        margin: var(--space-1) 0 0;
        color: var(--muted);
      }

      .education-meta {
        font-size: 0.92rem;
      }

      .skill-groups {
        display: grid;
        gap: var(--space-3);
      }

      .skill-group h3,
      .list-group h3 {
        margin-bottom: var(--space-2);
        font-family: inherit;
        font-size: 1rem;
        font-weight: 700;
      }

      .chip-list,
      .project-tech,
      .contact-list {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-1);
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .chip {
        padding: 6px 12px;
        border: 1px solid var(--line);
        border-radius: 999px;
        background: var(--accent-soft);
        color: var(--text);
        font-size: 0.9rem;
      }

      .project-grid {
        grid-template-columns: minmax(0, 1fr);
      }

      .project-card {
        display: flex;
        min-width: 0;
        flex-direction: column;
        align-items: flex-start;
        gap: var(--space-2);
      }

      .project-tech {
        margin-top: auto;
      }

      .project-link {
        font-weight: 650;
      }

      .list-groups {
        display: grid;
        gap: var(--space-4);
      }

      .plain-list {
        display: grid;
        gap: var(--space-1);
        margin: 0;
        padding-left: 20px;
      }

      .contact-list {
        display: grid;
        gap: var(--space-2);
      }

      .contact-list li {
        display: grid;
        grid-template-columns: minmax(84px, 120px) minmax(0, 1fr);
        gap: var(--space-2);
        overflow-wrap: anywhere;
      }

      .contact-label {
        color: var(--muted);
      }

      .js .reveal {
        opacity: 0;
        transform: translateY(12px);
        transition:
          opacity 420ms ease,
          transform 420ms ease;
      }

      .js .reveal.is-visible {
        opacity: 1;
        transform: translateY(0);
      }

      @media (min-width: 48rem) {
        .header-inner {
          width: min(100% - 48px, 1120px);
        }

        .menu-toggle {
          display: none;
        }

        .site-nav {
          position: static;
          display: block;
          padding: 0;
          border: 0;
          background: transparent;
        }

        .site-nav ul {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 4px;
        }

        .site-nav a {
          padding: 8px 10px;
          font-size: 0.9rem;
        }

        .site-main {
          width: min(100% - 64px, 920px);
        }

        .hero {
          min-height: min(76vh, 760px);
        }

        .content-section {
          padding-block: var(--space-12);
        }

        .education-list,
        .project-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        .skill-groups {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }

      @media (prefers-reduced-motion: reduce) {
        html {
          scroll-behavior: auto;
        }

        .js .reveal,
        .js .reveal.is-visible {
          opacity: 1;
          transform: none;
          transition: none;
        }
      }

      /* Theme: Modern Studio */
      body.theme-modern {
        --page: #f3f6fb;
        --surface: #ffffff;
        --text: #0f172a;
        --muted: #475569;
        --line: #dbe3f0;
        --accent: #1d4ed8;
        --accent-soft: #e0ebff;
        font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      @media (prefers-color-scheme: dark) {
        body.theme-modern {
          --page: #0b1120;
          --surface: #111a2e;
          --text: #f1f5f9;
          --muted: #94a3b8;
          --line: #23304c;
          --accent: #60a5fa;
          --accent-soft: #172544;
        }
      }

      body.theme-modern .site-header {
        background: color-mix(in srgb, var(--page) 88%, transparent);
        backdrop-filter: blur(10px);
      }

      body.theme-modern .hero {
        min-height: auto;
        margin-top: var(--space-4);
        padding: var(--space-6) var(--space-4);
        border: 1px solid var(--line);
        border-radius: 20px;
        background: linear-gradient(135deg, var(--surface) 0%, var(--accent-soft) 100%);
      }

      body.theme-modern .hero h1,
      body.theme-modern h2,
      body.theme-modern h3 {
        font-family: inherit;
        font-weight: 750;
      }

      body.theme-modern .hero h1 {
        font-size: clamp(2.4rem, 7vw, 4.5rem);
        letter-spacing: -0.04em;
      }

      body.theme-modern .education-item,
      body.theme-modern .project-card {
        border-radius: 14px;
        box-shadow: 0 8px 24px -18px rgba(15, 23, 42, 0.35);
      }

      body.theme-modern .chip {
        border-radius: 8px;
        font-weight: 600;
      }

      /* Theme: Minimal Mono */
      body.theme-minimal {
        --page: #ffffff;
        --surface: #fafafa;
        --text: #111111;
        --muted: #52525b;
        --line: #e4e4e7;
        --accent: #111111;
        --accent-soft: #f4f4f5;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      @media (prefers-color-scheme: dark) {
        body.theme-minimal {
          --page: #09090b;
          --surface: #121215;
          --text: #fafafa;
          --muted: #a1a1aa;
          --line: #27272a;
          --accent: #fafafa;
          --accent-soft: #18181b;
        }
      }

      body.theme-minimal .hero {
        min-height: auto;
        padding-block: var(--space-8) var(--space-6);
      }

      body.theme-minimal .hero h1,
      body.theme-minimal h2,
      body.theme-minimal h3 {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-weight: 600;
        letter-spacing: -0.03em;
      }

      body.theme-minimal .hero h1 {
        font-size: clamp(2.1rem, 6vw, 3.6rem);
      }

      body.theme-minimal .content-section {
        padding-block: var(--space-6);
      }

      body.theme-minimal .content-section h2 {
        font-size: 1.1rem;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }

      body.theme-minimal .entry-meta,
      body.theme-minimal .education-meta,
      body.theme-minimal .contact-label,
      body.theme-minimal .site-nav a,
      body.theme-minimal .chip {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.85rem;
      }

      body.theme-minimal .chip {
        border-radius: 2px;
      }
    </style>
  </head>
  <body class="theme-{{THEME}}">
    <a class="skip-link" href="#main-content">Skip to content</a>
    {{HEADER}}
    <main id="main-content" class="site-main">
      {{SECTIONS}}
    </main>
    <script>
      document.documentElement.classList.add("js");

      const menuButton = document.querySelector(".menu-toggle");
      const navigation = document.querySelector("#primary-navigation");

      function closeMenu() {
        if (!menuButton || !navigation) return;
        menuButton.setAttribute("aria-expanded", "false");
        navigation.classList.remove("is-open");
      }

      if (menuButton && navigation) {
        menuButton.addEventListener("click", () => {
          const isOpen = menuButton.getAttribute("aria-expanded") === "true";
          menuButton.setAttribute("aria-expanded", String(!isOpen));
          navigation.classList.toggle("is-open", !isOpen);
        });

        navigation.querySelectorAll("a").forEach((link) => {
          link.addEventListener("click", closeMenu);
        });

        document.addEventListener("keydown", (event) => {
          if (event.key === "Escape") closeMenu();
        });
      }

      const revealItems = document.querySelectorAll(".reveal");
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;

      if ("IntersectionObserver" in window && !reduceMotion) {
        const observer = new IntersectionObserver(
          (entries, currentObserver) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                currentObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.12 },
        );

        revealItems.forEach((item) => {
          const rect = item.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            item.classList.add("is-visible");
          } else {
            observer.observe(item);
          }
        });
      } else {
        revealItems.forEach((item) => item.classList.add("is-visible"));
      }
    </script>
  </body>
</html>`;

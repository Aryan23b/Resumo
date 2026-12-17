# Resumo

Resumo turns a PDF resume into a responsive portfolio. A user can upload a
standard, multi-column, or scanned PDF resume, edit any extracted section,
switch across multiple portfolio templates, save portfolios in a local SQLite
database, and download the generated page as one self-contained HTML file that
works offline.

## Tech stack

- **Node.js and Express** handle uploads, portfolio persistence, and
  authentication APIs. Multer keeps uploaded PDFs in memory during processing.
- **pdf-parse** (`pdfjs-dist`) extracts text with coordinate-based multi-column
  layout reconstruction, and **Tesseract.js** runs local OCR when a PDF is
  scanned or image-only.
- **Gemini** can organize extracted text when `GEMINI_API_KEY` is configured,
  with **Zod** validation and automatic fallback to an enhanced local heuristic
  parser when no key is set or Gemini fails.
- **Node.js built-in SQLite (`node:sqlite`)** and `node:crypto` persist users
  and saved portfolios across sessions.
- **React and Vite** provide the Upload, Edit, and Preview workflow, plus
  optional account sign-in and guest workspace persistence.
- Each portfolio template (`Editorial`, `Modern Studio`, `Minimal Mono`) renders
  to a single HTML file with inline CSS and a small inline script, requiring no
  external runtime dependencies.

## Run it locally

Tested with Node.js 22.15 (requires Node.js 20.16+ or 22.3+ for `pdf-parse` and
Node.js 22.5+ for `node:sqlite`).

```powershell
git clone https://github.com/Aryan23b/Resumo.git
cd Resumo
npm install
Copy-Item .env.example .env
```

Open `.env` and optionally add a Gemini API key and session secret:

```dotenv
PORT=3001
GEMINI_API_KEY=your_key_here
SESSION_SECRET=optional_random_secret
```

Leave `GEMINI_API_KEY` blank to parse locally without calling Gemini. Keep
`.env` private; it is ignored by Git.

Start the app:

```powershell
npm run dev
```

Open <http://localhost:5173>, choose a PDF (or pick a sample from
[`samples/`](./samples/)), select a template, and click **Create portfolio**.

Run the production build and start the single-server app:

```powershell
npm test
npm run build
npm start
```

## How parsing, editing, and persistence work

1. **Upload validation & extraction:** The server validates MIME type, size
   (<= 5 MB), and `%PDF` signature. It extracts text using `pdfjs-dist` item
   coordinates to reconstruct two-column layouts in left-then-right reading
   order. If extractable text is below 30 characters, it renders pages to PNG
   and runs local **Tesseract.js** OCR automatically (up to 5 pages).
2. **Structured parsing:** With `GEMINI_API_KEY`, Gemini extracts JSON matching
   the Zod `resumeSchema` (retrying once before falling back). Without a key,
   the local heuristic parser extracts header details, location, links,
   experience, education, skills, projects, certifications, and achievements.
3. **Editing & templates:** After generation, users can open **02 Edit** to
   modify any field or entry and switch live between **Editorial**, **Modern
   Studio**, and **Minimal Mono** templates.
4. **Accounts & persistence:** Uploads and edits are automatically saved to
   `server/data/resumo.db` (SQLite) for the browser workspace or signed-in
   account, and the active portfolio ID is restored on refresh.

## API

- `GET /api/health` — Returns `{ "ok": true }` for deployment health checks.
- `POST /api/upload` — Multipart PDF upload (`resume`, optional `templateId`);
  extracts text (with multi-column reconstruction and OCR fallback), parses,
  renders, and persists the portfolio.
- `GET /api/templates` — Lists available portfolio templates.
- `POST /api/render` — Re-renders `portfolioHtml` for validated resume JSON and
  `templateId`.
- `GET / POST / PUT / DELETE /api/portfolios` — Lists, creates, updates, and
  deletes saved portfolios for the current user or workspace.
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`,
  `GET /api/auth/me` — Optional account authentication with `scrypt` password
  hashing and signed `HttpOnly` session cookies (claims guest workspace
  portfolios upon sign-in).

## Project structure

```text
client/                 React and Vite app
  src/
    components/         AuthPanel and ResumeEditor components
    api.js              Workspace ID and API fetch wrapper
    App.jsx             Upload, Edit, and Preview workflow
server/
  routes/               Upload, portfolio CRUD, and auth routes
  services/             PDF & OCR extraction, parsing, SQLite DB, auth, HTML generation
  templates/            Self-contained multi-theme portfolio HTML template
  tests/                Node.js unit and integration tests
samples/                Synthetic PDF resumes (minimal, single-column, two-column)
screenshots/            Application and generated portfolio screenshots
.env.example            Local environment variable template
README.md               Setup and project notes
```

## Screenshots

### Upload & template selection

![Upload screen](screenshots/upload-view.png)

### Generated portfolios (Editorial & Modern Studio, desktop & mobile)

![Generated Editorial portfolio on desktop](screenshots/portfolio-desktop.png)

![Generated Modern Studio portfolio on desktop](screenshots/portfolio-modern.png)

![Generated portfolio on mobile](screenshots/portfolio-mobile.png)

## Known limitations

- **OCR scope and first-run cache:** OCR is currently configured for English
  resumes (`eng.traineddata`), capped at the first 5 pages, and downloads the
  trained data into `server/data/tesseract/` on first run. Very low-resolution,
  skewed, or handwritten scans may require manual cleanup in **02 Edit**.
- **Complex multi-column and non-standard layouts:** The coordinate-based
  extractor reconstructs standard two-column layouts, but resumes with
  three-column grids, overlapping tables, or non-standard heading names may
  still require editing after parsing without Gemini.
- **Local SQLite storage:** Portfolios and user accounts are stored in a local
  SQLite file (`server/data/resumo.db`). On free ephemeral cloud hosts without a
  persistent disk, database data resets across restarts.
- **External LLM dependency when keyed:** When `GEMINI_API_KEY` is set,
  extracted resume text is sent to Google's Gemini API; without a key, only local
  OCR and heuristic parsing run.
- **No automated browser E2E suite:** Backend APIs, SQLite persistence, OCR
  fallback, and layout reconstruction are covered by Node.js tests, while the
  React UI and file download flow have not been automated with Playwright yet.

## What I would improve with more time

- Add image preprocessing (deskewing, contrast normalization) and multi-language
  support for OCR, plus layout detection for three-column and table-heavy PDFs.
- Add end-to-end browser tests (Playwright) covering PDF upload, live editing,
  template switching, account sign-in, and verifying the downloaded HTML file.
- Support custom public share links (`/p/:slug`), custom color/font controls in
  the editor, and one-click export to ZIP or GitHub Pages.

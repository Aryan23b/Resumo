# Resumo

Resumo turns a PDF resume into a responsive portfolio. I built it so a user
can upload a resume, preview the generated page, and download it as one HTML
file that works offline.

## Tech stack

- **Node.js and Express** handle uploads and the API. Multer keeps the PDF in
  memory while it is processed.
- **pdf-parse** extracts text from PDFs. **Zod** checks structured resume data.
- **Gemini** can organize extracted text when an API key is configured. A
  local heuristic parser is used when the key is missing or Gemini fails.
- **React and Vite** provide the upload and preview screens.
- The portfolio uses one HTML template with inline CSS and a small inline
  script, so the downloaded file has no external runtime dependencies.

## Run it locally

I tested the app with Node.js 20.16 or later in the 20.x series, or Node.js
22.3 or later. These versions meet the `pdf-parse` engine requirement.

```powershell
git clone https://github.com/Aryan23b/Resumo.git
cd Resumo
npm install
Copy-Item .env.example .env
```

Open `.env` and optionally add a Gemini API key:

```dotenv
PORT=3001
GEMINI_API_KEY=your_key_here
```

The value is plain text after `=`; do not put it in brackets or quotes. You can
leave it blank to use basic parsing without sending resume text to Gemini. Keep
the actual `.env` file private; it is ignored by Git.

Start the app:

```powershell
npm run dev
```

Open <http://localhost:5173>, choose a PDF, and select **Create portfolio**.
The sample PDFs in [`samples/`](./samples/) can be used to try the upload
flow.

Run the automated checks and production build:

```powershell
npm test
npm run build
```

## How parsing works

The server checks the upload's MIME type, size, and `%PDF` signature before
extracting text. It rejects empty, corrupted, password-protected, and
low-text PDFs with a friendly message. Scanned or image-only resumes are not
read because the app does not currently run OCR.

If `GEMINI_API_KEY` is set, the server asks Gemini to return data matching the
resume schema. It validates that response and retries once after a failure.
After a second failure, it falls back to the heuristic parser. If no key is
configured, it uses the heuristic parser immediately. The heuristic parser
looks for common section headings and contact details; it does not fill in
missing information. If the result has no name, headline, about text, or
populated resume sections, the API asks the user to upload a clearer resume
instead of showing an empty portfolio.

When Gemini is configured, extracted resume text is sent to Google's Gemini
API. Without a key, the app does not make that request.

## API

`POST /api/upload` accepts a multipart form with one file field named `resume`.
A successful response includes the parsed `resume`, a `message` describing
the parsing result, and the generated `portfolioHtml`.

The API returns a short JSON error message for invalid uploads and parsing
failures. The server logs unexpected errors but does not send stack traces to
the browser.

## Project structure

```text
client/                 React and Vite app
  src/                  Upload and preview views
server/
  routes/               Upload API route
  services/             PDF extraction, parsing, validation, HTML generation
  templates/            Self-contained portfolio HTML template
  tests/                Node.js tests
samples/                Synthetic PDF resumes for testing
screenshots/            Reserved for app screenshots
.env.example            Local environment variable template
README.md               Setup and project notes
```

## Screenshots

### Upload view

![Upload screen](screenshots/upload-view.png)

### Generated portfolio (desktop and mobile)

![Generated portfolio on desktop](screenshots/portfolio-desktop.png)

![Generated portfolio on mobile](screenshots/portfolio-mobile.png)

## Known limitations

- Scanned or image-only resumes need OCR, which is not included.
- The heuristic parser relies on extractable text and familiar section
  headings. Unusual layouts, especially two-column resumes, may be parsed out
  of order.
- There is one portfolio template and no editing screen, account system, or
  database. Resume data is held only while the current page is open.
- If Gemini is configured, resume text is sent to Google's API; without the
  key, the app uses local basic parsing.
- There is no automated browser test for saving the downloaded file.

## What I would improve with more time

I would add OCR for scanned resumes, improve parsing for multi-column layouts,
and add browser tests that upload a PDF and verify the downloaded HTML file.

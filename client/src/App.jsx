import { useEffect, useState } from "react";
import {
  apiRequest,
  getStoredPortfolioId,
  getWorkspaceId,
  setStoredPortfolioId,
} from "./api.js";
import AuthPanel from "./components/AuthPanel.jsx";
import ResumeEditor from "./components/ResumeEditor.jsx";

const DEFAULT_TEMPLATES = [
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

function getDownloadFileName(name) {
  const safeName = (name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return `${safeName || "portfolio"}-portfolio.html`;
}

export default function App() {
  const [file, setFile] = useState(null);
  const [view, setView] = useState("upload");
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [templateId, setTemplateId] = useState("editorial");
  const [resume, setResume] = useState(null);
  const [portfolioHtml, setPortfolioHtml] = useState("");
  const [activePortfolioId, setActivePortfolioId] = useState("");
  const [savedPortfolios, setSavedPortfolios] = useState([]);
  const [user, setUser] = useState(null);
  const [showAuth, setShowAuth] = useState(false);
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function refreshSavedPortfolios() {
    try {
      const data = await apiRequest("/api/portfolios");
      setSavedPortfolios(data.portfolios || []);
    } catch {
      // Ignore background list errors
    }
  }

  useEffect(() => {
    let active = true;

    async function loadInitialState() {
      try {
        const [tplData, meData, listData] = await Promise.all([
          apiRequest("/api/templates"),
          apiRequest("/api/auth/me"),
          apiRequest("/api/portfolios"),
        ]);

        if (!active) return;
        if (Array.isArray(tplData.templates) && tplData.templates.length > 0) {
          setTemplates(tplData.templates);
        }
        setUser(meData.user ?? null);
        setSavedPortfolios(listData.portfolios || []);

        const storedId = getStoredPortfolioId();
        if (storedId) {
          try {
            const saved = await apiRequest(`/api/portfolios/${storedId}`);
            if (!active) return;
            setActivePortfolioId(saved.id);
            setResume(saved.resume);
            setTemplateId(saved.templateId);
            setPortfolioHtml(saved.portfolioHtml);
            setMessage(`Restored "${saved.title}" from your saved workspace.`);
            setView("preview");
          } catch {
            setStoredPortfolioId("");
          }
        }
      } catch {
        // Server might be starting up
      }
    }

    loadInitialState();
    return () => {
      active = false;
    };
  }, []);

  function handleFileChange(event) {
    setFile(event.target.files?.[0] ?? null);
    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!file) {
      setMessage("Choose a PDF resume to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("templateId", templateId);
    setIsUploading(true);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: { "X-Workspace-Id": getWorkspaceId() },
        credentials: "include",
        body: formData,
      });

      let result;
      try {
        result = await response.json();
      } catch {
        setMessage(
          "The server returned an unreadable response. Please try again.",
        );
        return;
      }

      if (!response.ok) {
        setMessage(result.error || "The upload could not be processed.");
        return;
      }

      if (typeof result.portfolioHtml !== "string" || !result.portfolioHtml) {
        setMessage("The portfolio could not be generated. Please try again.");
        return;
      }

      setResume(result.resume);
      setPortfolioHtml(result.portfolioHtml);
      setTemplateId(result.templateId || templateId);
      setActivePortfolioId(result.id || "");
      setStoredPortfolioId(result.id || "");
      setMessage(result.message || "Your portfolio is ready.");
      setView("preview");
      refreshSavedPortfolios();
    } catch {
      setMessage(
        "Could not reach the server. Check that it is running and try again.",
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function persistAndRender(nextResume, nextTemplateId, nextView) {
    if (!nextResume) return;
    setIsSaving(true);
    setMessage("");

    try {
      let data;
      if (activePortfolioId) {
        data = await apiRequest(`/api/portfolios/${activePortfolioId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resume: nextResume,
            templateId: nextTemplateId,
          }),
        });
      } else {
        data = await apiRequest("/api/portfolios", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resume: nextResume,
            templateId: nextTemplateId,
          }),
        });
      }

      setActivePortfolioId(data.id);
      setStoredPortfolioId(data.id);
      setResume(data.resume);
      setTemplateId(data.templateId);
      setPortfolioHtml(data.portfolioHtml);
      setMessage(
        user
          ? `Saved to ${user.name}'s account.`
          : "Saved to your browser workspace.",
      );
      if (nextView) {
        setView(nextView);
      }
      refreshSavedPortfolios();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleOpenSaved(id) {
    try {
      const saved = await apiRequest(`/api/portfolios/${id}`);
      setActivePortfolioId(saved.id);
      setStoredPortfolioId(saved.id);
      setResume(saved.resume);
      setTemplateId(saved.templateId);
      setPortfolioHtml(saved.portfolioHtml);
      setMessage(`Opened "${saved.title}".`);
      setView("preview");
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleDeleteSaved(id) {
    try {
      await apiRequest(`/api/portfolios/${id}`, { method: "DELETE" });
      if (activePortfolioId === id) {
        setActivePortfolioId("");
        setStoredPortfolioId("");
      }
      refreshSavedPortfolios();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function downloadPortfolio() {
    if (!portfolioHtml) {
      return;
    }

    const portfolioFile = new Blob([portfolioHtml], {
      type: "text/html;charset=utf-8",
    });
    const downloadUrl = URL.createObjectURL(portfolioFile);
    const downloadLink = document.createElement("a");

    downloadLink.href = downloadUrl;
    downloadLink.download = getDownloadFileName(resume?.name);
    document.body.append(downloadLink);
    downloadLink.click();
    downloadLink.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="app-brand" href="/" aria-label="Resume to Portfolio home">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>Resume to Portfolio</span>
        </a>
        <div className="header-actions">
          <p className="header-note">
            A considered portfolio, made from your resume
          </p>
          <button
            type="button"
            className="secondary-button compact-button"
            onClick={() => setShowAuth((open) => !open)}
          >
            {user ? user.name : "Sign in"}
          </button>
        </div>
      </header>

      <main className="app-main">
        {showAuth ? (
          <div className="auth-panel-wrap">
            <AuthPanel
              user={user}
              onAuthSuccess={(nextUser) => {
                setUser(nextUser);
                refreshSavedPortfolios();
              }}
              onClose={() => setShowAuth(false)}
            />
          </div>
        ) : null}

        <div className="view-switch" aria-label="Portfolio workflow">
          <button
            type="button"
            className={
              view === "upload" ? "view-button is-current" : "view-button"
            }
            aria-pressed={view === "upload"}
            onClick={() => setView("upload")}
          >
            <span className="step-number">01</span>
            Upload
          </button>
          <button
            type="button"
            className={
              view === "edit" ? "view-button is-current" : "view-button"
            }
            aria-pressed={view === "edit"}
            disabled={!resume}
            onClick={() => setView("edit")}
          >
            <span className="step-number">02</span>
            Edit
          </button>
          <button
            type="button"
            className={
              view === "preview" ? "view-button is-current" : "view-button"
            }
            aria-pressed={view === "preview"}
            disabled={!portfolioHtml}
            onClick={() => setView("preview")}
          >
            <span className="step-number">03</span>
            Preview
          </button>
        </div>

        {view === "upload" ? (
          <section className="upload-view" aria-labelledby="page-title">
            <div className="intro-copy">
              <p className="eyebrow">From resume to portfolio</p>
              <h1 id="page-title">A portfolio that starts with you.</h1>
              <p className="intro-text">
                Upload any PDF resume—including two-column layouts and scanned
                documents with OCR. Preview across templates, edit any detail,
                and download a self-contained HTML file.
              </p>
            </div>

            <form className="upload-card" onSubmit={handleSubmit}>
              <label className="file-label" htmlFor="resume">
                <span className="file-label-title">Choose your resume</span>
                <span className="file-label-hint">
                  PDF only (standard, multi-column, or scanned), up to 5 MB
                </span>
              </label>
              <input
                id="resume"
                name="resume"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                aria-describedby="file-guidance"
              />
              <div className="template-picker-inline">
                <span className="field-label-small">Portfolio template</span>
                <div className="chip-row">
                  {templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      className={
                        templateId === tpl.id
                          ? "chip-button is-active"
                          : "chip-button"
                      }
                      onClick={() => setTemplateId(tpl.id)}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
              <p id="file-guidance" className="file-guidance">
                Your resume is extracted automatically. You can customize or
                switch templates afterward.
              </p>
              {file ? (
                <p className="selected-file">
                  Selected: <strong>{file.name}</strong>
                </p>
              ) : null}
              <button
                className="primary-button"
                type="submit"
                disabled={isUploading}
              >
                {isUploading ? "Working..." : "Create portfolio"}
              </button>
              <p className="upload-status" role="status" aria-live="polite">
                {isUploading
                  ? "Extracting text (with OCR if scanned), organizing sections, and building preview..."
                  : message}
              </p>
            </form>

            {savedPortfolios.length > 0 ? (
              <div className="saved-section">
                <div className="saved-header">
                  <h2>
                    Saved portfolios{" "}
                    <span className="saved-count">
                      ({savedPortfolios.length})
                    </span>
                  </h2>
                  <span className="saved-scope">
                    {user ? `Account: ${user.email}` : "Browser workspace"}
                  </span>
                </div>
                <div className="saved-grid">
                  {savedPortfolios.map((item) => (
                    <article key={item.id} className="saved-card">
                      <div>
                        <strong>{item.title}</strong>
                        {item.headline ? (
                          <p className="saved-meta">{item.headline}</p>
                        ) : null}
                        <p className="saved-meta">
                          Template: {item.templateId} · Updated{" "}
                          {new Date(item.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="saved-actions">
                        <button
                          type="button"
                          className="secondary-button compact-button"
                          onClick={() => handleOpenSaved(item.id)}
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          className="text-button danger-text"
                          onClick={() => handleDeleteSaved(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="privacy-note">
              The downloaded portfolio is a single HTML file and works offline.
            </p>
          </section>
        ) : view === "edit" && resume ? (
          <ResumeEditor
            resume={resume}
            templates={templates}
            templateId={templateId}
            onChangeResume={setResume}
            onChangeTemplate={setTemplateId}
            onSaveAndPreview={() =>
              persistAndRender(resume, templateId, "preview")
            }
            isSaving={isSaving}
            statusMessage={message}
          />
        ) : (
          <section className="preview-view" aria-labelledby="preview-title">
            <div className="preview-toolbar">
              <div>
                <p className="eyebrow">Your portfolio</p>
                <h1 id="preview-title">Preview</h1>
                <p className="parse-message" role="status" aria-live="polite">
                  {message}
                </p>
              </div>
              <div className="preview-actions">
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setView("upload")}
                >
                  Upload another
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => setView("edit")}
                >
                  Edit details
                </button>
                <button
                  className="primary-button"
                  type="button"
                  onClick={downloadPortfolio}
                >
                  Download HTML
                </button>
              </div>
            </div>

            <div className="preview-controls">
              <div className="chip-row" aria-label="Portfolio template">
                {templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    disabled={isSaving}
                    className={
                      templateId === tpl.id
                        ? "chip-button is-active"
                        : "chip-button"
                    }
                    onClick={() => persistAndRender(resume, tpl.id)}
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
              <div className="chip-row" aria-label="Preview viewport">
                <button
                  type="button"
                  className={
                    previewDevice === "desktop"
                      ? "chip-button is-active"
                      : "chip-button"
                  }
                  onClick={() => setPreviewDevice("desktop")}
                >
                  Desktop
                </button>
                <button
                  type="button"
                  className={
                    previewDevice === "mobile"
                      ? "chip-button is-active"
                      : "chip-button"
                  }
                  onClick={() => setPreviewDevice("mobile")}
                >
                  Mobile
                </button>
              </div>
            </div>

            <div
              className={
                previewDevice === "mobile"
                  ? "frame-wrap is-mobile"
                  : "frame-wrap"
              }
            >
              <iframe
                className="portfolio-frame"
                title="Generated portfolio preview"
                srcDoc={portfolioHtml}
                sandbox="allow-scripts allow-popups"
                referrerPolicy="no-referrer"
              />
            </div>
          </section>
        )}
      </main>
      <footer className="app-footer">
        <span>Resume to Portfolio</span>
        <span>One resume. Three templates. Saved locally in SQLite.</span>
      </footer>
    </div>
  );
}

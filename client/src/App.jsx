import { useState } from "react";

function getDownloadFileName(name) {
  const safeName = name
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
  const [portfolioHtml, setPortfolioHtml] = useState("");
  const [resumeName, setResumeName] = useState("");
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  function handleFileChange(event) {
    setFile(event.target.files?.[0] ?? null);
    setPortfolioHtml("");
    setResumeName("");
    setMessage("");
    setView("upload");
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
    setIsUploading(true);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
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

      setPortfolioHtml(result.portfolioHtml);
      setResumeName(result.resume?.name || "");
      setMessage(result.message || "Your portfolio is ready.");
      setView("preview");
    } catch {
      setMessage(
        "Could not reach the server. Check that it is running and try again.",
      );
    } finally {
      setIsUploading(false);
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
    downloadLink.download = getDownloadFileName(resumeName);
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
        <p className="header-note">
          A considered portfolio, made from your resume
        </p>
      </header>

      <main className="app-main">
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
              view === "preview" ? "view-button is-current" : "view-button"
            }
            aria-pressed={view === "preview"}
            disabled={!portfolioHtml}
            onClick={() => setView("preview")}
          >
            <span className="step-number">02</span>
            Preview
          </button>
        </div>

        {view === "upload" ? (
          <section className="upload-view" aria-labelledby="page-title">
            <div className="intro-copy">
              <p className="eyebrow">From resume to portfolio</p>
              <h1 id="page-title">A portfolio that starts with you.</h1>
              <p className="intro-text">
                Upload your PDF resume. We will organize the details into a
                responsive portfolio you can preview and download.
              </p>
            </div>

            <form className="upload-card" onSubmit={handleSubmit}>
              <label className="file-label" htmlFor="resume">
                <span className="file-label-title">Choose your resume</span>
                <span className="file-label-hint">PDF only, up to 5 MB</span>
              </label>
              <input
                id="resume"
                name="resume"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                aria-describedby="file-guidance"
              />
              <p id="file-guidance" className="file-guidance">
                Your resume is used to create the portfolio. No manual data
                entry is needed.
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
                  ? "Uploading and parsing your resume, then preparing the preview..."
                  : message}
              </p>
            </form>

            <p className="privacy-note">
              The downloaded portfolio is a single HTML file and works offline.
            </p>
          </section>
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
                  className="primary-button"
                  type="button"
                  onClick={downloadPortfolio}
                >
                  Download HTML
                </button>
              </div>
            </div>
            <iframe
              className="portfolio-frame"
              title="Generated portfolio preview"
              srcDoc={portfolioHtml}
              sandbox="allow-scripts allow-popups"
              referrerPolicy="no-referrer"
            />
          </section>
        )}
      </main>
      <footer className="app-footer">
        <span>Resume to Portfolio</span>
        <span>One resume. One self-contained HTML file.</span>
      </footer>
    </div>
  );
}

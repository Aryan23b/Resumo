import { useState } from "react";

export default function App() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    if (!file) {
      setMessage("Choose a resume file to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    setIsUploading(true);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });
      const result = await response.json();

      if (!response.ok) {
        setMessage(result.error || "The upload could not be processed.");
        return;
      }

      setMessage(`${result.fileName} received (${result.size} bytes).`);
    } catch {
      setMessage("Could not reach the server. Check that it is running and try again.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <main className="upload-page">
      <section className="upload-panel" aria-labelledby="page-title">
        <p className="eyebrow">Resume to portfolio</p>
        <h1 id="page-title">Start with your resume</h1>
        <p className="intro">Upload a PDF resume to begin creating a portfolio.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="resume">Resume file</label>
          <input
            id="resume"
            name="resume"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <button type="submit" disabled={isUploading}>
            {isUploading ? "Uploading..." : "Upload resume"}
          </button>
        </form>
        <p className="status" role="status" aria-live="polite">
          {message}
        </p>
      </section>
    </main>
  );
}

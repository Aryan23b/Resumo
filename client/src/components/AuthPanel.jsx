import { useState } from "react";
import { apiRequest } from "../api.js";

export default function AuthPanel({ user, onAuthSuccess, onClose }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register" ? { name, email, password } : { email, password };
      const data = await apiRequest(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      onAuthSuccess(data.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    setSubmitting(true);
    try {
      await apiRequest("/api/auth/logout", { method: "POST" });
      onAuthSuccess(null);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (user) {
    return (
      <div className="auth-card" role="region" aria-label="Account details">
        <div className="auth-card-header">
          <div>
            <p className="eyebrow">Signed in</p>
            <h2>{user.name}</h2>
            <p className="auth-meta">{user.email}</p>
          </div>
          <button type="button" className="text-button" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="auth-meta">
          Your uploaded and edited portfolios are saved to your account in the
          database.
        </p>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          type="button"
          className="secondary-button"
          onClick={handleLogout}
          disabled={submitting}
        >
          {submitting ? "Signing out..." : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <div className="auth-card" role="region" aria-label="Account sign in">
      <div className="auth-card-header">
        <div>
          <p className="eyebrow">Account</p>
          <h2>{mode === "register" ? "Create account" : "Sign in"}</h2>
        </div>
        <button type="button" className="text-button" onClick={onClose}>
          Close
        </button>
      </div>
      <p className="auth-meta">
        Optional: sign in to keep your saved portfolios tied to your account
        across sessions. Guest uploads are already preserved in this browser
        workspace.
      </p>

      <div className="auth-mode-tabs">
        <button
          type="button"
          className={mode === "login" ? "chip-button is-active" : "chip-button"}
          onClick={() => {
            setMode("login");
            setError("");
          }}
        >
          Sign in
        </button>
        <button
          type="button"
          className={
            mode === "register" ? "chip-button is-active" : "chip-button"
          }
          onClick={() => {
            setMode("register");
            setError("");
          }}
        >
          Create account
        </button>
      </div>

      <form className="auth-form" onSubmit={handleSubmit}>
        {mode === "register" ? (
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Alex Sharma"
            />
          </label>
        ) : null}
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="alex@example.com"
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            required
            minLength={mode === "register" ? 6 : 1}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={
              mode === "register" ? "At least 6 characters" : "Your password"
            }
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          type="submit"
          className="primary-button"
          disabled={submitting}
        >
          {submitting
            ? "Working..."
            : mode === "register"
              ? "Create account"
              : "Sign in"}
        </button>
      </form>
    </div>
  );
}

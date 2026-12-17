const WORKSPACE_STORAGE_KEY = "resumo_workspace_id";
const ACTIVE_PORTFOLIO_KEY = "resumo_active_portfolio_id";

export function getWorkspaceId() {
  let id = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `ws-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, id);
  }
  return id;
}

export function getStoredPortfolioId() {
  return window.localStorage.getItem(ACTIVE_PORTFOLIO_KEY) || "";
}

export function setStoredPortfolioId(id) {
  if (id) {
    window.localStorage.setItem(ACTIVE_PORTFOLIO_KEY, id);
  } else {
    window.localStorage.removeItem(ACTIVE_PORTFOLIO_KEY);
  }
}

export async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("X-Workspace-Id", getWorkspaceId());

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The server returned an unreadable response. Please try again.",
    );
  }

  if (!response.ok) {
    throw new Error(data.error || "The request could not be completed.");
  }

  return data;
}

import { normalizeCode } from "./config.js";
import { setState } from "./state.js";

const KNOWN_ROUTES = new Set(["/", "/dashboard", "/scoreboard"]);

function parseQuery(search) {
  const params = new URLSearchParams(search || "");
  const query = {};
  params.forEach((value, key) => {
    query[key] = key === "code" ? normalizeCode(value) : value;
  });
  return query;
}

export function parseHash() {
  const rawHash = window.location.hash.replace(/^#/, "") || "/";
  const [rawPath, rawSearch = ""] = rawHash.split("?");
  const path = KNOWN_ROUTES.has(rawPath) ? rawPath : "/";
  return {
    path,
    query: parseQuery(rawSearch),
  };
}

export function navigate(path, query = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      params.set(key, value);
    }
  });
  const nextHash = `${path}${params.toString() ? `?${params}` : ""}`;
  if (window.location.hash.replace(/^#/, "") === nextHash) {
    setState({ route: parseHash() });
    return;
  }
  window.location.hash = nextHash;
}

export function scoreboardUrl(code) {
  return `${window.location.origin}${window.location.pathname}#/scoreboard?code=${normalizeCode(code)}`;
}

export function initRouter() {
  const sync = () => setState({ route: parseHash() });
  window.addEventListener("hashchange", sync);
  sync();
  return () => window.removeEventListener("hashchange", sync);
}

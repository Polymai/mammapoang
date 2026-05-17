const runtimeConfig = window.__POLYMAI_SUPABASE_CONFIG__;

if (!runtimeConfig) {
  throw new Error("Polymai Supabase runtime config is missing.");
}

export const APP_SCHEMA = "app675_mammapoang";

export const CONFIG = Object.freeze({
  appId: runtimeConfig.appId,
  url: runtimeConfig.url,
  anonKey: runtimeConfig.anonKey,
  functionsBaseUrl: runtimeConfig.functionsBaseUrl,
  siteUrl: runtimeConfig.siteUrl,
  appStoragePrefix: runtimeConfig.appStoragePrefix,
  authStorageKey: runtimeConfig.authStorageKey,
});

export function storageKey(suffix) {
  return `${CONFIG.appStoragePrefix}${suffix}`;
}

export function authRedirectTo() {
  if (CONFIG.siteUrl) {
    return CONFIG.siteUrl;
  }

  const { origin, pathname } = window.location;
  return `${origin}${pathname}`;
}

export function normalizeCode(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

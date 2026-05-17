import { APP_SCHEMA, CONFIG } from "./config.js";

const createClient = window.supabase?.createClient;

if (!createClient) {
  throw new Error("Supabase client library could not be loaded.");
}

export const supabaseClient = createClient(CONFIG.url, CONFIG.anonKey, {
  auth: {
    storageKey: CONFIG.authStorageKey,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const appDb = supabaseClient.schema(APP_SCHEMA);

export function requireData(result) {
  if (result.error) {
    throw result.error;
  }
  return result.data;
}

import { authRedirectTo, storageKey } from "./config.js";
import { appDb, requireData, supabaseClient } from "./supabaseClient.js";

const PENDING_PROFILE_KEY = storageKey("pendingProfile");
const PENDING_TTL_MS = 60 * 60 * 1000;

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch (_error) {
    return null;
  }
}

function savePendingProfile(displayName) {
  try {
    localStorage.setItem(
      PENDING_PROFILE_KEY,
      JSON.stringify({
        displayName,
        expiresAt: Date.now() + PENDING_TTL_MS,
      })
    );
  } catch (_error) {
    // Non-secret signup metadata is helpful, not required.
  }
}

function readPendingProfile() {
  try {
    const pending = safeJsonParse(localStorage.getItem(PENDING_PROFILE_KEY));
    if (!pending || pending.expiresAt < Date.now()) {
      localStorage.removeItem(PENDING_PROFILE_KEY);
      return null;
    }
    return pending;
  } catch (_error) {
    return null;
  }
}

function clearPendingProfile() {
  try {
    localStorage.removeItem(PENDING_PROFILE_KEY);
  } catch (_error) {
    // Ignore unavailable storage.
  }
}

function fallbackDisplayName(user) {
  const emailName = user?.email?.split("@")[0];
  return emailName || "Mammapoäng-familj";
}

export function mapAuthError(error) {
  const message = String(error?.message || "");
  if (/already registered|already exists|user.*exists/i.test(message)) {
    return "This email may already work for sign-in. Sign in instead, or reset your password.";
  }
  if (/invalid login|invalid credentials/i.test(message)) {
    return "E-post eller lösenord stämmer inte.";
  }
  if (/password/i.test(message)) {
    return "Lösenordet behöver vara minst sex tecken.";
  }
  return message || "Något gick fel med inloggningen.";
}

export async function getInitialSession() {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) {
    throw error;
  }
  return data.session;
}

export function onAuthChange(callback) {
  const { data } = supabaseClient.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email, password) {
  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });
  if (error) {
    throw new Error(mapAuthError(error));
  }
  return data.session;
}

export async function signUp({ email, password, displayName }) {
  savePendingProfile(displayName);
  const { data, error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: authRedirectTo(),
      data: {
        display_name: displayName,
      },
    },
  });
  if (error) {
    throw new Error(mapAuthError(error));
  }
  return data.session;
}

export async function signOut() {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    throw error;
  }
}

export async function ensureProfile(session) {
  if (!session?.user) {
    return null;
  }

  const pending = readPendingProfile();
  const displayName =
    pending?.displayName ||
    session.user.user_metadata?.display_name ||
    session.user.user_metadata?.name ||
    fallbackDisplayName(session.user);

  const profile = {
    created_at: new Date().toISOString(),
    display_name: displayName,
    id: session.user.id,
    updated_at: new Date().toISOString(),
  };

  const data = await requireData(
    await appDb
      .from("profiles")
      .upsert(profile, { onConflict: "id" })
      .select("id,display_name,created_at,updated_at")
      .single()
  );
  clearPendingProfile();
  return data;
}

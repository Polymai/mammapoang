import { storageKey } from "./config.js";

const SELECTED_FAMILY_KEY = storageKey("selectedFamilyId");

function readStoredFamilyId() {
  try {
    return localStorage.getItem(SELECTED_FAMILY_KEY);
  } catch (_error) {
    return null;
  }
}

function writeStoredFamilyId(id) {
  try {
    if (id) {
      localStorage.setItem(SELECTED_FAMILY_KEY, id);
    } else {
      localStorage.removeItem(SELECTED_FAMILY_KEY);
    }
  } catch (_error) {
    // Storage can be unavailable in private or embedded previews.
  }
}

let state = {
  authMode: "signin",
  authReady: false,
  children: [],
  errors: {},
  families: [],
  loading: {
    auth: true,
    children: false,
    families: false,
    profile: false,
    scoreboard: false,
  },
  mobileMenuOpen: false,
  notices: {},
  profile: null,
  publicScoreboard: null,
  route: {
    path: "/",
    query: {},
  },
  scoreboard: [],
  selectedFamilyId: readStoredFamilyId(),
  session: null,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setState(patch) {
  state = {
    ...state,
    ...patch,
  };
  listeners.forEach((listener) => listener(state));
}

export function updateState(updater) {
  const patch = updater(state);
  if (patch) {
    setState(patch);
  }
}

export function setLoading(key, value) {
  setState({
    loading: {
      ...state.loading,
      [key]: value,
    },
  });
}

export function setError(key, message) {
  setState({
    errors: {
      ...state.errors,
      [key]: message,
    },
  });
}

export function clearError(key) {
  const errors = { ...state.errors };
  delete errors[key];
  setState({ errors });
}

export function setNotice(key, message) {
  setState({
    notices: {
      ...state.notices,
      [key]: message,
    },
  });
}

export function clearNotice(key) {
  const notices = { ...state.notices };
  delete notices[key];
  setState({ notices });
}

export function setSelectedFamilyId(id) {
  writeStoredFamilyId(id);
  setState({ selectedFamilyId: id || null });
}

export function getSelectedFamily() {
  return state.families.find((family) => family.id === state.selectedFamilyId) || null;
}

export function resetFamilyData() {
  writeStoredFamilyId(null);
  setState({
    children: [],
    families: [],
    publicScoreboard: null,
    scoreboard: [],
    selectedFamilyId: null,
  });
}

import { normalizeCode } from "./config.js";
import { ensureProfile, getInitialSession, onAuthChange, signIn, signOut, signUp } from "./auth.js";
import { createFamily, deleteFamily, listFamilies, updateFamily } from "./api/families.js";
import { addChild, listChildren, updateChild } from "./api/children.js";
import { addScoreEvent, getScoreboard } from "./api/scores.js";
import { getPublicScoreboardByCode, joinFamilyByCode } from "./api/access.js";
import { bindDashboard, renderDashboard } from "./views/dashboard.js";
import { bindLanding, renderLanding } from "./views/landing.js";
import { bindScoreboard, renderScoreboard } from "./views/scoreboard.js";
import { initMobileMenu, syncMobileMenu } from "./ui/mobileMenu.js";
import { initRouter, navigate, scoreboardUrl } from "./router.js";
import {
  clearError,
  clearNotice,
  getSelectedFamily,
  getState,
  resetFamilyData,
  setError,
  setLoading,
  setNotice,
  setSelectedFamilyId,
  setState,
  subscribe,
} from "./state.js";

const root = document.getElementById("app-root");
const toastRoot = document.getElementById("toast-root");
const headerAuthButton = document.getElementById("header-auth-button");
const mobileAuthButton = document.getElementById("mobile-auth-button");

let familiesLoaded = false;
let loadedChildrenFamilyId = null;
let loadedScoreboardFamilyId = null;
let loadedPublicCode = null;
let loadingPublicCode = null;
let routeSyncQueued = false;
let lastSessionUserId = null;

function toast(message) {
  if (!toastRoot || !message) {
    return;
  }
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  toastRoot.append(item);
  window.setTimeout(() => item.remove(), 2600);
}

function withTimeout(promise, message, ms = 10000) {
  let timerId;
  const timeout = new Promise((_, reject) => {
    timerId = window.setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    window.clearTimeout(timerId);
  });
}

function friendlyError(error) {
  const message = error?.message || "";
  if (/schema cache|could not find.*function|function .* does not exist|gen_random_bytes|on conflict|unique or exclusion constraint/i.test(message)) {
    return "Databasen behöver uppdateras med senaste app-schemat. Kör Supabase-provisioneringen och ladda om.";
  }
  return message || "Något gick fel. Försök igen.";
}

function updateShell(state) {
  document.querySelectorAll("[data-auth-required]").forEach((element) => {
    element.hidden = !state.session;
  });
  document.querySelectorAll("[data-nav-link], [data-mobile-nav]").forEach((link) => {
    const href = link.getAttribute("href") || "";
    const route = href.replace("#", "") || "/";
    link.classList.toggle("is-active", route === state.route.path);
  });
  [headerAuthButton, mobileAuthButton].forEach((button) => {
    if (button) {
      button.textContent = state.session ? "Logga ut" : "Logga in";
    }
  });
  syncMobileMenu(state);
}

function render() {
  const state = getState();
  updateShell(state);

  if (state.route.path === "/dashboard") {
    root.innerHTML = renderDashboard(state);
    bindDashboard(root, dashboardHandlers);
  } else if (state.route.path === "/scoreboard") {
    root.innerHTML = renderScoreboard(state);
    bindScoreboard(root, scoreboardHandlers);
  } else {
    root.innerHTML = renderLanding(state);
    bindLanding(root, landingHandlers);
  }
}

function queueRouteSync() {
  if (routeSyncQueued) {
    return;
  }
  routeSyncQueued = true;
  queueMicrotask(() => {
    routeSyncQueued = false;
    syncRoute(getState());
  });
}

async function loadFamiliesAndSelect(preferredId) {
  const userId = getState().session?.user?.id;
  if (!userId) {
    return;
  }
  setLoading("families", true);
  clearError("families");
  try {
    const families = await listFamilies(userId);
    familiesLoaded = true;
    const currentId = preferredId || getState().selectedFamilyId;
    const nextFamily = families.find((family) => family.id === currentId) || families[0] || null;
    setState({ families });
    setSelectedFamilyId(nextFamily?.id || null);
  } catch (error) {
    familiesLoaded = false;
    setError("families", friendlyError(error));
  } finally {
    setLoading("families", false);
  }
}

async function loadFamilyDetails(familyId, force = false) {
  if (!familyId) {
    setState({ children: [], scoreboard: [] });
    return;
  }
  if (!force && loadedChildrenFamilyId === familyId && loadedScoreboardFamilyId === familyId) {
    return;
  }
  setLoading("children", true);
  setLoading("scoreboard", true);
  clearError("children");
  clearError("scores");
  try {
    const [children, scoreboard] = await Promise.all([listChildren(familyId), getScoreboard(familyId)]);
    loadedChildrenFamilyId = familyId;
    loadedScoreboardFamilyId = familyId;
    setState({ children, scoreboard });
  } catch (error) {
    setError("children", friendlyError(error));
  } finally {
    setLoading("children", false);
    setLoading("scoreboard", false);
  }
}

async function loadPublicScoreboard(code) {
  const cleanCode = normalizeCode(code);
  if (!cleanCode || loadedPublicCode === cleanCode || loadingPublicCode === cleanCode) {
    return;
  }
  loadingPublicCode = cleanCode;
  setLoading("scoreboard", true);
  clearError("scoreboard");
  try {
    const publicScoreboard = await withTimeout(
      getPublicScoreboardByCode(cleanCode),
      "Kunde inte läsa tavlan just nu. Kontrollera koden och försök igen."
    );
    if (getState().route.query.code === cleanCode) {
      loadedPublicCode = cleanCode;
      setState({ publicScoreboard });
    }
  } catch (error) {
    if (getState().route.query.code === cleanCode) {
      loadedPublicCode = cleanCode;
      setState({ publicScoreboard: null });
      setError("scoreboard", friendlyError(error));
    }
  } finally {
    if (loadingPublicCode === cleanCode) {
      loadingPublicCode = null;
    }
    if (getState().route.query.code === cleanCode) {
      setLoading("scoreboard", false);
    }
  }
}

function syncRoute(state) {
  if (!state.authReady) {
    return;
  }
  if (state.route.path === "/dashboard") {
    if (!state.session) {
      navigate("/");
      return;
    }
    if (!familiesLoaded && !state.loading.families) {
      loadFamiliesAndSelect();
      return;
    }
    if (state.selectedFamilyId && !state.loading.children) {
      loadFamilyDetails(state.selectedFamilyId);
    }
  }

  if (state.route.path === "/scoreboard") {
    const code = state.route.query.code;
    if (code) {
      loadPublicScoreboard(code);
      return;
    }
    if (state.session && state.selectedFamilyId && !state.loading.scoreboard) {
      loadFamilyDetails(state.selectedFamilyId);
    }
  }
}

async function handleSession(session) {
  const userId = session?.user?.id || null;
  if (userId === lastSessionUserId && getState().authReady) {
    return;
  }
  lastSessionUserId = userId;
  setState({ session, authReady: true });

  if (!session) {
    familiesLoaded = false;
    loadedChildrenFamilyId = null;
    loadedScoreboardFamilyId = null;
    resetFamilyData();
    setLoading("auth", false);
    return;
  }

  setLoading("profile", true);
  try {
    const profile = await ensureProfile(session);
    setState({ profile });
    await loadFamiliesAndSelect();
  } catch (error) {
    setError("auth", friendlyError(error));
  } finally {
    setLoading("profile", false);
    setLoading("auth", false);
  }
}

const landingHandlers = {
  async authSubmit(payload) {
    setLoading("auth", true);
    clearError("auth");
    clearNotice("auth");
    try {
      if (payload.mode === "signup") {
        const session = await signUp(payload);
        if (session) {
          await handleSession(session);
          navigate("/dashboard");
        } else {
          setNotice("auth", "Kontot är skapat. Kontrollera din e-post om bekräftelse krävs.");
        }
      } else {
        const session = await signIn(payload.email, payload.password);
        await handleSession(session);
        navigate("/dashboard");
      }
    } catch (error) {
      setError("auth", friendlyError(error));
    } finally {
      setLoading("auth", false);
    }
  },
  async codeSubmit({ action, code }) {
    clearError("access");
    clearNotice("access");
    const cleanCode = normalizeCode(code);
    if (!cleanCode) {
      setError("access", "Skriv in en kod först.");
      return;
    }
    if (action === "join") {
      if (!getState().session) {
        navigate("/scoreboard", { code: cleanCode });
        toast("Du kan se tavlan utan konto. Logga in om du vill gå med i familjen.");
        return;
      }
      try {
        const joined = await withTimeout(
          joinFamilyByCode(cleanCode),
          "Kunde inte gå med just nu. Kontrollera koden och försök igen."
        );
        await loadFamiliesAndSelect(joined.id);
        navigate("/dashboard");
        toast("Du är med i familjen.");
      } catch (error) {
        setError("access", friendlyError(error));
      }
      return;
    }
    navigate("/scoreboard", { code: cleanCode });
  },
};

const dashboardHandlers = {
  selectFamily(id) {
    loadedChildrenFamilyId = null;
    loadedScoreboardFamilyId = null;
    setSelectedFamilyId(id);
  },
  async createFamily(name) {
    const userId = getState().session?.user?.id;
    if (!userId) {
      return;
    }
    clearError("families");
    clearNotice("families");
    try {
      const family = await createFamily(name);
      await loadFamiliesAndSelect(family.id);
      toast("Familjen är skapad. Lägg till ett barn.");
    } catch (error) {
      setError("families", friendlyError(error));
    }
  },
  async updateFamily(name) {
    const family = getSelectedFamily();
    if (!family) {
      return;
    }
    clearError("families");
    clearNotice("families");
    try {
      await updateFamily(family.id, { name });
      await loadFamiliesAndSelect(family.id);
      toast("Familjenamnet är uppdaterat.");
    } catch (error) {
      setError("families", friendlyError(error));
    }
  },
  async deleteFamily() {
    const family = getSelectedFamily();
    if (!family || !window.confirm("Ta bort familjen och alla poäng?")) {
      return;
    }
    clearError("families");
    clearNotice("families");
    try {
      await deleteFamily(family.id);
      loadedChildrenFamilyId = null;
      loadedScoreboardFamilyId = null;
      await loadFamiliesAndSelect();
      toast("Familjen är borttagen.");
    } catch (error) {
      setError("families", friendlyError(error));
    }
  },
  async copyFamilyCode() {
    const family = getSelectedFamily();
    if (!family?.code) {
      return;
    }
    try {
      await navigator.clipboard.writeText(family.code);
      toast("Familjekoden är kopierad.");
    } catch (_error) {
      toast(family.code);
    }
  },
  async shareFamilyCode() {
    const family = getSelectedFamily();
    if (!family?.code) {
      return;
    }
    const url = scoreboardUrl(family.code);
    const text = `Familjekod: ${family.code}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: family.name,
          text,
          url,
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast("Delningsinfo är kopierad.");
    } catch (_error) {
      toast(family.code);
    }
  },
  async createChild(name) {
    const family = getSelectedFamily();
    const userId = getState().session?.user?.id;
    if (!family || !userId) {
      return;
    }
    clearError("children");
    try {
      await addChild({ workspaceId: family.id, name, targetPoints: 20 });
      loadedChildrenFamilyId = null;
      loadedScoreboardFamilyId = null;
      await loadFamilyDetails(family.id, true);
      setNotice("children", "Barnet är tillagt.");
    } catch (error) {
      setError("children", friendlyError(error));
    }
  },
  async updateChild(childId, updates) {
    const family = getSelectedFamily();
    if (!family) {
      return;
    }
    clearError("children");
    try {
      await updateChild(childId, updates);
      loadedChildrenFamilyId = null;
      await loadFamilyDetails(family.id, true);
      setNotice("children", "Barnet är uppdaterat.");
    } catch (error) {
      setError("children", friendlyError(error));
    }
  },
  async addScore(childId, points) {
    const family = getSelectedFamily();
    const userId = getState().session?.user?.id;
    if (!family || !userId) {
      return;
    }
    clearError("scores");
    try {
      await addScoreEvent({ workspaceId: family.id, childId, points });
      loadedScoreboardFamilyId = null;
      await loadFamilyDetails(family.id, true);
      setNotice("scores", `+${points} poäng sparat.`);
    } catch (error) {
      setError("scores", friendlyError(error));
    }
  },
};

const scoreboardHandlers = {
  openCode(code) {
    const cleanCode = normalizeCode(code);
    if (!cleanCode) {
      setError("scoreboard", "Skriv in en kod först.");
      return;
    }
    loadedPublicCode = null;
    navigate("/scoreboard", { code: cleanCode });
  },
};

async function handleAuthButtonClick() {
  setState({ mobileMenuOpen: false });
  if (!getState().session) {
    navigate("/");
    window.setTimeout(() => document.getElementById("email")?.focus(), 50);
    return;
  }
  await signOut();
  navigate("/");
}

headerAuthButton?.addEventListener("click", handleAuthButtonClick);
mobileAuthButton?.addEventListener("click", handleAuthButtonClick);

subscribe(() => {
  render();
  queueRouteSync();
});

initMobileMenu();
initRouter();

try {
  const session = await getInitialSession();
  await handleSession(session);
  onAuthChange((_event, nextSession) => {
    handleSession(nextSession);
  });
} catch (error) {
  setError("auth", friendlyError(error));
  setState({ authReady: true });
  setLoading("auth", false);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function statusMarkup(kind, message) {
  if (!message) {
    return "";
  }
  return `<div class="status ${kind}" role="status">${escapeHtml(message)}</div>`;
}

export function renderLanding(state) {
  const authError = state.errors.auth || "";
  const accessError = state.errors.access || "";
  const authNotice = state.notices.auth || "";
  const accessNotice = state.notices.access || "";
  const isAuthed = Boolean(state.session);
  const buttonText = state.loading.auth ? "Vänta..." : "Fortsätt";

  return `
    <section class="hero">
      <div class="hero-content">
        <p class="eyebrow">Familjepoäng utan tjat</p>
        <h1>Mammapoäng</h1>
        <p>Ge pluspoäng direkt när vardagen funkar. Barnen ser framstegen och hela familjen kan följa tavlan med en enkel kod.</p>
        <div class="hero-actions">
          <a class="primary-button" href="#start-panel">Kom igång</a>
          <button class="ghost-button" type="button" data-focus-code>Jag har en kod</button>
        </div>
      </div>
    </section>
    <section class="page landing-panels" id="start-panel">
      <div class="surface">
        <div class="surface-header">
          <div>
            <p class="eyebrow">${isAuthed ? "Inloggad" : "Säker inloggning"}</p>
            <h2>${isAuthed ? "Gå till familjen" : "Logga in eller skapa konto"}</h2>
            ${isAuthed ? `<p class="muted">Du kan fortsätta direkt till din familjevy.</p>` : ""}
          </div>
        </div>
        ${statusMarkup("error", authError)}
        ${statusMarkup("success", authNotice)}
        ${
          isAuthed
            ? `<div class="stack">
                <a class="primary-button" href="#/dashboard">Öppna familjevyn</a>
              </div>`
            : `<div class="stack" data-auth-panel>
                <div class="segmented" role="tablist" aria-label="Inloggningsläge">
                  <button class="is-active" type="button" data-auth-mode="signin">Logga in</button>
                  <button type="button" data-auth-mode="signup">Skapa konto</button>
                </div>
                <form class="form-grid" data-auth-form>
                  <div class="field" data-signup-field hidden>
                    <label for="display-name">Namn</label>
                    <input id="display-name" name="displayName" autocomplete="name" placeholder="Till exempel Sara">
                  </div>
                  <div class="field">
                    <label for="email">E-post</label>
                    <input id="email" name="email" type="email" autocomplete="email" required placeholder="namn@example.com">
                  </div>
                  <div class="field">
                    <label for="password">Lösenord</label>
                    <input id="password" name="password" type="password" autocomplete="current-password" minlength="6" required placeholder="Minst 6 tecken">
                  </div>
                  <button class="primary-button" type="submit" ${state.loading.auth ? "disabled" : ""}>${buttonText}</button>
                </form>
                <p class="trust-note">Sign-in is handled securely by Supabase. If you have used another service from the same provider, the same account may work here.</p>
              </div>`
        }
      </div>
      <div class="surface">
        <div class="surface-header">
          <div>
            <p class="eyebrow">Familjekod</p>
            <h2>${isAuthed ? "Visa tavlan eller gå med" : "Visa poängtavla med kod"}</h2>
            <p class="muted">${isAuthed ? "Som inloggad kan du även gå med i familjen." : "Ingen inloggning behövs för att läsa tavlan."}</p>
          </div>
        </div>
        ${statusMarkup("error", accessError)}
        ${statusMarkup("success", accessNotice)}
        <form class="form-grid" data-code-form>
          <div class="field">
            <label for="family-code">Kod</label>
            <input id="family-code" name="code" autocomplete="off" inputmode="text" placeholder="ABC12345">
          </div>
          <div class="row">
            <button class="secondary-button" type="submit" data-code-action="scoreboard">Visa poängtavla</button>
            ${isAuthed ? `<button class="ghost-button" type="submit" data-code-action="join">Gå med i familj</button>` : ""}
          </div>
        </form>
      </div>
    </section>
  `;
}

export function bindLanding(root, handlers) {
  const authPanel = root.querySelector("[data-auth-panel]");
  const authForm = root.querySelector("[data-auth-form]");
  const signupField = root.querySelector("[data-signup-field]");
  let authMode = "signin";

  root.querySelectorAll("[data-auth-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      authMode = button.dataset.authMode;
      root.querySelectorAll("[data-auth-mode]").forEach((modeButton) => {
        modeButton.classList.toggle("is-active", modeButton === button);
      });
      if (signupField) {
        signupField.hidden = authMode !== "signup";
        const input = signupField.querySelector("input");
        if (input) {
          input.required = authMode === "signup";
        }
      }
      authPanel?.querySelector("input[name='password']")?.setAttribute("autocomplete", authMode === "signup" ? "new-password" : "current-password");
    });
  });

  authForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(authForm);
    handlers.authSubmit({
      displayName: form.get("displayName"),
      email: form.get("email"),
      mode: authMode,
      password: form.get("password"),
    });
  });

  let codeAction = "scoreboard";
  root.querySelectorAll("[data-code-action]").forEach((button) => {
    button.addEventListener("click", () => {
      codeAction = button.dataset.codeAction;
    });
  });

  root.querySelector("[data-code-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    handlers.codeSubmit({
      action: codeAction,
      code: form.get("code"),
    });
  });

  root.querySelector("[data-focus-code]")?.addEventListener("click", () => {
    document.getElementById("family-code")?.focus();
    document.getElementById("start-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

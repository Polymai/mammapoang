import { POINT_PRESETS } from "../api/scores.js";
import { scoreboardUrl } from "../router.js";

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

function selectedFamily(state) {
  return state.families.find((family) => family.id === state.selectedFamilyId) || state.families[0] || null;
}

function familyOptions(state, family) {
  return state.families
    .map((item) => `<option value="${escapeHtml(item.id)}" ${item.id === family?.id ? "selected" : ""}>${escapeHtml(item.name)}</option>`)
    .join("");
}

function renderFamilyPanel(state, family) {
  const canEdit = family?.role === "owner";
  const familyInfo = family ? "Välj familj, dela kod och uppdatera namnet." : "En familj samlar barn, medlemmar och poäng.";

  if (!family) {
    return `
      <section class="surface">
        <div class="surface-header">
          <div>
            <p class="eyebrow">Familj</p>
            <div class="surface-title-row">
              <h2>Skapa första familjen</h2>
              <details class="info-popover">
                <summary aria-label="${escapeHtml(familyInfo)}" title="${escapeHtml(familyInfo)}">i</summary>
                <p>${escapeHtml(familyInfo)}</p>
              </details>
            </div>
          </div>
        </div>
        ${statusMarkup("error", state.errors.families)}
        <div class="stack">
          <form class="form-row" data-create-family-form>
            <div class="field">
              <label for="new-family">Ny familj</label>
              <input id="new-family" name="name" placeholder="Till exempel Familjen Lind">
            </div>
            <button class="primary-button" type="submit">Skapa</button>
          </form>
        </div>
      </section>
    `;
  }

  return `
    <section class="surface family-settings-surface wide-panel">
      <details class="family-accordion" ${state.errors.families ? "open" : ""}>
        <summary>
          <span class="family-accordion-title">
            <span class="eyebrow">Familj</span>
            <span class="family-accordion-name">${escapeHtml(family.name)}</span>
          </span>
          <span class="accordion-toggle">Inställningar</span>
        </summary>
        <div class="family-accordion-body">
          <div class="surface-title-row">
            <h3>Familjeinställningar</h3>
            <details class="info-popover">
              <summary aria-label="${escapeHtml(familyInfo)}" title="${escapeHtml(familyInfo)}">i</summary>
              <p>${escapeHtml(familyInfo)}</p>
            </details>
          </div>
          ${statusMarkup("error", state.errors.families)}
          <div class="stack">
            ${
              state.families.length > 1
                ? `<div class="field">
                    <label for="family-select">Vald familj</label>
                    <select id="family-select" data-family-select>${familyOptions(state, family)}</select>
                  </div>`
                : ""
            }
            <form class="form-row" data-update-family-form>
              <div class="field">
                <label for="family-name">Familjenamn</label>
                <input id="family-name" name="name" value="${escapeHtml(family.name)}" ${canEdit ? "" : "disabled"}>
              </div>
              <button class="secondary-button" type="submit" ${canEdit ? "" : "disabled"}>Spara</button>
            </form>
            <div class="family-row">
              <div>
                <div class="fine-print">Familjekod</div>
                <div class="family-code-value">${escapeHtml(family.code || "Kod saknas")}</div>
              </div>
              <div class="family-actions">
                <button class="secondary-button" type="button" data-share-code ${family.code ? "" : "disabled"}>Dela</button>
                <button class="ghost-button" type="button" data-copy-code ${family.code ? "" : "disabled"}>Kopiera kod</button>
              </div>
            </div>
            <form class="form-row" data-create-family-form>
              <div class="field">
                <label for="new-family">Ny familj</label>
                <input id="new-family" name="name" placeholder="Till exempel Familjen Lind">
              </div>
              <button class="primary-button" type="submit">Skapa</button>
            </form>
            <button class="danger-button" type="button" data-delete-family ${canEdit ? "" : "disabled"}>Ta bort familj</button>
          </div>
        </div>
      </details>
    </section>
  `;
}

function renderChildrenTitle(state) {
  if (!state.children.length) {
    return `
      <h2>Lägg till första barnet</h2>
      <p class="muted">Nästa steg är att lägga till ett barn.</p>
    `;
  }

  return `
    <h2>Lägg till och uppdatera</h2>
    <p class="muted">Barn som visas får plusknappar.</p>
  `;
}

function renderChildrenPanel(state, family) {
  if (!family) {
    return `
      <section class="surface">
        <div class="empty-state">
          <h2>Inga barn än</h2>
          <p class="muted">Skapa en familj först, lägg sedan till barn.</p>
        </div>
      </section>
    `;
  }

  const children = state.children
    .map(
      (child) => `
        <form class="child-row" data-update-child-form data-child-id="${escapeHtml(child.id)}">
          <div class="child-edit">
            <div class="field">
              <label>Barnets namn</label>
              <input name="name" value="${escapeHtml(child.name)}" required>
            </div>
            <div class="field">
              <label>Poängmål</label>
              <input name="targetPoints" type="number" min="1" value="${escapeHtml(child.targetPoints)}" required>
            </div>
            <label class="toggle-field">
              <input name="isActive" type="checkbox" ${child.isActive ? "checked" : ""}>
              <span class="toggle-switch" aria-hidden="true"></span>
              <span>Visa i poängknapparna</span>
            </label>
            <button class="ghost-button" type="submit">Spara ändringar</button>
          </div>
        </form>
      `
    )
    .join("");
  const childCount = state.children.length;
  const childSummary = childCount ? `${childCount} ${childCount === 1 ? "barn" : "barn"}` : "Lägg till barn";
  const shouldOpen = !childCount || Boolean(state.errors.children);

  return `
    <section class="surface compact-accordion-surface wide-panel">
      <details class="compact-accordion children-accordion" ${shouldOpen ? "open" : ""}>
        <summary>
          <span class="family-accordion-title">
            <span class="eyebrow">Barn</span>
            <span class="family-accordion-name">${escapeHtml(childSummary)}</span>
          </span>
          <span class="accordion-toggle">Hantera</span>
        </summary>
        <div class="compact-accordion-body">
          <div>
            ${renderChildrenTitle(state)}
          </div>
          ${statusMarkup("error", state.errors.children)}
          ${statusMarkup("success", state.notices.children)}
          <div class="stack">
            <form class="form-row" data-create-child-form>
              <div class="field">
                <label for="child-name">Barnets namn</label>
                <input id="child-name" name="name" placeholder="Till exempel Alma" required>
              </div>
              <button class="primary-button" type="submit">Lägg till</button>
            </form>
            ${
              state.loading.children
                ? `<div class="empty-state"><div class="loader"></div><p>Laddar barn...</p></div>`
                : children || `<div class="empty-state"><h3>Inga barn inlagda</h3><p class="muted">Lägg till ett barn för att börja ge poäng.</p></div>`
            }
          </div>
        </div>
      </details>
    </section>
  `;
}

function renderScoreButtons(state, family) {
  const activeChildren = state.children.filter((child) => child.isActive);
  if (!family) {
    return "";
  }

  const rows = activeChildren
    .map(
      (child) => `
        <div class="score-row">
          <div class="score-row-label">${escapeHtml(child.name)}</div>
          ${POINT_PRESETS.map((points) => `<button class="score-button" type="button" data-score-child="${escapeHtml(child.id)}" data-score-points="${points}">+${points}</button>`).join("")}
        </div>
      `
    )
    .join("");

  return `
    <section class="surface wide-panel">
      <div class="surface-header">
        <div>
          <p class="eyebrow">Pluspoäng</p>
          <h2>Stora knappar för rätt stund</h2>
          <p class="muted">Tryck direkt när något gick bra.</p>
        </div>
      </div>
      ${statusMarkup("error", state.errors.scores)}
      ${statusMarkup("success", state.notices.scores)}
      <div class="score-list">
        ${rows || `<div class="empty-state"><h3>Inga barn visas</h3><p class="muted">Slå på "Visa i poängknapparna" på ett barn.</p></div>`}
      </div>
    </section>
  `;
}

function renderScoreboard(state, family) {
  if (!family) {
    return "";
  }
  const rows = state.scoreboard
    .map(
      (row) => `
        <div class="board-row">
          <div>
            <div class="board-name">${escapeHtml(row.childName)}</div>
            <div class="fine-print">${escapeHtml(row.eventCount)} plusstunder</div>
          </div>
          <div class="board-points">${escapeHtml(row.totalPoints)} p</div>
        </div>
      `
    )
    .join("");

  return `
    <section class="surface wide-panel">
      <div class="surface-header">
        <div>
          <p class="eyebrow">Poängtavla</p>
          <h2>${escapeHtml(family.name)}</h2>
          <p class="muted">Summan uppdateras efter varje pluspoäng.</p>
        </div>
        <a class="ghost-button" href="#/scoreboard">Öppna helvy</a>
      </div>
      ${state.loading.scoreboard ? `<div class="empty-state"><div class="loader"></div><p>Laddar poäng...</p></div>` : `<div class="board-list">${rows || `<div class="empty-state"><h3>Inga poäng än</h3><p class="muted">Ge första pluspoängen med knapparna ovan.</p></div>`}</div>`}
    </section>
  `;
}

export function renderDashboard(state) {
  if (!state.session) {
    return `
      <section class="page">
        <div class="empty-state">
          <h1>Logga in för att se familjen</h1>
          <a class="primary-button" href="#/">Till start</a>
        </div>
      </section>
    `;
  }

  const family = selectedFamily(state);
  const dashboardContent = family
    ? `
        ${renderScoreButtons(state, family)}
        ${renderScoreboard(state, family)}
        ${renderChildrenPanel(state, family)}
        ${renderFamilyPanel(state, family)}
      `
    : `
        ${renderFamilyPanel(state, family)}
        ${renderChildrenPanel(state, family)}
      `;

  return `
    <section class="page dashboard-page">
      <div class="page-header">
        <p class="eyebrow">Hem för familjen</p>
        <h1>Ge poäng när vardagen klickar</h1>
        <p class="muted">Hantera familj, barn och poäng från samma vy.</p>
      </div>
      <div class="dashboard-grid">
        ${dashboardContent}
      </div>
    </section>
  `;
}

export function bindDashboard(root, handlers) {
  root.querySelector("[data-family-select]")?.addEventListener("change", (event) => {
    handlers.selectFamily(event.currentTarget.value);
  });

  root.querySelector("[data-create-family-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    handlers.createFamily(new FormData(event.currentTarget).get("name"));
  });

  root.querySelector("[data-update-family-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    handlers.updateFamily(new FormData(event.currentTarget).get("name"));
  });

  root.querySelector("[data-delete-family]")?.addEventListener("click", () => {
    handlers.deleteFamily();
  });

  root.querySelector("[data-copy-code]")?.addEventListener("click", () => {
    handlers.copyFamilyCode();
  });

  root.querySelector("[data-share-code]")?.addEventListener("click", () => {
    handlers.shareFamilyCode();
  });

  root.querySelector("[data-create-child-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    handlers.createChild(new FormData(event.currentTarget).get("name"));
  });

  root.querySelectorAll("[data-update-child-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      handlers.updateChild(form.dataset.childId, {
        isActive: formData.get("isActive") === "on",
        name: formData.get("name"),
        targetPoints: formData.get("targetPoints"),
      });
    });
  });

  root.querySelectorAll("[data-score-child]").forEach((button) => {
    button.addEventListener("click", () => {
      handlers.addScore(button.dataset.scoreChild, button.dataset.scorePoints);
    });
  });
}

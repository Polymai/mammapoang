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

function boardRows(rows) {
  return rows
    .map(
      (row, index) => `
        <div class="board-row">
          <div>
            <div class="board-name">${index + 1}. ${escapeHtml(row.childName)}</div>
            <div class="fine-print">${escapeHtml(row.eventCount)} plusstunder</div>
          </div>
          <div class="board-points">${escapeHtml(row.totalPoints)} p</div>
        </div>
      `
    )
    .join("");
}

export function renderScoreboard(state) {
  const code = state.route.query.code || "";
  const family = selectedFamily(state);
  const publicBoard = state.publicScoreboard;
  const isPublic = Boolean(code);
  const title = isPublic ? publicBoard?.workspaceName || "Publik poängtavla" : family?.name || "Poängtavla";
  const rows = isPublic ? publicBoard?.rows || [] : state.scoreboard;

  return `
    <section class="page">
      <div class="page-header">
        <p class="eyebrow">${isPublic ? "Delad med kod" : "Familjens ställning"}</p>
        <h1>${escapeHtml(title)}</h1>
      </div>
      <div class="dashboard-grid">
        <section class="surface wide-panel">
          <div class="surface-header">
            <div>
              <h2>Poäng just nu</h2>
            </div>
          </div>
          ${
            state.loading.scoreboard
              ? `<div class="empty-state"><div class="loader"></div><p>Laddar poängtavla...</p></div>`
              : `<div class="board-list">${boardRows(rows) || `<div class="empty-state"><h3>Inga poäng att visa</h3><p class="muted">Kontrollera koden eller ge första poängen i familjevyn.</p></div>`}</div>`
          }
        </section>
        <section class="surface compact-accordion-surface wide-panel">
          <details class="compact-accordion" ${state.errors.scoreboard ? "open" : ""}>
            <summary>
              <span>Sök med kod</span>
              <span class="accordion-toggle">Öppna</span>
            </summary>
            <div class="compact-accordion-body">
              ${statusMarkup("error", state.errors.scoreboard)}
              <form class="form-row" data-scoreboard-code-form>
                <div class="field">
                  <label for="scoreboard-code">Kod</label>
                  <input id="scoreboard-code" name="code" autocomplete="off" value="${escapeHtml(code)}" placeholder="ABC12345">
                </div>
                <button class="primary-button" type="submit">Visa</button>
              </form>
              ${
                state.session && family
                  ? `<a class="ghost-button" href="#/dashboard">Till familjevyn</a>`
                  : `<a class="ghost-button" href="#/">Till start</a>`
              }
            </div>
          </details>
        </section>
      </div>
    </section>
  `;
}

export function bindScoreboard(root, handlers) {
  root.querySelector("[data-scoreboard-code-form]")?.addEventListener("submit", (event) => {
    event.preventDefault();
    handlers.openCode(new FormData(event.currentTarget).get("code"));
  });
}

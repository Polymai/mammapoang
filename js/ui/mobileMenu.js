import { setState } from "../state.js";

let menuButton;
let panel;

export function initMobileMenu() {
  menuButton = document.getElementById("menu-toggle");
  panel = document.getElementById("mobile-panel");
  if (!menuButton || !panel) {
    return;
  }

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") !== "true";
    setState({ mobileMenuOpen: isOpen });
  });

  panel.querySelectorAll("[data-mobile-nav]").forEach((link) => {
    link.addEventListener("click", () => {
      setState({ mobileMenuOpen: false });
    });
  });
}

export function syncMobileMenu(state) {
  if (!menuButton || !panel) {
    return;
  }
  const isOpen = Boolean(state.mobileMenuOpen);
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Stäng meny" : "Öppna meny");
  panel.hidden = !isOpen;
  document.body.classList.toggle("menu-open", isOpen);
}

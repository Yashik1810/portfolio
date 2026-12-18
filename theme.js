"use strict";

(() => {
  const preferenceKey = "yashik-portfolio-theme";
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  let preference;
  try {
    preference = localStorage.getItem(preferenceKey);
  } catch {
    // The site can still switch themes when local storage is unavailable.
  }

  function applyTheme() {
    const dark = preference === "dark" || (preference !== "light" && systemTheme.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#151714" : "#f7f7f0");
    for (const button of document.querySelectorAll("[data-theme-toggle]")) {
      button.setAttribute("aria-pressed", String(dark));
      button.title = dark ? "Switch to light mode" : "Switch to dark mode";
      button.querySelector("[data-theme-icon]").textContent = dark ? "☀" : "☾";
    }
  }

  applyTheme();
  systemTheme.addEventListener("change", applyTheme);
  document.addEventListener("DOMContentLoaded", () => {
    applyTheme();
    for (const button of document.querySelectorAll("[data-theme-toggle]")) {
      button.addEventListener("click", () => {
        preference = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.setItem(preferenceKey, preference);
        } catch {
          // The current page keeps the selection without storage.
        }
        applyTheme();
      });
    }
  });
})();

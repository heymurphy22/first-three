/* ==================================================
   FIRST THREE — UNIVERSAL DARK MODE
   Works with dynamically moved navigation buttons.
================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "firstThreeTheme";
  const root = document.documentElement;

  function readTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "dark"
        ? "dark"
        : "light";
    } catch (error) {
      return "light";
    }
  }

  function applyTheme(theme) {
    const dark = theme === "dark";

    root.setAttribute("data-theme", dark ? "dark" : "light");

    if (!dark) {
      root.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem(STORAGE_KEY, dark ? "dark" : "light");
    } catch (error) {
      console.warn("Theme preference could not be saved.");
    }

    updateThemeButton();

    const meta = document.querySelector('meta[name="theme-color"]');

    if (meta) {
      meta.content = dark ? "#101114" : "#123d30";
    }

    window.dispatchEvent(
      new CustomEvent("firstthree:themechange", {
        detail: { theme: dark ? "dark" : "light" }
      })
    );
  }

  function updateThemeButton() {
    const button = document.getElementById("theme-toggle");
    if (!button) return;

    const dark = root.getAttribute("data-theme") === "dark";

    button.textContent = dark ? "☀ LIGHT MODE" : "☾ DARK MODE";

    button.setAttribute("type", "button");
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  // Apply the saved theme immediately.
  applyTheme(readTheme());

  // Delegated event handling: works even if navigation moves
  // the theme button after this script has loaded.
  document.addEventListener("click", function (event) {
    const button = event.target.closest("#theme-toggle");

    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const dark = root.getAttribute("data-theme") === "dark";

    applyTheme(dark ? "light" : "dark");
  }, true);

  // Keep other open tabs synchronized.
  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
      applyTheme(event.newValue === "dark" ? "dark" : "light");
    }
  });

  // Keep the button label correct if navigation rebuilds it.
  const observer = new MutationObserver(updateThemeButton);

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  console.log("FIRST THREE: Dark mode initialized.");
})();

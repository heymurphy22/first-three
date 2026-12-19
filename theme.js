/* ============================================
   FIRST THREE — UNIVERSAL THEME CONTROLLER
   Reliable delegated theme toggle for all pages.
============================================ */

(function () {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "firstThreeTheme";

  function getTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "dark"
        ? "dark"
        : "light";
    } catch (error) {
      return "light";
    }
  }

  function updateButton() {
    const button = document.getElementById("theme-toggle");
    if (!button) return;

    const dark = root.getAttribute("data-theme") === "dark";

    button.replaceChildren();

    const icon = document.createElement("span");
    icon.className = "theme-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = dark ? "☀" : "☾";

    const label = document.createElement("span");
    label.className = "theme-text";
    label.textContent = dark ? "LIGHT MODE" : "DARK MODE";

    button.append(icon, label);

    button.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode"
    );

    button.setAttribute("aria-pressed", String(dark));

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        "content",
        dark ? "#101114" : "#123d30"
      );
    }
  }

  function setTheme(theme) {
    const selected = theme === "dark" ? "dark" : "light";

    if (selected === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem(STORAGE_KEY, selected);
    } catch (error) {
      console.warn("FIRST THREE: Could not save theme preference.");
    }

    updateButton();
  }

  // Apply the saved preference immediately.
  setTheme(getTheme());

  // Use delegated handling so moving the button into the
  // responsive navigation menu cannot break the click event.
  document.addEventListener("click", function (event) {
    const button = event.target.closest("#theme-toggle");

    if (!button) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const currentlyDark =
      root.getAttribute("data-theme") === "dark";

    setTheme(currentlyDark ? "light" : "dark");
  }, true);

  // Synchronize theme changes across open First Three tabs.
  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
      setTheme(event.newValue === "dark" ? "dark" : "light");
    }
  });

  console.log("FIRST THREE: Universal theme controller initialized.");
})();

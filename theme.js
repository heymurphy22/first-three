/* ============================================
   FIRST THREE — UNIVERSAL THEME CONTROLLER
   One working theme toggle across every page.
============================================ */

(function () {
  "use strict";

  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");

  if (!button) {
    console.warn("FIRST THREE: Theme button not found.");
    return;
  }

  function getTheme() {
    try {
      return localStorage.getItem("firstThreeTheme") || "light";
    } catch (error) {
      return "light";
    }
  }

  function updateButton() {
    const dark = root.getAttribute("data-theme") === "dark";

    button.replaceChildren();

    const icon = document.createElement("span");
    icon.className = "theme-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = dark ? "☀" : "☾";

    const label = document.createElement("span");
    label.className = "theme-text";
    label.textContent = dark ? "LIGHT MODE" : "DARK MODE";

    button.appendChild(icon);
    button.appendChild(label);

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
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem("firstThreeTheme", theme);
    } catch (error) {
      console.warn("FIRST THREE: Theme preference could not be saved.");
    }

    updateButton();
  }

  // Capture the click before older page-specific handlers.
  // This prevents two separate theme handlers from fighting each other.
  button.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    const dark = root.getAttribute("data-theme") === "dark";

    setTheme(dark ? "light" : "dark");
  }, true);

  // Apply saved theme on page load.
  setTheme(getTheme());

  // Keep multiple open First Three tabs synchronized.
  window.addEventListener("storage", function (event) {
    if (event.key === "firstThreeTheme") {
      setTheme(event.newValue === "dark" ? "dark" : "light");
    }
  });

  console.log("FIRST THREE THEME INITIALIZED");
})();

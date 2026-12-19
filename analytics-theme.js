/* =====================================================
   FIRST THREE — ANALYTICS-ONLY THEME CONTROLLER
   Dedicated dark mode for the Analytics page.
   Does not modify the universal theme controller.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;
  const STORAGE_KEY = "firstThreeTheme";

  function getSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY) === "dark"
        ? "dark"
        : "light";
    } catch (error) {
      return "light";
    }
  }

  function getCurrentTheme() {
    return root.getAttribute("data-theme") === "dark"
      ? "dark"
      : "light";
  }

  function updateButton() {
    const button = document.getElementById("theme-toggle");
    if (!button) return;

    const dark = getCurrentTheme() === "dark";

    button.replaceChildren();

    const icon = document.createElement("span");
    icon.className = "theme-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = dark ? "☀" : "☾";

    const label = document.createElement("span");
    label.className = "theme-text";
    label.textContent = dark ? "LIGHT MODE" : "DARK MODE";

    button.append(icon, label);

    button.type = "button";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode"
    );
  }

  function setTheme(theme) {
    const dark = theme === "dark";

    if (dark) {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    root.style.colorScheme = dark ? "dark" : "light";

    try {
      localStorage.setItem(
        STORAGE_KEY,
        dark ? "dark" : "light"
      );
    } catch (error) {
      console.warn("Analytics theme preference could not be saved.");
    }

    const meta = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (meta) {
      meta.setAttribute(
        "content",
        dark ? "#101114" : "#123d30"
      );
    }

    updateButton();

    window.dispatchEvent(
      new CustomEvent("firstthree:themechange", {
        detail: { theme: dark ? "dark" : "light" }
      })
    );
  }

  // Apply the saved theme.
  setTheme(getSavedTheme());

  // Listen at document level so moving the button
  // does not disconnect its click behavior.
  document.addEventListener("click", function (event) {
    const target = event.target;

    if (!(target instanceof Element)) return;

    const button = target.closest("#theme-toggle");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    setTheme(
      getCurrentTheme() === "dark" ? "light" : "dark"
    );
  }, true);

  // Keep the label correct if navigation moves or rebuilds the button.
  const observer = new MutationObserver(function () {
    updateButton();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  // Keep open tabs synchronized.
  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) {
      setTheme(event.newValue === "dark" ? "dark" : "light");
    }
  });

  console.log("FIRST THREE: Analytics-only theme ready.");
})();

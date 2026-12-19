/* =====================================================
   FIRST THREE — PERMANENT DARK THEME
   No light mode. No theme button. No observers.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;

  // Permanently enable dark mode.
  root.setAttribute("data-theme", "dark");
  root.style.colorScheme = "dark";

  // Set browser theme color.
  const meta = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (meta) {
    meta.content = "#101114";
  }

  // Remove any remaining theme controls.
  function removeThemeButtons() {
    document.querySelectorAll(
      "#theme-toggle, .theme-toggle"
    ).forEach(button => button.remove());
  }

  removeThemeButtons();

  console.log("FIRST THREE: Permanent dark mode enabled.");
})();

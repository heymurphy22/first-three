/* =====================================================
   FIRST THREE — PERMANENT DARK THEME
   Black and gold. No light mode. No theme toggle.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;

  // Permanently enforce dark mode.
  root.setAttribute("data-theme", "dark");
  root.style.colorScheme = "dark";

  // Set browser address-bar color.
  const themeColor = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (themeColor) {
    themeColor.setAttribute("content", "#101114");
  }

  // Remove any remaining theme buttons.
  document.querySelectorAll(
    "#theme-toggle, .theme-toggle"
  ).forEach(button => button.remove());

  console.log("FIRST THREE: Permanent dark theme active.");
})();

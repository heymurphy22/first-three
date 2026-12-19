/* =====================================================
   FIRST THREE — PERMANENT DARK THEME
   Black and gold. No light mode. No theme toggle.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;

  // Permanently apply dark mode.
  root.setAttribute("data-theme", "dark");
  root.style.colorScheme = "dark";

  // Set the browser address-bar theme color.
  const themeColor = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (themeColor) {
    themeColor.setAttribute("content", "#101114");
  }

  // Remove any leftover theme-toggle buttons.
  document.querySelectorAll(
    "#theme-toggle, .theme-toggle"
  ).forEach(button => button.remove());

  console.log("FIRST THREE: Permanent dark theme active.");
})();

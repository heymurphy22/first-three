/* =====================================================
   FIRST THREE — PERMANENT DARK THEME
   No light mode. No theme button. No saved preference.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;

  function enforceDarkTheme() {
    root.setAttribute("data-theme", "dark");
    root.style.colorScheme = "dark";

    const meta = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (meta) {
      meta.setAttribute("content", "#101114");
    }

    document.querySelectorAll(
      "#theme-toggle, .theme-toggle"
    ).forEach(button => button.remove());
  }

  enforceDarkTheme();

  // Prevent other scripts from restoring light mode or the button.
  const observer = new MutationObserver(enforceDarkTheme);

  observer.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"],
    childList: true,
    subtree: true
  });

  console.log("FIRST THREE: Permanent dark theme active.");
})();

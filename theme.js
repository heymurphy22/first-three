/* =====================================================
   FIRST THREE — PERMANENT DARK THEME
   Dark mode is now the only available appearance.
   No toggle. No light mode. No saved preference.
   ===================================================== */

(function () {
  "use strict";

  const root = document.documentElement;

  function enforceDarkMode() {
    if (root.getAttribute("data-theme") !== "dark") {
      root.setAttribute("data-theme", "dark");
    }

    root.style.colorScheme = "dark";

    const meta = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (meta) {
      meta.setAttribute("content", "#101114");
    }

    // Remove any old theme toggle left in the page.
    document.querySelectorAll("#theme-toggle, .theme-toggle").forEach(
      button => button.remove()
    );
  }

  // Apply immediately.
  enforceDarkMode();

  // Keep dark mode enforced if another script changes it.
  const themeObserver = new MutationObserver(enforceDarkMode);

  themeObserver.observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });

  // Remove theme buttons if navigation or another script
  // attempts to insert them later.
  const pageObserver = new MutationObserver(enforceDarkMode);

  pageObserver.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  console.log("FIRST THREE: Permanent dark theme enabled.");
})();

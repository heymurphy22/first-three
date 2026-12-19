// ============================================
// FIRST THREE — SHARED LIGHT / DARK MODE
// One consistent theme control across all pages.
// Preserves the button's existing position.
// ============================================

(function () {
  const root = document.documentElement;
  const button = document.getElementById("theme-toggle");

  if (!button) {
    console.warn("First Three: Theme button not found.");
    return;
  }

  // Read the saved preference.
  function getSavedTheme() {
    try {
      return localStorage.getItem("firstThreeTheme") || "light";
    } catch (error) {
      return "light";
    }
  }

  // Apply the saved theme.
  function applyTheme(theme) {
    if (theme === "dark") {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }

    try {
      localStorage.setItem("firstThreeTheme", theme);
    } catch (error) {}

    updateButton();
  }

  // Give every page the exact same button content.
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

    button.append(icon, label);

    button.setAttribute(
      "aria-label",
      dark ? "Switch to light mode" : "Switch to dark mode"
    );

    button.setAttribute("aria-pressed", String(dark));

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        "content",
        dark ? "#101114" : "#123d30"
      );
    }
  }

  // Replace the existing button to remove old page-specific
  // click handlers while keeping its exact position.
  const sharedButton = button.cloneNode(false);
  sharedButton.id = "theme-toggle";
  sharedButton.className = button.className || "theme-toggle";
  sharedButton.type = "button";
  button.replaceWith(sharedButton);

  // Apply identical styling without changing header layout.
  const style = document.createElement("style");

  style.textContent = `
    #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 7px !important;
      width: 132px !important;
      min-width: 132px !important;
      height: 38px !important;
      min-height: 38px !important;
      padding: 0 10px !important;
      border: 1px solid rgba(255,255,255,.35) !important;
      border-radius: 7px !important;
      color: #fff !important;
      background: rgba(255,255,255,.08) !important;
      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .7px !important;
      line-height: 1 !important;
      white-space: nowrap !important;
      cursor: pointer !important;
      margin: 0 !important;
    }

    #theme-toggle:hover {
      background: rgba(255,255,255,.18) !important;
    }

    #theme-toggle .theme-icon {
      display: inline-block !important;
      font-size: 15px !important;
      line-height: 1 !important;
    }

    #theme-toggle .theme-text {
      display: inline-block !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .7px !important;
    }

    @media (max-width: 600px) {
      #theme-toggle {
        width: 132px !important;
        min-width: 132px !important;
        height: 34px !important;
        min-height: 34px !important;
      }
    }
  `;

  document.head.appendChild(style);

  // One shared click handler.
  sharedButton.addEventListener("click", function () {
    const currentlyDark =
      root.getAttribute("data-theme") === "dark";

    applyTheme(currentlyDark ? "light" : "dark");
  });

  // Restore saved preference and render the button.
  applyTheme(getSavedTheme());
})();

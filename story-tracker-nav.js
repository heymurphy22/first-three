// ============================================
// FIRST THREE — SHARED SITE NAVIGATION
// Used on HOME, STORY TRACKER, and ARCHIVE
// ============================================

(function () {
  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");
  const brand = header.querySelector(".brand");
  const edition = header.querySelector(".edition-label");

  // Create or reuse the navigation container.
  let actions = header.querySelector(".header-actions");

  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    actions.setAttribute("aria-label", "Main navigation");

    if (themeButton) {
      header.insertBefore(actions, themeButton);
      actions.appendChild(themeButton);
    } else {
      header.appendChild(actions);
    }
  }

  // Remove old navigation links while preserving dark mode.
  actions.querySelectorAll("a").forEach(link => link.remove());

  // Standard navigation shared by every page.
  const links = [
    { label: "HOME", href: "index.html" },
    { label: "STORY TRACKER", href: "story-tracker.html" },
    { label: "ARCHIVE", href: "archive.html" }
  ];

  const currentPage = location.pathname.split("/").pop() || "index.html";

  links.forEach(item => {
    const link = document.createElement("a");
    link.href = item.href;
    link.textContent = item.label;
    link.className = "site-nav-button";

    if (currentPage === item.href) {
      link.setAttribute("aria-current", "page");
    }

    actions.appendChild(link);
  });

  // Keep dark mode as the final navigation button.
  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  // Consistent header sizing without changing page content.
  const style = document.createElement("style");

  style.textContent = `
    .header-inner {
      display: flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
      gap: 12px !important;
    }

    .brand {
      flex-shrink: 0 !important;
    }

    .edition-label {
      white-space: nowrap !important;
    }

    .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      gap: 8px !important;
      flex-shrink: 0 !important;
      margin-left: auto !important;
    }

    .site-nav-button,
    .header-actions #theme-toggle,
    .header-actions .theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      width: 108px !important;
      min-width: 108px !important;
      height: 38px !important;
      min-height: 38px !important;
      padding: 0 7px !important;
      border: 1px solid rgba(255,255,255,.35) !important;
      border-radius: 7px !important;
      color: white !important;
      background: rgba(255,255,255,.08) !important;
      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .65px !important;
      line-height: 1 !important;
      text-align: center !important;
      text-decoration: none !important;
      white-space: nowrap !important;
      cursor: pointer !important;
      flex: 0 0 108px !important;
      margin: 0 !important;
    }

    .site-nav-button:hover,
    .header-actions #theme-toggle:hover,
    .header-actions .theme-toggle:hover {
      background: rgba(255,255,255,.18) !important;
    }

    .site-nav-button[aria-current="page"] {
      border-color: rgba(255,255,255,.7) !important;
      background: rgba(255,255,255,.16) !important;
    }

    .header-actions #theme-toggle span {
      white-space: nowrap !important;
    }

    @media (max-width: 700px) {
      .header-inner {
        gap: 6px !important;
        padding-left: 10px !important;
        padding-right: 10px !important;
      }

      .edition-label {
        display: none !important;
      }

      .brand {
        gap: 5px !important;
      }

      .brand-name {
        font-size: 10px !important;
        letter-spacing: 1px !important;
      }

      .brand-mark {
        width: 32px !important;
        height: 32px !important;
        font-size: 20px !important;
      }

      .header-actions {
        gap: 4px !important;
      }

      .site-nav-button,
      .header-actions #theme-toggle,
      .header-actions .theme-toggle {
        width: 66px !important;
        min-width: 66px !important;
        height: 34px !important;
        min-height: 34px !important;
        padding: 0 3px !important;
        font-size: 6.5px !important;
        letter-spacing: .15px !important;
        flex: 0 0 66px !important;
      }
    }
  `;

  document.head.appendChild(style);
})();

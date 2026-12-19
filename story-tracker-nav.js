/* ============================================
   FIRST THREE — FIXED SHARED HEADER
   One consistent header across all pages.
   Gold navigation. No layout shifting.
   ============================================ */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");

  // Find or create the shared navigation container.
  let actions = header.querySelector(".header-actions");

  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    actions.setAttribute("aria-label", "Main navigation");

    if (themeButton && themeButton.parentElement === header) {
      header.insertBefore(actions, themeButton);
    } else {
      header.appendChild(actions);
    }
  }

  // Remove the previous navigation links, not the theme button.
  actions.querySelectorAll("a").forEach(link => link.remove());

  // Standard navigation order on every page.
  const links = [
    { label: "HOME", href: "index.html" },
    { label: "STORY TRACKER", href: "story-tracker.html" },
    { label: "ARCHIVE", href: "archive.html" }
  ];

  let currentPage = window.location.pathname.split("/").pop();
  if (!currentPage) currentPage = "index.html";

  links.forEach(item => {
    const link = document.createElement("a");

    link.href = item.href;
    link.textContent = item.label;
    link.className = "site-nav-button";

    if (
      currentPage === item.href ||
      (currentPage === "" && item.href === "index.html")
    ) {
      link.setAttribute("aria-current", "page");
    }

    actions.appendChild(link);
  });

  // Always keep the theme button last.
  if (themeButton) {
    actions.appendChild(themeButton);
  }

  // Remove an earlier copy of this stylesheet if the script runs again.
  const oldStyle = document.getElementById("first-three-fixed-header");
  if (oldStyle) oldStyle.remove();

  const style = document.createElement("style");
  style.id = "first-three-fixed-header";

  style.textContent = `
    /* =====================================
       HEADER — SAME SIZE ON EVERY PAGE
       ===================================== */

    .site-header,
    header {
      box-sizing: border-box !important;
      width: 100% !important;
    }

    .header-inner {
      box-sizing: border-box !important;
      width: 100% !important;
      max-width: 1200px !important;
      height: 88px !important;
      min-height: 88px !important;
      margin: 0 auto !important;
      padding: 0 28px !important;

      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: flex-start !important;
      flex-wrap: nowrap !important;
      gap: 14px !important;
    }

    .header-inner > .brand {
      flex: 0 0 auto !important;
      margin: 0 !important;
      white-space: nowrap !important;
    }

    .header-inner > .edition-label {
      flex: 0 0 auto !important;
      margin: 0 0 0 auto !important;
      white-space: nowrap !important;
    }

    /* =====================================
       NAVIGATION POSITION
       ===================================== */

    .header-inner .header-actions {
      box-sizing: border-box !important;
      display: flex !important;
      flex: 0 0 auto !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;

      gap: 7px !important;
      margin: 0 0 0 auto !important;
      padding: 0 !important;

      position: relative !important;
      transform: none !important;
    }

    .header-inner > .edition-label + .header-actions {
      margin-left: 14px !important;
    }

    /* =====================================
       GOLD BUTTON DESIGN
       ===================================== */

    .header-inner .site-nav-button,
    .header-inner .header-actions #theme-toggle,
    .header-inner .header-actions .theme-toggle {
      box-sizing: border-box !important;

      display: inline-flex !important;
      flex: 0 0 108px !important;

      align-items: center !important;
      justify-content: center !important;

      width: 108px !important;
      min-width: 108px !important;
      max-width: 108px !important;

      height: 38px !important;
      min-height: 38px !important;
      max-height: 38px !important;

      margin: 0 !important;
      padding: 0 6px !important;

      border: 1px solid #c7a66b !important;
      border-radius: 6px !important;

      color: #e2c58f !important;
      background: rgba(199, 166, 107, .10) !important;

      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .55px !important;
      line-height: 1 !important;

      text-align: center !important;
      text-decoration: none !important;
      white-space: nowrap !important;

      cursor: pointer !important;

      transform: none !important;
      box-shadow: none !important;

      transition:
        background-color .18s ease,
        border-color .18s ease,
        color .18s ease !important;
    }

    /* Gold hover without moving the buttons. */
    .header-inner .site-nav-button:hover,
    .header-inner .header-actions #theme-toggle:hover,
    .header-inner .header-actions .theme-toggle:hover {
      color: #f5dfb5 !important;
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
      transform: none !important;
    }

    /* Highlight the current page. */
    .header-inner .site-nav-button[aria-current="page"] {
      color: #f5dfb5 !important;
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
    }

    .header-inner #theme-toggle .theme-icon {
      font-size: 14px !important;
      line-height: 1 !important;
    }

    .header-inner #theme-toggle .theme-text {
      font-size: 9px !important;
      line-height: 1 !important;
      white-space: nowrap !important;
    }

    /* =====================================
       MOBILE — FIXED, COMPACT HEADER
       ===================================== */

    @media (max-width: 700px) {
      .header-inner {
        height: 76px !important;
        min-height: 76px !important;
        padding: 0 10px !important;
        gap: 8px !important;
      }

      .header-inner > .edition-label {
        display: none !important;
      }

      .header-inner > .brand {
        gap: 5px !important;
        flex: 0 0 auto !important;
      }

      .header-inner .brand-mark {
        width: 32px !important;
        min-width: 32px !important;
        height: 32px !important;
        min-height: 32px !important;
        font-size: 20px !important;
      }

      .header-inner .brand-name {
        font-size: 9px !important;
        letter-spacing: .7px !important;
      }

      .header-inner .header-actions {
        gap: 4px !important;
        margin-left: auto !important;
      }

      .header-inner .site-nav-button,
      .header-inner .header-actions #theme-toggle,
      .header-inner .header-actions .theme-toggle {
        flex: 0 0 66px !important;
        width: 66px !important;
        min-width: 66px !important;
        max-width: 66px !important;

        height: 34px !important;
        min-height: 34px !important;
        max-height: 34px !important;

        padding: 0 2px !important;
        font-size: 6.5px !important;
        letter-spacing: .1px !important;
      }

      .header-inner #theme-toggle .theme-icon {
        font-size: 11px !important;
      }

      .header-inner #theme-toggle .theme-text {
        font-size: 6.5px !important;
      }
    }

    @media (max-width: 430px) {
      .header-inner .brand-name {
        display: none !important;
      }

      .header-inner {
        gap: 6px !important;
        padding-left: 8px !important;
        padding-right: 8px !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: FIXED SHARED HEADER INITIALIZED");
})();

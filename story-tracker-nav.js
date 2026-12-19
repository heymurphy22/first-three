/* =====================================================
   FIRST THREE — UNIVERSAL NAVIGATION
   Stable desktop and mobile layout
   ===================================================== */

(function () {
  "use strict";

  if (window.firstThreeNavigationLoaded) return;
  window.firstThreeNavigationLoaded = true;

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");
  let actions = header.querySelector(".header-actions");

  /* Create navigation container if missing */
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

  /* Remove old navigation links, not the theme button */
  actions.querySelectorAll("a").forEach(link => link.remove());

  /* Standard navigation */
  const links = [
    { label: "HOME", href: "index.html" },
    { label: "STORY TRACKER", href: "story-tracker.html" },
    { label: "ARCHIVE", href: "archive.html" }
  ];

  let currentPage = location.pathname.split("/").pop();
  if (!currentPage || currentPage === "") {
    currentPage = "index.html";
  }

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

  /* Keep theme button last */
  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  /* Remove any previous navigation styling */
  document.getElementById("first-three-navigation-style")?.remove();

  const style = document.createElement("style");
  style.id = "first-three-navigation-style";

  style.textContent = `
    /* HEADER STRUCTURE */

    .header-inner {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 16px !important;
      min-width: 0 !important;
    }

    .header-inner > .brand {
      flex: 0 0 auto !important;
      min-width: 0 !important;
    }

    .header-inner > .edition-label {
      flex: 1 1 auto !important;
      text-align: center !important;
      white-space: nowrap !important;
    }

    /* NAVIGATION ROW */

    .header-inner .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      flex: 0 0 auto !important;
      gap: 8px !important;
      min-width: 0 !important;
      margin-left: auto !important;
    }

    /* ALL FOUR BUTTONS */

    .header-inner .header-actions .site-nav-button,
    .header-inner .header-actions #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex: 0 0 auto !important;
      height: 38px !important;
      min-height: 38px !important;
      width: auto !important;
      min-width: 0 !important;
      margin: 0 !important;
      padding: 0 12px !important;

      border: 1px solid #bd9b5d !important;
      border-radius: 6px !important;

      background: rgba(189,155,93,.10) !important;
      color: #f0d49a !important;

      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .7px !important;
      line-height: 1 !important;
      text-align: center !important;
      text-decoration: none !important;
      white-space: nowrap !important;

      cursor: pointer !important;
      transition: background .18s ease, border-color .18s ease !important;
    }

    .header-inner .header-actions .site-nav-button:nth-of-type(1) {
      min-width: 78px !important;
    }

    .header-inner .header-actions .site-nav-button:nth-of-type(2) {
      min-width: 116px !important;
    }

    .header-inner .header-actions .site-nav-button:nth-of-type(3) {
      min-width: 86px !important;
    }

    .header-inner .header-actions #theme-toggle {
      min-width: 122px !important;
      gap: 7px !important;
    }

    /* HOVER AND ACTIVE */

    .header-inner .header-actions .site-nav-button:hover,
    .header-inner .header-actions #theme-toggle:hover {
      background: rgba(189,155,93,.25) !important;
      border-color: #e4c47f !important;
    }

    .header-inner .header-actions .site-nav-button[aria-current="page"] {
      background: #bd9b5d !important;
      color: #171717 !important;
      border-color: #bd9b5d !important;
    }

    .header-inner .header-actions #theme-toggle .theme-icon {
      display: inline-block !important;
      font-size: 15px !important;
      line-height: 1 !important;
    }

    .header-inner .header-actions #theme-toggle .theme-text {
      display: inline-block !important;
      font-size: 9px !important;
      white-space: nowrap !important;
    }

    /* TABLET AND MOBILE */

    @media (max-width: 760px) {
      .header-inner {
        display: flex !important;
        flex-wrap: wrap !important;
        justify-content: space-between !important;
        gap: 12px !important;
        padding: 13px 12px !important;
      }

      .header-inner > .brand {
        flex: 1 1 auto !important;
      }

      .header-inner > .edition-label {
        display: none !important;
      }

      .header-inner .header-actions {
        display: grid !important;
        grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
        width: 100% !important;
        flex: 1 1 100% !important;
        gap: 6px !important;
        margin: 0 !important;
      }

      .header-inner .header-actions .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 37px !important;
        min-height: 37px !important;
        padding: 0 3px !important;
        font-size: 8px !important;
        letter-spacing: .25px !important;
        flex: initial !important;
      }

      .header-inner .header-actions #theme-toggle {
        gap: 3px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-icon {
        font-size: 12px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-text {
        font-size: 7px !important;
        letter-spacing: 0 !important;
      }
    }

    /* SMALL PHONES */

    @media (max-width: 380px) {
      .header-inner .header-actions {
        gap: 4px !important;
      }

      .header-inner .header-actions .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        font-size: 7px !important;
        padding: 0 2px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-text {
        font-size: 6px !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: Navigation initialized.");
})();

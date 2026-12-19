/* ==================================================
   FIRST THREE — CLEAN SHARED NAVIGATION
   One responsive layout for all three pages.
   ================================================== */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");
  let actions = header.querySelector(".header-actions");

  /* Create the navigation container if necessary */
  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    actions.setAttribute("aria-label", "Main navigation");
    header.appendChild(actions);
  }

  /* Remove old navigation links only */
  actions.querySelectorAll("a").forEach(link => link.remove());

  /* Put the theme button inside the navigation */
  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  /* Create the three navigation links */
  const links = [
    ["HOME", "index.html"],
    ["STORY TRACKER", "story-tracker.html"],
    ["ARCHIVE", "archive.html"]
  ];

  const currentPage =
    location.pathname.split("/").pop() || "index.html";

  links.forEach(([label, href]) => {
    const link = document.createElement("a");

    link.className = "site-nav-button";
    link.href = href;
    link.textContent = label;

    if (currentPage === href) {
      link.setAttribute("aria-current", "page");
    }

    actions.appendChild(link);
  });

  /* Remove any previous injected navigation stylesheet */
  document.getElementById("first-three-nav-style")?.remove();

  const style = document.createElement("style");
  style.id = "first-three-nav-style";

  style.textContent = `

    /* DESKTOP HEADER */

    .header-inner {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 20px !important;
      min-width: 0 !important;
    }

    .header-inner .brand {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    .header-inner .edition-label {
      flex: 1 1 auto !important;
      text-align: center !important;
      white-space: nowrap !important;
    }

    .header-inner .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex: 0 1 auto !important;
      flex-wrap: nowrap !important;
      gap: 8px !important;
      margin-left: auto !important;
      min-width: 0 !important;
    }

    /* ALL NAVIGATION BUTTONS */

    .header-inner .header-actions .site-nav-button,
    html body .header-inner .header-actions #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex: 0 1 auto !important;
      width: auto !important;
      min-width: 0 !important;
      max-width: none !important;
      height: 38px !important;
      min-height: 38px !important;
      margin: 0 !important;
      padding: 0 12px !important;

      border: 1px solid #bd9b5d !important;
      border-radius: 6px !important;
      background: rgba(189,155,93,.10) !important;
      color: #f0d49a !important;

      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .5px !important;
      line-height: 1 !important;
      text-align: center !important;
      text-decoration: none !important;
      white-space: nowrap !important;
      cursor: pointer !important;
    }

    .header-inner .header-actions .site-nav-button:hover,
    html body .header-inner .header-actions #theme-toggle:hover {
      background: rgba(189,155,93,.25) !important;
    }

    .header-inner .header-actions .site-nav-button[aria-current="page"] {
      background: #bd9b5d !important;
      color: #171717 !important;
    }

    /* DARK MODE BUTTON — OVERRIDE OLD FIXED WIDTH */

    html body .header-inner .header-actions #theme-toggle {
      gap: 6px !important;
      width: auto !important;
      min-width: 0 !important;
      flex: 0 1 auto !important;
    }

    /* MOBILE HEADER */

    @media (max-width: 760px) {

      .header-inner {
        display: flex !important;
        flex-wrap: wrap !important;
        justify-content: space-between !important;
        gap: 12px !important;
        padding: 14px 12px !important;
      }

      .header-inner .brand {
        flex: 0 0 auto !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }

      .header-inner .header-actions {
        display: flex !important;
        flex: 1 1 100% !important;
        width: 100% !important;
        justify-content: space-between !important;
        flex-wrap: nowrap !important;
        gap: 5px !important;
        margin: 0 !important;
      }

      .header-inner .header-actions .site-nav-button,
      html body .header-inner .header-actions #theme-toggle {
        flex: 1 1 0 !important;
        width: auto !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 36px !important;
        min-height: 36px !important;
        padding: 0 3px !important;
        font-size: 7px !important;
        letter-spacing: 0 !important;
      }

      html body .header-inner .header-actions #theme-toggle {
        gap: 3px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-icon {
        font-size: 12px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-text {
        font-size: 7px !important;
        white-space: nowrap !important;
      }
    }

    /* VERY SMALL PHONES */

    @media (max-width: 360px) {
      .header-inner .header-actions {
        gap: 3px !important;
      }

      .header-inner .header-actions .site-nav-button,
      html body .header-inner .header-actions #theme-toggle {
        padding: 0 1px !important;
        font-size: 6px !important;
      }

      .header-inner .header-actions #theme-toggle .theme-text {
        font-size: 6px !important;
      }
    }

  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: Clean navigation loaded.");
})();

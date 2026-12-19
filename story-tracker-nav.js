/* ============================================
   FIRST THREE — RESPONSIVE GOLD NAVIGATION
   Consistent desktop and mobile header.
   ============================================ */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");
  let actions = header.querySelector(".header-actions");

  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    actions.setAttribute("aria-label", "Main navigation");
    header.appendChild(actions);
  }

  // Remove only links created by this navigation script.
  actions.querySelectorAll(".site-nav-button").forEach(link => link.remove());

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

  // Keep the theme toggle last.
  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  const oldStyle = document.getElementById("first-three-responsive-nav");
  if (oldStyle) oldStyle.remove();

  const style = document.createElement("style");
  style.id = "first-three-responsive-nav";

  style.textContent = `
    /* HEADER */

    .header-inner {
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 12px !important;
      width: 100% !important;
      max-width: 1200px !important;
      min-height: 88px !important;
      margin: 0 auto !important;
    }

    .header-inner > .brand {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    .header-inner .edition-label {
      white-space: nowrap !important;
    }

    /* NAVIGATION */

    .header-inner .header-actions {
      box-sizing: border-box !important;
      display: flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      gap: 7px !important;
      margin-left: auto !important;
      padding: 0 !important;
      min-width: 0 !important;
    }

    /* GOLD BUTTONS */

    .header-inner .site-nav-button,
    .header-inner .header-actions #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;

      width: 108px !important;
      min-width: 108px !important;
      max-width: 108px !important;
      height: 38px !important;
      min-height: 38px !important;
      max-height: 38px !important;

      flex: 0 0 108px !important;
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

    .header-inner .site-nav-button:hover,
    .header-inner .header-actions #theme-toggle:hover {
      color: #f5dfb5 !important;
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
      transform: none !important;
    }

    .header-inner .site-nav-button[aria-current="page"] {
      color: #f5dfb5 !important;
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
    }

    /* TABLET */

    @media (max-width: 1000px) {
      .header-inner {
        padding-left: 14px !important;
        padding-right: 14px !important;
        gap: 7px !important;
      }

      .header-inner .brand-name {
        font-size: 11px !important;
      }

      .header-inner .header-actions {
        gap: 5px !important;
      }

      .header-inner .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        width: 88px !important;
        min-width: 88px !important;
        max-width: 88px !important;
        flex-basis: 88px !important;
        font-size: 8px !important;
      }
    }

    /* MOBILE */

    @media (max-width: 700px) {
      .header-inner {
        height: 68px !important;
        min-height: 68px !important;
        padding: 0 9px !important;
        gap: 5px !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }

      .header-inner > .brand {
        gap: 4px !important;
        flex: 0 0 auto !important;
      }

      .header-inner .brand-mark {
        width: 30px !important;
        min-width: 30px !important;
        height: 30px !important;
        min-height: 30px !important;
      }

      .header-inner .brand-name {
        font-size: 8px !important;
        letter-spacing: .3px !important;
      }

      .header-inner .header-actions {
        flex: 0 1 auto !important;
        gap: 3px !important;
        margin-left: auto !important;
      }

      .header-inner .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        height: 34px !important;
        min-height: 34px !important;
        max-height: 34px !important;
        padding: 0 2px !important;
        font-size: 7px !important;
        letter-spacing: .1px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 54px !important;
        min-width: 54px !important;
        max-width: 54px !important;
        flex-basis: 54px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        flex-basis: 78px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 56px !important;
        min-width: 56px !important;
        max-width: 56px !important;
        flex-basis: 56px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 72px !important;
        min-width: 72px !important;
        max-width: 72px !important;
        flex-basis: 72px !important;
      }

      .header-inner #theme-toggle .theme-icon {
        font-size: 11px !important;
      }

      .header-inner #theme-toggle .theme-text {
        font-size: 6.5px !important;
      }
    }

    /* SMALL PHONES */

    @media (max-width: 390px) {
      .header-inner {
        padding-left: 7px !important;
        padding-right: 7px !important;
        gap: 3px !important;
      }

      .header-inner .brand-name {
        display: none !important;
      }

      .header-inner .header-actions {
        gap: 3px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 49px !important;
        min-width: 49px !important;
        max-width: 49px !important;
        flex-basis: 49px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 72px !important;
        min-width: 72px !important;
        max-width: 72px !important;
        flex-basis: 72px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 49px !important;
        min-width: 49px !important;
        max-width: 49px !important;
        flex-basis: 49px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 64px !important;
        min-width: 64px !important;
        max-width: 64px !important;
        flex-basis: 64px !important;
      }
    }

    /* VERY SMALL PHONES */

    @media (max-width: 340px) {
      .header-inner {
        padding-left: 5px !important;
        padding-right: 5px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 43px !important;
        min-width: 43px !important;
        max-width: 43px !important;
        flex-basis: 43px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 62px !important;
        min-width: 62px !important;
        max-width: 62px !important;
        flex-basis: 62px !important;
        font-size: 6px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 45px !important;
        min-width: 45px !important;
        max-width: 45px !important;
        flex-basis: 45px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 58px !important;
        min-width: 58px !important;
        max-width: 58px !important;
        flex-basis: 58px !important;
        font-size: 6px !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: RESPONSIVE GOLD NAVIGATION INITIALIZED");
})();

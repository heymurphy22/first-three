/* ============================================
   FIRST THREE — RESPONSIVE SHARED NAVIGATION
   Gold buttons, consistent desktop and mobile.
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

  // Rebuild navigation while preserving the theme button.
  actions.querySelectorAll("a.site-nav-button").forEach(link => link.remove());

  const links = [
    { label: "HOME", href: "index.html" },
    { label: "STORY TRACKER", href: "story-tracker.html" },
    { label: "ARCHIVE", href: "archive.html" }
  ];

  let currentPage = location.pathname.split("/").pop() || "index.html";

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

  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  const oldStyle = document.getElementById("first-three-responsive-nav");
  if (oldStyle) oldStyle.remove();

  const style = document.createElement("style");
  style.id = "first-three-responsive-nav";

  style.textContent = `

    /* DESKTOP HEADER */

    .header-inner {
      display: flex !important;
      align-items: center !important;
      flex-wrap: nowrap !important;
      gap: 12px !important;
    }

    .header-inner .brand {
      flex-shrink: 0 !important;
    }

    .header-inner .edition-label {
      white-space: nowrap !important;
    }

    .header-inner .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      gap: 7px !important;
      flex-shrink: 0 !important;
      margin-left: auto !important;
      min-width: 0 !important;
    }

    /* GOLD BUTTONS */

    .header-inner .site-nav-button,
    .header-inner .header-actions #theme-toggle,
    .header-inner .header-actions .theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;

      width: 108px !important;
      min-width: 108px !important;
      max-width: 108px !important;
      height: 38px !important;
      min-height: 38px !important;

      flex: 0 0 108px !important;
      margin: 0 !important;
      padding: 0 6px !important;

      border: 1px solid #c7a66b !important;
      border-radius: 6px !important;

      color: #e2c58f !important;
      background: rgba(199,166,107,.10) !important;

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
      background: rgba(199,166,107,.24) !important;
      border-color: #e2c58f !important;
      transform: none !important;
    }

    .header-inner .site-nav-button[aria-current="page"] {
      color: #f5dfb5 !important;
      background: rgba(199,166,107,.24) !important;
      border-color: #e2c58f !important;
    }

    /* TABLET */

    @media (max-width: 900px) {
      .header-inner {
        padding-left: 18px !important;
        padding-right: 18px !important;
        gap: 8px !important;
      }

      .header-inner .brand {
        gap: 7px !important;
      }

      .header-inner .brand-name {
        font-size: 12px !important;
        letter-spacing: 1.5px !important;
      }

      .header-inner .header-actions {
        gap: 5px !important;
      }

      .header-inner .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        width: 88px !important;
        min-width: 88px !important;
        max-width: 88px !important;
        flex: 0 0 88px !important;
        font-size: 8px !important;
      }
    }

    /* MOBILE */

    @media (max-width: 700px) {
      .header-inner {
        width: 100% !important;
        min-height: 68px !important;
        height: 68px !important;
        padding: 0 10px !important;
        gap: 6px !important;
        justify-content: space-between !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }

      .header-inner .brand {
        flex: 0 0 auto !important;
        gap: 5px !important;
      }

      .header-inner .brand-mark {
        width: 32px !important;
        height: 32px !important;
        min-width: 32px !important;
        font-size: 19px !important;
      }

      .header-inner .brand-name {
        font-size: 9px !important;
        letter-spacing: .5px !important;
      }

      .header-inner .header-actions {
        flex: 0 1 auto !important;
        min-width: 0 !important;
        gap: 4px !important;
        margin-left: auto !important;
      }

      .header-inner .site-nav-button,
      .header-inner .header-actions #theme-toggle {
        height: 34px !important;
        min-height: 34px !important;
        max-height: 34px !important;
        padding: 0 3px !important;
        font-size: 7px !important;
        letter-spacing: .1px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 58px !important;
        min-width: 58px !important;
        max-width: 58px !important;
        flex: 0 0 58px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 82px !important;
        min-width: 82px !important;
        max-width: 82px !important;
        flex: 0 0 82px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 60px !important;
        min-width: 60px !important;
        max-width: 60px !important;
        flex: 0 0 60px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 76px !important;
        min-width: 76px !important;
        max-width: 76px !important;
        flex: 0 0 76px !important;
      }

      .header-inner #theme-toggle .theme-icon {
        font-size: 12px !important;
      }

      .header-inner #theme-toggle .theme-text {
        font-size: 7px !important;
      }
    }

    /* SMALL PHONES */

    @media (max-width: 390px) {
      .header-inner {
        padding-left: 8px !important;
        padding-right: 8px !important;
        gap: 4px !important;
      }

      .header-inner .brand-name {
        display: none !important;
      }

      .header-inner .header-actions {
        gap: 3px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 52px !important;
        min-width: 52px !important;
        max-width: 52px !important;
        flex-basis: 52px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 73px !important;
        min-width: 73px !important;
        max-width: 73px !important;
        flex-basis: 73px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 53px !important;
        min-width: 53px !important;
        max-width: 53px !important;
        flex-basis: 53px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 66px !important;
        min-width: 66px !important;
        max-width: 66px !important;
        flex-basis: 66px !important;
      }
    }

    /* VERY SMALL PHONES */

    @media (max-width: 340px) {
      .header-inner {
        padding-left: 5px !important;
        padding-right: 5px !important;
      }

      .header-inner .site-nav-button:nth-of-type(1) {
        width: 45px !important;
        min-width: 45px !important;
        max-width: 45px !important;
        flex-basis: 45px !important;
      }

      .header-inner .site-nav-button:nth-of-type(2) {
        width: 65px !important;
        min-width: 65px !important;
        max-width: 65px !important;
        flex-basis: 65px !important;
        font-size: 6px !important;
      }

      .header-inner .site-nav-button:nth-of-type(3) {
        width: 48px !important;
        min-width: 48px !important;
        max-width: 48px !important;
        flex-basis: 48px !important;
      }

      .header-inner .header-actions #theme-toggle {
        width: 61px !important;
        min-width: 61px !important;
        max-width: 61px !important;
        flex-basis: 61px !important;
        font-size: 6px !important;
      }
    }

  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: RESPONSIVE GOLD NAVIGATION READY");
})();

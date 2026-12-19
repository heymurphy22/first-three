/* ============================================
   FIRST THREE — SHARED SITE NAVIGATION
   Consistent gold buttons across every page.
   Preserves the existing navigation order.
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

    if (themeButton) {
      themeButton.parentNode.insertBefore(actions, themeButton);
      actions.appendChild(themeButton);
    } else {
      header.appendChild(actions);
    }
  }

  // Keep the same navigation and order on every page.
  actions.querySelectorAll("a").forEach(link => link.remove());

  const links = [
    { label: "HOME", href: "index.html" },
    { label: "STORY TRACKER", href: "story-tracker.html" },
    { label: "ARCHIVE", href: "archive.html" }
  ];

  const currentPage =
    window.location.pathname.split("/").pop() || "index.html";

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

  // Preserve the theme button at the end.
  if (themeButton && themeButton.parentElement !== actions) {
    actions.appendChild(themeButton);
  }

  // Standardized appearance without changing header positioning.
  const style = document.createElement("style");

  style.textContent = `
    .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      gap: 7px !important;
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
      max-width: 108px !important;
      height: 38px !important;
      min-height: 38px !important;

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
      letter-spacing: .65px !important;
      line-height: 1 !important;
      text-align: center !important;
      text-decoration: none !important;
      white-space: nowrap !important;

      cursor: pointer !important;
      transition:
        background .2s ease,
        border-color .2s ease,
        color .2s ease !important;
    }

    .site-nav-button:hover,
    .header-actions #theme-toggle:hover,
    .header-actions .theme-toggle:hover {
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
      color: #f5dfb5 !important;
    }

    .site-nav-button[aria-current="page"] {
      background: rgba(199, 166, 107, .24) !important;
      border-color: #e2c58f !important;
      color: #f5dfb5 !important;
    }

    .header-actions #theme-toggle span {
      white-space: nowrap !important;
    }

    @media (max-width: 700px) {
      .header-actions {
        gap: 4px !important;
      }

      .site-nav-button,
      .header-actions #theme-toggle,
      .header-actions .theme-toggle {
        width: 78px !important;
        min-width: 78px !important;
        max-width: 78px !important;
        height: 34px !important;
        min-height: 34px !important;
        flex: 0 0 78px !important;

        padding: 0 3px !important;
        font-size: 6.5px !important;
        letter-spacing: .15px !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: GOLD NAVIGATION INITIALIZED");
})();

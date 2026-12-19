/* =====================================================
   FIRST THREE — RESPONSIVE DROPDOWN NAVIGATION
   Desktop: horizontal navigation
   Mobile: compact dropdown menu
   Preserves the existing theme button and handlers.
   ===================================================== */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  /* Prevent duplicate initialization */
  if (header.dataset.firstThreeNav === "ready") return;
  header.dataset.firstThreeNav = "ready";

  const themeButton = document.getElementById("theme-toggle");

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

  /* Remove old navigation links, preserving theme control */
  actions.querySelectorAll("a").forEach(link => link.remove());

  /* Create the menu toggle */
  let menuButton = actions.querySelector(".mobile-menu-toggle");

  if (!menuButton) {
    menuButton = document.createElement("button");
    menuButton.type = "button";
    menuButton.className = "mobile-menu-toggle";
    menuButton.innerHTML =
      '<span class="menu-icon" aria-hidden="true">☰</span>' +
      '<span>MENU</span>';

    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-controls", "first-three-menu");
    menuButton.setAttribute("aria-label", "Open navigation menu");
  }

  /* Create the dropdown panel */
  let panel = actions.querySelector("#first-three-menu");

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "first-three-menu";
    panel.className = "site-nav-menu";
  }

  /* Clear and rebuild the panel */
  panel.replaceChildren();

  const links = [
    ["HOME", "index.html"],
    ["STORY TRACKER", "story-tracker.html"],
    ["ARCHIVE", "archive.html"]
  ];

  let currentPage = location.pathname.split("/").pop();

  if (!currentPage || !currentPage.endsWith(".html")) {
    currentPage = "index.html";
  }

  links.forEach(([label, href]) => {
    const link = document.createElement("a");

    link.href = href;
    link.className = "site-nav-button";
    link.textContent = label;

    if (currentPage === href) {
      link.setAttribute("aria-current", "page");
    }

    panel.appendChild(link);
  });

  /* Preserve the original theme button and its event handlers */
  if (themeButton) {
    panel.appendChild(themeButton);
  }

  /* Assemble the navigation */
  actions.replaceChildren(menuButton, panel);

  function closeMenu() {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
    menuButton.querySelector(".menu-icon").textContent = "☰";
    panel.classList.remove("menu-open");
  }

  function openMenu() {
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation menu");
    menuButton.querySelector(".menu-icon").textContent = "✕";
    panel.classList.add("menu-open");
  }

  menuButton.addEventListener("click", function () {
    const isOpen =
      menuButton.getAttribute("aria-expanded") === "true";

    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  panel.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", function (event) {
    if (!actions.contains(event.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeMenu();
    }
  });

  /* Remove previous injected styles */
  document.getElementById("first-three-dropdown-style")?.remove();

  const style = document.createElement("style");
  style.id = "first-three-dropdown-style";

  style.textContent = `

    /* HEADER */

    .header-inner {
      position: relative !important;
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      gap: 16px !important;
      min-width: 0 !important;
    }

    .header-inner .brand {
      flex: 0 0 auto !important;
    }

    .header-inner .edition-label {
      flex: 1 1 auto !important;
      text-align: center !important;
      white-space: nowrap !important;
    }

    /* NAVIGATION CONTAINER */

    .header-inner .header-actions {
      position: relative !important;
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex: 0 0 auto !important;
      margin-left: auto !important;
      min-width: 0 !important;
    }

    /* DESKTOP MENU BUTTON IS HIDDEN */

    .mobile-menu-toggle {
      display: none !important;
    }

    /* DESKTOP LINKS */

    .site-nav-menu {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      flex-wrap: nowrap !important;
      gap: 8px !important;
    }

    .site-nav-menu .site-nav-button,
    .site-nav-menu #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex: 0 0 auto !important;
      width: auto !important;
      min-width: 0 !important;
      max-width: none !important;
      height: 36px !important;
      min-height: 36px !important;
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

    .site-nav-menu .site-nav-button:hover,
    .site-nav-menu #theme-toggle:hover {
      background: rgba(189,155,93,.25) !important;
      border-color: #e4c47f !important;
    }

    .site-nav-menu .site-nav-button[aria-current="page"] {
      background: #bd9b5d !important;
      color: #171717 !important;
    }

    .site-nav-menu #theme-toggle {
      gap: 7px !important;
    }

    /* MOBILE DROPDOWN */

    @media (max-width: 760px) {

      .header-inner {
        flex-wrap: nowrap !important;
        gap: 10px !important;
        padding: 13px 14px !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }

      .header-inner .header-actions {
        flex: 0 0 auto !important;
        margin-left: auto !important;
      }

      .mobile-menu-toggle {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px !important;
        height: 38px !important;
        min-width: 88px !important;
        padding: 0 12px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 6px !important;
        background: rgba(189,155,93,.12) !important;
        color: #f0d49a !important;
        font-family: "DM Sans", sans-serif !important;
        font-size: 10px !important;
        font-weight: 800 !important;
        letter-spacing: 1px !important;
        cursor: pointer !important;
      }

      .mobile-menu-toggle:active {
        background: rgba(189,155,93,.28) !important;
      }

      .mobile-menu-toggle .menu-icon {
        font-size: 15px !important;
        line-height: 1 !important;
      }

      .site-nav-menu {
        display: none !important;
        position: absolute !important;
        top: calc(100% + 10px) !important;
        right: 0 !important;
        z-index: 9999 !important;
        width: 220px !important;
        padding: 10px !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 7px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 9px !important;
        background: #123d30 !important;
        box-shadow: 0 12px 32px rgba(0,0,0,.28) !important;
      }

      html[data-theme="dark"] .site-nav-menu {
        background: #191b20 !important;
        border-color: #bd9b5d !important;
      }

      .site-nav-menu.menu-open {
        display: flex !important;
      }

      .site-nav-menu .site-nav-button,
      .site-nav-menu #theme-toggle {
        display: flex !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: none !important;
        height: 42px !important;
        min-height: 42px !important;
        padding: 0 12px !important;
        justify-content: flex-start !important;
        font-size: 10px !important;
        letter-spacing: .8px !important;
      }

      .site-nav-menu #theme-toggle {
        justify-content: center !important;
        margin-top: 4px !important;
        border-top: 1px solid rgba(189,155,93,.35) !important;
      }
    }

    /* SMALL PHONES */

    @media (max-width: 380px) {
      .header-inner {
        padding-left: 10px !important;
        padding-right: 10px !important;
      }

      .header-inner .brand-name {
        font-size: 12px !important;
        letter-spacing: 1.5px !important;
      }

      .mobile-menu-toggle {
        min-width: 78px !important;
      }
    }

  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: Responsive dropdown navigation ready.");
})();

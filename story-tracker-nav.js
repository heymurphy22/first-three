/* =========================================================
   FIRST THREE — UNIVERSAL HEADER SYSTEM
   One consistent header across every page.
   Desktop: fixed-size horizontal navigation.
   Mobile: compact dropdown navigation.
   ========================================================= */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  // Prevent duplicate initialization.
  if (header.dataset.firstThreeUniversalHeader === "ready") return;
  header.dataset.firstThreeUniversalHeader = "ready";

  const outerHeader = header.closest("header");
  const brand = header.querySelector(".brand");
  const themeButton = document.getElementById("theme-toggle");

  if (!brand) return;

  /* ---------------------------------------------------------
     1. STANDARDIZE BRAND STRUCTURE
     --------------------------------------------------------- */

  brand.href = "index.html";

  let brandName = brand.querySelector(".brand-name");

  if (!brandName) {
    // Archive previously used plain text instead of brand-name.
    Array.from(brand.childNodes).forEach(node => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
        node.remove();
      }
    });

    brandName = document.createElement("span");
    brandName.className = "brand-name";
    brandName.textContent = "FIRST THREE";
    brand.appendChild(brandName);
  }

  /* ---------------------------------------------------------
     2. CREATE ONE SHARED NAVIGATION STRUCTURE
     --------------------------------------------------------- */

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

  const links = [
    ["HOME", "index.html"],
    ["STORY TRACKER", "story-tracker.html"],
    ["ARCHIVE", "archive.html"],
    ["ANALYTICS", "analytics.html"],
    ["SOURCES", "sources.html"],
    ["MISSION CONTROL", "mission-control.html"]
  ];

  const currentPage =
    location.pathname.split("/").pop() || "index.html";

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "mobile-menu-toggle";
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-controls", "first-three-menu");
  menuButton.setAttribute("aria-label", "Open navigation menu");
  menuButton.innerHTML =
    '<span class="menu-icon" aria-hidden="true">☰</span>' +
    '<span>MENU</span>';

  const panel = document.createElement("div");
  panel.id = "first-three-menu";
  panel.className = "site-nav-menu";

  links.forEach(([label, href]) => {
    const link = document.createElement("a");

    link.href = href;
    link.className = "site-nav-button";
    link.textContent = label;

    if (currentPage === href ||
        (currentPage === "" && href === "index.html")) {
      link.setAttribute("aria-current", "page");
    }

    panel.appendChild(link);
  });

  // Move, rather than recreate, the existing theme button.
  // This preserves its existing click handlers.
  if (themeButton) {
    panel.appendChild(themeButton);
  }

  actions.replaceChildren(menuButton, panel);

  /* ---------------------------------------------------------
     3. MENU FUNCTIONALITY
     --------------------------------------------------------- */

  function closeMenu() {
    panel.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
    menuButton.querySelector(".menu-icon").textContent = "☰";
  }

  function openMenu() {
    panel.classList.add("menu-open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close navigation menu");
    menuButton.querySelector(".menu-icon").textContent = "✕";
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
    if (event.key === "Escape") closeMenu();
  });

  /* ---------------------------------------------------------
     4. UNIVERSAL HEADER STYLING
     --------------------------------------------------------- */

  document.getElementById("first-three-universal-style")?.remove();

  const style = document.createElement("style");
  style.id = "first-three-universal-style";

  style.textContent = `

    /* ================================================
       HEADER CONTAINER
       ================================================ */

    .site-header,
    body > header {
      width: 100% !important;
      position: relative !important;
      z-index: 100 !important;
      box-sizing: border-box !important;
    }

    .header-inner {
      box-sizing: border-box !important;
      position: relative !important;
      width: 100% !important;
      max-width: 1200px !important;
      height: 80px !important;
      min-height: 80px !important;
      margin: 0 auto !important;
      padding: 0 28px !important;

      display: flex !important;
      flex-direction: row !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 20px !important;
    }

    /* ================================================
       BRAND
       ================================================ */

    .header-inner .brand {
      box-sizing: border-box !important;
      display: inline-flex !important;
      flex: 0 0 190px !important;
      width: 190px !important;
      min-width: 190px !important;
      align-items: center !important;
      justify-content: flex-start !important;
      gap: 11px !important;
      margin: 0 !important;
      padding: 0 !important;
      color: white !important;
      text-decoration: none !important;
      white-space: nowrap !important;
    }

    .header-inner .brand-mark {
      box-sizing: border-box !important;
      display: grid !important;
      flex: 0 0 40px !important;
      width: 40px !important;
      height: 40px !important;
      min-width: 40px !important;
      min-height: 40px !important;
      place-items: center !important;
      margin: 0 !important;
      border: 1px solid #bd9b5d !important;
      border-radius: 50% !important;
      color: #f2d9a3 !important;
      font-family: "Playfair Display", serif !important;
      font-size: 24px !important;
      line-height: 1 !important;
    }

    .header-inner .brand-name {
      display: inline-block !important;
      margin: 0 !important;
      color: white !important;
      font-family: "DM Sans", sans-serif !important;
      font-size: 14px !important;
      font-weight: 800 !important;
      letter-spacing: 2px !important;
      line-height: 1 !important;
      white-space: nowrap !important;
    }

    /* ================================================
       CENTER EDITION LABEL
       ================================================ */

    .header-inner .edition-label {
      display: block !important;
      flex: 1 1 auto !important;
      min-width: 0 !important;
      margin: 0 !important;
      text-align: center !important;
      white-space: nowrap !important;
    }

    /* ================================================
       NAVIGATION
       ================================================ */

    .header-inner .header-actions {
      box-sizing: border-box !important;
      position: relative !important;
      display: flex !important;
      flex: 0 0 auto !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 0 !important;
      min-width: 0 !important;
      margin: 0 0 0 auto !important;
      padding: 0 !important;
    }

    .mobile-menu-toggle {
      display: none !important;
    }

    .site-nav-menu {
      display: flex !important;
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 7px !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    /* All desktop navigation buttons have identical dimensions. */

    .site-nav-menu .site-nav-button,
    .site-nav-menu #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      flex: 0 0 112px !important;
      width: 112px !important;
      min-width: 112px !important;
      max-width: 112px !important;
      height: 38px !important;
      min-height: 38px !important;
      max-height: 38px !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      margin: 0 !important;
      padding: 0 7px !important;

      border: 1px solid #bd9b5d !important;
      border-radius: 6px !important;
      background: rgba(189,155,93,.10) !important;
      color: #f0d49a !important;

      font-family: "DM Sans", sans-serif !important;
      font-size: 9px !important;
      font-weight: 800 !important;
      letter-spacing: .35px !important;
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

    /* ================================================
       MOBILE HEADER
       ================================================ */

    @media (max-width: 900px) {

      .header-inner {
        height: 72px !important;
        min-height: 72px !important;
        padding: 0 18px !important;
        gap: 10px !important;
      }

      .header-inner .brand {
        flex: 0 0 auto !important;
        width: auto !important;
        min-width: 0 !important;
        gap: 9px !important;
      }

      .header-inner .brand-mark {
        flex-basis: 38px !important;
        width: 38px !important;
        height: 38px !important;
        min-width: 38px !important;
        min-height: 38px !important;
      }

      .header-inner .brand-name {
        font-size: 13px !important;
        letter-spacing: 1.7px !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }

      .header-inner .header-actions {
        flex: 0 0 auto !important;
        margin-left: auto !important;
      }

      .mobile-menu-toggle {
        box-sizing: border-box !important;
        display: inline-flex !important;
        flex: 0 0 94px !important;
        width: 94px !important;
        min-width: 94px !important;
        height: 38px !important;
        min-height: 38px !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px !important;
        margin: 0 !important;
        padding: 0 10px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 6px !important;
        background: rgba(189,155,93,.10) !important;
        color: #f0d49a !important;
        font-family: "DM Sans", sans-serif !important;
        font-size: 10px !important;
        font-weight: 800 !important;
        letter-spacing: 1px !important;
        cursor: pointer !important;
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
        z-index: 99999 !important;
        box-sizing: border-box !important;
        width: 235px !important;
        max-width: calc(100vw - 24px) !important;
        padding: 10px !important;
        flex-direction: column !important;
        align-items: stretch !important;
        justify-content: flex-start !important;
        gap: 7px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 9px !important;
        background: #123d30 !important;
        box-shadow: 0 12px 32px rgba(0,0,0,.3) !important;
      }

      html[data-theme="dark"] .site-nav-menu {
        background: #191b20 !important;
      }

      .site-nav-menu.menu-open {
        display: flex !important;
      }

      .site-nav-menu .site-nav-button,
      .site-nav-menu #theme-toggle {
        box-sizing: border-box !important;
        display: flex !important;
        flex: 0 0 42px !important;
        width: 100% !important;
        min-width: 100% !important;
        max-width: 100% !important;
        height: 42px !important;
        min-height: 42px !important;
        max-height: 42px !important;
        justify-content: flex-start !important;
        margin: 0 !important;
        padding: 0 12px !important;
        font-size: 10px !important;
        letter-spacing: .7px !important;
      }

      .site-nav-menu #theme-toggle {
        justify-content: center !important;
        margin-top: 3px !important;
      }
    }

    /* ================================================
       SMALL PHONES
       ================================================ */

    @media (max-width: 380px) {
      .header-inner {
        padding-left: 11px !important;
        padding-right: 11px !important;
      }

      .header-inner .brand-name {
        font-size: 11px !important;
        letter-spacing: 1.2px !important;
      }

      .header-inner .brand {
        gap: 7px !important;
      }

      .mobile-menu-toggle {
        flex-basis: 82px !important;
        width: 82px !important;
        min-width: 82px !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: Universal header initialized.");
})();

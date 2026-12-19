/* ==================================================
   FIRST THREE — SHARED RESPONSIVE NAVIGATION
   Desktop: horizontal links
   Mobile: compact dropdown
   ================================================== */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = document.getElementById("theme-toggle");

  let actions = header.querySelector(".header-actions");

  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    header.appendChild(actions);
  }

  const links = [
    ["HOME", "index.html"],
    ["STORY TRACKER", "story-tracker.html"],
    ["ARCHIVE", "archive.html"],
    ["ANALYTICS", "analytics.html"]
  ];

  const currentPage =
    location.pathname.split("/").pop() || "index.html";

  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "mobile-menu-button";
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Open navigation menu");
  menuButton.innerHTML =
    '<span class="menu-icon">☰</span><span>MENU</span>';

  const panel = document.createElement("div");
  panel.className = "site-nav-panel";

  if (themeButton) {
    panel.appendChild(themeButton);
  }

  links.forEach(([label, href]) => {
    const link = document.createElement("a");
    link.className = "site-nav-button";
    link.href = href;
    link.textContent = label;

    if (currentPage === href) {
      link.setAttribute("aria-current", "page");
    }

    panel.appendChild(link);
  });

  actions.replaceChildren(menuButton, panel);

  function closeMenu() {
    actions.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation menu");
    menuButton.querySelector(".menu-icon").textContent = "☰";
  }

  menuButton.addEventListener("click", function () {
    const open = actions.classList.toggle("menu-open");

    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    menuButton.querySelector(".menu-icon").textContent =
      open ? "×" : "☰";
  });

  panel.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", function (event) {
    if (!actions.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  document.getElementById("first-three-nav-style")?.remove();

  const style = document.createElement("style");
  style.id = "first-three-nav-style";

  style.textContent = `
    .header-inner {
      display: flex !important;
      align-items: center !important;
      justify-content: space-between !important;
      flex-wrap: nowrap !important;
      gap: 18px !important;
      min-width: 0 !important;
    }

    .header-inner .brand {
      flex: 0 0 auto !important;
      white-space: nowrap !important;
    }

    .header-actions {
      display: flex !important;
      align-items: center !important;
      justify-content: flex-end !important;
      gap: 8px !important;
      margin-left: auto !important;
      min-width: 0 !important;
    }

    .mobile-menu-button {
      display: none;
    }

    .site-nav-panel {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
    }

    .site-nav-button,
    .header-actions #theme-toggle {
      box-sizing: border-box !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      flex: 0 0 auto !important;
      width: auto !important;
      min-width: 0 !important;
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

    .site-nav-button:hover,
    .header-actions #theme-toggle:hover {
      background: rgba(189,155,93,.25) !important;
    }

    .site-nav-button[aria-current="page"] {
      background: #bd9b5d !important;
      color: #171717 !important;
    }

    @media (max-width: 760px) {
      .header-inner {
        flex-wrap: nowrap !important;
        padding: 14px 12px !important;
      }

      .mobile-menu-button {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px !important;
        height: 38px !important;
        padding: 0 13px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 6px !important;
        color: #f0d49a !important;
        background: rgba(189,155,93,.10) !important;
        font: 800 9px "DM Sans", sans-serif !important;
        letter-spacing: 1px !important;
        cursor: pointer !important;
      }

      .site-nav-panel {
        display: none !important;
        position: absolute !important;
        top: calc(100% - 1px) !important;
        right: 12px !important;
        z-index: 1000 !important;
        width: min(240px, calc(100vw - 24px)) !important;
        padding: 10px !important;
        border: 1px solid #bd9b5d !important;
        border-radius: 9px !important;
        background: #191b20 !important;
        box-shadow: 0 12px 35px rgba(0,0,0,.3) !important;
        flex-direction: column !important;
        align-items: stretch !important;
        gap: 7px !important;
      }

      .header-actions.menu-open .site-nav-panel {
        display: flex !important;
      }

      .site-nav-panel .site-nav-button,
      .site-nav-panel #theme-toggle {
        display: flex !important;
        width: 100% !important;
        min-height: 40px !important;
        height: 40px !important;
        justify-content: flex-start !important;
        padding: 0 12px !important;
        font-size: 9px !important;
      }

      .site-nav-panel #theme-toggle {
        gap: 8px !important;
      }

      .header-inner .edition-label {
        display: none !important;
      }
    }
  `;

  document.head.appendChild(style);

  console.log("FIRST THREE: Navigation initialized.");
})();

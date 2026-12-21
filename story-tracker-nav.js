/* FIRST THREE — compact universal dropdown navigation */
(function () {
  "use strict";
  const header = document.querySelector(".header-inner");
  if (!header || header.dataset.firstThreeUniversalHeader === "ready") return;
  header.dataset.firstThreeUniversalHeader = "ready";
  const brand = header.querySelector(".brand");
  const themeButton = document.getElementById("theme-toggle");
  if (!brand) return;
  brand.href = "index.html";

  let brandName = brand.querySelector(".brand-name");
  if (!brandName) {
    Array.from(brand.childNodes).forEach(node => {
      if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) node.remove();
    });
    brandName = document.createElement("span");
    brandName.className = "brand-name";
    brandName.textContent = "FIRST THREE";
    brand.appendChild(brandName);
  }

  let actions = header.querySelector(".header-actions");
  if (!actions) {
    actions = document.createElement("nav");
    actions.className = "header-actions";
    actions.setAttribute("aria-label", "Main navigation");
    header.appendChild(actions);
  }

  const groups = [
    { label: "COVERAGE", links: [["Story Tracker", "story-tracker.html"], ["Edition Archive", "archive.html"]] },
    { label: "INSIGHTS", links: [["Analytics", "analytics.html"], ["Source Directory", "sources.html"]] },
    { label: "OPERATIONS", links: [["Mission Control", "mission-control.html"]] }
  ];
  const currentPage = location.pathname.split("/").pop() || "index.html";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mobile-menu-toggle";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "first-three-menu");
  button.setAttribute("aria-label", "Open navigation menu");
  button.innerHTML = '<span class="menu-icon" data-ft-icon="menu" aria-hidden="true"></span><span class="menu-label">MENU</span>';

  const panel = document.createElement("div");
  panel.id = "first-three-menu";
  panel.className = "site-nav-menu";

  const home = document.createElement("a");
  home.className = "site-nav-button";
  home.href = "index.html";
  home.textContent = "Home";
  if (currentPage === "index.html") home.setAttribute("aria-current", "page");
  panel.appendChild(home);

  groups.forEach(group => {
    const section = document.createElement("section");
    section.className = "nav-section";
    const heading = document.createElement("div");
    heading.className = "nav-section-heading";
    heading.textContent = group.label;
    section.appendChild(heading);
    group.links.forEach(([label, href]) => {
      const link = document.createElement("a");
      link.className = "site-nav-button";
      link.href = href;
      link.textContent = label;
      if (currentPage === href) link.setAttribute("aria-current", "page");
      link.addEventListener("click", closeMenu);
      section.appendChild(link);
    });
    panel.appendChild(section);
  });
  if (themeButton) panel.appendChild(themeButton);
  actions.replaceChildren(button, panel);

  function closeMenu() {
    panel.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open navigation menu");
    button.querySelector(".menu-icon").innerHTML = window.FTIcon ? window.FTIcon.svg("menu", "ft-icon-svg") : "";
  }
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") === "true";
    panel.classList.toggle("menu-open", !open);
    button.setAttribute("aria-expanded", String(!open));
    button.setAttribute("aria-label", open ? "Open navigation menu" : "Close navigation menu");
    button.querySelector(".menu-icon").innerHTML = window.FTIcon ? window.FTIcon.svg(open ? "close" : "menu", "ft-icon-svg") : "";
  });
  home.addEventListener("click", closeMenu);
  document.addEventListener("click", event => {
    if (!actions.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  document.getElementById("first-three-universal-style")?.remove();
  const style = document.createElement("style");
  style.id = "first-three-universal-style";
  style.textContent = `
    .site-header,body>header{width:100%!important;position:relative!important;z-index:100!important;box-sizing:border-box!important}
    .header-inner{box-sizing:border-box!important;position:relative!important;width:100%!important;max-width:1200px!important;height:80px!important;min-height:80px!important;margin:0 auto!important;padding:0 28px!important;display:flex!important;flex-direction:row!important;direction:ltr!important;align-items:center!important;justify-content:space-between!important;flex-wrap:nowrap!important;gap:20px!important}.header-inner>.brand{order:1!important;flex:0 0 auto!important}.header-inner>.edition-label{order:2!important;flex:1 1 auto!important;min-width:0!important}.header-inner>.header-actions{order:3!important;flex:0 0 112px!important;width:112px!important;min-width:112px!important;margin-left:auto!important;justify-content:flex-end!important}.header-inner .header-actions .mobile-menu-toggle{flex:0 0 112px!important;width:112px!important;min-width:112px!important;max-width:112px!important;white-space:nowrap!important;transform:none!important;writing-mode:horizontal-tb!important;direction:ltr!important}
    .header-inner .brand{display:inline-flex!important;flex:0 0 auto!important;width:auto!important;min-width:0!important;align-items:center!important;gap:11px!important;margin:0!important;padding:0!important;color:white!important;text-decoration:none!important;white-space:nowrap!important}
    .header-inner .brand-mark{display:grid!important;flex:0 0 40px!important;width:40px!important;height:40px!important;place-items:center!important;border:1px solid #bd9b5d!important;border-radius:50%!important;color:#f2d9a3!important;font:24px "Playfair Display",serif!important}
    .header-inner .brand-name{display:inline-block!important;margin:0!important;color:white!important;font:800 14px "DM Sans",sans-serif!important;letter-spacing:2px!important;white-space:nowrap!important}
    .header-inner .edition-label{flex:1 1 auto!important;min-width:0!important;text-align:center!important;white-space:nowrap!important}
    .header-inner .header-actions{position:relative!important;display:flex!important;flex:0 0 auto!important;align-items:center!important;margin-left:auto!important}
    .mobile-menu-toggle{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:9px!important;width:112px!important;height:40px!important;border:1px solid #bd9b5d!important;border-radius:6px!important;background:rgba(189,155,93,.10)!important;color:#f0d49a!important;font:800 10px "DM Sans",sans-serif!important;letter-spacing:1px!important;cursor:pointer!important}
    .mobile-menu-toggle:hover{background:rgba(189,155,93,.23)!important}
    .site-nav-menu{display:none!important;position:absolute!important;top:calc(100% + 9px)!important;right:0!important;z-index:99999!important;box-sizing:border-box!important;width:260px!important;max-width:calc(100vw - 24px)!important;padding:12px!important;flex-direction:column!important;align-items:stretch!important;gap:10px!important;border:1px solid #bd9b5d!important;border-radius:9px!important;background:#191b20!important;box-shadow:0 12px 32px rgba(0,0,0,.4)!important}
    .site-nav-menu.menu-open{display:flex!important}
    .site-nav-button,.site-nav-menu #theme-toggle{box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:flex-start!important;width:100%!important;min-width:0!important;height:39px!important;margin:0!important;padding:0 12px!important;border:1px solid rgba(189,155,93,.55)!important;border-radius:6px!important;background:rgba(189,155,93,.08)!important;color:#f0d49a!important;font:700 10px "DM Sans",sans-serif!important;letter-spacing:.6px!important;text-decoration:none!important;cursor:pointer!important}
    .site-nav-button:hover,.site-nav-menu #theme-toggle:hover{background:rgba(189,155,93,.22)!important}
    .site-nav-button[aria-current=page]{background:#bd9b5d!important;color:#171717!important}
    .nav-section{display:flex;flex-direction:column;gap:5px;padding-top:8px;border-top:1px solid rgba(189,155,93,.2)}
    .nav-section-heading{padding:0 3px 3px;color:#c9a96e;font:800 9px "DM Sans",sans-serif;letter-spacing:1.7px}
    .site-nav-menu #theme-toggle{justify-content:center!important;margin-top:2px!important}
    @media(max-width:900px){.header-inner{height:72px!important;min-height:72px!important;padding:0 18px!important;gap:10px!important}.header-inner>.header-actions{flex-basis:94px!important;width:94px!important;min-width:94px!important}.header-inner .header-actions .mobile-menu-toggle{flex-basis:94px!important;width:94px!important;min-width:94px!important;max-width:94px!important}.header-inner .brand{gap:9px!important}.header-inner .brand-mark{flex-basis:38px!important;width:38px!important;height:38px!important}.header-inner .brand-name{font-size:13px!important;letter-spacing:1.7px!important}.header-inner .edition-label{display:none!important}.mobile-menu-toggle{width:94px!important;height:38px!important;font-size:10px!important}.site-nav-menu{top:calc(100% + 8px)!important;width:250px!important}}
    @media(max-width:380px){.header-inner{padding-left:11px!important;padding-right:11px!important}.header-inner>.header-actions{flex-basis:86px!important;width:86px!important;min-width:86px!important}.header-inner .header-actions .mobile-menu-toggle{flex-basis:86px!important;width:86px!important;min-width:86px!important;max-width:86px!important}.header-inner .brand-name{font-size:11px!important;letter-spacing:1.2px!important}.header-inner .brand{gap:7px!important}.mobile-menu-toggle{width:86px!important}}
    @media(max-width:600px){.site-header,body>header{padding:0!important;margin:0!important;min-height:0!important}.header-inner{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:space-between!important;height:56px!important;min-height:56px!important;padding:0 10px!important;gap:7px!important}.header-inner>.brand{order:1!important;flex:0 0 auto!important;gap:5px!important;min-width:0!important}.header-inner>.edition-label{display:none!important}.header-inner>.ft-search-wrap{order:2!important;display:block!important;flex:1 1 100px!important;width:auto!important;min-width:0!important;max-width:none!important;margin:0!important}.header-inner>.header-actions{order:3!important;display:flex!important;flex:0 0 68px!important;width:68px!important;min-width:68px!important;margin:0!important}.header-inner .brand-mark{flex-basis:27px!important;width:27px!important;height:27px!important;font-size:17px!important}.header-inner .brand-name{font-size:9px!important;letter-spacing:.9px!important}.header-inner .ft-search-wrap .ft-search-form{min-height:34px!important;height:34px!important;padding:0 7px!important;gap:5px!important}.header-inner .ft-search-input{font-size:10px!important}.header-inner .header-actions .mobile-menu-toggle,.header-inner .mobile-menu-toggle{flex:0 0 68px!important;width:68px!important;min-width:68px!important;max-width:68px!important;height:30px!important;gap:4px!important;font-size:8px!important;letter-spacing:.5px!important;padding:0 4px!important}.site-nav-menu{top:calc(100% + 5px)!important}}
  `;
  document.head.appendChild(style);
})();
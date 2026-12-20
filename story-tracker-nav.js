/* FIRST THREE — universal grouped navigation */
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
    const textNodes = Array.from(brand.childNodes).filter(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
    textNodes.forEach(n => n.remove());
    brandName = document.createElement("span");
    brandName.className = "brand-name";
    brandName.textContent = "FIRST THREE";
    brand.appendChild(brandName);
  }

  const actions = header.querySelector(".header-actions") || document.createElement("nav");
  actions.className = "header-actions";
  actions.setAttribute("aria-label", "Main navigation");
  const groups = [
    {label:"COVERAGE", links:[["Story Tracker","story-tracker.html"],["Edition Archive","archive.html"]]},
    {label:"INSIGHTS", links:[["Analytics","analytics.html"],["Source Directory","sources.html"]]},
    {label:"OPERATIONS", links:[["Mission Control","mission-control.html"]]}
  ];
  const currentPage = location.pathname.split("/").pop() || "index.html";
  const menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "mobile-menu-toggle";
  menuButton.setAttribute("aria-expanded","false");
  menuButton.setAttribute("aria-controls","first-three-menu");
  menuButton.innerHTML = '<span class="menu-icon" aria-hidden="true">☰</span><span>MENU</span>';

  const panel = document.createElement("div");
  panel.id = "first-three-menu";
  panel.className = "site-nav-menu";

  const home = document.createElement("a");
  home.className = "site-nav-button";
  home.href = "index.html";
  home.textContent = "HOME";
  if (currentPage === "index.html") home.setAttribute("aria-current","page");
  panel.appendChild(home);

  groups.forEach(group => {
    const wrap = document.createElement("div");
    wrap.className = "nav-group";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-group-toggle";
    toggle.setAttribute("aria-expanded","false");
    toggle.innerHTML = group.label + ' <span aria-hidden="true">⌄</span>';
    const submenu = document.createElement("div");
    submenu.className = "nav-group-items";
    group.links.forEach(([label,href]) => {
      const link = document.createElement("a");
      link.className = "site-nav-button";
      link.href = href;
      link.textContent = label;
      if (currentPage === href) {
        link.setAttribute("aria-current","page");
        toggle.classList.add("group-active");
      }
      link.addEventListener("click", closeMenu);
      submenu.appendChild(link);
    });
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      submenu.classList.toggle("submenu-open", !open);
    });
    wrap.append(toggle,submenu);
    panel.appendChild(wrap);
  });

  if (themeButton) panel.appendChild(themeButton);
  actions.replaceChildren(menuButton,panel);
  if (!actions.parentElement) header.appendChild(actions);

  function closeMenu() {
    panel.classList.remove("menu-open");
    menuButton.setAttribute("aria-expanded","false");
    menuButton.querySelector(".menu-icon").textContent = "☰";
    panel.querySelectorAll(".nav-group-toggle").forEach(b=>b.setAttribute("aria-expanded","false"));
    panel.querySelectorAll(".nav-group-items").forEach(s=>s.classList.remove("submenu-open"));
  }
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    panel.classList.toggle("menu-open",!open);
    menuButton.setAttribute("aria-expanded",String(!open));
    menuButton.querySelector(".menu-icon").textContent = open ? "☰" : "✕";
  });
  home.addEventListener("click",closeMenu);
  document.addEventListener("click",event=>{if(!actions.contains(event.target))closeMenu();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape")closeMenu();});

  document.getElementById("first-three-universal-style")?.remove();
  const style = document.createElement("style");
  style.id = "first-three-universal-style";
  style.textContent = `
    .site-header,body>header{width:100%!important;position:relative!important;z-index:100!important;box-sizing:border-box!important}
    .header-inner{box-sizing:border-box!important;position:relative!important;width:100%!important;max-width:1200px!important;min-height:80px!important;height:80px!important;margin:0 auto!important;padding:0 28px!important;display:flex!important;align-items:center!important;justify-content:space-between!important;flex-wrap:nowrap!important;gap:20px!important}
    .header-inner .brand{display:inline-flex!important;flex:0 0 190px!important;width:190px!important;min-width:190px!important;align-items:center!important;gap:11px!important;margin:0!important;padding:0!important;color:white!important;text-decoration:none!important;white-space:nowrap!important}
    .header-inner .brand-mark{display:grid!important;flex:0 0 40px!important;width:40px!important;height:40px!important;place-items:center!important;border:1px solid #bd9b5d!important;border-radius:50%!important;color:#f2d9a3!important;font:24px "Playfair Display",serif!important}
    .header-inner .brand-name{display:inline-block!important;margin:0!important;color:white!important;font:800 14px "DM Sans",sans-serif!important;letter-spacing:2px!important;white-space:nowrap!important}
    .header-inner .edition-label{flex:1 1 auto!important;min-width:0!important;text-align:center!important;white-space:nowrap!important}
    .header-inner .header-actions{position:relative!important;display:flex!important;flex:0 0 auto!important;align-items:center!important;margin-left:auto!important}
    .mobile-menu-toggle{display:none!important}
    .site-nav-menu{display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:7px!important}
    .site-nav-button,.nav-group-toggle,.site-nav-menu #theme-toggle{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;min-width:102px!important;height:38px!important;margin:0!important;padding:0 11px!important;border:1px solid #bd9b5d!important;border-radius:6px!important;background:rgba(189,155,93,.10)!important;color:#f0d49a!important;font:800 9px "DM Sans",sans-serif!important;letter-spacing:.55px!important;text-decoration:none!important;white-space:nowrap!important;cursor:pointer!important}
    .site-nav-button:hover,.nav-group-toggle:hover,.site-nav-menu #theme-toggle:hover{background:rgba(189,155,93,.25)!important;border-color:#e4c47f!important}
    .site-nav-button[aria-current=page],.nav-group-toggle.group-active{background:#bd9b5d!important;color:#171717!important}
    .nav-group{position:relative}
    .nav-group-items{display:none;position:absolute;top:calc(100% + 8px);left:0;min-width:190px;padding:7px;border:1px solid #bd9b5d;border-radius:8px;background:#191b20;box-shadow:0 12px 30px rgba(0,0,0,.4);flex-direction:column;gap:6px}
    .nav-group:hover .nav-group-items,.nav-group:focus-within .nav-group-items,.nav-group-items.submenu-open{display:flex}
    .nav-group-items .site-nav-button{width:100%;justify-content:flex-start;min-width:0;height:40px;padding:0 12px;font-size:10px}
    .site-nav-menu #theme-toggle{min-width:102px!important}
    @media(max-width:1050px) and (min-width:901px){.header-inner{padding:0 16px!important;gap:10px!important}.header-inner .brand{flex-basis:165px!important;width:165px!important;min-width:165px!important}.site-nav-menu{gap:5px!important}.site-nav-button,.nav-group-toggle,.site-nav-menu #theme-toggle{min-width:88px!important;padding:0 8px!important;font-size:8px!important}}
    @media(max-width:900px){
      .header-inner{height:72px!important;min-height:72px!important;padding:0 18px!important;gap:10px!important}
      .header-inner .brand{flex:0 0 auto!important;width:auto!important;min-width:0!important;gap:9px!important}
      .header-inner .brand-mark{flex-basis:38px!important;width:38px!important;height:38px!important}
      .header-inner .brand-name{font-size:13px!important;letter-spacing:1.7px!important}
      .header-inner .edition-label{display:none!important}
      .mobile-menu-toggle{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:8px!important;width:94px!important;min-width:94px!important;height:38px!important;border:1px solid #bd9b5d!important;border-radius:6px!important;background:rgba(189,155,93,.10)!important;color:#f0d49a!important;font:800 10px "DM Sans",sans-serif!important;letter-spacing:1px!important;cursor:pointer!important}
      .site-nav-menu{display:none!important;position:absolute!important;top:calc(100% + 10px)!important;right:0!important;z-index:99999!important;width:250px!important;max-width:calc(100vw - 24px)!important;padding:10px!important;flex-direction:column!important;align-items:stretch!important;gap:7px!important;border:1px solid #bd9b5d!important;border-radius:9px!important;background:#191b20!important;box-shadow:0 12px 32px rgba(0,0,0,.4)!important}
      .site-nav-menu.menu-open{display:flex!important}
      .site-nav-button,.nav-group-toggle,.site-nav-menu #theme-toggle{width:100%!important;min-width:0!important;height:42px!important;justify-content:space-between!important;padding:0 12px!important;font-size:10px!important}
      .nav-group-items{position:static;min-width:0;padding:0 0 3px 10px;border:0;border-radius:0;background:transparent;box-shadow:none}
      .nav-group-items.submenu-open{display:flex}
      .nav-group-items .site-nav-button{height:38px!important;background:rgba(189,155,93,.06)!important}
      .site-nav-menu #theme-toggle{justify-content:center!important}
    }
    @media(max-width:380px){.header-inner{padding-left:11px!important;padding-right:11px!important}.header-inner .brand-name{font-size:11px!important;letter-spacing:1.2px!important}.header-inner .brand{gap:7px!important}.mobile-menu-toggle{width:82px!important;min-width:82px!important}}
  `;
  document.head.appendChild(style);
})();
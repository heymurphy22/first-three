/* ============================================
   FIRST THREE — UNIVERSAL PAGE NAVIGATION
   Same navigation on every page.
   Does not move or rebuild the header.
============================================ */

(function () {
  "use strict";

  const header = document.querySelector(".header-inner");
  if (!header) return;

  const themeButton = header.querySelector("#theme-toggle");
  const actions = header.querySelector(".header-actions") || header;

  if (!themeButton || !actions) return;

  const links = [
    {
      id: "first-three-home-link",
      href: "index.html",
      label: "DAILY EDITION"
    },
    {
      id: "first-three-tracker-link",
      href: "story-tracker.html",
      label: "STORY TRACKER"
    },
    {
      id: "first-three-archive-link",
      href: "archive.html",
      label: "ARCHIVE"
    }
  ];

  function normalizedPath(path) {
    return path.replace(/\/+$/, "").toLowerCase();
  }

  function addLink(item) {
    // Do not add a link that is already present.
    const existing = actions.querySelector(
      `a[href="${item.href}"], #${item.id}`
    );

    if (existing) return;

    const link = document.createElement("a");

    link.id = item.id;
    link.href = item.href;
    link.textContent = item.label;
    link.className = "first-three-nav-link";

    link.style.cssText = `
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 132px;
      min-width: 132px;
      height: 38px;
      padding: 0 9px;
      border: 1px solid rgba(255,255,255,.35);
      border-radius: 7px;
      color: #fff;
      background: rgba(255,255,255,.08);
      font-family: "DM Sans", sans-serif;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .7px;
      line-height: 1;
      text-decoration: none;
      text-align: center;
      white-space: nowrap;
      cursor: pointer;
      transition: background .2s ease;
    `;

    link.addEventListener("mouseenter", function () {
      link.style.background = "rgba(255,255,255,.18)";
    });

    link.addEventListener("mouseleave", function () {
      link.style.background = "rgba(255,255,255,.08)";
    });

    // Insert into the same parent as the theme button.
    // This avoids the old NotFoundError.
    actions.insertBefore(link, themeButton);
  }

  // Add only missing navigation links.
  links.forEach(addLink);

  // Consistent sizing without changing the header's structure.
  const style = document.createElement("style");

  style.textContent = `
    .first-three-nav-link {
      box-sizing: border-box !important;
      width: 132px !important;
      min-width: 132px !important;
      height: 38px !important;
      min-height: 38px !important;
    }

    @media (max-width: 700px) {
      .first-three-nav-link {
        width: auto !important;
        min-width: 0 !important;
        height: 34px !important;
        min-height: 34px !important;
        padding: 0 8px !important;
        font-size: 7px !important;
        letter-spacing: .4px !important;
      }
    }
  `;

  document.head.appendChild(style);

  // Mark the current page for accessibility.
  const current = normalizedPath(
    window.location.pathname.split("/").pop() || "index.html"
  );

  actions.querySelectorAll("a").forEach(function (link) {
    const destination = normalizedPath(
      link.getAttribute("href").split("/").pop()
    );

    if (destination === current) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  console.log("FIRST THREE NAVIGATION INITIALIZED");
})();

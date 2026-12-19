
// ============================================
// FIRST THREE — MAIN NAVIGATION
// ============================================

(function () {
  const header = document.querySelector(".header-inner");

  if (!header) return;

  function createNavLink(id, label, destination) {
    if (document.getElementById(id)) return;

    const link = document.createElement("a");
    link.id = id;
    link.href = destination;
    link.textContent = label;

    link.style.cssText = `
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 38px;
      padding: 9px 13px;
      border: 1px solid rgba(255,255,255,.35);
      border-radius: 7px;
      color: white;
      background: rgba(255,255,255,.08);
      font-family: "DM Sans", sans-serif;
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1px;
      text-decoration: none;
      white-space: nowrap;
      transition: background .2s ease;
    `;

    link.addEventListener("mouseenter", () => {
      link.style.background = "rgba(255,255,255,.18)";
    });

    link.addEventListener("mouseleave", () => {
      link.style.background = "rgba(255,255,255,.08)";
    });

    return link;
  }

  const trackerLink = createNavLink(
    "story-tracker-nav-link",
    "STORY TRACKER",
    "story-tracker.html"
  );

  const mapLink = createNavLink(
    "story-map-nav-link",
    "STORY MAP",
    "story-tracker.html#story-map"
  );

  const themeButton = header.querySelector("#theme-toggle");

  if (trackerLink) {
    if (themeButton) {
      header.insertBefore(trackerLink, themeButton);
    } else {
      header.appendChild(trackerLink);
    }
  }

  if (mapLink) {
    if (themeButton) {
      header.insertBefore(mapLink, themeButton);
    } else {
      header.appendChild(mapLink);
    }
  }

  const mobileStyle = document.createElement("style");
  mobileStyle.textContent = `
    @media (max-width: 600px) {
      #story-tracker-nav-link,
      #story-map-nav-link {
        min-height: 34px !important;
        padding: 7px 8px !important;
        font-size: 7px !important;
        letter-spacing: .5px !important;
      }

      .header-inner {
        flex-wrap: wrap;
      }
    }
  `;

  document.head.appendChild(mobileStyle);
})();

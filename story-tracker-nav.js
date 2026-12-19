// ============================================
// FIRST THREE — MAIN NAVIGATION
// ============================================

(function () {
  const header = document.querySelector(".header-inner");

  if (!header || document.getElementById("first-three-archive-link")) {
    return;
  }

  header.style.flexWrap = "nowrap";
  header.style.gap = "8px";

  const brand = header.querySelector(".brand");
  const edition = header.querySelector(".edition-label");
  const themeButton = header.querySelector("#theme-toggle");

  if (brand) brand.style.flexShrink = "0";
  if (edition) edition.style.whiteSpace = "nowrap";
  if (themeButton) themeButton.style.flexShrink = "0";

  function makeLink(id, href, label) {
    const link = document.createElement("a");

    link.id = id;
    link.href = href;
    link.textContent = label;

    link.style.cssText = `
      display:inline-flex;
      align-items:center;
      justify-content:center;
      flex-shrink:0;
      padding:9px 10px;
      border:1px solid rgba(255,255,255,.35);
      border-radius:7px;
      color:white;
      background:rgba(255,255,255,.08);
      font-family:"DM Sans",sans-serif;
      font-size:8px;
      font-weight:800;
      letter-spacing:.7px;
      text-decoration:none;
      white-space:nowrap;
    `;

    link.addEventListener("mouseenter", () => {
      link.style.background = "rgba(255,255,255,.18)";
    });

    link.addEventListener("mouseleave", () => {
      link.style.background = "rgba(255,255,255,.08)";
    });

    return link;
  }

  const tracker = makeLink(
    "story-tracker-nav-link",
    "story-tracker.html",
    "STORY TRACKER"
  );

  const archive = makeLink(
    "first-three-archive-link",
    "archive.html",
    "ARCHIVE"
  );

  if (themeButton) {
    header.insertBefore(tracker, themeButton);
    header.insertBefore(archive, themeButton);
  } else {
    header.append(tracker, archive);
  }

  const mobileStyle = document.createElement("style");

  mobileStyle.textContent = `
    @media(max-width:600px) {
      .header-inner {
        display:flex !important;
        flex-wrap:nowrap !important;
        gap:5px !important;
        padding:14px 8px !important;
      }

      .brand {
        gap:5px !important;
      }

      .brand-name {
        font-size:9px !important;
        letter-spacing:.8px !important;
      }

      .brand-mark {
        width:30px !important;
        height:30px !important;
        font-size:19px !important;
      }

      .edition-label {
        display:none !important;
      }

      #story-tracker-nav-link,
      #first-three-archive-link {
        padding:8px 6px !important;
        font-size:7px !important;
        letter-spacing:.3px !important;
      }

      #theme-toggle {
        padding:8px !important;
      }

      #theme-toggle .theme-text {
        display:none !important;
      }
    }
  `;

  document.head.appendChild(mobileStyle);
})();

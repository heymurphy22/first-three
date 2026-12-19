// ============================================
// FIRST THREE — STORY TRACKER NAVIGATION
// ============================================

(function () {
  const header = document.querySelector(".header-inner");

  if (!header || document.getElementById("story-tracker-nav-link")) {
    return;
  }

  // Keep all header items on one line.
  header.style.flexWrap = "nowrap";
  header.style.gap = "10px";

  const brand = header.querySelector(".brand");
  const edition = header.querySelector(".edition-label");
  const themeButton = header.querySelector("#theme-toggle");

  if (brand) {
    brand.style.flexShrink = "0";
  }

  if (edition) {
    edition.style.flexShrink = "1";
    edition.style.whiteSpace = "nowrap";
  }

  if (themeButton) {
    themeButton.style.flexShrink = "0";
  }

  const link = document.createElement("a");
  link.id = "story-tracker-nav-link";
  link.href = "story-tracker.html";
  link.textContent = "STORY TRACKER";

  link.style.cssText = `
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    padding: 9px 11px;
    border: 1px solid rgba(255,255,255,.35);
    border-radius: 7px;
    color: white;
    background: rgba(255,255,255,.08);
    font-family: "DM Sans", sans-serif;
    font-size: 8px;
    font-weight: 800;
    letter-spacing: .8px;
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

  if (themeButton) {
    header.insertBefore(link, themeButton);
  } else {
    header.appendChild(link);
  }

  const mobileStyle = document.createElement("style");

  mobileStyle.textContent = `
    @media (max-width: 600px) {
      .header-inner {
        display: flex !important;
        flex-wrap: nowrap !important;
        gap: 7px !important;
        padding: 15px 10px !important;
      }

      .brand {
        gap: 6px !important;
      }

      .brand-name {
        font-size: 10px !important;
        letter-spacing: 1px !important;
      }

      .brand-mark {
        width: 32px !important;
        height: 32px !important;
        font-size: 20px !important;
      }

      .edition-label {
        display: none !important;
      }

      #story-tracker-nav-link {
        padding: 8px 8px !important;
        font-size: 7px !important;
        letter-spacing: .5px !important;
      }

      #theme-toggle {
        padding: 8px !important;
        font-size: 8px !important;
      }
    }
  `;

  document.head.appendChild(mobileStyle);
})();

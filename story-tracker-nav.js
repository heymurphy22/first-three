// ============================================
// FIRST THREE — STORY TRACKER NAVIGATION
// ============================================

(function () {
  const header = document.querySelector(".header-inner");

  if (!header || document.getElementById("story-tracker-nav-link")) {
    return;
  }

  const link = document.createElement("a");
  link.id = "story-tracker-nav-link";
  link.href = "story-tracker.html";
  link.textContent = "STORY TRACKER";

  link.style.cssText = `
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 13px;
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

  const themeButton = header.querySelector("#theme-toggle");

  if (themeButton) {
    header.insertBefore(link, themeButton);
  } else {
    header.appendChild(link);
  }

  const mobileStyle = document.createElement("style");
  mobileStyle.textContent = `
    @media (max-width: 600px) {
      #story-tracker-nav-link {
        padding: 8px 9px !important;
        font-size: 8px !important;
      }
    }
  `;

  document.head.appendChild(mobileStyle);
})();


/* ============================================
   FIRST THREE — CENTRAL SITE EFFECTS
   One controller for permanent dark mode
   and seasonal visual effects.
   ============================================ */

(function () {
  "use strict";

  if (window.firstThreeSiteEffectsLoaded) return;
  window.firstThreeSiteEffectsLoaded = true;

  const root = document.documentElement;
  const TIME_ZONE = "America/New_York";

  // ==========================================
  // PERMANENT DARK MODE
  // ==========================================

  function applyDarkMode() {
    root.setAttribute("data-theme", "dark");
    root.style.colorScheme = "dark";

    const themeColor = document.querySelector(
      'meta[name="theme-color"]'
    );

    if (themeColor) {
      themeColor.setAttribute("content", "#101114");
    }

    document.querySelectorAll(
      "#theme-toggle, .theme-toggle"
    ).forEach(button => button.remove());
  }

  // ==========================================
  // SEASONAL CONFIGURATION
  // ==========================================

  function getEasternDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      month: "numeric",
      day: "numeric"
    }).formatToParts(new Date());

    const month = Number(
      parts.find(part => part.type === "month").value
    );

    const day = Number(
      parts.find(part => part.type === "day").value
    );

    return { month, day };
  }

  function isChristmasSeason() {
    const { month, day } = getEasternDate();

    // Christmas effects run December 1–26.
    return month === 12 && day >= 1 && day <= 26;
  }

  // ==========================================
  // CHRISTMAS STYLES
  // ==========================================

  function installChristmasStyles() {
    if (document.getElementById("ft-christmas-styles")) {
      return;
    }

    const style = document.createElement("style");
    style.id = "ft-christmas-styles";

    style.textContent = `
      #ft-snowfall {
        position: fixed;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
        z-index: 9997;
      }

      .ft-flake {
        position: absolute;
        top: -30px;
        color: #b9d8eb;
        text-shadow: 0 0 5px white;
        animation: ft-fall linear infinite;
        pointer-events: none;
      }

      @keyframes ft-fall {
        to {
          transform: translate3d(35px, 110vh, 0) rotate(360deg);
        }
      }

      #ft-snowmen {
        position: fixed;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
        z-index: 9999;
      }

      .ft-snowman {
        position: absolute;
        padding: 0;
        border: 0;
        background: transparent;
        box-shadow: none;
        cursor: pointer;
        pointer-events: auto;
        font-size: 36px;
        line-height: 1;
        animation: ft-bob 3s ease-in-out infinite;
        -webkit-tap-highlight-color: transparent;
      }

      @keyframes ft-bob {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-12px); }
      }

      .ft-snowman.ft-melting {
        pointer-events: none;
        animation: ft-melt 1.5s ease-in forwards;
      }

      @keyframes ft-melt {
        0% {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
        40% {
          opacity: .8;
          transform: translateY(15px) scale(.8,.7);
        }
        100% {
          opacity: 0;
          transform: translateY(65px) scale(.2,0);
        }
      }

      .ft-water {
        position: absolute;
        font-size: 24px;
        pointer-events: none;
        animation: ft-water 2s ease-out forwards;
      }

      @keyframes ft-water {
        0% {
          opacity: 1;
          transform: translate(-50%,-50%) scale(.7);
        }
        40% {
          opacity: 1;
          transform: translate(-50%,-50%) scale(1.2);
        }
        100% {
          opacity: 0;
          transform: translate(-50%,-50%) scale(.6);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .ft-flake,
        .ft-snowman,
        .ft-water {
          animation-duration: 30s;
        }
      }
    `;

    document.head.appendChild(style);
  }

  // ==========================================
  // SNOWFALL
  // ==========================================

  function createSnowfall() {
    let snow = document.getElementById("ft-snowfall");

    if (snow) return;

    snow = document.createElement("div");
    snow.id = "ft-snowfall";
    snow.setAttribute("aria-hidden", "true");

    document.body.appendChild(snow);

    for (let i = 0; i < 22; i++) {
      const flake = document.createElement("span");

      flake.className = "ft-flake";
      flake.innerHTML = window.FTIcon ? window.FTIcon.svg("snowflake", "ft-icon-svg") : "•";
      flake.style.left = Math.random() * 100 + "%";
      flake.style.fontSize = (8 + Math.random() * 12) + "px";
      flake.style.opacity = .25 + Math.random() * .5;
      flake.style.animationDuration = (13 + Math.random() * 18) + "s";
      flake.style.animationDelay = (-Math.random() * 25) + "s";

      snow.appendChild(flake);
    }
  }

  // ==========================================
  // INTERACTIVE SNOWMEN
  // ==========================================

  function createSnowmen() {
    let men = document.getElementById("ft-snowmen");

    if (men) return;

    men = document.createElement("div");
    men.id = "ft-snowmen";
    men.setAttribute("aria-label", "Interactive floating snowmen");

    document.body.appendChild(men);

    let active = 0;
    const maximum = 2;

    function spawnSnowman() {
      if (active >= maximum) return;

      active++;

      const snowman = document.createElement("button");
      snowman.type = "button";
      snowman.className = "ft-snowman";
      snowman.innerHTML = window.FTIcon ? window.FTIcon.svg("snowman", "ft-icon-svg") : "";
      snowman.setAttribute("aria-label", "Click to melt snowman");

      const x = 8 + Math.random() * 84;
      const y = 15 + Math.random() * 70;

      snowman.style.left = x + "%";
      snowman.style.top = y + "%";

      snowman.addEventListener("click", function () {
        if (snowman.classList.contains("ft-melting")) return;

        snowman.disabled = true;

        const water = document.createElement("span");
        water.className = "ft-water";
        water.innerHTML = window.FTIcon ? window.FTIcon.svg("droplet", "ft-icon-svg") : "";
        water.style.left = x + "%";
        water.style.top = y + "%";

        men.appendChild(water);
        snowman.classList.add("ft-melting");

        setTimeout(() => {
          snowman.remove();
          active = Math.max(0, active - 1);
        }, 1500);

        setTimeout(() => {
          water.remove();
        }, 2000);

        setTimeout(
          spawnSnowman,
          18000 + Math.random() * 10000
        );
      });

      men.appendChild(snowman);
    }

    spawnSnowman();

    setInterval(() => {
      if (active < maximum) {
        spawnSnowman();
      }
    }, 22000);
  }

  // ==========================================
  // SEASONAL CONTROLLER
  // ==========================================

  function removeChristmasEffects() {
    document.getElementById("ft-snowfall")?.remove();
    document.getElementById("ft-snowmen")?.remove();
  }

  function applySeasonalEffects() {
    if (isChristmasSeason()) {
      installChristmasStyles();
      createSnowfall();
      createSnowmen();

      root.setAttribute("data-season", "christmas");

      console.log("FIRST THREE: Christmas effects active.");
    } else {
      removeChristmasEffects();
      root.removeAttribute("data-season");

      console.log("FIRST THREE: Standard seasonal appearance active.");
    }
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  function initialize() {
    applyDarkMode();
    applySeasonalEffects();

    // Recheck the season periodically.
    // This allows effects to turn off automatically
    // when the seasonal date range ends.
    setInterval(() => {
      applyDarkMode();
      applySeasonalEffects();
    }, 60 * 60 * 1000);

    console.log("FIRST THREE: Central site effects initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

/* ============================================
   FIRST THREE — UNIVERSAL CHRISTMAS EFFECTS
   Falling snow, floating snowmen and melt effect
============================================ */

(function () {
  "use strict";

  // Prevent duplicate initialization.
  if (window.firstThreeChristmasEffects) return;
  window.firstThreeChristmasEffects = true;

  // Add the visual styles.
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
      animation: ft-fall linear infinite;
      text-shadow: 0 0 5px white;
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
      pointer-events: none;
      overflow: hidden;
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

  // Create effect containers.
  const snow = document.createElement("div");
  snow.id = "ft-snowfall";
  snow.setAttribute("aria-hidden", "true");

  const men = document.createElement("div");
  men.id = "ft-snowmen";
  men.setAttribute("aria-label", "Interactive floating snowmen");

  document.body.append(snow, men);

  // Create falling snow.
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

  // Create interactive snowmen.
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
    if (active < maximum) spawnSnowman();
  }, 22000);

  console.log("FIRST THREE CHRISTMAS EFFECTS INITIALIZED");
})();

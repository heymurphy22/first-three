/* FIRST THREE — non-blocking loading screen */
(function () {
  "use strict";
  const screen = document.getElementById("ft-loading-screen");
  if (!screen) return;
  const progress = document.getElementById("ft-loader-progress");
  const percent = document.getElementById("ft-loader-percent");
  let finished = false;
  let fallback;
  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(fallback);
    if (progress) progress.style.width = "100%";
    if (percent) percent.textContent = "100%";
    screen.classList.add("ft-loading-exit");
    document.body.classList.remove("ft-loading-active");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      screen.remove();
    } else {
      setTimeout(() => screen.remove(), 450);
    }
  }
  // Never hold the page hostage to fonts, images or third-party requests.
  fallback = setTimeout(finish, 1800);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", finish, { once: true });
  } else {
    finish();
  }
})();

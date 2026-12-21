/* FIRST THREE — homepage motion system */
(function () {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) return;

  root.classList.add("ft-motion-enabled");

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("ft-in-view");
      observer.unobserve(entry.target);
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -42px 0px"
  });

  function reveal(element, delay) {
    if (!element || element.classList.contains("ft-reveal")) return;
    element.classList.add("ft-reveal");
    element.style.setProperty("--ft-reveal-delay", (delay || 0) + "ms");
    revealObserver.observe(element);
  }

  function initialize() {
    const intro = document.querySelector(".intro");
    if (intro) {
      intro.querySelectorAll(".eyebrow, h1, .intro-description, .edition-date")
        .forEach((element, index) => {
          element.classList.add("ft-hero-enter");
          element.style.setProperty("--ft-hero-delay", (index * 115) + "ms");
        });
    }

    reveal(document.querySelector(".section-heading"), 0);
    reveal(document.getElementById("ft-accuracy"), 100);

    document.querySelectorAll(".story-card").forEach((card, index) => {
      reveal(card, index * 95);
    });

    reveal(document.querySelector(".about-section"), 0);
    document.querySelectorAll(".team-card").forEach((card, index) => {
      reveal(card, index * 110);
    });
    reveal(document.querySelector(".site-footer"), 0);

    // Story cards are replaced when the live edition loads; observe new cards too.
    const stories = document.getElementById("stories");
    if (stories) {
      const mutationObserver = new MutationObserver(() => {
        stories.querySelectorAll(".story-card:not(.ft-reveal)").forEach((card, index) => {
          reveal(card, index * 95);
        });
      });
      mutationObserver.observe(stories, { childList: true, subtree: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();

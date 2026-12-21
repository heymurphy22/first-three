/* FIRST THREE — universal, repeatable editorial motion */
(function () {
  "use strict";

  const root = document.documentElement;
  const motionPreference = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if ((motionPreference && motionPreference.matches) || !("IntersectionObserver" in window)) return;

  root.classList.add("ft-motion-enabled");

  const selectors = [
    "main > .intro",
    "main > section",
    ".archive-summary > *",
    ".tracker-summary > *",
    ".stats-grid > *",
    ".metrics > *",
    ".content-grid > .panel",
    ".two-column > .panel",
    ".source-grid > .source-card",
    ".edition-list > *",
    ".story-list > *",
    ".activity-list > *",
    ".calendar-day",
    ".summary-box",
    ".stat-card",
    ".metric",
    ".panel",
    ".archive-panel",
    ".source-card",
    ".method-panel",
    ".integrity-panel",
    ".lock-card",
    ".status-strip",
    ".check-item",
    ".quick-link",
    ".story-card",
    ".team-card",
    ".ft-accuracy-grid > *",
    ".ft-broadcast-step",
    ".site-footer"
  ].join(",");

  const observed = new WeakSet();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("ft-motion-visible", entry.isIntersecting);
    });
  }, {
    threshold: 0.06,
    rootMargin: "0px 0px -28px 0px"
  });

  function register(element) {
    if (!(element instanceof Element) || observed.has(element)) return;
    if (element.closest("#ft-loading-screen, .welcome-overlay, .welcome-modal")) return;
    observed.add(element);
    element.classList.add("ft-motion-item");

    const siblings = element.parentElement
      ? Array.from(element.parentElement.children).filter(child => child.matches && child.matches(selectors))
      : [];
    const index = Math.max(0, siblings.indexOf(element));
    element.style.setProperty("--ft-motion-delay", Math.min(index * 65, 260) + "ms");

    observer.observe(element);
  }

  function scan(scope) {
    if (!scope) return;
    if (scope.matches && scope.matches(selectors)) register(scope);
    if (scope.querySelectorAll) scope.querySelectorAll(selectors).forEach(register);
  }

  function start() {
    scan(document.body);

    // Observe future cards, rows, and archive/tracker results as data loads.
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) scan(node);
        });
      });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    // Keep the reveal behavior correct if the visitor changes motion settings.
    if (motionPreference && motionPreference.addEventListener) {
      motionPreference.addEventListener("change", (event) => {
        if (event.matches) {
          mutations.disconnect();
          observer.disconnect();
          document.querySelectorAll(".ft-motion-item").forEach((element) => {
            element.classList.add("ft-motion-visible");
            element.classList.remove("ft-motion-item");
          });
          root.classList.remove("ft-motion-enabled");
        }
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
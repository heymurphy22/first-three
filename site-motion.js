/* FIRST THREE — site-wide, repeatable scroll motion */
(function () {
  "use strict";
  const root = document.documentElement;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) return;
  root.classList.add("ft-motion-enabled");
  const selectors = [
    "main > section", "main > article", "main > .panel", "main > .page-intro",
    "main > .content-section", ".section-heading", ".story-card", ".edition-card",
    ".archive-card", ".source-card", ".team-card", ".stat-card", ".metric-card",
    ".panel", ".tracker-panel", ".timeline-entry", ".method-panel", ".check-item",
    ".quick-link", ".site-footer"
  ].join(",");
  const observed = new WeakSet();
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("ft-motion-visible", entry.isIntersecting);
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -36px 0px" });
  function register(element) {
    if (!(element instanceof Element) || observed.has(element)) return;
    if (element.closest("#ft-loading-screen, .welcome-overlay, .welcome-modal")) return;
    observed.add(element);
    element.classList.add("ft-motion-item");
    observer.observe(element);
  }
  function scan(scope) {
    if (!scope) return;
    if (scope.matches && scope.matches(selectors)) register(scope);
    if (scope.querySelectorAll) scope.querySelectorAll(selectors).forEach(register);
  }
  function start() {
    scan(document.body);
    const mutations = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) scan(node);
      }));
    });
    mutations.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
/* Experimental homepage scroll cards. Remove this file and its HTML reference to disable. */
(function () {
  "use strict";
  const root = document.getElementById("scroll-cards");
  if (!root) return;
  const food = [["🍅",340,10],["🍊",20,40],["🍋",60,90],["🍐",80,120],["🍏",100,140],["🫐",205,245],["🍆",260,290],["🍇",290,320]];
  const hue = h => `hsl(${h}, 100%, 50%)`;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
        entry.target.classList.add("ft-in-view");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.8 }) : null;
  food.forEach(([emoji, a, b], i) => {
    const item = document.createElement("div");
    item.className = "ft-scroll-card-container";
    item.style.setProperty("--ft-splash", `linear-gradient(306deg, ${hue(a)}, ${hue(b)})`);
    const splash = document.createElement("div");
    splash.className = "ft-scroll-splash";
    splash.setAttribute("aria-hidden", "true");
    const card = document.createElement("div");
    card.className = "ft-scroll-card";
    card.textContent = emoji;
    item.append(splash, card);
    root.appendChild(item);
    if (observer && !reduced.matches) observer.observe(item);
    else item.classList.add("ft-in-view");
  });
})();
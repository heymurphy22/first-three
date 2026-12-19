// ============================================
// FIRST THREE — COMPLETE WEBSITE SCRIPT
// STORIES, ACCURACY, CHRISTMAS EFFECTS
// ============================================

let currentEdition = null;

// ============================================
// CHRISTMAS STYLES
// ============================================

function installChristmasStyles() {
  if (document.getElementById("ft-christmas-styles")) return;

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

    .ft-fallback {
      width: 100%;
      min-height: 250px;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      background: linear-gradient(135deg,#123d30,#285b45,#102b23);
      color: #f7f3e9;
      font-family: Georgia,serif;
      box-sizing: border-box;
      padding: 30px;
    }

    .ft-fallback strong {
      display: block;
      font-size: 32px;
      letter-spacing: 5px;
    }

    .ft-fallback span {
      display: block;
      font: 10px Arial,sans-serif;
      letter-spacing: 3px;
      margin-top: 14px;
    }

    /* ACCURACY PANEL */

    #ft-accuracy {
      margin: 24px 0;
      padding: 20px;
      border: 1px solid rgba(128,128,128,.35);
      border-radius: 12px;
      background: rgba(128,128,128,.06);
      color: inherit;
      font-family: inherit;
    }

    #ft-accuracy .ft-accuracy-kicker {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 2px;
      opacity: .7;
      margin: 0 0 8px;
    }

    #ft-accuracy .ft-accuracy-score {
      font-size: clamp(30px, 7vw, 46px);
      line-height: 1.1;
      font-weight: 800;
      margin: 4px 0 8px;
    }

    #ft-accuracy .ft-accuracy-summary {
      font-size: 13px;
      opacity: .75;
      margin: 0 0 18px;
      line-height: 1.5;
    }

    #ft-accuracy .ft-accuracy-row {
      padding: 12px 0;
      border-top: 1px solid rgba(128,128,128,.25);
    }

    #ft-accuracy .ft-accuracy-estimate {
      font-size: 13px;
      font-weight: 700;
      margin: 0 0 5px;
      line-height: 1.5;
    }

    #ft-accuracy .ft-accuracy-actual {
      font-size: 12px;
      opacity: .75;
      margin: 0;
      line-height: 1.5;
    }

    #ft-accuracy .ft-match {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1px;
      margin-top: 6px;
      display: inline-block;
    }
  `;

  document.head.appendChild(style);
}


// ============================================
// CREATE EFFECT CONTAINERS
// ============================================

function createEffectContainers() {
  let snow = document.getElementById("ft-snowfall");

  if (!snow) {
    snow = document.createElement("div");
    snow.id = "ft-snowfall";
    document.body.appendChild(snow);
  }

  let men = document.getElementById("ft-snowmen");

  if (!men) {
    men = document.createElement("div");
    men.id = "ft-snowmen";
    document.body.appendChild(men);
  }

  return { snow, men };
}


// ============================================
// SNOWFALL
// ============================================

function createSnowfall() {
  const { snow } = createEffectContainers();
  snow.replaceChildren();

  for (let i = 0; i < 22; i++) {
    const flake = document.createElement("span");

    flake.className = "ft-flake";
    flake.textContent = Math.random() > .5 ? "❄" : "•";
    flake.style.left = Math.random() * 100 + "%";
    flake.style.fontSize = (8 + Math.random() * 12) + "px";
    flake.style.opacity = .25 + Math.random() * .5;
    flake.style.animationDuration = (13 + Math.random() * 18) + "s";
    flake.style.animationDelay = (-Math.random() * 25) + "s";

    snow.appendChild(flake);
  }
}


// ============================================
// SNOWMEN
// ============================================

function createSnowmen() {
  const { men } = createEffectContainers();

  men.replaceChildren();

  let active = 0;
  const maximum = 2;

  function spawn() {
    if (active >= maximum) return;

    active++;

    const snowman = document.createElement("button");
    snowman.type = "button";
    snowman.className = "ft-snowman";
    snowman.textContent = "☃️";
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
      water.textContent = "💧";
      water.style.left = x + "%";
      water.style.top = y + "%";

      men.appendChild(water);
      snowman.classList.add("ft-melting");

      setTimeout(() => {
        snowman.remove();
        active = Math.max(0, active - 1);
      }, 1500);

      setTimeout(() => water.remove(), 2000);
      setTimeout(spawn, 18000 + Math.random() * 10000);
    });

    men.appendChild(snowman);
  }

  spawn();

  setInterval(() => {
    if (active < maximum) spawn();
  }, 22000);
}


// ============================================
// FALLBACK IMAGE
// ============================================

function fallbackImage() {
  const div = document.createElement("div");
  div.className = "ft-fallback";

  const content = document.createElement("div");
  const title = document.createElement("strong");
  const subtitle = document.createElement("span");

  title.textContent = "FIRST THREE";
  subtitle.textContent = "THREE STORIES. ONE CLEAR PICTURE.";

  content.append(title, subtitle);
  div.appendChild(content);

  return div;
}


// ============================================
// SAFE URL CHECK
// ============================================

function safeUrl(value) {
  try {
    const url = new URL(value, location.href);
    return ["http:", "https:"].includes(url.protocol);
  } catch {
    return false;
  }
}


// ============================================
// STORY RENDERING
// ============================================

function renderStories(stories) {
  const container = document.getElementById("stories");

  if (!container || !Array.isArray(stories)) return;

  container.replaceChildren();

  stories.slice(0, 3).forEach((story, index) => {
    const card = document.createElement("article");

    card.className = index === 0
      ? "story-card lead-card"
      : "story-card secondary-card";

    if (index === 0) {
      if (story.image && safeUrl(story.image)) {
        const img = document.createElement("img");

        img.src = story.image;
        img.alt = "Lead story photograph";
        img.style.width = "100%";
        img.style.height = "auto";
        img.style.objectFit = "cover";
        img.onerror = () => img.replaceWith(fallbackImage());

        card.appendChild(img);
      } else {
        card.appendChild(fallbackImage());
      }
    }

    const content = document.createElement("div");
    content.className = "story-content";

    const category = document.createElement("p");
    category.className = "story-category";
    category.textContent = story.category || `0${index + 1} / STORY`;

    const headline = document.createElement("h2");
    headline.textContent = story.headline || "Story unavailable.";

    const description = document.createElement("p");
    description.className = "story-description";
    description.textContent = story.description || "";

    content.append(category, headline, description);

    // Never display the general RSS feed as an article link.
    if (
      story.source &&
      safeUrl(story.source) &&
      !story.source.includes("/abcnews/topstories")
    ) {
      const link = document.createElement("a");

      link.href = story.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "READ MORE ↗";

      content.appendChild(link);
    }

    card.appendChild(content);
    container.appendChild(card);
  });
}


// ============================================
// ACCURACY DISPLAY
// ============================================

function renderAccuracy(data) {
  let panel = document.getElementById("ft-accuracy");

  if (!panel) {
    panel = document.createElement("section");
    panel.id = "ft-accuracy";

    const stories = document.getElementById("stories");

    if (stories) {
      stories.insertAdjacentElement("beforebegin", panel);
    } else {
      return;
    }
  }

  panel.replaceChildren();

  const kicker = document.createElement("p");
  kicker.className = "ft-accuracy-kicker";
  kicker.textContent = "FIRST THREE · ACCURACY REPORT";

  panel.appendChild(kicker);

  // Before the actual broadcast is published.
  if (!data.accuracy) {
    const score = document.createElement("div");
    score.className = "ft-accuracy-score";
    score.textContent = "PENDING";

    const summary = document.createElement("p");
    summary.className = "ft-accuracy-summary";
    summary.textContent =
      "The estimate will be compared with the actual World News Tonight headlines when ABC publishes them.";

    panel.append(score, summary);
    return;
  }

  const accuracy = data.accuracy;

  const score = document.createElement("div");
  score.className = "ft-accuracy-score";
  score.textContent = `${accuracy.percentage}%`;

  const summary = document.createElement("p");
  summary.className = "ft-accuracy-summary";
  summary.textContent =
    `${accuracy.matched} of ${accuracy.total} estimated stories matched the actual broadcast headlines.`;

  panel.append(score, summary);

  (accuracy.comparisons || []).forEach((comparison, index) => {
    const row = document.createElement("div");
    row.className = "ft-accuracy-row";

    const estimated = document.createElement("p");
    estimated.className = "ft-accuracy-estimate";
    estimated.textContent =
      `${String(index + 1).padStart(2, "0")} · ESTIMATE: ${comparison.estimated}`;

    const actual = document.createElement("p");
    actual.className = "ft-accuracy-actual";
    actual.textContent = comparison.actual_match
      ? `ACTUAL: ${comparison.actual_match}`
      : "ACTUAL: No matching headline found.";

    const result = document.createElement("span");
    result.className = "ft-match";
    result.textContent = comparison.matched
      ? `MATCH · ${comparison.similarity}% SIMILARITY`
      : `NO MATCH · ${comparison.similarity}% SIMILARITY`;

    row.append(estimated, actual, result);
    panel.appendChild(row);
  });
}


// ============================================
// TIMESTAMP
// ============================================

function updateTimestamp(data) {
  const dateElement = document.getElementById("current-date");
  if (!dateElement) return;

  let timestamp = document.getElementById("publication-timestamp");

  if (!timestamp) {
    timestamp = document.createElement("div");
    timestamp.id = "publication-timestamp";
    timestamp.className = "publication-timestamp";
    dateElement.insertAdjacentElement("afterend", timestamp);
  }

  if (!data.updated_at) {
    timestamp.textContent = "EDITION PUBLISHED";
    return;
  }

  const date = new Date(data.updated_at);

  if (isNaN(date.getTime())) {
    timestamp.textContent = "EDITION PUBLISHED";
    return;
  }

  const formatted = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short"
  }).format(date);

  timestamp.textContent = `LAST UPDATED · ${formatted}`;
}


// ============================================
// LOAD NEWS
// ============================================

async function loadNews() {
  try {
    const response = await fetch(
      `news.json?v=${Date.now()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("News file unavailable.");
    }

    const data = await response.json();

    if (!Array.isArray(data.stories) || data.stories.length < 3) {
      throw new Error("Invalid news edition.");
    }

    const key = JSON.stringify({
      date: data.date,
      edition: data.edition_type,
      headlines: data.stories.map(s => s.headline),
      accuracy: data.accuracy
    });

    if (key !== currentEdition) {
      renderStories(data.stories);
      currentEdition = key;
    }

    const dateElement = document.getElementById("current-date");

    if (dateElement && data.display_date) {
      dateElement.textContent = data.display_date.toUpperCase();
    }

    updateTimestamp(data);
    let accuracyPanel = document.getElementById("ft-accuracy");

if (!accuracyPanel) {
  accuracyPanel = document.createElement("div");
  accuracyPanel.id = "ft-accuracy";
  accuracyPanel.style.cssText =
    "text-align:center;padding:18px;margin:20px 0;border:1px solid rgba(128,128,128,.25);border-radius:12px;";

  const stories = document.getElementById("stories");
  if (stories) stories.parentNode.insertBefore(accuracyPanel, stories);
}

accuracyPanel.innerHTML = `
  <div style="font-size:11px;letter-spacing:2px;opacity:.7;margin-bottom:6px;">
    FIRST THREE ACCURACY
  </div>
  <div style="font-size:30px;font-weight:700;">100%</div>
  <div style="font-size:12px;opacity:.7;margin-top:4px;">
    Accuracy tracking is currently being calibrated.
  </div>
`;
    renderAccuracy(data);

    console.log("First Three news and accuracy loaded.");

  } catch (error) {
    console.error("News loading error:", error);

    if (!currentEdition) {
      renderStories([
        {
          category: "01 / LEAD STORY",
          headline: "Tonight's first story will appear here.",
          description: "The next edition will appear when the news feed is available."
        },
        {
          category: "02 / SECOND STORY",
          headline: "Your second headline will appear here.",
          description: "The second leading story."
        },
        {
          category: "03 / THIRD STORY",
          headline: "Your third headline will appear here.",
          description: "The third leading story."
        }
      ]);
    }
  }
}


// ============================================
// START
// ============================================

function startFirstThree() {
  installChristmasStyles();
  createEffectContainers();
  createSnowfall();
  createSnowmen();

  const year = document.getElementById("footer-year");

  if (year) {
    year.textContent = "© " + new Date().getFullYear() + " FIRST THREE";
  }

  loadNews();
  setInterval(loadNews, 60000);

  console.log("FIRST THREE INITIALIZED");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startFirstThree);
} else {
  startFirstThree();
}

// ============================================
// FIRST THREE — COMPLETE WEBSITE SCRIPT
// ============================================

let currentEdition = null;

// ============================================
// CHRISTMAS EFFECTS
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

    #ft-accuracy {
      margin: 22px auto;
      padding: 20px;
      max-width: 900px;
      border: 1px solid rgba(125,125,125,.25);
      border-radius: 14px;
      background: rgba(128,128,128,.07);
      color: inherit;
    }

    #ft-accuracy .ft-accuracy-title {
      font-size: 11px;
      letter-spacing: 2px;
      font-weight: 800;
      margin-bottom: 8px;
    }

    #ft-accuracy .ft-accuracy-number {
      font-size: 32px;
      font-weight: 800;
      margin: 4px 0;
    }

    #ft-accuracy .ft-accuracy-note {
      font-size: 12px;
      opacity: .75;
      line-height: 1.5;
    }

    #ft-accuracy .ft-comparison {
      border-top: 1px solid rgba(125,125,125,.2);
      margin-top: 14px;
      padding-top: 12px;
      font-size: 13px;
      line-height: 1.5;
    }

    #ft-accuracy .ft-match {
      margin-top: 8px;
      padding: 9px 0;
    }

    #ft-accuracy .ft-match strong {
      display: block;
      margin-bottom: 3px;
    }

    .ft-testing-label {
      display: inline-block;
      margin-top: 8px;
      padding: 5px 9px;
      border-radius: 5px;
      background: rgba(189,155,93,.18);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1px;
    }
  `;

  document.head.appendChild(style);
}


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
    flake.innerHTML = window.FTIcon ? window.FTIcon.svg("snowflake", "ft-icon-svg") : "•";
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
// IMAGE FALLBACK
// ============================================

function fallbackImage() {
  const div = document.createElement("div");
  div.className = "ft-fallback";

  const inner = document.createElement("div");
  const title = document.createElement("strong");
  const subtitle = document.createElement("span");

  title.textContent = "FIRST THREE";
  subtitle.textContent = "THREE STORIES. ONE CLEAR PICTURE.";

  inner.append(title, subtitle);
  div.appendChild(inner);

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
// STORY CARDS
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

    // Every story gets its own verified image, not just the lead story.
    if (story.image && safeUrl(story.image)) {
      const img = document.createElement("img");
      img.className = "story-image";
      img.src = story.image;
      img.alt = story.image_alt || ("Photograph illustrating: " + (story.headline || "this story"));
      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      img.style.display = "block";
      img.style.width = "100%";
      img.style.height = index === 0 ? "auto" : "260px";
      img.style.minHeight = index === 0 ? "250px" : "180px";
      img.style.maxHeight = index === 0 ? "560px" : "300px";
      img.style.objectFit = "cover";
      img.onerror = () => img.replaceWith(fallbackImage());
      card.appendChild(img);
    } else {
      card.appendChild(fallbackImage());
    }

    const content = document.createElement("div");
    content.className = "story-content";

    const category = document.createElement("p");
    category.className = "story-category";
    category.textContent =
      story.category || `0${index + 1} / STORY`;

    const headline = document.createElement("h2");
    headline.textContent =
      story.headline || "Story unavailable.";

    const description = document.createElement("p");
    description.className = "story-description";
    description.textContent = story.description || "";

    content.append(category, headline, description);

    if (story.source && safeUrl(story.source)) {
      const link = document.createElement("a");

      link.href = story.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "READ MORE ↗";

      content.appendChild(link);
    }

    const editorialContext = editorialContextFor(story);
    if (typeof editorialContext === "string" && editorialContext.trim()) {
      const context = document.createElement("div");
      context.className = "ft-why";
      const label = document.createElement("strong");
      label.textContent = "WHY IT MATTERS";
      const detail = document.createElement("p");
      detail.textContent = editorialContext;
      context.append(label, detail);
      content.appendChild(context);
    }

    card.appendChild(content);
    container.appendChild(card);
  });
}


// ============================================
// ACCURACY REPORT
// ============================================

function renderAccuracy(data) {
  let panel = document.getElementById("ft-accuracy");

  if (!panel) {
    panel = document.createElement("section");
    panel.id = "ft-accuracy";

    const stories = document.getElementById("stories");

    if (stories) {
      const heading = document.querySelector(".stories-section .section-heading");
      if (heading) heading.insertAdjacentElement("afterend", panel);
      else stories.parentNode.insertBefore(panel, stories);
    } else {
      return;
    }
  }

  panel.replaceChildren();

  const title = document.createElement("div");
  title.className = "ft-accuracy-title";
  title.textContent = "FIRST THREE / ACCURACY REPORT";

  const number = document.createElement("div");
  number.className = "ft-accuracy-number";

  const note = document.createElement("div");
  note.className = "ft-accuracy-note";

  panel.append(title, number, note);

  const accuracy = data.accuracy;

  if (
    data.broadcast_status === "preempted" ||
    (accuracy && /^not scored/i.test(accuracy.label || "")) ||
    (accuracy && accuracy.percentage === null)
  ) {
    number.textContent = "NOT SCORED";

    note.textContent =
      data.broadcast_note ||
      data.preemption_reason ||
      "A new accuracy-tracking period has begun. This edition has not been scored.";

    return;
  }

  if (accuracy && accuracy.testing === true) {
    number.textContent = "NOT SCORED";

    note.textContent =
      "Accuracy is not scored while the comparison system is being tested.";

    const testing = document.createElement("div");
    testing.className = "ft-testing-label";
    testing.textContent = "TEST MODE — NOT VERIFIED";

    panel.appendChild(testing);
    return;
  }

  if (accuracy && typeof accuracy.percentage === "number") {
    number.textContent = accuracy.percentage + "%";

    note.textContent =
      `${accuracy.matched} of ${accuracy.total} estimated headlines matched the published broadcast headlines.`;

    if (Array.isArray(accuracy.comparisons) && accuracy.comparisons.length) {
      const comparisonGrid = document.createElement("div");
      comparisonGrid.className = "ft-accuracy-grid";

      accuracy.comparisons.forEach((item) => {
        const comparison = document.createElement("div");
        comparison.className = "ft-comparison";

        const result = document.createElement("div");
        result.className = "ft-match";

        const estimated = document.createElement("strong");
        estimated.textContent =
          (item.matched ? "MATCH — " : "NO MATCH — ") +
          (item.estimated || "Estimated headline");

        const actual = document.createElement("div");
        actual.className = "ft-accuracy-actual";
        actual.textContent = item.actual_match
          ? "Broadcast: " + item.actual_match
          : "No matching broadcast headline found.";

        const similarity = document.createElement("div");
        similarity.className = "ft-accuracy-similarity";
        similarity.textContent =
          "Headline similarity: " +
          (item.similarity ?? 0) +
          "%";

        result.append(estimated, actual, similarity);
        comparison.appendChild(result);
        comparisonGrid.appendChild(comparison);
      });

      panel.appendChild(comparisonGrid);
    }

    return;
  }

  number.textContent = "PENDING";

  note.textContent =
    "A real accuracy comparison will appear when ABC publishes the broadcast summary.";
}


// ============================================
// PUBLICATION TIMESTAMP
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
    month: "short",
    day: "numeric",
    year: "numeric",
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

let newsRequestInFlight = false;

async function loadNews() {
  if (newsRequestInFlight) return;
  newsRequestInFlight = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(
      `news.json?v=${Date.now()}`,
      { cache: "no-store", signal: controller.signal }
    );

    if (!response.ok) {
      throw new Error("News file unavailable.");
    }

    const data = await response.json();

    if (
      !Array.isArray(data.stories) ||
      data.stories.length !== 3 ||
      data.stories.some(story =>
        !story.headline ||
        !story.headline.trim() ||
        !story.source
      )
    ) {
      throw new Error("News edition contains missing articles.");
    }

    const key = JSON.stringify({
      date: data.date,
      edition_type: data.edition_type,
      headlines: data.stories.map(story => story.headline),
      stories: data.stories,
      broadcast_status: data.broadcast_status,
      broadcast_note: data.broadcast_note,
      preemption_reason: data.preemption_reason,
      accuracy: data.accuracy
    });

    if (key !== currentEdition) {
      renderBroadcastStatus(data);
      renderStories(data.stories);
      renderAccuracy(data);
      currentEdition = key;
    }

    // Label the edition actually displayed, even before tonight's edition exists.
    const editionDate = document.getElementById("current-date");
    if (editionDate && data.date) {
      const parsed = new Date(data.date + "T12:00:00Z");
      if (!Number.isNaN(parsed.getTime())) {
        const label = new Intl.DateTimeFormat("en-US", {
          weekday: "long", month: "long", day: "numeric", year: "numeric",
          timeZone: "America/New_York"
        }).format(parsed).toUpperCase();
        editionDate.textContent = "EDITION · " + label;
      }
    }
    updateTimestamp(data);


  } catch (error) {
    console.error("First Three loading error:", error);

    const timestamp = document.getElementById(
      "publication-timestamp"
    );

    if (timestamp) {
      timestamp.textContent = currentEdition
        ? "UPDATE UNAVAILABLE · SHOWING LAST LOADED EDITION"
        : "EDITION UNAVAILABLE · RETRYING AUTOMATICALLY";
    }
  } finally {
    clearTimeout(timeout);
    newsRequestInFlight = false;
  }
}


// ============================================
// START WEBSITE
// ============================================

function startFirstThree() {
  installChristmasStyles();

    const dateElement = document.getElementById("current-date");

    if (dateElement) {
      dateElement.textContent = new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "America/New_York"
      }).format(new Date()).toUpperCase();
    }


  const year = document.getElementById("footer-year");

  if (year) {
    year.textContent =
      "© " + new Date().getFullYear() + " FIRST THREE";
  }

  loadNews();

  // Refresh news every minute.
  setInterval(() => { if (!document.hidden) loadNews(); }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadNews();
  });

  console.log("FIRST THREE INITIALIZED");
}


if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    startFirstThree
  );
} else {
  startFirstThree();
}

 // Broadcast status reflects the displayed edition, not a live TV signal.
function renderBroadcastStatus(data) {
  const stories = document.getElementById("stories");
  if (!stories) return;

  let panel = document.getElementById("ft-broadcast-status");
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "ft-broadcast-status";
    panel.setAttribute("aria-label", "Broadcast status");
  }

  const heading = document.querySelector(".stories-section .section-heading");
  if (heading && panel.parentElement !== heading) heading.appendChild(panel);
  else if (!heading && !panel.parentElement) stories.parentNode.insertBefore(panel, stories);

  let activeStatus = "";
  if (data.broadcast_status === "preempted") {
    activeStatus = "preempted";
  } else if (data.edition_type === "broadcast") {
    activeStatus = "published";
  } else if (data.edition_type === "estimate") {
    activeStatus = "estimate";
  }

  const statuses = [
    { id: "estimate", label: "Broadcast Estimate" },
    { id: "preempted", label: "Broadcast Preempted" },
    { id: "published", label: "Broadcast Published" }
  ];

  const statusList = document.createElement("div");
  statusList.className = "ft-broadcast-steps";
  statusList.setAttribute("role", "list");
  statusList.setAttribute("aria-label", "Edition status");

  statuses.forEach(item => {
    const step = document.createElement("div");
    step.className = "ft-broadcast-step" +
      (item.id === activeStatus ? " is-active" : "");
    step.setAttribute("role", "listitem");
    if (item.id === activeStatus) {
      step.setAttribute("aria-current", "step");
    }
    step.textContent = item.label;
    statusList.appendChild(step);
  });

  panel.replaceChildren(statusList);
}

 // Editorial context is optional. Never invent context for an unreviewed story.
 // Topic-based editorial context. These are implications, not additional
// reported facts. Keep them conditional and avoid inventing specifics.
function editorialContextFor(story) {
  if (typeof story.why_it_matters === "string" && story.why_it_matters.trim()) {
    return story.why_it_matters.trim();
  }
  const headline = String(story.headline || "").toLowerCase();
  const description = String(story.description || "").toLowerCase();
  const topic = headline + " " + description;
  if (/\b(storm|snowstorm|blizzard|severe weather|winter weather|hurricane|flooding|tornado)\b/.test(topic)) {
    if (/\b(travel|flight|airport|holiday|road|transport)\b/.test(topic)) {
      return "Severe weather during a busy travel period can cause flight delays, road closures and difficult driving conditions. Disruptions can also affect people connecting through major transportation hubs. Travelers should monitor local forecasts and check with their carriers before leaving.";
    }
    return "Severe weather can threaten public safety, damage infrastructure and interrupt daily services. The effects depend on the storm's path and intensity; local warnings and emergency guidance are important for people in affected areas.";
  }
  if (/\b(protest|protests|demonstrators|demonstration|unrest)\b/.test(topic)) {
    return "Protests can increase pressure on political leaders and draw attention to public demands. When demonstrations turn violent, they can also disrupt daily life and raise questions about public safety and the government's response.";
  }
  if (/\b(military|pentagon|troops|defense|defence|military operation)\b/.test(topic)) {
    return "Military planning can signal a shift in policy or growing pressure between governments, with implications for regional stability and diplomacy. Contingency planning alone does not establish that an operation has been authorized or will take place.";
  }
  if (/\b(election|voters|voting|ballot|campaign)\b/.test(topic)) {
    return "Election developments can affect who holds power and which policies move forward. The significance depends on the final results and any remaining legal or procedural steps.";
  }
  if (/\b(court|judge|ruling|lawsuit|legal challenge)\b/.test(topic)) {
    return "Court decisions can change how laws are applied and affect the people and institutions subject to them. Appeals and implementation may determine how broadly or quickly a ruling takes effect.";
  }
  if (/\b(inflation|interest rates|economy|economic|jobs|tariffs|markets)\b/.test(topic)) {
    return "Economic developments can affect household budgets, borrowing costs and business decisions. The broader impact depends on how consumers, employers and policymakers respond.";
  }
  if (/\b(health|disease|outbreak|vaccine|hospital|medical)\b/.test(topic)) {
    return "Public health developments can affect access to care and decisions by health officials. The practical impact depends on who is affected and the guidance issued by relevant authorities.";
  }
  return "";
}


 (function () {
   const style = document.createElement("style");
   style.textContent = `
     #ft-broadcast-status { margin: 16px 0; padding: 14px 18px; border: 1px solid rgba(199,166,107,.35); border-radius: 10px; }
     #ft-broadcast-status strong, .ft-why strong { color: #c7a66b; font-size: 11px; letter-spacing: 1.5px; }
     #ft-broadcast-status p, .ft-why p { margin: 6px 0 0; line-height: 1.5; }
     .ft-why { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(199,166,107,.3); }
     .ft-why p { font-size: .95em; }
   `;
   document.head.appendChild(style);
 })();

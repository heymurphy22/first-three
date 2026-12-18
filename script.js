```javascript
// ============================================
// FIRST THREE — COMPLETE WEBSITE SCRIPT
// ============================================

let currentEdition = null;

// ============================================
// CHRISTMAS EFFECTS — STYLING
// ============================================

function installChristmasStyles() {
  if (document.getElementById("first-three-effects")) return;

  const style = document.createElement("style");
  style.id = "first-three-effects";

  style.textContent = `
    #snowfall {
      position: fixed !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      z-index: 900 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    .snowflake {
      position: absolute !important;
      top: -30px !important;
      display: block !important;
      color: #ffffff !important;
      text-shadow: 0 0 3px #285b45, 0 0 7px rgba(18,61,48,.5) !important;
      pointer-events: none !important;
      animation-name: first-three-snowfall !important;
      animation-timing-function: linear !important;
      animation-iteration-count: infinite !important;
      will-change: transform !important;
    }

    @keyframes first-three-snowfall {
      from { transform: translate3d(0,-5vh,0) rotate(0deg); }
      to { transform: translate3d(45px,110vh,0) rotate(360deg); }
    }

    #snowmen {
      position: fixed !important;
      inset: 0 !important;
      width: 100% !important;
      height: 100% !important;
      z-index: 901 !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }

    .floating-snowman {
      position: absolute !important;
      display: block !important;
      padding: 0 !important;
      border: 0 !important;
      background: transparent !important;
      cursor: pointer !important;
      pointer-events: auto !important;
      line-height: 1 !important;
      filter: drop-shadow(0 3px 5px rgba(0,0,0,.25)) !important;
      animation: first-three-snowman-float 4s ease-in-out infinite !important;
      -webkit-tap-highlight-color: transparent;
    }

    @keyframes first-three-snowman-float {
      0%, 100% { transform: translateY(0) rotate(-6deg); }
      50% { transform: translateY(-16px) rotate(6deg); }
    }

    .floating-snowman.melting {
      animation: first-three-melt 1.2s ease-in forwards !important;
      pointer-events: none !important;
    }

    @keyframes first-three-melt {
      0% {
        transform: translateY(0) scale(1);
        opacity: 1;
        filter: blur(0);
      }
      30% {
        transform: translateY(8px) scale(.9,.7);
        opacity: .9;
      }
      65% {
        transform: translateY(25px) scale(.8,.25);
        opacity: .5;
        filter: blur(1px);
      }
      100% {
        transform: translateY(38px) scale(.7,0);
        opacity: 0;
        filter: blur(3px);
      }
    }

    .snowman-puddle {
      position: absolute !important;
      font-size: 27px !important;
      pointer-events: none !important;
      transform: translate(-50%,-50%);
      animation: first-three-puddle .5s ease-out both;
    }

    @keyframes first-three-puddle {
      from {
        opacity: 0;
        transform: translate(-50%,-50%) scale(.2);
      }
      to {
        opacity: 1;
        transform: translate(-50%,-50%) scale(1);
      }
    }

    @media (max-width: 600px) {
      .floating-snowman {
        font-size: 29px !important;
      }
    }
  `;

  document.head.appendChild(style);
}

// ============================================
// FALLBACK LEAD IMAGE
// ============================================

function createFallbackImage() {
  const fallback = document.createElement("div");
  fallback.className = "lead-image-placeholder fallback-art";

  fallback.innerHTML = `
    <div class="fallback-inner">
      <div class="fallback-topline">THE DAILY EDITION</div>
      <div class="fallback-number">01</div>
      <div class="fallback-title">FIRST THREE</div>
      <div class="fallback-subtitle">THE LEAD STORY</div>
      <div class="fallback-bottomline">
        THREE STORIES. ONE CLEAR PICTURE.
      </div>
    </div>
  `;

  fallback.style.cssText = `
    width: 100%;
    min-height: 270px;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    color: #f7f3e9;
    background:
      radial-gradient(circle at 50% 40%, rgba(189,155,93,.24), transparent 42%),
      linear-gradient(135deg, #123d30, #285b45 65%, #102b23);
    overflow: hidden;
  `;

  const inner = fallback.querySelector(".fallback-inner");
  inner.style.cssText = "padding:35px 20px;width:100%;position:relative;";

  const styles = {
    ".fallback-topline": "font:700 10px 'DM Sans',sans-serif;letter-spacing:4px;color:#e5d8bd;",
    ".fallback-number": "font:600 76px 'Playfair Display',serif;color:rgba(247,243,233,.16);line-height:1.1;margin:12px 0;",
    ".fallback-title": "font:700 29px 'Playfair Display',serif;letter-spacing:5px;color:#f7f3e9;",
    ".fallback-subtitle": "font:700 10px 'DM Sans',sans-serif;letter-spacing:4px;color:#e5d8bd;margin-top:13px;",
    ".fallback-bottomline": "font:500 8px 'DM Sans',sans-serif;letter-spacing:2px;color:rgba(247,243,233,.65);margin-top:30px;"
  };

  Object.entries(styles).forEach(([selector, css]) => {
    const element = fallback.querySelector(selector);
    if (element) element.style.cssText = css;
  });

  return fallback;
}

// ============================================
// STORY DISPLAY
// ============================================

function isSafeUrl(value) {
  try {
    const url = new URL(value, window.location.href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function renderStories(stories) {
  const container = document.getElementById("stories");

  if (!container || !Array.isArray(stories) || stories.length === 0) {
    return;
  }

  container.replaceChildren();

  stories.slice(0, 3).forEach((story, index) => {
    const card = document.createElement("article");

    card.className = index === 0
      ? "story-card lead-card"
      : "story-card secondary-card";

    if (index === 0) {
      if (story.image && isSafeUrl(story.image)) {
        const image = document.createElement("img");

        image.src = story.image;
        image.alt = "Photograph accompanying the lead story";
        image.className = "lead-image-placeholder";
        image.style.width = "100%";
        image.style.height = "auto";
        image.style.minHeight = "205px";
        image.style.maxHeight = "430px";
        image.style.objectFit = "cover";
        image.style.display = "block";

        image.onerror = () => {
          image.replaceWith(createFallbackImage());
        };

        card.appendChild(image);
      } else {
        card.appendChild(createFallbackImage());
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

    if (story.source && isSafeUrl(story.source)) {
      const link = document.createElement("a");

      link.href = story.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "READ MORE ↗";
      link.style.display = "inline-block";
      link.style.marginTop = "16px";
      link.style.color = "#a52f3b";
      link.style.fontSize = "10px";
      link.style.fontWeight = "800";
      link.style.letterSpacing = "1px";

      content.appendChild(link);
    }

    card.appendChild(content);
    container.appendChild(card);
  });
}

// ============================================
// DATE AND PUBLICATION TIMESTAMP
// ============================================

function updateDate() {
  const now = new Date();
  const yearElement = document.getElementById("footer-year");

  if (yearElement) {
    yearElement.textContent = "© " + now.getFullYear() + " FIRST THREE";
  }
}

function updateTimestamp(data) {
  let timestampElement = document.getElementById("publication-timestamp");

  if (!timestampElement) {
    const dateElement = document.getElementById("current-date");
    if (!dateElement) return;

    timestampElement = document.createElement("div");
    timestampElement.id = "publication-timestamp";
    timestampElement.className = "publication-timestamp";

    dateElement.insertAdjacentElement("afterend", timestampElement);
  }

  if (!data.updated_at) {
    timestampElement.textContent = "EDITION PUBLISHED";
    return;
  }

  const published = new Date(data.updated_at);

  if (isNaN(published.getTime())) {
    timestampElement.textContent = "EDITION PUBLISHED";
    return;
  }

  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short"
  }).format(published);

  timestampElement.textContent = `EDITION PUBLISHED · ${formatted}`;
}

// ============================================
// LOAD AUTOMATIC NEWS
// ============================================

async function loadNews() {
  try {
    const response = await fetch(
      `news.json?v=${Date.now()}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("News file could not be loaded.");
    }

    const data = await response.json();

    if (!data.stories || data.stories.length < 3) {
      throw new Error("The edition does not contain three stories.");
    }

    const editionKey = JSON.stringify({
      date: data.date,
      headlines: data.stories.map(story => story.headline),
      image: data.stories[0].image || ""
    });

    if (editionKey !== currentEdition) {
      renderStories(data.stories);
      currentEdition = editionKey;
    }

    const dateElement = document.getElementById("current-date");

    if (dateElement && data.display_date) {
      dateElement.textContent = data.display_date.toUpperCase();
    }

    updateTimestamp(data);

    console.log("First Three edition loaded:", data.date);

  } catch (error) {
    console.error("First Three update:", error);

    if (!currentEdition) {
      renderStories([
        {
          category: "01 / LEAD STORY",
          headline: "Tonight's first story will appear here.",
          description: "The next edition will appear when ABC publishes its headlines.",
          image: ""
        },
        {
          category: "02 / SECOND STORY",
          headline: "Your second headline will appear here.",
          description: "The second leading story from the broadcast."
        },
        {
          category: "03 / THIRD STORY",
          headline: "Your third headline will appear here.",
          description: "The third leading story from the broadcast."
        }
      ]);
    }
  }
}

// ============================================
// FALLING SNOW
// ============================================

function createSnowfall() {
  const container = document.getElementById("snowfall");

  if (!container) {
    console.error("First Three: Snowfall container is missing.");
    return;
  }

  container.replaceChildren();

  for (let i = 0; i < 55; i++) {
    const snowflake = document.createElement("span");

    snowflake.className = "snowflake";
    snowflake.textContent = Math.random() > 0.5 ? "❄" : "•";
    snowflake.style.left = Math.random() * 100 + "%";
    snowflake.style.fontSize = (9 + Math.random() * 13) + "px";
    snowflake.style.animationDuration = (10 + Math.random() * 16) + "s";
    snowflake.style.animationDelay = (-Math.random() * 25) + "s";
    snowflake.style.opacity = (0.45 + Math.random() * 0.5).toString();

    container.appendChild(snowflake);
  }

  console.log("First Three: Snowfall activated.");
}

// ============================================
// INTERACTIVE SNOWMEN
// ============================================

function createSnowmen() {
  const container = document.getElementById("snowmen");

  if (!container) {
    console.error("First Three: Snowmen container is missing.");
    return;
  }

  container.replaceChildren();

  function spawnSnowman() {
    const snowman = document.createElement("button");

    snowman.className = "floating-snowman";
    snowman.type = "button";
    snowman.textContent = "☃️";
    snowman.setAttribute("aria-label", "Melt this snowman");

    const left = 5 + Math.random() * 88;
    const top = 10 + Math.random() * 78;

    snowman.style.left = left + "%";
    snowman.style.top = top + "%";
    snowman.style.fontSize = (27 + Math.random() * 15) + "px";
    snowman.style.animationDelay = (-Math.random() * 4) + "s";

    snowman.addEventListener("click", () => {
      if (snowman.classList.contains("melting")) return;

      const puddle = document.createElement("span");

      puddle.className = "snowman-puddle";
      puddle.textContent = "💧";
      puddle.style.left = left + "%";
      puddle.style.top = top + "%";

      container.appendChild(puddle);

      snowman.classList.add("melting");
      snowman.disabled = true;

      // Remove snowman after its 1.2-second melting animation.
      setTimeout(() => {
        snowman.remove();

        // Water droplet disappears 2 seconds after the click.
        setTimeout(() => {
          puddle.remove();
        }, 800);

        // Slowly replace the snowman.
        setTimeout(spawnSnowman, 12000);

      }, 1200);
    });

    container.appendChild(snowman);
  }

  // Only three snowmen appear at a time.
  for (let i = 0; i < 3; i++) {
    spawnSnowman();
  }

  console.log("First Three: Interactive snowmen activated.");
}

// ============================================
// START WEBSITE
// ============================================

async function startFirstThree() {
  installChristmasStyles();

  updateDate();

  createSnowfall();
  createSnowmen();

  await loadNews();

  // Check for new editions every minute.
  setInterval(loadNews, 60 * 1000);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startFirstThree);
} else {
  startFirstThree();
}
```

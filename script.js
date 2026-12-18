```javascript
// ============================================
// FIRST THREE — AUTOMATIC DAILY EDITION
// ============================================

let currentEdition = null;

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

  Object.entries(styles).forEach(([selector, style]) => {
    const element = fallback.querySelector(selector);
    if (element) element.style.cssText = style;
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
  const dateElement = document.getElementById("current-date");

  if (!dateElement) return;

  let timestampElement = document.getElementById("publication-timestamp");

  if (!timestampElement) {
    timestampElement = document.createElement("div");
    timestampElement.id = "publication-timestamp";
    timestampElement.className = "publication-timestamp";

    dateElement.insertAdjacentElement("afterend", timestampElement);
  }

  // Use the actual publication timestamp when available.
  // If missing or invalid, use the current time.
  let published = data.updated_at
    ? new Date(data.updated_at)
    : new Date();

  if (isNaN(published.getTime())) {
    published = new Date();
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

  if (!container || container.children.length > 0) return;

  for (let i = 0; i < 45; i++) {
    const snowflake = document.createElement("span");

    snowflake.className = "snowflake";
    snowflake.textContent = Math.random() > 0.5 ? "❄" : "•";
    snowflake.style.left = Math.random() * 100 + "%";
    snowflake.style.fontSize = (7 + Math.random() * 13) + "px";
    snowflake.style.animationDuration = (9 + Math.random() * 15) + "s";
    snowflake.style.animationDelay = (-Math.random() * 20) + "s";
    snowflake.style.opacity = (0.3 + Math.random() * 0.6).toString();

    container.appendChild(snowflake);
  }
}

// ============================================
// INTERACTIVE SNOWMEN
// ============================================

function createSnowmen() {
  const container = document.getElementById("snowmen");

  if (!container || container.children.length > 0) return;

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
    snowman.style.fontSize = (25 + Math.random() * 15) + "px";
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

      setTimeout(() => {
        snowman.remove();
        setTimeout(spawnSnowman, 4000);
      }, 850);
    });

    container.appendChild(snowman);
  }

  for (let i = 0; i < 7; i++) {
    spawnSnowman();
  }
}

// ============================================
// START WEBSITE
// ============================================

async function startFirstThree() {
  updateDate();
  createSnowfall();
  createSnowmen();

  await loadNews();

  // Check for new editions every minute.
  setInterval(loadNews, 60 * 1000);
}

startFirstThree();
```

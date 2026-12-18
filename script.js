
// FIRST THREE — AUTOMATIC NEWS EDITION

const ABC_URL =
  "https://abc.com/show/696ef72f-7489-4bee-8dbd-7d1a3076a875";

const fallbackStories = [
  {
    category: "01 / LEAD STORY",
    headline: "Tonight's first story will appear here.",
    description: "The leading headline from the broadcast will be featured here.",
    image: "",
    source: ABC_URL
  },
  {
    category: "02 / SECOND STORY",
    headline: "Your second headline will appear here.",
    description: "The second leading story from the broadcast.",
    source: ABC_URL
  },
  {
    category: "03 / THIRD STORY",
    headline: "Your third headline will appear here.",
    description: "The third leading story from the broadcast.",
    source: ABC_URL
  }
];

function isSafeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function renderStories(stories) {
  const container = document.getElementById("stories");
  if (!container) return;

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
        image.alt = "Lead story photograph";
        image.className = "lead-image-placeholder";
        image.style.width = "100%";
        image.style.height = "270px";
        image.style.objectFit = "cover";
        card.appendChild(image);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "lead-image-placeholder";
        placeholder.textContent = "THE LEAD STORY";
        card.appendChild(placeholder);
      }
    }

    const content = document.createElement("div");
    content.className = "story-content";

    const category = document.createElement("p");
    category.className = "story-category";
    category.textContent = story.category;

    const headline = document.createElement("h2");
    headline.textContent = story.headline;

    const description = document.createElement("p");
    description.className = "story-description";
    description.textContent = story.description || "";

    content.append(category, headline, description);

    if (story.source && isSafeUrl(story.source)) {
      const link = document.createElement("a");
      link.href = story.source;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "VIEW ABC EPISODE ↗";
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

// LOAD THE AUTOMATIC EDITION

async function loadNews() {
  try {
    const response = await fetch(
      "./news.json?updated=" + Date.now(),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("News file not available.");
    }

    const data = await response.json();

    if (!Array.isArray(data.stories) || data.stories.length < 3) {
      throw new Error("The news file does not contain three stories.");
    }

    renderStories(data.stories);

    const dateElement = document.getElementById("current-date");

    if (dateElement && data.display_date) {
      dateElement.textContent = data.display_date.toUpperCase();
    }

    console.log("First Three edition loaded:", data.display_date);

  } catch (error) {
    console.log("Using the previous edition or placeholder stories:", error);

    // Keep existing content visible if an update is unavailable.
    if (!document.querySelector("#stories .story-card")) {
      renderStories(fallbackStories);
    }
  }
}

// DATE AND FOOTER

function updateDate() {
  const now = new Date();
  const yearElement = document.getElementById("footer-year");

  if (yearElement) {
    yearElement.textContent =
      "© " + now.getFullYear() + " FIRST THREE";
  }

  const dateElement = document.getElementById("current-date");

  if (dateElement && !dateElement.textContent.trim()) {
    dateElement.textContent = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric"
    }).toUpperCase();
  }
}

// FALLING SNOW

function createSnowfall() {
  const container = document.getElementById("snowfall");
  if (!container) return;

  const snowflakeCount = 45;

  for (let i = 0; i < snowflakeCount; i++) {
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

// INTERACTIVE SNOWMEN

function createSnowmen() {
  const container = document.getElementById("snowmen");
  if (!container) return;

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

        setTimeout(() => {
          spawnSnowman();
        }, 4000);
      }, 850);
    });

    container.appendChild(snowman);
  }

  for (let i = 0; i < 7; i++) {
    spawnSnowman();
  }
}

// START EVERYTHING

updateDate();
createSnowfall();
createSnowmen();
loadNews();

// Check for new content while someone has the website open.
setInterval(loadNews, 60 * 1000);


// FIRST THREE — WEBSITE CONTENT

const stories = [
  {
    category: "01 / LEAD STORY",
    headline: "Tonight's first story will appear here.",
    description: "The leading headline from the broadcast will be featured here.",
    image: "",
    source: ""
  },
  {
    category: "02 / SECOND STORY",
    headline: "Your second headline will appear here.",
    description: "The second leading story from the broadcast.",
    source: ""
  },
  {
    category: "03 / THIRD STORY",
    headline: "Your third headline will appear here.",
    description: "The third leading story from the broadcast.",
    source: ""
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

function renderStories() {
  const container = document.getElementById("stories");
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
    description.textContent = story.description;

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

// CURRENT DATE AND YEAR

function updateDate() {
  const now = new Date();

  const dateElement = document.getElementById("current-date");
  const yearElement = document.getElementById("footer-year");

  dateElement.textContent = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).toUpperCase();

  yearElement.textContent = "© " + now.getFullYear() + " FIRST THREE";
}

// FALLING SNOW

function createSnowfall() {
  const container = document.getElementById("snowfall");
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

      // Create a puddle that stays on screen
      const puddle = document.createElement("span");
      puddle.className = "snowman-puddle";
      puddle.textContent = "💧";
      puddle.style.left = left + "%";
      puddle.style.top = top + "%";

      container.appendChild(puddle);

      // Melt the snowman
      snowman.classList.add("melting");
      snowman.disabled = true;

      setTimeout(() => {
        snowman.remove();

        // Spawn a replacement after four seconds
        setTimeout(() => {
          spawnSnowman();
        }, 4000);

      }, 850);
    });

    container.appendChild(snowman);
  }

  // Start with seven snowmen
  for (let i = 0; i < 7; i++) {
    spawnSnowman();
  }
}

// START EVERYTHING

renderStories();
updateDate();
createSnowfall();
createSnowmen();

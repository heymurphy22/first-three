
const stories = [
  {
    category: "LEAD STORY",
    headline: "Tonight's first story will appear here.",
    description: "The leading headline from the broadcast.",
    image: "",
    source: ""
  },
  {
    category: "SECOND STORY",
    headline: "Your second headline will appear here.",
    description: "The second leading story from the broadcast.",
    source: ""
  },
  {
    category: "THIRD STORY",
    headline: "Your third headline will appear here.",
    description: "The third leading story from the broadcast.",
    source: ""
  }
];

const storiesContainer = document.getElementById("stories");

function createTextElement(tag, className, content) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = content;
  return element;
}

function createPlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.className = "story-image-placeholder";
  placeholder.textContent = "01";
  return placeholder;
}

function renderStories() {
  storiesContainer.replaceChildren();

  stories.forEach((story, index) => {
    const article = document.createElement("article");

    article.className = index === 0
      ? "story lead-story"
      : "story secondary-story";

    if (index === 0 && story.image) {
      try {
        const imageURL = new URL(story.image);

        if (["https:", "http:"].includes(imageURL.protocol)) {
          const image = document.createElement("img");
          image.className = "lead-image";
          image.alt = story.headline;
          image.loading = "lazy";
          image.src = imageURL.href;
          article.appendChild(image);
        } else {
          article.appendChild(createPlaceholder());
        }
      } catch {
        article.appendChild(createPlaceholder());
      }
    } else if (index === 0) {
      article.appendChild(createPlaceholder());
    }

    const content = document.createElement("div");
    content.className = index === 0 ? "story-content" : "";

    content.appendChild(
      createTextElement("p", "story-category", story.category)
    );

    content.appendChild(
      createTextElement("h2", "", story.headline)
    );

    content.appendChild(
      createTextElement("p", "story-description", story.description)
    );

    article.appendChild(content);
    storiesContainer.appendChild(article);
  });
}

// Falling snowflakes
function createSnowfall() {
  const snowfall = document.getElementById("snowfall");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  for (let i = 0; i < 40; i++) {
    const flake = document.createElement("span");

    flake.className = "snowflake";
    flake.textContent = Math.random() > 0.5 ? "❄" : "•";
    flake.style.left = Math.random() * 100 + "%";
    flake.style.fontSize = (Math.random() * 12 + 7) + "px";
    flake.style.animationDuration = (Math.random() * 12 + 10) + "s";
    flake.style.animationDelay = (-Math.random() * 20) + "s";

    snowfall.appendChild(flake);
  }
}

// Randomly floating snowmen
function createSnowmen() {
  const container = document.getElementById("snowmen");
  const count = 7;

  for (let i = 0; i < count; i++) {
    const snowman = document.createElement("button");

    snowman.className = "floating-snowman";
    snowman.type = "button";
    snowman.textContent = "☃️";
    snowman.setAttribute("aria-label", "Melt this snowman");

    // Random position around the screen.
    snowman.style.left = (5 + Math.random() * 88) + "%";
    snowman.style.top = (8 + Math.random() * 78) + "%";

    // Random size and animation timing.
    snowman.style.fontSize = (25 + Math.random() * 15) + "px";
    snowman.style.animationDelay = (-Math.random() * 4) + "s";

    snowman.addEventListener("click", () => {
      if (snowman.classList.contains("melting")) return;

      const puddle = document.createElement("span");
      puddle.className = "snowman-puddle";
      puddle.textContent = "💧";
      puddle.style.left = snowman.style.left;
      puddle.style.top = snowman.style.top;

      container.appendChild(puddle);

      snowman.classList.add("melting");
      snowman.disabled = true;

      setTimeout(() => {
        snowman.remove();
      }, 850);
    });

    container.appendChild(snowman);
  }
}

// Date and year
const now = new Date();

document.getElementById("current-date").textContent =
  now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).toUpperCase();

document.getElementById("year").textContent = now.getFullYear();

// Start everything
renderStories();
createSnowfall();
createSnowmen();

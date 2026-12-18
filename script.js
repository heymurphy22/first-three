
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

function renderStories() {
  storiesContainer.replaceChildren();

  stories.forEach((story, index) => {
    const article = document.createElement("article");
    article.className = index === 0
      ? "story lead-story"
      : "story secondary-story";

    if (index === 0 && story.image) {
      const image = document.createElement("img");
      image.className = "lead-image";
      image.alt = story.headline;
      image.loading = "lazy";

      try {
        const imageURL = new URL(story.image);
        if (imageURL.protocol === "https:" || imageURL.protocol === "http:") {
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

    if (story.source) {
      try {
        const sourceURL = new URL(story.source);
        if (sourceURL.protocol === "https:" || sourceURL.protocol === "http:") {
          const link = document.createElement("a");
          link.href = sourceURL.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Read more";
          link.className = "story-link";
          content.appendChild(link);
        }
      } catch {
        // Ignore invalid source links.
      }
    }

    article.appendChild(content);
    storiesContainer.appendChild(article);
  });
}

function createPlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.className = "story-image-placeholder";
  placeholder.textContent = "01";
  return placeholder;
}

const now = new Date();

document.getElementById("current-date").textContent =
  now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).toUpperCase();

document.getElementById("year").textContent = now.getFullYear();

renderStories();


const stories = [
  {
    number: "01",
    category: "FIRST STORY",
    headline: "Your first headline will appear here.",
    description: "Waiting for verified broadcast information."
  },
  {
    number: "02",
    category: "SECOND STORY",
    headline: "Your second headline will appear here.",
    description: "Waiting for verified broadcast information."
  },
  {
    number: "03",
    category: "THIRD STORY",
    headline: "Your third headline will appear here.",
    description: "Waiting for verified broadcast information."
  }
];

const storiesContainer = document.getElementById("stories");

storiesContainer.innerHTML = stories.map(story => `
  <article class="story-card">
    <div class="story-number">${story.number}</div>
    <div class="story-content">
      <p class="story-category">${story.category}</p>
      <h3 class="story-title">${story.headline}</h3>
      <p class="story-description">${story.description}</p>
    </div>
  </article>
`).join("");

const now = new Date();

document.getElementById("current-date").textContent =
  now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  }).toUpperCase();

document.getElementById("year").textContent =
  now.getFullYear();

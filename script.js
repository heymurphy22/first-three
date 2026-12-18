


const stories = [
  {
    number: "01",
    category: "LEAD STORY",
    headline: "Your first headline will appear here.",
    description: "The leading story from tonight's broadcast.",
    image: "",
    source: ""
  },
  {
    number: "02",
    category: "NATIONAL",
    headline: "Your second headline will appear here.",
    description: "The second story from tonight's broadcast.",
    image: "",
    source: ""
  },
  {
    number: "03",
    category: "WORLD",
    headline: "Your third headline will appear here.",
    description: "The third story from tonight's broadcast.",
    image: "",
    source: ""
  }
];

const storiesContainer = document.getElementById("stories");

storiesContainer.innerHTML = stories.map((story, index) => `
  <article class="story-card">

    ${index === 0 && story.image ? `
      <img
        class="lead-image"
        src="${story.image}"
        alt="Photograph illustrating the lead story"
      >
    ` : ""}

    <div class="story-body">

      <p class="story-category">
        ${story.number} / ${story.category}
      </p>

      <h3 class="story-title">${story.headline}</h3>

      <p class="story-description">
        ${story.description}
      </p>

      ${story.source ? `
        <a class="story-link"
           href="${story.source}"
           target="_blank"
           rel="noopener noreferrer">
          READ ORIGINAL REPORT ↗
        </a>
      ` : ""}

    </div>
  </article>
`).join("");


// DATE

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


// MANUAL THEME SWITCHER

const toggle = document.getElementById("theme-toggle");
const themeLabel = document.getElementById("theme-label");
const themeIcon = document.getElementById("theme-icon");

function applyTheme(theme) {
  document.body.dataset.theme = theme;

  const holiday = theme === "holiday";

  themeLabel.textContent = holiday
    ? "Standard edition"
    : "Holiday edition";

  themeIcon.textContent = holiday ? "☀" : "✳";

  document.querySelector('meta[name="theme-color"]')
    .setAttribute("content", holiday ? "#173328" : "#ffffff");
}

let savedTheme = "standard";

try {
  savedTheme = localStorage.getItem("first-three-theme") || "standard";
} catch (error) {
  console.log("Theme preference unavailable.");
}

applyTheme(savedTheme);

toggle.addEventListener("click", () => {
  const newTheme =
    document.body.dataset.theme === "holiday"
      ? "standard"
      : "holiday";

  applyTheme(newTheme);

  try {
    localStorage.setItem("first-three-theme", newTheme);
  } catch (error) {
    console.log("Theme preference could not be saved.");
  }
});

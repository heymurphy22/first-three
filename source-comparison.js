/* ============================================
   FIRST THREE — SOURCE COMPARISON
============================================ */

(function () {
  "use strict";

  const DATA_FILE = "source-comparison.json";

  const style = document.createElement("style");

  style.textContent = `
    .source-comparison {
      margin-top: 22px;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
      background: var(--glass);
    }

    .source-comparison > summary {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 15px 17px;
      color: var(--green);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.5px;
      cursor: pointer;
      list-style: none;
    }

    .source-comparison > summary::-webkit-details-marker {
      display: none;
    }

    .source-comparison > summary::after {
      content: "+";
      color: var(--gold);
      font-size: 19px;
      font-weight: 400;
    }

    .source-comparison[open] > summary::after {
      content: "−";
    }

    .comparison-content {
      padding: 0 16px 16px;
    }

    .comparison-intro {
      margin: 0 0 13px;
      color: var(--muted);
      font-size: 11px;
      line-height: 1.7;
    }

    .comparison-source {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 0;
      border-top: 1px solid var(--border);
    }

    .comparison-source-info {
      min-width: 0;
      flex: 1;
    }

    .comparison-source-name {
      margin: 0 0 5px;
      color: var(--green);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1.1px;
    }

    .comparison-headline {
      margin: 0;
      color: var(--ink);
      font-family: "Playfair Display", serif;
      font-size: 15px;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    .comparison-date {
      display: block;
      margin-top: 6px;
      color: var(--muted);
      font-size: 9px;
    }

    .comparison-status {
      display: inline-block;
      margin-top: 5px;
      color: var(--muted);
      font-size: 9px;
      line-height: 1.5;
    }

    .comparison-link {
      flex-shrink: 0;
      padding: 8px 10px;
      border: 1px solid var(--border);
      border-radius: 6px;
      color: var(--green);
      background: transparent;
      font-family: inherit;
      font-size: 8px;
      font-weight: 800;
      letter-spacing: .5px;
      text-decoration: none;
      white-space: nowrap;
    }

    .comparison-link:hover {
      border-color: var(--gold);
      background: rgba(199,166,107,.1);
    }

    .comparison-disclaimer {
      margin: 13px 0 0;
      color: var(--muted);
      font-size: 9px;
      line-height: 1.7;
    }

    @media (max-width: 480px) {
      .comparison-source {
        align-items: flex-start;
      }

      .comparison-link {
        padding: 7px;
        font-size: 7px;
      }

      .comparison-headline {
        font-size: 13px;
      }
    }
  `;

  document.head.appendChild(style);

  let comparisonStories = [];

  function normalizeHeadline(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function safeUrl(value) {
    try {
      const url = new URL(value);

      return ["http:", "https:"].includes(url.protocol);
    } catch (error) {
      return false;
    }
  }

  function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function findComparison(story) {
    const target = normalizeHeadline(story.headline);

    return comparisonStories.find(item => {
      return normalizeHeadline(item.headline) === target;
    });
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
  }

  function renderComparison(story) {
    const comparison = createElement(
      "details",
      "source-comparison"
    );

    const summary = createElement(
      "summary",
      "",
      "COMPARE COVERAGE"
    );

    comparison.appendChild(summary);

    const content = createElement(
      "div",
      "comparison-content"
    );

    content.appendChild(
      createElement(
        "p",
        "comparison-intro",
        "See how other newsrooms are reporting this story. Only matching article headlines are displayed."
      )
    );

    if (!comparisonStories.length) {
      content.appendChild(
        createElement(
          "p",
          "comparison-status",
          "Comparison data is not available yet. Please check again after the next update."
        )
      );

      comparison.appendChild(content);
      return comparison;
    }

    if (!comparison) {
      return content;
    }

    const matchedStory = findComparison(story);

    if (!matchedStory || !Array.isArray(matchedStory.sources)) {
      content.appendChild(
        createElement(
          "p",
          "comparison-status",
          "No comparison results are available for this story yet."
        )
      );

      comparison.appendChild(content);
      return comparison;
    }

    matchedStory.sources.forEach(source => {
      const row = createElement(
        "div",
        "comparison-source"
      );

      const info = createElement(
        "div",
        "comparison-source-info"
      );

      info.appendChild(
        createElement(
          "p",
          "comparison-source-name",
          source.name || "NEWS SOURCE"
        )
      );

      if (source.status === "matched" && source.headline) {
        info.appendChild(
          createElement(
            "h3",
            "comparison-headline",
            source.headline
          )
        );

        const date = formatDate(source.published_at);

        if (date) {
          info.appendChild(
            createElement(
              "span",
              "comparison-date",
              "PUBLISHED " + date
            )
          );
        }
      } else if (source.status === "unverified") {
        info.appendChild(
          createElement(
            "span",
            "comparison-status",
            "Coverage could not be verified. Try searching this outlet."
          )
        );
      } else {
        info.appendChild(
          createElement(
            "span",
            "comparison-status",
            "No matching article found in this search."
          )
        );
      }

      const destination =
        source.status === "matched" && safeUrl(source.link)
          ? source.link
          : source.search_url;

      if (safeUrl(destination)) {
        const link = createElement(
          "a",
          "comparison-link",
          source.status === "matched"
            ? "READ ARTICLE ↗"
            : "SEARCH ↗"
        );

        link.href = destination;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        row.appendChild(info);
        row.appendChild(link);
      } else {
        row.appendChild(info);
      }

      content.appendChild(row);
    });

    content.appendChild(
      createElement(
        "p",
        "comparison-disclaimer",
        "Articles are discovered through Google News RSS. A missing result does not prove that an outlet has not covered the story. Headlines and links belong to their respective publishers."
      )
    );

    comparison.appendChild(content);

    return comparison;
  }

  function addComparisonToCards() {
    const cards = document.querySelectorAll(".story-card");

    cards.forEach(card => {
      if (card.querySelector(".source-comparison")) return;

      const title = card.querySelector(".story-title");

      if (!title) return;

      const comparison = renderComparison({
        headline: title.textContent
      });

      const timeline = card.querySelector(".timeline");

      if (timeline) {
        timeline.insertAdjacentElement("afterend", comparison);
      } else {
        card.querySelector(".story-card-inner")
          ?.appendChild(comparison);
      }
    });
  }

  async function loadComparisons() {
    try {
      const response = await fetch(
        DATA_FILE + "?v=" + Date.now(),
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Comparison data unavailable.");
      }

      const data = await response.json();

      comparisonStories = Array.isArray(data.stories)
        ? data.stories
        : [];

      document.querySelectorAll(".source-comparison").forEach(panel => panel.remove());
      addComparisonToCards();
       
    } catch (error) {
      console.error("Source Comparison:", error);
    }
  }

  // Wait for Story Tracker cards to exist.
  const observer = new MutationObserver(() => {
    if (document.querySelector(".story-card")) {
      addComparisonToCards();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  loadComparisons();
})();

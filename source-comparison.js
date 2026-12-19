/* ============================================
   FIRST THREE — SOURCE COMPARISON
============================================ */

(function () {
  "use strict";

  const DATA_FILE = "source-comparison.json";

  const style = document.createElement("style");

  style.textContent = `
    .source-comparison {
      margin-top: 16px;
      border-top: 1px solid var(--border);
    }

    .source-comparison > summary {
      padding: 14px 0 0;
      color: var(--green);
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 1.3px;
      cursor: pointer;
      list-style-position: inside;
    }

    .comparison-content {
      padding: 8px 0 0;
    }

    .comparison-intro {
      display: none;
    }

    .comparison-source {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 0;
      border-top: 1px solid var(--border);
    }

    .comparison-source-info {
      min-width: 0;
      flex: 1;
    }

    .comparison-source-name {
      margin: 0 0 3px;
      color: var(--green);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: 1px;
    }

    .comparison-headline {
      margin: 0;
      color: var(--ink);
      font-family: "Playfair Display", serif;
      font-size: 14px;
      line-height: 1.35;
      overflow-wrap: anywhere;
    }

    .comparison-date {
      display: block;
      margin-top: 4px;
      color: var(--muted);
      font-size: 9px;
    }

    .comparison-status {
      display: inline-block;
      margin-top: 2px;
      color: var(--muted);
      font-size: 9px;
      line-height: 1.4;
    }

    .comparison-link {
      flex-shrink: 0;
      color: var(--red);
      font-size: 9px;
      font-weight: 800;
      letter-spacing: .8px;
      text-decoration: none;
      white-space: nowrap;
    }

    .comparison-link:hover {
      text-decoration: underline;
    }

    .comparison-disclaimer {
      margin: 8px 0 0;
      color: var(--muted);
      font-size: 8px;
      line-height: 1.4;
    }

    @media (max-width: 480px) {
      .comparison-source {
        gap: 7px;
      }

      .comparison-link {
        font-size: 8px;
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
    } catch {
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

    return comparisonStories.find(item =>
      normalizeHeadline(item.headline) === target
    );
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

    comparison.appendChild(
      createElement("summary", "", "COMPARE COVERAGE")
    );

    const content = createElement(
      "div",
      "comparison-content"
    );

    const matchedStory = findComparison(story);

    if (!matchedStory || !Array.isArray(matchedStory.sources)) {
      content.appendChild(
        createElement(
          "p",
          "comparison-status",
          "Comparison data unavailable."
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
              date
            )
          );
        }
      } else {
        info.appendChild(
          createElement(
            "span",
            "comparison-status",
            source.status === "unverified"
              ? "Coverage could not be verified."
              : "No matching article found."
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
          source.status === "matched" ? "READ ↗" : "SEARCH ↗"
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

    comparison.appendChild(content);

    return comparison;
  }

  function addComparisonToCards() {
    document.querySelectorAll(".story-card").forEach(card => {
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

      document.querySelectorAll(".source-comparison")
        .forEach(panel => panel.remove());

      addComparisonToCards();

    } catch (error) {
      console.error("Source Comparison:", error);
    }
  }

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

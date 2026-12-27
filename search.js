/* ============================================
   FIRST THREE — UNIVERSAL SEARCH
   Searches current and archived editions.
   ============================================ */

(function () {
  "use strict";

  let allStories = [];
  let searchReady = false;
  let searchFailed = false;
  let searchLoading = false;
  let loadedAt = 0;

  function addSearchStyles() {
    if (document.getElementById("ft-search-styles")) return;

    const style = document.createElement("style");
    style.id = "ft-search-styles";

    style.textContent = `
      .ft-search-wrap {
        position: relative;
        width: 290px;
        max-width: 100%;
        z-index: 20;
      }

      .ft-search-form {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 12px;
        min-height: 42px;
        border: 1px solid rgba(199,166,107,.45);
        border-radius: 8px;
        background: rgba(255,255,255,.06);
      }

      .ft-search-icon {
        color: #c7a66b;
        font-size: 17px;
        flex-shrink: 0;
      }

      .ft-search-input {
        width: 100%;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: #f0eee9;
        font: 500 12px "DM Sans", sans-serif;
      }

      .ft-search-input::placeholder {
        color: #a5a5a5;
      }

      .ft-search-results {
        position: absolute;
        top: calc(100% + 10px);
        right: 0;
        width: min(420px, calc(100vw - 30px));
        max-height: 440px;
        overflow-y: auto;
        padding: 10px;
        border: 1px solid rgba(199,166,107,.35);
        border-radius: 12px;
        background: #191b20;
        box-shadow: 0 18px 55px rgba(0,0,0,.55);
        color: #f0eee9;
      }

      .ft-search-results[hidden] {
        display: none;
      }

      .ft-search-heading {
        padding: 8px 10px 12px;
        color: #c7a66b;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 1.8px;
      }

      .ft-search-result {
        display: block;
        padding: 13px 12px;
        border-top: 1px solid rgba(255,255,255,.08);
        color: inherit;
        text-decoration: none;
        border-radius: 6px;
        transition: background .2s ease;
      }

      .ft-search-result:hover,
      .ft-search-result:focus-visible {
        background: rgba(199,166,107,.12);
        outline: none;
      }

      .ft-search-result-title {
        display: block;
        margin-bottom: 6px;
        color: #f0eee9;
        font-size: 13px;
        font-weight: 700;
        line-height: 1.45;
      }

      .ft-search-result-description {
        display: block;
        margin-bottom: 8px;
        color: #a5a6ae;
        font-size: 11px;
        line-height: 1.5;
      }

      .ft-search-result-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
        color: #c7a66b;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: .7px;
      }

      .ft-search-empty {
        padding: 20px 12px;
        color: #a5a6ae;
        font-size: 12px;
        line-height: 1.6;
      }

      .ft-search-count {
        color: #a5a6ae;
        font-size: 10px;
        font-weight: 500;
        letter-spacing: 0;
      }

      @media (max-width: 650px) {
        .header-inner {
          height: auto !important;
          min-height: 72px !important;
          flex-wrap: wrap !important;
          gap: 10px !important;
          padding: 13px 16px !important;
        }

        .ft-search-wrap {
          flex: 0 1 190px;
          width: 190px;
          max-width: calc(100vw - 32px);
          margin-left: auto;
        }

        .ft-search-form {
          min-height: 35px;
          padding: 0 9px;
          gap: 6px;
        }

        .ft-search-input {
          font-size: 11px;
        }

        .ft-search-results {
          left: auto;
          right: 0;
          width: min(340px, calc(100vw - 32px));
        }
      }
    `;

    document.head.appendChild(style);
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\w\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function formatDate(date, displayDate) {
    if (displayDate) return displayDate;

    if (!date) return "Date unavailable";

    const parsed = new Date(date + "T12:00:00");

    if (Number.isNaN(parsed.getTime())) {
      return date;
    }

    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    }).format(parsed);
  }

  function addEdition(edition, priority) {
    if (!edition || !Array.isArray(edition.stories)) return;

    edition.stories.forEach(story => {
      if (!story || !story.headline) return;

      const item = {
        headline: story.headline,
        description: story.description || "",
        source: story.source || "",
        category: story.category || "",
        date: edition.date || "",
        displayDate: formatDate(
          edition.date,
          edition.display_date
        ),
        editionType: edition.edition_type || "edition",
        editionLabel: edition.edition_label || "",
        priority: priority
      };

      const key =
        normalize(item.date) + "|" +
        normalize(item.headline);

      const existingIndex = allStories.findIndex(existing =>
        existing.key === key
      );

      item.key = key;

      if (existingIndex === -1) {
        allStories.push(item);
      } else if (
        priority > allStories[existingIndex].priority
      ) {
        allStories[existingIndex] = item;
      }
    });
  }

  async function loadSearchData() {
    if (searchLoading) return;
    searchLoading = true;
    const results = await Promise.allSettled([
      fetch("edition-archive.json?v=" + Date.now(), {
        cache: "no-store"
      }),
      fetch("news.json?v=" + Date.now(), {
        cache: "no-store"
      })
    ]);

    const anyOk = results.some(r => r.status === "fulfilled" && r.value.ok);
    // Archived editions are the primary search source.
    if (
      results[0].status === "fulfilled" &&
      results[0].value.ok
    ) {
      try {
        const archive = await results[0].value.json();

        if (Array.isArray(archive.editions)) {
          archive.editions.forEach(edition => {
            addEdition(edition, 2);
          });
        }
      } catch (error) {
        console.warn("FIRST THREE: Archive search unavailable.", error);
      }
    }

    // Include the latest edition if it has not been archived yet.
    if (
      results[1].status === "fulfilled" &&
      results[1].value.ok
    ) {
      try {
        const current = await results[1].value.json();
        addEdition(current, 1);
      } catch (error) {
        console.warn("FIRST THREE: Current edition search unavailable.", error);
      }
    }

    searchFailed = !anyOk && !allStories.length;
    searchReady = true;
    searchLoading = false;
    if (anyOk) loadedAt = Date.now();
  }

  function createSearchInterface() {
    const header = document.querySelector(".header-inner");
    const editionLabel = document.querySelector(".edition-label");

    if (!header || document.getElementById("ft-search-wrap")) {
      return;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "ft-search-wrap";
    wrapper.id = "ft-search-wrap";

    wrapper.innerHTML = `
      <form class="ft-search-form" role="search">
        <span class="ft-search-icon" aria-hidden="true">⌕</span>
        <input
          class="ft-search-input"
          id="ft-search-input"
          type="search"
          placeholder="Search stories and editions..."
          autocomplete="off"
          aria-label="Search First Three stories"
          aria-controls="ft-search-results"
          aria-expanded="false"
        >
      </form>

      <div
        class="ft-search-results"
        id="ft-search-results"
        role="region"
        aria-label="Search results"
        hidden
      ></div>
    `;

    if (editionLabel) {
      editionLabel.insertAdjacentElement("afterend", wrapper);
    } else {
      header.appendChild(wrapper);
    }

    const form = wrapper.querySelector(".ft-search-form");
    const input = wrapper.querySelector(".ft-search-input");
    const panel = wrapper.querySelector(".ft-search-results");

    form.addEventListener("submit", event => {
      event.preventDefault();
    });

    function closeResults() {
      panel.hidden = true;
      input.setAttribute("aria-expanded", "false");
    }

    function showResults() {
      panel.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }

    function renderResults(query) {
      panel.replaceChildren();

      if (!query) {
        closeResults();
        return;
      }

      showResults();

      const heading = document.createElement("div");
      heading.className = "ft-search-heading";
      heading.textContent = "SEARCH RESULTS";
      panel.appendChild(heading);

      if (!searchReady) {
        const loading = document.createElement("div");
        loading.className = "ft-search-empty";
        loading.textContent = "Loading editions...";
        panel.appendChild(loading);
        return;
      }

      if (searchFailed) {
        const failed = document.createElement("div");
        failed.className = "ft-search-empty";
        failed.textContent = "Search is unavailable right now. Tap the search box to try again.";
        panel.appendChild(failed);
        return;
      }

      const normalizedQuery = normalize(query);
      const terms = normalizedQuery.split(" ").filter(Boolean);

      const matches = allStories
        .filter(story => {
          const searchable = normalize([
            story.headline,
            story.description,
            story.category,
            story.displayDate,
            story.date
          ].join(" "));

          return terms.every(term => searchable.includes(term));
        })
        .sort((a, b) => {
          const aExact = normalize(a.headline).includes(normalizedQuery);
          const bExact = normalize(b.headline).includes(normalizedQuery);

          if (aExact !== bExact) {
            return aExact ? -1 : 1;
          }

          return b.date.localeCompare(a.date);
        });

      const count = document.createElement("span");
      count.className = "ft-search-count";
      count.textContent =
        matches.length + (matches.length === 1 ? " result" : " results");

      heading.appendChild(document.createTextNode(" · "));
      heading.appendChild(count);

      if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "ft-search-empty";
        empty.textContent =
          "No stories found. Try another headline, topic, or date.";
        panel.appendChild(empty);
        return;
      }

      matches.slice(0, 30).forEach(story => {
        const link = document.createElement("a");
        link.className = "ft-search-result";
        const safeSource = /^https?:\/\//i.test(story.source);
        link.href = safeSource ? story.source : "#";

        if (safeSource) {
          link.target = "_blank";
          link.rel = "noopener noreferrer";
        }

        const title = document.createElement("span");
        title.className = "ft-search-result-title";
        title.textContent = story.headline;

        const description = document.createElement("span");
        description.className = "ft-search-result-description";
        description.textContent = story.description;

        const meta = document.createElement("span");
        meta.className = "ft-search-result-meta";

        const date = document.createElement("span");
        date.textContent = story.displayDate;

        const type = document.createElement("span");

        if (story.editionType === "actual") {
          type.textContent = "BROADCAST";
        } else if (story.editionType === "estimate") {
          type.textContent = "ESTIMATE";
        } else {
          type.textContent = String(story.editionType).toUpperCase();
        }

        meta.append(date, type);
        link.append(title, description, meta);
        panel.appendChild(link);
      });

      if (matches.length > 30) {
        const more = document.createElement("div");
        more.className = "ft-search-empty";
        more.textContent = "Showing the first 30 matches. Refine your search to narrow the results.";
        panel.appendChild(more);
      }
    }

    input.addEventListener("input", () => {
      renderResults(input.value);
    });

    input.addEventListener("focus", () => {
      // Retry after a failure, and pick up new editions in long-open tabs.
      if (Date.now() - loadedAt > 300000) {
        loadSearchData().then(() => {
          if (document.activeElement === input) renderResults(input.value);
        });
      }
      if (input.value.trim()) {
        renderResults(input.value);
      }
    });

    document.addEventListener("click", event => {
      if (!wrapper.contains(event.target)) {
        closeResults();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeResults();
        input.blur();
      }
    });

    loadSearchData().then(() => {
      if (input.value.trim()) {
        renderResults(input.value);
      }
    });
  }

  function initialize() {
    addSearchStyles();
    createSearchInterface();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

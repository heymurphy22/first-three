/* ============================================
   FIRST THREE — SHARING
   ============================================ */

(function () {
  "use strict";

  const HOME_URL = "https://heymurphy22.github.io/first-three/";

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      return false;
    }
  }

  async function shareContent(data, button) {
    const originalText = button.textContent;

    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;
      }
    }

    const text = data.text + "\n\n" + data.url;
    const copied = await copyText(text);

    button.textContent = copied ? "✓ COPIED" : "COPY UNAVAILABLE";

    if (!copied) {
      window.prompt("Copy this share text:", text);
    }

    setTimeout(() => {
      button.textContent = originalText;
    }, 2200);
  }

  function createButton(label, className, handler) {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "ft-share-button " + className;
    button.textContent = label;

    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      handler(button);
    });

    return button;
  }

  function addStoryShareButtons() {
    document.querySelectorAll("#stories .story-card").forEach(card => {
      const content = card.querySelector(".story-content");
      if (!content || content.querySelector(".ft-share-story")) return;

      const headline = content.querySelector("h2");
      const description = content.querySelector(".story-description");
      const readMore = Array.from(content.querySelectorAll("a"))
        .find(link => link.textContent.trim().toUpperCase().includes("READ MORE"));

      if (!headline) return;

      const title = headline.textContent.trim();
      const summary = description ? description.textContent.trim() : "";
      const articleUrl = readMore ? readMore.href : HOME_URL;

      const actions = document.createElement("div");
      actions.className = "ft-story-actions";

      if (readMore) {
        actions.appendChild(readMore);
      }

      const shareButton = createButton(
        "↗ SHARE STORY",
        "ft-share-story",
        button => {
          shareContent({
            title: title,
            text:
              title +
              (summary ? "\n\n" + summary : "") +
              "\n\nVia FIRST THREE",
            url: articleUrl
          }, button);
        }
      );

      actions.appendChild(shareButton);

      if (readMore) {
        readMore.classList.add("ft-read-more");
      }

      content.appendChild(actions);
    });
  }

  function addEditionShareButton() {
    const heading = document.querySelector(".section-heading");

    if (!heading || heading.querySelector(".ft-share-edition")) return;

    const button = createButton(
      "↗ SHARE EDITION",
      "ft-share-edition",
      currentButton => {
        const date = document.getElementById("current-date");
        const editionDate = date
          ? date.textContent.trim()
          : "Today's edition";

        shareContent({
          title: "FIRST THREE — " + editionDate,
          text: "Three stories. One clear picture.\n\nRead the latest FIRST THREE edition.",
          url: HOME_URL
        }, currentButton);
      }
    );

    heading.appendChild(button);
  }

  function update() {
    addStoryShareButtons();
    addEditionShareButton();
  }

  function initialize() {
    update();

    const stories = document.getElementById("stories");

    if (stories) {
      new MutationObserver(update).observe(stories, {
        childList: true,
        subtree: true
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

/* ============================================
   FIRST THREE — SHARE FEATURE
   ============================================ */

(function () {
  "use strict";

  const HOME_URL = "https://heymurphy22.github.io/first-three/";

  function installStyles() {
    if (document.getElementById("ft-share-styles")) return;

    const style = document.createElement("style");
    style.id = "ft-share-styles";

    style.textContent = `
      .ft-share-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        padding: 9px 13px;
        margin-top: 18px;
        border: 1px solid rgba(199,166,107,.45);
        border-radius: 7px;
        background: rgba(199,166,107,.08);
        color: #c7a66b;
        font-family: "DM Sans", sans-serif;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 1.1px;
        cursor: pointer;
        transition: background .2s ease, transform .2s ease;
      }

      .ft-share-button:hover {
        background: rgba(199,166,107,.18);
        transform: translateY(-1px);
      }

      .ft-share-button:focus-visible {
        outline: 2px solid #c7a66b;
        outline-offset: 3px;
      }

      .ft-share-edition {
        margin: 0;
        padding: 9px 13px;
        white-space: nowrap;
      }

      .ft-share-feedback {
        display: inline-block;
        margin-left: 8px;
        color: #c7a66b;
        font-size: 10px;
        font-weight: 700;
      }

      @media (max-width: 600px) {
        .ft-share-button {
          padding: 10px 12px;
          font-size: 9px;
        }

        .ft-share-edition {
          margin-left: 8px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      console.warn("FIRST THREE: Clipboard API unavailable.", error);
    }

    try {
      const temporary = document.createElement("textarea");
      temporary.value = text;
      temporary.style.position = "fixed";
      temporary.style.opacity = "0";
      document.body.appendChild(temporary);
      temporary.select();

      const copied = document.execCommand("copy");
      temporary.remove();

      return copied;
    } catch (error) {
      return false;
    }
  }

  async function shareContent(data, button) {
    const originalText = button.textContent;
    const shareData = {
      title: data.title,
      text: data.text,
      url: data.url
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error.name === "AbortError") return;

        console.warn("FIRST THREE: Native sharing unavailable.", error);
      }
    }

    const textToCopy =
      data.text + "\n\n" + data.url;

    const copied = await copyText(textToCopy);

    button.textContent = copied ? "✓ COPIED" : "COPY UNAVAILABLE";

    if (!copied) {
      window.prompt("Copy this share text:", textToCopy);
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
    const cards = document.querySelectorAll(
      "#stories .story-card"
    );

    cards.forEach(card => {
      const content = card.querySelector(".story-content");

      if (!content || content.querySelector(".ft-share-story")) {
        return;
      }

      const headline = content.querySelector("h2");
      const description = content.querySelector(".story-description");
      const articleLink = content.querySelector("a");

      if (!headline) return;

      const storyTitle = headline.textContent.trim();
      const storyDescription = description
        ? description.textContent.trim()
        : "";

      const articleUrl = articleLink
        ? articleLink.href
        : HOME_URL;

      const button = createButton(
        "↗ SHARE STORY",
        "ft-share-story",
        currentButton => {
          shareContent({
            title: storyTitle,
            text:
              storyTitle +
              (storyDescription ? "\n\n" + storyDescription : "") +
              "\n\nVia FIRST THREE",
            url: articleUrl
          }, currentButton);
        }
      );

      content.appendChild(button);
    });
  }

  function addEditionShareButton() {
    const heading = document.querySelector(".section-heading");

    if (!heading || heading.querySelector(".ft-share-edition")) {
      return;
    }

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
          text:
            "Three stories. One clear picture.\n\n" +
            "Read the latest FIRST THREE edition.",
          url: HOME_URL
        }, currentButton);
      }
    );

    heading.appendChild(button);
  }

  function updateShareButtons() {
    addStoryShareButtons();
    addEditionShareButton();
  }

  function initialize() {
    installStyles();
    updateShareButtons();

    const stories = document.getElementById("stories");

    if (stories) {
      const observer = new MutationObserver(() => {
        updateShareButtons();
      });

      observer.observe(stories, {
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

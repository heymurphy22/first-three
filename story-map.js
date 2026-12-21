/* ============================================
   FIRST THREE — STORY MAP
   BLACK & GOLD EDITION
   ============================================ */

(function () {
  "use strict";

  const TRACKER_URL = "story-tracker.json";

  const LEAFLET_CSS =
    "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

  const LEAFLET_JS =
    "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

  const locations = [
    { name: "New York City", aliases: ["new york city", "new york", "manhattan", "nyc"], lat: 40.7831, lng: -73.9712 },
    { name: "Washington, D.C.", aliases: ["washington dc", "washington, d.c.", "washington, dc"], lat: 38.9072, lng: -77.0369 },
    { name: "Tel Aviv", aliases: ["tel aviv"], lat: 32.0853, lng: 34.7818 },
    { name: "Eastern United States", aliases: ["eastern united states", "eastern us"], lat: 39.5, lng: -78.0 },
    { name: "Florida", aliases: ["florida"], lat: 27.6648, lng: -81.5158 },
    { name: "Romania", aliases: ["romania", "romanian"], lat: 45.9432, lng: 24.9668 },
    { name: "Black Sea", aliases: ["black sea"], lat: 43.5, lng: 34.0 },
    { name: "Los Angeles", aliases: ["los angeles"], lat: 34.0522, lng: -118.2437 },
    { name: "Chicago", aliases: ["chicago"], lat: 41.8781, lng: -87.6298 },
    { name: "Miami", aliases: ["miami"], lat: 25.7617, lng: -80.1918 },
    { name: "Boston", aliases: ["boston"], lat: 42.3601, lng: -71.0589 },
    { name: "Houston", aliases: ["houston"], lat: 29.7604, lng: -95.3698 },
    { name: "San Francisco", aliases: ["san francisco"], lat: 37.7749, lng: -122.4194 },
    { name: "Arlington, Virginia", aliases: ["the pentagon", "arlington, virginia", "arlington"], lat: 38.8719, lng: -77.0563 },
    { name: "Cuba", aliases: ["cuba", "cuban"], lat: 21.5218, lng: -77.7812 },
    { name: "Mexico City", aliases: ["mexico city"], lat: 19.4326, lng: -99.1332 },
    { name: "Canada", aliases: ["canada"], lat: 56.1304, lng: -106.3468 },
    { name: "Brazil", aliases: ["brazil"], lat: -14.235, lng: -51.9253 },
    { name: "London", aliases: ["london"], lat: 51.5072, lng: -0.1276 },
    { name: "Paris", aliases: ["paris"], lat: 48.8566, lng: 2.3522 },
    { name: "Berlin", aliases: ["berlin"], lat: 52.52, lng: 13.405 },
    { name: "Rome", aliases: ["rome"], lat: 41.9028, lng: 12.4964 },
    { name: "Kyiv", aliases: ["kyiv", "kiev"], lat: 50.4501, lng: 30.5234 },
    { name: "Moscow", aliases: ["moscow"], lat: 55.7558, lng: 37.6173 },
    { name: "Russia", aliases: ["russia"], lat: 61.524, lng: 105.3188 },
    { name: "Ukraine", aliases: ["ukraine"], lat: 48.3794, lng: 31.1656 },
    { name: "Jerusalem", aliases: ["jerusalem"], lat: 31.7683, lng: 35.2137 },
    { name: "Gaza Strip", aliases: ["gaza"], lat: 31.3547, lng: 34.3088 },
    { name: "Israel", aliases: ["israel", "israeli", "israelis"], lat: 31.0461, lng: 34.8516 },
    { name: "Iran", aliases: ["iran"], lat: 32.4279, lng: 53.688 },
    { name: "Tehran", aliases: ["tehran"], lat: 35.6892, lng: 51.389 },
    { name: "Beijing", aliases: ["beijing"], lat: 39.9042, lng: 116.4074 },
    { name: "China", aliases: ["china"], lat: 35.8617, lng: 104.1954 },
    { name: "Tokyo", aliases: ["tokyo"], lat: 35.6762, lng: 139.6503 },
    { name: "Seoul", aliases: ["seoul"], lat: 37.5665, lng: 126.978 },
    { name: "Taiwan", aliases: ["taiwan"], lat: 23.6978, lng: 120.9605 },
    { name: "India", aliases: ["india"], lat: 20.5937, lng: 78.9629 },
    { name: "Pakistan", aliases: ["pakistan"], lat: 30.3753, lng: 69.3451 },
    { name: "Sudan", aliases: ["sudan"], lat: 12.8628, lng: 30.2176 },
    { name: "South Africa", aliases: ["south africa"], lat: -30.5595, lng: 22.9375 },
    { name: "Australia", aliases: ["australia"], lat: -25.2744, lng: 133.7751 }
  ];

  function addStyles() {
    if (document.getElementById("story-map-styles")) return;

    const style = document.createElement("style");
    style.id = "story-map-styles";

    style.textContent = `
      .story-map-section {
        margin: 0 0 35px;
        padding: 0;
        overflow: hidden;
        color: #f1eee6;
        background: #101114;
        border: 1px solid rgba(199,166,107,.35);
        border-radius: 15px;
        box-shadow: 0 15px 45px rgba(0,0,0,.22);
      }

      .story-map-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 24px 24px 9px;
        background:
          radial-gradient(circle at 90% 0%, rgba(199,166,107,.13), transparent 45%),
          #101114;
      }

      .story-map-heading strong {
        color: #c7a66b;
        font-family: "DM Sans", sans-serif;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 2.5px;
      }

      .story-map-count {
        color: #c7a66b;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 1px;
      }

      .story-map-description {
        margin: 0;
        padding: 0 24px 19px;
        color: #a5a6ae;
        background: #101114;
        font-size: 12px;
        line-height: 1.7;
      }

      #first-three-map {
        width: 100%;
        height: 460px;
        overflow: hidden;
        border-top: 1px solid rgba(199,166,107,.25);
        border-bottom: 1px solid rgba(199,166,107,.25);
        background: #101114;
        z-index: 1;
      }

      /* Black-and-gold treatment for standard OSM map tiles. */
      #first-three-map .leaflet-tile-pane {
        filter: grayscale(1) brightness(.48) sepia(.72)
          saturate(1.7) hue-rotate(5deg);
      }

      #first-three-map .leaflet-overlay-pane,
      #first-three-map .leaflet-marker-pane,
      #first-three-map .leaflet-popup-pane,
      #first-three-map .leaflet-control-container {
        filter: none;
      }

      .story-map-empty {
        display: grid;
        min-height: 180px;
        place-items: center;
        padding: 25px;
        color: #c7a66b;
        background: #101114;
        text-align: center;
        font-size: 12px;
        line-height: 1.8;
      }

      .story-map-popup {
        min-width: 190px;
        max-width: 260px;
        font-family: Arial, sans-serif;
      }

      .story-map-popup strong {
        display: block;
        margin-bottom: 7px;
        color: #171717;
        font-size: 13px;
        line-height: 1.4;
      }

      .story-map-popup .popup-location {
        margin-bottom: 7px;
        color: #9a783f;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: .8px;
        text-transform: uppercase;
      }

      .story-map-popup p {
        margin: 0 0 9px;
        color: #555;
        font-size: 11px;
        line-height: 1.5;
      }

      .story-map-popup a {
        color: #96733b;
        font-size: 10px;
        font-weight: 900;
        text-decoration: none;
      }

      .story-map-legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 15px;
        margin: 0;
        padding: 14px 20px;
        color: #a5a6ae;
        background: #15161a;
        font-size: 9px;
      }

      .story-map-legend span {
        display: inline-flex;
        align-items: center;
        gap: 7px;
      }

      .story-map-dot {
        width: 9px;
        height: 9px;
        border: 1px solid #f0d69c;
        border-radius: 50%;
        background: #c7a66b;
        box-shadow: 0 0 9px rgba(199,166,107,.65);
      }

      .story-map-note {
        margin: 0;
        padding: 0 20px 17px;
        color: #777982;
        background: #15161a;
        font-size: 9px;
        line-height: 1.7;
      }

      .story-map-marker {
        width: 19px;
        height: 19px;
        border: 2px solid #f4dfb2;
        border-radius: 50%;
        background: #c7a66b;
        box-shadow:
          0 0 0 5px rgba(199,166,107,.18),
          0 0 18px rgba(199,166,107,.8);
      }

      .story-map-section .leaflet-control-zoom a {
        color: #c7a66b;
        background: #17181c;
        border-color: #51442e;
      }

      .story-map-section .leaflet-control-attribution {
        color: #aaa;
        background: rgba(16,17,20,.85);
        font-size: 8px;
      }

      .story-map-section .leaflet-control-attribution a {
        color: #c7a66b;
      }

      .story-map-section .leaflet-popup-content-wrapper,
      .story-map-section .leaflet-popup-tip {
        background: #f5f0e5;
      }

      @media (max-width: 600px) {
        .story-map-heading {
          padding: 19px 16px 9px;
        }

        .story-map-description {
          padding: 0 16px 15px;
        }

        #first-three-map {
          height: 350px;
        }

        .story-map-section {
          border-radius: 11px;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function createMapSection() {
    const existing = document.getElementById("story-map");
    if (existing) return existing;

    const section = document.createElement("section");
    section.className = "story-map-section";
    section.id = "story-map";

    const heading = document.createElement("div");
    heading.className = "story-map-heading";

    const title = document.createElement("strong");
    title.textContent = "FIRST THREE  /  GLOBAL COVERAGE";

    const count = document.createElement("span");
    count.className = "story-map-count";
    count.id = "story-map-count";
    count.textContent = "LOADING LOCATIONS";

    heading.append(title, count);

    const description = document.createElement("p");
    description.className = "story-map-description";
    description.textContent =
      "The world behind the headlines. Explore the locations connected to the stories we're following.";

    const map = document.createElement("div");
    map.id = "first-three-map";
    map.setAttribute("role", "application");
    map.setAttribute("aria-label", "Interactive map of First Three story locations");

    const legend = document.createElement("div");
    legend.className = "story-map-legend";

    const legendItem = document.createElement("span");
    const dot = document.createElement("i");
    dot.className = "story-map-dot";
    legendItem.append(dot, document.createTextNode(" Story location"));
    legend.appendChild(legendItem);

    const note = document.createElement("p");
    note.className = "story-map-note";
    note.textContent =
      "Locations are based on identifiable places in story headlines and descriptions. Country-level markers are approximate. Stories without a confidently identified location are not plotted.";

    section.append(heading, description, map, legend, note);

    const main = document.querySelector("main");
    const summary = document.querySelector(".tracker-summary");

    if (main && summary) {
      main.insertBefore(section, summary);
    } else if (main) {
      main.prepend(section);
    }

    return section;
  }

  function loadLeaflet() {
    return new Promise((resolve, reject) => {
      if (window.L) {
        resolve();
        return;
      }

      if (!document.querySelector('link[data-story-map-leaflet]')) {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = LEAFLET_CSS;
        css.dataset.storyMapLeaflet = "true";
        document.head.appendChild(css);
      }

      const existing = document.querySelector('script[data-story-map-leaflet]');

      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = LEAFLET_JS;
      script.async = true;
      script.dataset.storyMapLeaflet = "true";
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[’']/g, "")
      .replace(/[^a-z0-9,\s.-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function containsPhrase(text, phrase) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^a-z])" + escaped + "([^a-z]|$)", "i").test(text);
  }

  function getStoryLocations(story) {
    const headline = normalize(story.headline);
    const text = normalize(
      (story.headline || "") + " " + (story.description || "") + " " + (story.source || "")
    );

    if (/luigi mangione|unitedhealthcare ceo/.test(headline)) {
      return [{
        name: "Manhattan, New York City",
        lat: 40.7831,
        lng: -73.9712,
        context: "Location connected to the case."
      }];
    }

    if (/pentagon/.test(text) && /cuba|cuban/.test(text)) {
      return [
        {
          name: "The Pentagon, Arlington, Virginia",
          lat: 38.8719,
          lng: -77.0563,
          context: "U.S. military planning."
        },
        {
          name: "Cuba",
          lat: 21.5218,
          lng: -77.7812,
          context: "Country identified as the potential operation's target."
        }
      ];
    }

    if (/epstein/.test(headline) && /garcia/.test(text)) {
      return [{
        name: "Washington, D.C.",
        lat: 38.9072,
        lng: -77.0369,
        context: "Rep. Robert Garcia's congressional activity. The lawsuit venue is not specified in the briefing."
      }];
    }

    const matches = locations
      .filter(place =>
        place.aliases.some(alias =>
          containsPhrase(text, normalize(alias))
        )
      )
      .sort((a, b) => b.name.length - a.name.length);

    const unique = [];
    const seen = new Set();

    matches.forEach(place => {
      const key = place.name.toLowerCase();

      if (!seen.has(key)) {
        seen.add(key);
        unique.push({
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          context: "Place mentioned in the story."
        });
      }
    });

    return unique.slice(0, 5);
  }

  function makePopup(story, place) {
    const wrapper = document.createElement("div");
    wrapper.className = "story-map-popup";

    const location = document.createElement("div");
    location.className = "popup-location";
    location.textContent = place.name;

    const headline = document.createElement("strong");
    headline.textContent = story.headline || "First Three story";

    const context = document.createElement("p");
    context.textContent = place.context;

    wrapper.append(location, headline, context);

    if (story.description) {
      const summary = document.createElement("p");
      summary.textContent = story.description;
      wrapper.appendChild(summary);
    }

    if (story.source) {
      try {
        const url = new URL(story.source, window.location.href);

        if (url.protocol === "https:" || url.protocol === "http:") {
          const link = document.createElement("a");
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "READ THE STORY ↗";
          wrapper.appendChild(link);
        }
      } catch (error) {
        // Ignore invalid article URLs.
      }
    }

    return wrapper;
  }

  async function initialize() {
    addStyles();
    createMapSection();

    const mapContainer = document.getElementById("first-three-map");
    const count = document.getElementById("story-map-count");

    try {
      const response = await fetch(
        TRACKER_URL + "?map=" + Date.now(),
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Story Tracker data could not be loaded.");
      }

      const data = await response.json();
      const stories = Array.isArray(data.stories) ? data.stories : [];

      const mappedStories = [];

      stories.forEach(story => {
        getStoryLocations(story).forEach(place => {
          mappedStories.push({ story, place });
        });
      });

      count.textContent = mappedStories.length + " MAPPED LOCATIONS";

      if (!mappedStories.length) {
        mapContainer.replaceChildren();

        const empty = document.createElement("div");
        empty.className = "story-map-empty";
        empty.textContent =
          "No confidently identifiable locations yet. The map will populate as stories with identifiable places are added.";

        mapContainer.appendChild(empty);
        return;
      }

      await loadLeaflet();

      const map = L.map("first-three-map", {
        scrollWheelZoom: false,
        worldCopyJump: true
      }).setView([25, 0], 2);

      // Standard OpenStreetMap tiles — no API key required.
      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
        }
      ).addTo(map);

      const goldIcon = L.divIcon({
        className: "",
        html: '<div class="story-map-marker"></div>',
        iconSize: [19, 19],
        iconAnchor: [9, 9],
        popupAnchor: [0, -10]
      });

      const bounds = [];

      mappedStories.forEach(item => {
        const point = [item.place.lat, item.place.lng];
        bounds.push(point);

        const marker = L.marker(point, {
          icon: goldIcon,
          title: item.place.name
        }).addTo(map);

        marker.bindPopup(makePopup(item.story, item.place), {
          maxWidth: 290
        });
      });

      if (bounds.length === 1) {
        map.setView(bounds[0], 5);
      } else {
        map.fitBounds(bounds, {
          padding: [35, 35],
          maxZoom: 5
        });
      }

      setTimeout(() => map.invalidateSize(), 200);

    } catch (error) {
      console.error("First Three Story Map:", error);

      count.textContent = "MAP UNAVAILABLE";
      mapContainer.replaceChildren();

      const message = document.createElement("div");
      message.className = "story-map-empty";
      message.textContent =
        "The map could not load. Please refresh the page and try again.";

      mapContainer.appendChild(message);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

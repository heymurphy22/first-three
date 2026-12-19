/* ============================================
   FIRST THREE — GLOBAL STORY MAP
   Editorial Intelligence Map
   ============================================ */

(function () {
  "use strict";

  const DATA_URL = "story-tracker.json";

  const LEAFLET_CSS =
    "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

  const LEAFLET_JS =
    "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

  let map = null;
  let markers = [];

  const knownLocations = [
    { name: "New York City", aliases: ["new york city", "new york", "manhattan", "nyc"], lat: 40.7831, lng: -73.9712 },
    { name: "Washington, D.C.", aliases: ["washington dc", "washington, d.c.", "washington, dc"], lat: 38.9072, lng: -77.0369 },
    { name: "Arlington, Virginia", aliases: ["the pentagon", "arlington, virginia", "arlington"], lat: 38.8719, lng: -77.0563 },
    { name: "Cuba", aliases: ["cuba"], lat: 21.5218, lng: -77.7812 },
    { name: "Los Angeles", aliases: ["los angeles"], lat: 34.0522, lng: -118.2437 },
    { name: "Chicago", aliases: ["chicago"], lat: 41.8781, lng: -87.6298 },
    { name: "Miami", aliases: ["miami"], lat: 25.7617, lng: -80.1918 },
    { name: "Boston", aliases: ["boston"], lat: 42.3601, lng: -71.0589 },
    { name: "Houston", aliases: ["houston"], lat: 29.7604, lng: -95.3698 },
    { name: "San Francisco", aliases: ["san francisco"], lat: 37.7749, lng: -122.4194 },
    { name: "London", aliases: ["london"], lat: 51.5072, lng: -0.1276 },
    { name: "Paris", aliases: ["paris"], lat: 48.8566, lng: 2.3522 },
    { name: "Berlin", aliases: ["berlin"], lat: 52.52, lng: 13.405 },
    { name: "Rome", aliases: ["rome"], lat: 41.9028, lng: 12.4964 },
    { name: "Kyiv", aliases: ["kyiv", "kiev"], lat: 50.4501, lng: 30.5234 },
    { name: "Moscow", aliases: ["moscow"], lat: 55.7558, lng: 37.6173 },
    { name: "Jerusalem", aliases: ["jerusalem"], lat: 31.7683, lng: 35.2137 },
    { name: "Gaza", aliases: ["gaza"], lat: 31.3547, lng: 34.3088 },
    { name: "Israel", aliases: ["israel"], lat: 31.0461, lng: 34.8516 },
    { name: "Iran", aliases: ["iran"], lat: 32.4279, lng: 53.688 },
    { name: "Tehran", aliases: ["tehran"], lat: 35.6892, lng: 51.389 },
    { name: "Beijing", aliases: ["beijing"], lat: 39.9042, lng: 116.4074 },
    { name: "Tokyo", aliases: ["tokyo"], lat: 35.6762, lng: 139.6503 },
    { name: "Seoul", aliases: ["seoul"], lat: 37.5665, lng: 126.978 },
    { name: "Taiwan", aliases: ["taiwan"], lat: 23.6978, lng: 120.9605 },
    { name: "India", aliases: ["india"], lat: 20.5937, lng: 78.9629 },
    { name: "Pakistan", aliases: ["pakistan"], lat: 30.3753, lng: 69.3451 },
    { name: "Sudan", aliases: ["sudan"], lat: 12.8628, lng: 30.2176 },
    { name: "South Africa", aliases: ["south africa"], lat: -30.5595, lng: 22.9375 },
    { name: "Australia", aliases: ["australia"], lat: -25.2744, lng: 133.7751 },
    { name: "Canada", aliases: ["canada"], lat: 56.1304, lng: -106.3468 },
    { name: "Mexico City", aliases: ["mexico city"], lat: 19.4326, lng: -99.1332 },
    { name: "Brazil", aliases: ["brazil"], lat: -14.235, lng: -51.9253 },
    { name: "Ukraine", aliases: ["ukraine"], lat: 48.3794, lng: 31.1656 },
    { name: "Russia", aliases: ["russia"], lat: 61.524, lng: 105.3188 },
    { name: "China", aliases: ["china"], lat: 35.8617, lng: 104.1954 }
  ];

  /* ----------------------------------------
     DESIGN
  ---------------------------------------- */

  function addStyles() {
    if (document.getElementById("ft-map-design")) return;

    const style = document.createElement("style");
    style.id = "ft-map-design";

    style.textContent = `
      .ft-map-shell {
        position: relative;
        margin: 25px 0 35px;
        overflow: hidden;
        color: #f4f6fa;
        background: #101925;
        border: 1px solid #293647;
        border-radius: 15px;
        box-shadow: 0 18px 50px rgba(0,0,0,.15);
      }

      .ft-map-top {
        position: relative;
        padding: 23px 24px 19px;
        background:
          radial-gradient(ellipse at 90% 0%, rgba(184,45,58,.2), transparent 48%),
          linear-gradient(120deg, #101925, #182637);
        border-bottom: 1px solid #2a3848;
      }

      .ft-map-eyebrow {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #e36b72;
        font-size: 9px;
        font-weight: 900;
        letter-spacing: 2.3px;
        text-transform: uppercase;
      }

      .ft-map-live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #e0525d;
        box-shadow: 0 0 10px rgba(224,82,93,.8);
        animation: ftPulse 1.8s infinite;
      }

      @keyframes ftPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: .35; }
      }

      .ft-map-title-row {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 15px;
        flex-wrap: wrap;
        margin-top: 13px;
      }

      .ft-map-title {
        margin: 0;
        color: #fff;
        font-family: Georgia, "Times New Roman", serif;
        font-size: clamp(25px, 4vw, 37px);
        font-weight: 500;
        letter-spacing: -.8px;
        line-height: 1.1;
      }

      .ft-map-subtitle {
        max-width: 490px;
        margin: 9px 0 0;
        color: #aebac8;
        font-size: 11px;
        line-height: 1.7;
      }

      .ft-map-stats {
        display: flex;
        gap: 9px;
      }

      .ft-map-stat {
        min-width: 76px;
        padding: 9px 12px;
        border: 1px solid #344356;
        border-radius: 7px;
        background: rgba(255,255,255,.035);
        text-align: center;
      }

      .ft-map-stat strong {
        display: block;
        color: #fff;
        font-family: Georgia, serif;
        font-size: 21px;
        font-weight: 500;
      }

      .ft-map-stat span {
        display: block;
        margin-top: 3px;
        color: #91a0b2;
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 1px;
      }

      .ft-map-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 11px 17px;
        background: #131f2d;
        border-bottom: 1px solid #293647;
      }

      .ft-map-toolbar-label {
        color: #9eacbc;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 1.4px;
      }

      .ft-map-toolbar button {
        padding: 7px 11px;
        border: 1px solid #3a4b5e;
        border-radius: 5px;
        color: #e5eaf0;
        background: #1c2a3a;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: .6px;
        cursor: pointer;
      }

      .ft-map-toolbar button:hover {
        background: #293b50;
      }

      #first-three-map {
        width: 100%;
        height: 465px;
        background: #111b28;
        z-index: 1;
      }

      .ft-map-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 12px 17px;
        background: #131f2d;
        border-top: 1px solid #293647;
      }

      .ft-map-legend {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 15px;
      }

      .ft-map-legend-item {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        color: #aebac8;
        font-size: 9px;
      }

      .ft-map-legend-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #e0525d;
        box-shadow: 0 0 9px rgba(224,82,93,.7);
      }

      .ft-map-credit {
        color: #738396;
        font-size: 8px;
      }

      .ft-map-stories {
        padding: 19px 20px 21px;
        background: #101925;
        border-top: 1px solid #293647;
      }

      .ft-map-stories-heading {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 13px;
      }

      .ft-map-stories-heading strong {
        color: #e7edf4;
        font-size: 9px;
        letter-spacing: 1.7px;
      }

      .ft-map-stories-heading span {
        color: #8191a4;
        font-size: 9px;
      }

      .ft-map-story-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 9px;
      }

      .ft-map-story {
        display: block;
        width: 100%;
        padding: 13px;
        border: 1px solid #2a394a;
        border-radius: 7px;
        color: #fff;
        background: #172434;
        text-align: left;
        cursor: pointer;
        transition: border-color .2s, background .2s, transform .2s;
      }

      .ft-map-story:hover {
        border-color: #b94350;
        background: #1c2c3e;
        transform: translateY(-2px);
      }

      .ft-map-story-location {
        display: block;
        margin-bottom: 7px;
        color: #e36b72;
        font-size: 8px;
        font-weight: 900;
        letter-spacing: 1.2px;
        text-transform: uppercase;
      }

      .ft-map-story-title {
        display: block;
        color: #f0f3f7;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 13px;
        line-height: 1.45;
      }

      .ft-map-story-action {
        display: block;
        margin-top: 9px;
        color: #8e9db0;
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 1px;
      }

      .ft-map-empty {
        padding: 50px 20px;
        color: #aebac8;
        text-align: center;
        font-size: 12px;
        line-height: 1.8;
      }

      .ft-map-marker {
        position: relative;
        width: 22px;
        height: 22px;
        border: 2px solid #fff;
        border-radius: 50%;
        background: #d74350;
        box-shadow: 0 0 0 5px rgba(215,67,80,.2),
                    0 0 18px rgba(215,67,80,.7);
      }

      .ft-map-marker::after {
        position: absolute;
        top: 5px;
        left: 5px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: white;
        content: "";
      }

      .ft-map-popup {
        min-width: 190px;
        max-width: 255px;
        font-family: Arial, sans-serif;
      }

      .ft-map-popup-location {
        margin-bottom: 7px;
        color: #b33b48;
        font-size: 10px;
        font-weight: 900;
        letter-spacing: .8px;
        text-transform: uppercase;
      }

      .ft-map-popup-title {
        margin-bottom: 7px;
        color: #172434;
        font-family: Georgia, serif;
        font-size: 14px;
        font-weight: 700;
        line-height: 1.4;
      }

      .ft-map-popup-context {
        margin-bottom: 9px;
        color: #5c6773;
        font-size: 10px;
        line-height: 1.5;
      }

      .ft-map-popup a {
        color: #b33b48;
        font-size: 9px;
        font-weight: 900;
        text-decoration: none;
      }

      .ft-map-shell .leaflet-container {
        font-family: Arial, sans-serif;
      }

      .ft-map-shell .leaflet-popup-content-wrapper,
      .ft-map-shell .leaflet-popup-tip {
        background: #f7f8fa;
      }

      .ft-map-shell .leaflet-popup-content {
        margin: 13px 15px;
      }

      .ft-map-shell .leaflet-control-zoom a {
        color: #263648;
      }

      @media (max-width: 600px) {
        .ft-map-top {
          padding: 19px 16px;
        }

        .ft-map-title-row {
          align-items: flex-start;
        }

        .ft-map-stats {
          width: 100%;
        }

        .ft-map-stat {
          flex: 1;
        }

        #first-three-map {
          height: 365px;
        }

        .ft-map-stories {
          padding: 16px;
        }

        .ft-map-story-list {
          grid-template-columns: 1fr;
        }
      }
    `;

    document.head.appendChild(style);
  }

  /* ----------------------------------------
     PAGE STRUCTURE
  ---------------------------------------- */

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function createMapSection() {
    const existing = document.getElementById("story-map");
    if (existing) return existing;

    const shell = createElement("section", "ft-map-shell");
    shell.id = "story-map";

    const top = createElement("div", "ft-map-top");

    const eyebrow = createElement("div", "ft-map-eyebrow");
    eyebrow.appendChild(createElement("span", "ft-map-live-dot"));
    eyebrow.appendChild(document.createTextNode(" FIRST THREE  /  GLOBAL COVERAGE"));

    const titleRow = createElement("div", "ft-map-title-row");
    const titleBlock = document.createElement("div");

    titleBlock.appendChild(
      createElement("h2", "ft-map-title", "The World Behind the Headlines")
    );

    titleBlock.appendChild(
      createElement(
        "p",
        "ft-map-subtitle",
        "A geographic look at the places shaping today's biggest stories."
      )
    );

    const stats = createElement("div", "ft-map-stats");

    const locationStat = createElement("div", "ft-map-stat");
    locationStat.appendChild(createElement("strong", "", "—"));
    locationStat.lastChild.id = "ft-map-location-count";
    locationStat.appendChild(createElement("span", "", "LOCATIONS"));

    const storyStat = createElement("div", "ft-map-stat");
    storyStat.appendChild(createElement("strong", "", "—"));
    storyStat.lastChild.id = "ft-map-story-count";
    storyStat.appendChild(createElement("span", "", "STORIES"));

    stats.append(locationStat, storyStat);
    titleRow.append(titleBlock, stats);
    top.append(eyebrow, titleRow);

    const toolbar = createElement("div", "ft-map-toolbar");
    toolbar.appendChild(
      createElement("span", "ft-map-toolbar-label", "INTERACTIVE COVERAGE MAP")
    );

    const resetButton = createElement("button", "", "RESET VIEW");
    resetButton.type = "button";
    resetButton.id = "ft-map-reset";
    toolbar.appendChild(resetButton);

    const mapElement = createElement("div", "");
    mapElement.id = "first-three-map";
    mapElement.setAttribute("aria-label", "Interactive global map of First Three stories");

    const footer = createElement("div", "ft-map-footer");
    const legend = createElement("div", "ft-map-legend");
    const legendItem = createElement("span", "ft-map-legend-item");
    legendItem.appendChild(createElement("i", "ft-map-legend-dot"));
    legendItem.appendChild(document.createTextNode(" Story location"));
    legend.appendChild(legendItem);

    footer.append(
      legend,
      createElement("span", "ft-map-credit", "MAP DATA © OPENSTREETMAP CONTRIBUTORS")
    );

    const stories = createElement("div", "ft-map-stories");
    const storiesHeading = createElement("div", "ft-map-stories-heading");
    storiesHeading.append(
      createElement("strong", "", "STORIES ON THE MAP"),
      createElement("span", "", "SELECT A STORY TO EXPLORE")
    );

    const storyList = createElement("div", "ft-map-story-list");
    storyList.id = "ft-map-story-list";
    stories.append(storiesHeading, storyList);

    shell.append(top, toolbar, mapElement, footer, stories);

    const main = document.querySelector("main");
    const summary = document.querySelector(".tracker-summary");

    if (main && summary) {
      main.insertBefore(shell, summary);
    } else if (main) {
      main.prepend(shell);
    }

    return shell;
  }

  /* ----------------------------------------
     LEAFLET
  ---------------------------------------- */

  function loadLeaflet() {
    return new Promise((resolve, reject) => {
      if (window.L) {
        resolve();
        return;
      }

      if (!document.querySelector("[data-ft-leaflet-css]")) {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = LEAFLET_CSS;
        css.dataset.ftLeafletCss = "true";
        document.head.appendChild(css);
      }

      const existing = document.querySelector("[data-ft-leaflet-js]");

      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = LEAFLET_JS;
      script.async = true;
      script.dataset.ftLeafletJs = "true";
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  }

  /* ----------------------------------------
     STORY LOCATION DETECTION
  ---------------------------------------- */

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
      (story.headline || "") + " " + (story.description || "")
    );

    // Reviewed location assignments for the current edition.

    if (/luigi mangione|unitedhealthcare ceo/.test(headline)) {
      return [{
        name: "Manhattan, New York City",
        lat: 40.7831,
        lng: -73.9712,
        context: "Location connected to the case."
      }];
    }

    if (/pentagon/.test(headline) && /cuba/.test(text)) {
      return [
        {
          name: "The Pentagon, Arlington",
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

    // Future stories: only plot identifiable places explicitly
    // mentioned in the headline or description.

    const matches = knownLocations
      .filter(place =>
        place.aliases.some(alias =>
          containsPhrase(text, normalize(alias))
        )
      )
      .sort((a, b) => b.name.length - a.name.length);

    const results = [];
    const seen = new Set();

    matches.forEach(place => {
      const key = place.name.toLowerCase();

      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          context: "Place mentioned in the story."
        });
      }
    });

    return results.slice(0, 5);
  }

  /* ----------------------------------------
     POPUPS
  ---------------------------------------- */

  function createPopup(story, place) {
    const wrapper = createElement("div", "ft-map-popup");

    wrapper.appendChild(
      createElement("div", "ft-map-popup-location", place.name)
    );

    wrapper.appendChild(
      createElement(
        "div",
        "ft-map-popup-title",
        story.headline || "First Three story"
      )
    );

    wrapper.appendChild(
      createElement("div", "ft-map-popup-context", place.context)
    );

    if (story.source) {
      try {
        const url = new URL(story.source, window.location.href);

        if (url.protocol === "https:" || url.protocol === "http:") {
          const link = createElement("a", "", "READ FULL STORY ↗");
          link.href = url.href;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          wrapper.appendChild(link);
        }
      } catch (error) {
        // Invalid article URL: omit the link.
      }
    }

    return wrapper;
  }

  /* ----------------------------------------
     STORY CARDS
  ---------------------------------------- */

  function addStoryCard(story, place, marker) {
    const list = document.getElementById("ft-map-story-list");

    const button = createElement("button", "ft-map-story");
    button.type = "button";

    button.appendChild(
      createElement("span", "ft-map-story-location", place.name)
    );

    button.appendChild(
      createElement(
        "span",
        "ft-map-story-title",
        story.headline || "First Three story"
      )
    );

    button.appendChild(
      createElement("span", "ft-map-story-action", "LOCATE ON MAP  ↗")
    );

    button.addEventListener("click", () => {
      map.flyTo([place.lat, place.lng], 5, {
        animate: true,
        duration: 1.1
      });

      setTimeout(() => marker.openPopup(), 650);
    });

    list.appendChild(button);
  }

  /* ----------------------------------------
     MAIN INITIALIZATION
  ---------------------------------------- */

  async function initialize() {
    addStyles();
    createMapSection();

    const mapContainer = document.getElementById("first-three-map");
    const locationCount = document.getElementById("ft-map-location-count");
    const storyCount = document.getElementById("ft-map-story-count");
    const resetButton = document.getElementById("ft-map-reset");

    try {
      const response = await fetch(
        DATA_URL + "?map=" + Date.now(),
        { cache: "no-store" }
      );

      if (!response.ok) {
        throw new Error("Could not load Story Tracker data.");
      }

      const data = await response.json();
      const stories = Array.isArray(data.stories) ? data.stories : [];

      const plotted = [];

      stories.forEach(story => {
        getStoryLocations(story).forEach(place => {
          plotted.push({ story, place });
        });
      });

      const uniqueLocations = new Set(
        plotted.map(item =>
          item.place.lat + "," + item.place.lng
        )
      );

      locationCount.textContent = uniqueLocations.size;
      storyCount.textContent = new Set(
        plotted.map(item => item.story.headline)
      ).size;

      if (!plotted.length) {
        mapContainer.replaceChildren(
          createElement(
            "div",
            "ft-map-empty",
            "No confidently identified locations are available yet. The map will populate as stories with identifiable places are added."
          )
        );
        return;
      }

      await loadLeaflet();

      map = L.map("first-three-map", {
        scrollWheelZoom: false,
        worldCopyJump: true,
        zoomControl: true
      }).setView([25, 0], 2);

      // Dark editorial basemap.
      L.tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        {
          subdomains: "abcd",
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        }
      ).addTo(map);

      const icon = L.divIcon({
        className: "",
        html: '<div class="ft-map-marker"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
        popupAnchor: [0, -13]
      });

      const bounds = [];

      plotted.forEach(item => {
        const point = [item.place.lat, item.place.lng];
        bounds.push(point);

        const marker = L.marker(point, {
          icon,
          title: item.place.name,
          riseOnHover: true
        }).addTo(map);

        marker.bindPopup(createPopup(item.story, item.place), {
          maxWidth: 285
        });

        markers.push(marker);
        addStoryCard(item.story, item.place, marker);
      });

      if (bounds.length === 1) {
        map.setView(bounds[0], 5);
      } else {
        map.fitBounds(bounds, {
          padding: [45, 45],
          maxZoom: 5
        });
      }

      resetButton.addEventListener("click", () => {
        if (bounds.length === 1) {
          map.flyTo(bounds[0], 5);
        } else {
          map.fitBounds(bounds, {
            padding: [45, 45],
            maxZoom: 5
          });
        }
      });

      setTimeout(() => map.invalidateSize(), 250);

    } catch (error) {
      console.error("First Three map error:", error);

      locationCount.textContent = "—";
      storyCount.textContent = "—";

      mapContainer.replaceChildren(
        createElement(
          "div",
          "ft-map-empty",
          "The map couldn't load. Please refresh the page and try again."
        )
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    initialize();
  }
})();

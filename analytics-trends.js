/* FIRST THREE — ANALYTICS EDITORIAL MIX */

(function () {
  "use strict";

  const archiveURL = "edition-archive.json?v=" + Date.now();

  const topics = [
    { name: "Politics & Government", words: ["president", "trump", "congress", "senate", "house", "election", "lawmakers", "governor", "white house", "political", "democrat", "republican", "federal", "government"] },
    { name: "International Affairs", words: ["iran", "israel", "ukraine", "russia", "china", "cuba", "war", "military", "pentagon", "foreign", "border", "nato", "troops", "missile", "diplomat"] },
    { name: "Crime & Courts", words: ["court", "judge", "lawsuit", "sue", "sentenced", "killing", "murder", "police", "crime", "charged", "arrest", "trial", "victim", "justice", "attorney", "investigation"] },
    { name: "Business & Economy", words: ["economy", "market", "stock", "inflation", "jobs", "business", "company", "ceo", "bank", "trade", "price", "consumer", "financial", "earnings"] },
    { name: "Health", words: ["health", "hospital", "doctor", "medical", "disease", "virus", "vaccine", "patient", "drug", "medicine", "healthcare"] },
    { name: "Science & Technology", words: ["technology", "artificial intelligence", " ai ", "space", "scientist", " nasa ", "research", "climate", "robot", "cyber", "internet"] },
    { name: "Weather & Disasters", words: ["weather", "storm", "hurricane", "tornado", "flood", "fire", "earthquake", "wildfire", "snow", "disaster"] },
    { name: "Other", words: [] }
  ];

  const colors = ["#d5ad75", "#b98e55", "#e2c58e", "#8f754f", "#c49c68", "#a88a61", "#ead7b2", "#77736c"];

  const css = `
    .trend-section { margin-top:30px; }
    .trend-panel {
      padding:24px; border:1px solid var(--border); border-radius:12px;
      background:var(--card); box-shadow:0 8px 28px rgba(0,0,0,.12);
    }
    .trend-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:8px; }
    .trend-heading h2 { margin:0; color:var(--accent); font:600 24px "Playfair Display",serif; }
    .trend-filters { display:flex; gap:6px; flex-wrap:wrap; }
    .trend-filter { padding:8px 11px; border:1px solid var(--border); border-radius:5px; background:transparent; color:var(--muted); font:800 9px "DM Sans",sans-serif; cursor:pointer; }
    .trend-filter.active { background:var(--gold); border-color:var(--gold); color:#171717; }
    .trend-description { color:var(--muted); font-size:11px; line-height:1.6; margin:0 0 20px; }
    .trend-chart { width:100%; overflow-x:auto; overflow-y:hidden; }
    .trend-chart svg { display:block; width:100%; min-width:520px; height:auto; }
    .trend-legend { display:flex; flex-wrap:wrap; gap:9px 16px; margin-top:16px; }
    .trend-legend-item { display:flex; align-items:center; gap:6px; color:var(--muted); font-size:9px; }
    .trend-legend-swatch { width:9px; height:9px; border-radius:2px; flex:0 0 auto; }
    .trend-summary { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:17px; }
    .trend-stat { min-width:0; padding:13px; border:1px solid var(--border); border-radius:8px; }
    .trend-stat strong { display:block; overflow-wrap:anywhere; color:var(--accent); font:700 22px "Playfair Display",serif; }
    .trend-stat span { color:var(--muted); font-size:9px; font-weight:800; letter-spacing:.8px; }
    .trend-empty { padding:25px 12px; border:1px dashed var(--border); border-radius:8px; color:var(--muted); text-align:center; font-size:11px; line-height:1.7; }
    @media(max-width:500px) {
      .trend-panel { padding:16px; } .trend-heading h2 { font-size:21px; }
      .trend-summary { gap:6px; } .trend-stat { padding:10px 7px; }
      .trend-stat strong { font-size:18px; } .trend-stat span { font-size:8px; }
    }
  `;

  const style = document.createElement("style");
  style.id = "first-three-trends-style";
  style.textContent = css;
  document.head.appendChild(style);

  const stats = document.querySelector(".stats-grid");
  if (!stats) return;

  document.getElementById("coverage-trends")?.remove();

  const section = document.createElement("section");
  section.id = "coverage-trends";
  section.className = "trend-section";
  section.innerHTML = `
    <div class="section-label">
      <strong>02 / EDITORIAL MIX</strong>
      <span>Topics represented in each edition</span>
    </div>
    <div class="trend-panel">
      <div class="trend-heading">
        <h2>Coverage by topic</h2>
        <div class="trend-filters">
          <button class="trend-filter" data-range="7">7 DAYS</button>
          <button class="trend-filter" data-range="30">30 DAYS</button>
          <button class="trend-filter active" data-range="all">ALL TIME</button>
        </div>
      </div>
      <p class="trend-description">
        See how the subjects covered by First Three change from edition to edition.
        Each bar shows the topic mix of that day's archived headlines.
      </p>
      <div class="trend-chart" id="trend-chart">
        <div class="trend-empty">Loading editorial history...</div>
      </div>
      <div class="trend-legend" id="trend-legend"></div>
      <div class="trend-summary">
        <div class="trend-stat"><strong id="trend-total">—</strong><span>HEADLINES ANALYZED</span></div>
        <div class="trend-stat"><strong id="trend-topics">—</strong><span>TOPIC CATEGORIES</span></div>
        <div class="trend-stat"><strong id="trend-leading">—</strong><span>MOST-COVERED TOPIC</span></div>
      </div>
    </div>
  `;

  stats.insertAdjacentElement("afterend", section);

  let editions = [];
  let selectedRange = "all";
  const NS = "http://www.w3.org/2000/svg";

  function svgElement(name, attrs, parent) {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([key, value]) => el.setAttribute(key, value));
    if (parent) parent.appendChild(el);
    return el;
  }

  function classifyStory(story) {
    const text = ((story.headline || "") + " " + (story.description || "")).toLowerCase();
    let best = { index: topics.length - 1, score: 0 };
    topics.slice(0, -1).forEach((topic, index) => {
      const score = topic.words.reduce((sum, word) => sum + (text.includes(word) ? 1 : 0), 0);
      if (score > best.score) best = { index, score };
    });
    return best.index;
  }

  function getDailyData() {
    const daily = {};
    editions.forEach(edition => {
      if (!daily[edition.date]) daily[edition.date] = Array(topics.length).fill(0);
      (edition.stories || []).forEach(story => daily[edition.date][classifyStory(story)]++);
    });
    return daily;
  }

  function renderChart() {
    const daily = getDailyData();
    const dates = Object.keys(daily).sort();
    const container = document.getElementById("trend-chart");

    section.querySelectorAll(".trend-filter").forEach(button => {
      button.classList.toggle("active", button.dataset.range === selectedRange);
    });

    if (!dates.length) {
      container.innerHTML = '<div class="trend-empty">No archived publication history yet.</div>';
      return;
    }

    const latest = new Date(dates[dates.length - 1] + "T12:00:00Z");
    let filteredDates = dates;
    if (selectedRange !== "all") {
      const cutoff = new Date(latest);
      cutoff.setUTCDate(cutoff.getUTCDate() - (Number(selectedRange) - 1));
      filteredDates = dates.filter(date => new Date(date + "T12:00:00Z") >= cutoff);
    }

    if (!filteredDates.length) {
      container.innerHTML = '<div class="trend-empty">No editions in this time range.</div>';
      return;
    }

    const totalsByTopic = Array(topics.length).fill(0);
    let totalStories = 0;
    filteredDates.forEach(date => daily[date].forEach((count, index) => {
      totalsByTopic[index] += count;
      totalStories += count;
    }));

    const leadingIndex = totalsByTopic.indexOf(Math.max(...totalsByTopic));
    document.getElementById("trend-total").textContent = totalStories;
    document.getElementById("trend-topics").textContent = totalsByTopic.filter(value => value > 0).length;
    document.getElementById("trend-leading").textContent = totalStories ? topics[leadingIndex].name : "—";

    const legend = document.getElementById("trend-legend");
    legend.replaceChildren();
    topics.forEach((topic, index) => {
      if (!totalsByTopic[index]) return;
      const item = document.createElement("div");
      item.className = "trend-legend-item";
      const swatch = document.createElement("span");
      swatch.className = "trend-legend-swatch";
      swatch.style.background = colors[index];
      const label = document.createElement("span");
      label.textContent = topic.name;
      item.append(swatch, label);
      legend.appendChild(item);
    });

    container.replaceChildren();
    const width = Math.max(560, filteredDates.length * 62 + 70);
    const height = 280;
    const left = 42, right = 18, top = 18, bottom = 48;
    const chartHeight = height - top - bottom;
    const maxTotal = Math.max(3, ...filteredDates.map(date => daily[date].reduce((a, b) => a + b, 0)));
    const chartMax = Math.max(3, Math.ceil(maxTotal / 3) * 3);
    const slot = (width - left - right) / filteredDates.length;
    const barWidth = Math.min(34, slot * .62);

    for (let step = 0; step <= 3; step++) {
      const value = chartMax * step / 3;
      const y = top + chartHeight - (step / 3) * chartHeight;
      svgElement("line", { x1:left, y1:y, x2:width-right, y2:y, stroke:"currentColor", "stroke-opacity":".13" }, containerSvg());
      const label = svgElement("text", { x:left-9, y:y+4, "text-anchor":"end", fill:"currentColor", "fill-opacity":".65", "font-size":"11" }, svg);
      label.textContent = Math.round(value);
    }

    function containerSvg() { return svg; }
    const svg = svgElement("svg", { viewBox:`0 0 ${width} ${height}`, role:"img", "aria-label":"Stacked bar chart showing the topic mix of each daily edition" });

    for (let step = 0; step <= 3; step++) {
      const value = chartMax * step / 3;
      const y = top + chartHeight - (step / 3) * chartHeight;
      svgElement("line", { x1:left, y1:y, x2:width-right, y2:y, stroke:"currentColor", "stroke-opacity":".13" }, svg);
      const label = svgElement("text", { x:left-9, y:y+4, "text-anchor":"end", fill:"currentColor", "fill-opacity":".65", "font-size":"11" }, svg);
      label.textContent = Math.round(value);
    }

    filteredDates.forEach((date, index) => {
      const counts = daily[date];
      const x = left + slot * index + (slot - barWidth) / 2;
      let accumulated = 0;
      counts.forEach((count, topicIndex) => {
        if (!count) return;
        const segmentHeight = count / chartMax * chartHeight;
        const y = top + chartHeight - ((accumulated + count) / chartMax) * chartHeight;
        svgElement("rect", {
          x, y, width:barWidth, height:Math.max(1, segmentHeight),
          rx:2, fill:colors[topicIndex]
        }, svg);
        accumulated += count;
      });

      const dateText = svgElement("text", {
        x:x + barWidth / 2, y:height - 17, "text-anchor":"middle",
        fill:"currentColor", "fill-opacity":".72", "font-size":"10"
      }, svg);
      dateText.textContent = new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month:"short", day:"numeric", timeZone:"UTC" });

      const title = svgElement("title", {}, svg);
      title.textContent = date + ": " + counts.reduce((a,b) => a+b, 0) + " headlines — " +
        counts.map((count, i) => count ? count + " " + topics[i].name : null).filter(Boolean).join(", ");
    });

    container.appendChild(svg);
  }

  section.querySelectorAll(".trend-filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedRange = button.dataset.range;
      renderChart();
    });
  });

  async function load() {
    try {
      const response = await fetch(archiveURL, { cache:"no-store" });
      if (!response.ok) throw new Error("Archive unavailable.");
      const data = await response.json();
      editions = Array.isArray(data.editions)
        ? data.editions.filter(item => item && item.date && Array.isArray(item.stories))
        : [];
      renderChart();
    } catch (error) {
      console.error("Analytics editorial mix:", error);
      document.getElementById("trend-chart").innerHTML =
        '<div class="trend-empty">Could not load historical editorial data.</div>';
    }
  }

  load();
})();

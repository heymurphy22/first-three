/* FIRST THREE — ANALYTICS COVERAGE TRENDS */

(function () {
  "use strict";

  const archiveURL = "edition-archive.json?v=" + Date.now();

  const css = `
    .trend-section { margin-top: 30px; }
    .trend-panel {
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: 12px;
      background: var(--card);
      box-shadow: 0 8px 28px rgba(0,0,0,.035);
    }
    .trend-heading {
      display:flex;
      align-items:center;
      justify-content:space-between;
      flex-wrap:wrap;
      gap:12px;
      margin-bottom:8px;
    }
    .trend-heading h2 {
      margin:0;
      color:var(--accent);
      font:600 24px "Playfair Display",serif;
    }
    .trend-filters {
      display:flex;
      gap:6px;
      flex-wrap:wrap;
    }
    .trend-filter {
      padding:8px 11px;
      border:1px solid var(--border);
      border-radius:5px;
      background:transparent;
      color:var(--muted);
      font:800 9px "DM Sans",sans-serif;
      cursor:pointer;
    }
    .trend-filter.active {
      background:var(--gold);
      border-color:var(--gold);
      color:#171717;
    }
    .trend-description {
      color:var(--muted);
      font-size:11px;
      line-height:1.6;
      margin:0 0 20px;
    }
    .trend-chart {
      width:100%;
      overflow:hidden;
    }
    .trend-chart svg {
      display:block;
      width:100%;
      height:auto;
      overflow:visible;
    }
    .trend-summary {
      display:grid;
      grid-template-columns:repeat(3,1fr);
      gap:10px;
      margin-top:15px;
    }
    .trend-stat {
      padding:13px;
      border:1px solid var(--border);
      border-radius:8px;
    }
    .trend-stat strong {
      display:block;
      color:var(--accent);
      font:700 25px "Playfair Display",serif;
    }
    .trend-stat span {
      color:var(--muted);
      font-size:9px;
      font-weight:800;
      letter-spacing:.8px;
    }
    .trend-empty {
      padding:25px 12px;
      border:1px dashed var(--border);
      border-radius:8px;
      color:var(--muted);
      text-align:center;
      font-size:11px;
      line-height:1.7;
    }
    @media(max-width:500px) {
      .trend-panel { padding:16px; }
      .trend-heading h2 { font-size:21px; }
      .trend-summary { gap:6px; }
      .trend-stat { padding:10px 7px; }
      .trend-stat strong { font-size:21px; }
      .trend-stat span { font-size:8px; }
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
      <strong>02 / COVERAGE OVER TIME</strong>
      <span>Daily archived story totals</span>
    </div>
    <div class="trend-panel">
      <div class="trend-heading">
        <h2>Publishing trends</h2>
        <div class="trend-filters">
          <button class="trend-filter" data-range="7">7 DAYS</button>
          <button class="trend-filter" data-range="30">30 DAYS</button>
          <button class="trend-filter active" data-range="all">ALL TIME</button>
        </div>
      </div>
      <p class="trend-description">
        The number of stories preserved in each daily edition.
        Select a time range to explore publication activity.
      </p>
      <div class="trend-chart" id="trend-chart">
        <div class="trend-empty">Loading coverage history...</div>
      </div>
      <div class="trend-summary">
        <div class="trend-stat">
          <strong id="trend-total">—</strong>
          <span>STORIES</span>
        </div>
        <div class="trend-stat">
          <strong id="trend-days">—</strong>
          <span>PUBLICATION DAYS</span>
        </div>
        <div class="trend-stat">
          <strong id="trend-average">—</strong>
          <span>DAILY AVERAGE</span>
        </div>
      </div>
    </div>
  `;

  stats.insertAdjacentElement("afterend", section);

  let editions = [];
  let selectedRange = "all";

  const NS = "http://www.w3.org/2000/svg";

  function svgElement(name, attrs, parent) {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([key, value]) => {
      el.setAttribute(key, value);
    });
    if (parent) parent.appendChild(el);
    return el;
  }

  function dateLabel(date) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC"
    });
  }

  function getDailyData() {
    const totals = {};

    editions.forEach(edition => {
      const date = edition.date;
      if (!date) return;

      totals[date] = (totals[date] || 0) +
        (Array.isArray(edition.stories) ? edition.stories.length : 0);
    });

    return totals;
  }

  function renderChart() {
    const totals = getDailyData();
    const dates = Object.keys(totals).sort();

    const container = document.getElementById("trend-chart");
    const buttons = section.querySelectorAll(".trend-filter");

    buttons.forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.range === selectedRange
      );
    });

    if (!dates.length) {
      container.innerHTML =
        '<div class="trend-empty">No archived publication history yet.</div>';
      return;
    }

    const latest = new Date(dates[dates.length - 1] + "T12:00:00Z");
    let filteredDates = dates;

    if (selectedRange !== "all") {
      const cutoff = new Date(latest);
      cutoff.setUTCDate(cutoff.getUTCDate() -
        (Number(selectedRange) - 1));

      filteredDates = dates.filter(date =>
        new Date(date + "T12:00:00Z") >= cutoff
      );
    }

    const values = filteredDates.map(date => totals[date]);
    const total = values.reduce((sum, value) => sum + value, 0);
    const maximum = Math.max(1, ...values);
    const average = values.length ? total / values.length : 0;

    document.getElementById("trend-total").textContent = total;
    document.getElementById("trend-days").textContent = values.length;
    document.getElementById("trend-average").textContent =
      average.toFixed(1);

    if (!filteredDates.length) {
      container.innerHTML =
        '<div class="trend-empty">No editions in this time range.</div>';
      return;
    }

    container.replaceChildren();

    const width = 760;
    const height = 260;
    const left = 48;
    const right = 18;
    const top = 20;
    const bottom = 48;
    const chartWidth = width - left - right;
    const chartHeight = height - top - bottom;

    const svg = svgElement("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": "Daily archived stories over time"
    });

    const chartMax = Math.max(3, Math.ceil(maximum / 3) * 3);
    const points = values.map((value, index) => {
      const x = values.length === 1
        ? left + chartWidth / 2
        : left + (index / (values.length - 1)) * chartWidth;

      const y = top + chartHeight -
        (value / chartMax) * chartHeight;

      return { x, y, value, date: filteredDates[index] };
    });

    // Grid lines and y-axis labels.
    for (let i = 0; i <= 3; i++) {
      const value = chartMax * i / 3;
      const y = top + chartHeight - (i / 3) * chartHeight;

      svgElement("line", {
        x1: left,
        y1: y,
        x2: width - right,
        y2: y,
        stroke: "currentColor",
        "stroke-opacity": ".13",
        "stroke-width": "1"
      }, svg);

      const label = svgElement("text", {
        x: left - 10,
        y: y + 4,
        "text-anchor": "end",
        fill: "currentColor",
        "fill-opacity": ".65",
        "font-size": "11"
      }, svg);

      label.textContent = Math.round(value);
    }

    // Filled area.
    if (points.length > 1) {
      const areaPath = [
        `M ${points[0].x} ${top + chartHeight}`,
        ...points.map(point => `L ${point.x} ${point.y}`),
        `L ${points[points.length - 1].x} ${top + chartHeight}`,
        "Z"
      ].join(" ");

      svgElement("path", {
        d: areaPath,
        fill: "#bd9b5d",
        "fill-opacity": ".13"
      }, svg);
    }

    // Trend line.
    if (points.length > 1) {
      const linePath = points.map((point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
      ).join(" ");

      svgElement("path", {
        d: linePath,
        fill: "none",
        stroke: "#bd9b5d",
        "stroke-width": "3",
        "stroke-linecap": "round",
        "stroke-linejoin": "round"
      }, svg);
    }

    // Points.
    points.forEach(point => {
      svgElement("circle", {
        cx: point.x,
        cy: point.y,
        r: "5",
        fill: "#bd9b5d",
        stroke: "var(--card)",
        "stroke-width": "3"
      }, svg);

      const title = svgElement("title", {}, svg);
      title.textContent =
        `${point.date}: ${point.value} stories`;
    });

    // Date labels.
    const labelIndexes = [...new Set([
      0,
      Math.floor((points.length - 1) / 2),
      points.length - 1
    ])];

    labelIndexes.forEach(index => {
      const point = points[index];
      const label = svgElement("text", {
        x: point.x,
        y: height - 15,
        "text-anchor": "middle",
        fill: "currentColor",
        "fill-opacity": ".7",
        "font-size": "11"
      }, svg);

      label.textContent = dateLabel(
        new Date(point.date + "T12:00:00Z")
      );
    });

    container.appendChild(svg);

    if (points.length === 1) {
      const note = document.createElement("div");
      note.className = "trend-empty";
      note.style.marginTop = "12px";
      note.textContent =
        "One publication date is available. The chart will develop as more daily editions are saved.";
      container.appendChild(note);
    }
  }

  section.querySelectorAll(".trend-filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedRange = button.dataset.range;
      renderChart();
    });
  });

  async function load() {
    try {
      const response = await fetch(archiveURL, {
        cache: "no-store"
      });

      if (!response.ok) throw new Error("Archive unavailable.");

      const data = await response.json();

      editions = Array.isArray(data.editions)
        ? data.editions.filter(item => item && item.date)
        : [];

      renderChart();
    } catch (error) {
      console.error("Analytics trends:", error);
      document.getElementById("trend-chart").innerHTML =
        '<div class="trend-empty">Could not load historical coverage data.</div>';
    }
  }

  load();
})();

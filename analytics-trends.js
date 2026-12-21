/* FIRST THREE — BROADCAST ACCURACY HISTORY */

(function () {
  "use strict";

  const archiveURL = "edition-archive.json?v=" + Date.now();
  const css = `
    .trend-section { margin-top:30px; }
    .trend-panel { padding:24px; border:1px solid var(--border); border-radius:12px; background:var(--card); box-shadow:0 8px 28px rgba(0,0,0,.12); }
    .trend-heading { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-bottom:8px; }
    .trend-heading h2 { margin:0; color:var(--accent); font:600 24px "Playfair Display",serif; }
    .trend-filters { display:flex; gap:6px; flex-wrap:wrap; }
    .trend-filter { padding:8px 11px; border:1px solid var(--border); border-radius:5px; background:transparent; color:var(--muted); font:800 9px "DM Sans",sans-serif; cursor:pointer; }
    .trend-filter.active { background:var(--gold); border-color:var(--gold); color:#171717; }
    .trend-description { color:var(--muted); font-size:11px; line-height:1.6; margin:0 0 20px; }
    .trend-chart { width:100%; overflow-x:auto; overflow-y:hidden; }
    .trend-chart svg { display:block; width:100%; min-width:520px; height:auto; }
    .trend-summary { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:17px; }
    .trend-stat { min-width:0; padding:13px; border:1px solid var(--border); border-radius:8px; }
    .trend-stat strong { display:block; overflow-wrap:anywhere; color:var(--accent); font:700 22px "Playfair Display",serif; }
    .trend-stat span { color:var(--muted); font-size:9px; font-weight:800; letter-spacing:.8px; }
    .trend-empty { padding:25px 12px; border:1px dashed var(--border); border-radius:8px; color:var(--muted); text-align:center; font-size:11px; line-height:1.7; }
    @media(max-width:500px) { .trend-panel { padding:16px; } .trend-heading h2 { font-size:21px; } .trend-summary { gap:6px; } .trend-stat { padding:10px 7px; } .trend-stat strong { font-size:18px; } .trend-stat span { font-size:8px; } }
  `;

  if (!document.getElementById("first-three-trends-style")) {
    const style = document.createElement("style");
    style.id = "first-three-trends-style";
    style.textContent = css;
    document.head.appendChild(style);
  }

  const stats = document.querySelector(".stats-grid");
  if (!stats) return;
  document.getElementById("coverage-trends")?.remove();

  const section = document.createElement("section");
  section.id = "coverage-trends";
  section.className = "trend-section";
  section.innerHTML = `
    <div class="section-label">
      <strong>04 / BROADCAST PERFORMANCE</strong>
      <span>Verified results across editions</span>
    </div>
    <div class="trend-panel">
      <div class="trend-heading">
        <h2>Broadcast accuracy over time</h2>
        <div class="trend-filters">
          <button class="trend-filter" data-range="7">7 DAYS</button>
          <button class="trend-filter" data-range="30">30 DAYS</button>
          <button class="trend-filter active" data-range="all">ALL TIME</button>
        </div>
      </div>
      <p class="trend-description">
        Track how accurately First Three's estimated headlines match the stories that actually air on World News Tonight.
        Only completed, scored broadcasts appear. Preempted and unverified editions are excluded.
      </p>
      <div class="trend-chart" id="trend-chart"><div class="trend-empty">Loading verified broadcast history...</div></div>
      <div class="trend-summary">
        <div class="trend-stat"><strong id="trend-average">—</strong><span>AVERAGE ACCURACY</span></div>
        <div class="trend-stat"><strong id="trend-best">—</strong><span>BEST EDITION</span></div>
        <div class="trend-stat"><strong id="trend-count">—</strong><span>VERIFIED EDITIONS</span></div>
      </div>
    </div>
  `;
  stats.insertAdjacentElement("afterend", section);

  let editions = [];
  let selectedRange = "all";
  const NS = "http://www.w3.org/2000/svg";

  function svgEl(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    parent.appendChild(node);
    return node;
  }

  function render() {
    section.querySelectorAll(".trend-filter").forEach(button => {
      button.classList.toggle("active", button.dataset.range === selectedRange);
    });

    const container = document.getElementById("trend-chart");
    const latestDate = editions.length ? editions[editions.length - 1].date : null;
    let data = editions.filter(edition => {
      const accuracy = edition.accuracy;
      if (!accuracy || accuracy.testing || !Number.isFinite(Number(accuracy.percentage))) return false;
      if (accuracy.percentage === null || accuracy.percentage === "") return false;
      const status = String(edition.broadcast_status || "").toLowerCase();
      const label = String(accuracy.label || "").toLowerCase();
      if (["preempted", "awaiting_broadcast", "pending", "unverified"].includes(status)) return false;
      if (/preempt|await|not scored|pending|unverified/.test(label)) return false;
      return Number(accuracy.total) > 0;
    }).map(edition => ({ date:edition.date, percentage:Math.max(0, Math.min(100, Number(edition.accuracy.percentage))) }));

    if (selectedRange !== "all" && latestDate) {
      const cutoff = new Date(latestDate + "T12:00:00Z");
      cutoff.setUTCDate(cutoff.getUTCDate() - (Number(selectedRange) - 1));
      data = data.filter(item => new Date(item.date + "T12:00:00Z") >= cutoff);
    }

    if (!data.length) {
      container.innerHTML = '<div class="trend-empty">No verified broadcast comparisons are available for this period yet. Once an edition has aired and been scored, its accuracy will appear here.</div>';
      ["trend-average","trend-best","trend-count"].forEach(id => document.getElementById(id).textContent = "—");
      return;
    }

    const average = data.reduce((sum, item) => sum + item.percentage, 0) / data.length;
    const best = Math.max(...data.map(item => item.percentage));
    document.getElementById("trend-average").textContent = average.toFixed(1) + "%";
    document.getElementById("trend-best").textContent = best.toFixed(1) + "%";
    document.getElementById("trend-count").textContent = data.length;

    container.replaceChildren();
    const width = Math.max(560, data.length * 76 + 70);
    const height = 280, left = 48, right = 22, top = 20, bottom = 48;
    const plotH = height - top - bottom;
    const plotW = width - left - right;
    const svg = svgEl("svg", { viewBox:`0 0 ${width} ${height}`, role:"img", "aria-label":"Line chart showing verified broadcast accuracy by edition date" }, container);

    [0,25,50,75,100].forEach(value => {
      const y = top + plotH * (1 - value / 100);
      svgEl("line", { x1:left, y1:y, x2:width-right, y2:y, stroke:"currentColor", "stroke-opacity":".14" }, svg);
      const label = svgEl("text", { x:left-9, y:y+4, "text-anchor":"end", fill:"currentColor", "fill-opacity":".68", "font-size":"11" }, svg);
      label.textContent = value + "%";
    });

    const points = data.map((item, index) => ({
      x: data.length === 1 ? left + plotW / 2 : left + index * plotW / (data.length - 1),
      y: top + plotH * (1 - item.percentage / 100),
      item
    }));

    if (points.length > 1) {
      svgEl("polyline", {
        points:points.map(point => point.x + "," + point.y).join(" "),
        fill:"none", stroke:"#d5ad75", "stroke-width":"3",
        "stroke-linecap":"round", "stroke-linejoin":"round"
      }, svg);
    }

    points.forEach(point => {
      svgEl("circle", { cx:point.x, cy:point.y, r:5, fill:"#d5ad75", stroke:"#1d1f25", "stroke-width":"2" }, svg);
      const dateLabel = svgEl("text", { x:point.x, y:height-17, "text-anchor":"middle", fill:"currentColor", "fill-opacity":".72", "font-size":"10" }, svg);
      dateLabel.textContent = new Date(point.item.date + "T12:00:00Z").toLocaleDateString("en-US", { month:"short", day:"numeric", timeZone:"UTC" });
      const title = svgEl("title", {}, svg);
      title.textContent = point.item.date + ": " + point.item.percentage.toFixed(1) + "% accuracy";
    });
  }

  section.querySelectorAll(".trend-filter").forEach(button => {
    button.addEventListener("click", () => {
      selectedRange = button.dataset.range;
      render();
    });
  });

  async function load() {
    try {
      const response = await fetch(archiveURL, { cache:"no-store" });
      if (!response.ok) throw new Error("Archive unavailable");
      const archive = await response.json();
      editions = Array.isArray(archive.editions) ? archive.editions.filter(item => item && item.date).sort((a,b) => a.date.localeCompare(b.date)) : [];
      render();
    } catch (error) {
      console.error("First Three broadcast accuracy history:", error);
      document.getElementById("trend-chart").innerHTML = '<div class="trend-empty">Could not load verified broadcast history.</div>';
    }
  }

  load();
})();

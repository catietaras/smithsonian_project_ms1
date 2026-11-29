const fullscreenToggle = document.getElementById("fullscreen-toggle");
const fullscreenHelp = document.getElementById("fullscreen-help");
const fullscreenOpen = document.getElementById("fullscreen-open");

fullscreenToggle.hidden = false;
document.addEventListener("fullscreenchange", () => {
  fullscreenToggle.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  fullscreenHelp.hidden = true;
});

fullscreenToggle.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    fullscreenOpen.href = window.location.href;
    fullscreenHelp.hidden = !fullscreenHelp.hidden;
  }
});

const periods = [
  {
    id: "before-1836", label: "Before 1836-07-04", files: 125, median: 2.87, long: 29.6, arrears: 43.2,
    law: "Before the 1836 law, widows generally relied on unpaid balances from a veteran’s pension or on special acts of Congress.",
    note: "The start dates vary. The two most common are March 4, 1831 (34 files), and March 4, 1818 (30 files). A file-by-file review would be needed to establish why each date was used.",
    source: "https://www.archives.gov/files/research/microfilm/m804.pdf",
  },
  {
    id: "1836-1838", label: "1836-07-04 to 1838-07-06", files: 454, median: 5.96, long: 0.2, arrears: 90.7,
    law: "The 1836 law let some widows claim a pension dating back to March 4, 1831.",
    note: "That exact start date appears in 272 of 454 files. It was already more than five years before Congress passed the law, which helps explain the nearly six-year median.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00915_00_00-024-0065-0000/pdf/SERIALSET-00915_00_00-024-0065-0000.pdf",
  },
  {
    id: "1838-1843", label: "1838-07-07 to 1843-03-02", files: 962, median: 4.03, long: 3.2, arrears: 94.4,
    law: "The 1838 law extended eligibility to qualifying widows who married after their husbands’ service and before 1794. It dated the five-year pension back to March 4, 1836.",
    note: "That start date appears in 470 of 962 files. By the time the law passed, the start date was already more than two years earlier.",
    source: "https://www.archives.gov/publications/prologue/2008/winter/follow-money.html",
  },
  {
    id: "1843-1844", label: "1843-03-03 to 1844-06-16", files: 537, median: 0.90, long: 4.7, arrears: 9.3,
    law: "The 1843 law renewed the earlier benefit for one year starting March 4, 1843.",
    note: "That date appears in 404 of 537 files. The start date was close to when these certificates were issued, which helps explain the shorter median.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "1844-1848", label: "1844-06-17 to 1848-02-01", files: 577, median: 3.01, long: 19.8, arrears: 13.5,
    law: "In June 1844, Congress extended the earlier benefit for four more years, effective March 4, 1844.",
    note: "The later certificates often recorded older start dates. The most common was March 4, 1843 (265 files), and another 110 used March 4, 1836.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "early-1848", label: "1848-02-02 to 1848-07-28", files: 94, median: 0.31, long: 9.6, arrears: 4.3,
    law: "The February 1848 law continued pensions for qualifying women during widowhood.",
    note: "Of the 94 files in this roughly six-month group, 67 record a March 4, 1848 start. Those dates sit close to the certificate dates, which helps explain the short median.",
    source: "https://www.archives.gov/files/research/microfilm/m804.pdf",
  },
  {
    id: "1848-1853", label: "1848-07-29 to 1853-02-02", files: 784, median: 2.87, long: 20.8, arrears: 9.8,
    law: "The July 1848 law moved the marriage cutoff to 1800 and set March 4, 1848 as the start date.",
    note: "That start date appears in 530 of 784 files. This group spans more than four years of certificates, so the same start date appears alongside much later certificates.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "after-1853", label: "1853-02-03 onward", files: 1388, median: 5.22, long: 20.5, arrears: 4.8,
    law: "The 1853 law broadened eligibility to cover later marriages of Revolutionary Army veterans. This chart group also includes certificates issued under later laws.",
    note: "The 706 files starting February 3, 1853 had a median gap of 1.49 years. The 402 files starting March 4, 1848 had a median of 5.53 years. The overall 5.22-year median combines these and other start dates.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-10/pdf/STATUTE-10-Pg154.pdf",
  },
];

const chart = document.querySelector("#period-chart");
const detailPeriod = document.querySelector("#detail-period");
const detailMedian = document.querySelector("#detail-median");
const detailFiles = document.querySelector("#detail-files");
const detailLong = document.querySelector("#detail-long");
const detailArrears = document.querySelector("#detail-arrears");
const detailLaw = document.querySelector("#detail-law");
const detailNote = document.querySelector("#detail-note");
const detailSource = document.querySelector("#detail-source");

function selectPeriod(period, button) {
  document.querySelectorAll(".period-bar").forEach((item) => {
    item.classList.toggle("active", item === button);
    item.setAttribute("aria-pressed", item === button ? "true" : "false");
  });
  detailPeriod.textContent = period.label;
  detailMedian.textContent = period.median.toFixed(2);
  detailFiles.textContent = period.files.toLocaleString();
  detailLong.textContent = `${period.long.toFixed(1)}%`;
  detailArrears.textContent = `${period.arrears.toFixed(1)}%`;
  detailLaw.textContent = period.law;
  detailNote.textContent = period.note;
  detailSource.href = period.source;
}

if (chart) {
  periods.forEach((period) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "period-bar";
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <span class="period-name">${period.label}</span>
      <span class="bar-track"><span class="bar-fill" style="width: ${(period.median / 6) * 100}%">${period.median.toFixed(2)}</span></span>
    `;
    button.addEventListener("click", () => selectPeriod(period, button));
    chart.appendChild(button);
    if (period.id === "after-1853") selectPeriod(period, button);
  });
}

const scatter = document.querySelector("#gap-scatter-overall");
const certificateEpoch = Date.UTC(1800, 0, 1);
const millisecondsPerDay = 86400000;
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const quartileColors = ["#25669c", "#36744e", "#793f87", "#985530"];
const periodLabels = ["Before 1836", "1836–38", "1838–43", "1843–44", "1844–48", "Early 1848", "1848–53", "1853 onward"];
const periodDotLayouts = new WeakMap();
const monthYear = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

function decodeGapPoints(encoded, records, periodIndex) {
  const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Array.from({ length: bytes.length / 4 }, (_, index) => {
    const offset = index * 4;
    const date = certificateEpoch + view.getUint16(offset, true) * millisecondsPerDay;
    const days = view.getUint16(offset + 2, true);
    const [claim, name, archiveId, page] = records[index];
    return { date, days, years: days / 365.2425, claim, name: name?.trim(), archiveId, page, periodIndex };
  });
}

function summarizeGaps(points) {
  const gaps = points.map(({ years }) => years).sort((a, b) => a - b);
  const mean = gaps.reduce((sum, years) => sum + years, 0) / gaps.length;
  const percentile = (fraction) => {
    const index = (gaps.length - 1) * fraction;
    const lower = Math.floor(index);
    return gaps[lower] + (gaps[Math.ceil(index)] - gaps[lower]) * (index - lower);
  };
  return { mean, q1: percentile(0.25), median: percentile(0.5), q3: percentile(0.75), longest: gaps.at(-1) };
}

function colorPensionFiles(points, { q1, median, q3 }) {
  const cutoffs = [q1, median, q3, Infinity];
  for (const point of points) {
    const quartile = cutoffs.findIndex((cutoff) => point.years <= cutoff);
    point.color = quartileColors[quartile];
  }
}

function paintPensionDots(context, dots, radius, selectedPoint, opacity) {
  context.globalAlpha = opacity;
  for (const { point, x, y } of dots) {
    context.fillStyle = point.color;
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }
  context.globalAlpha = 1;

  const selected = dots.find(({ point }) => point === selectedPoint);
  if (selected) {
    context.beginPath();
    context.arc(selected.x, selected.y, 5.5, 0, 2 * Math.PI);
    context.fillStyle = selected.point.color;
    context.fill();
    context.strokeStyle = "#f6f2e9";
    context.lineWidth = 1.5;
    context.stroke();
  }
}

function placePeriodDots(points, center, halfWidth, y, radius) {
  const ordered = [...points].sort((a, b) => a.years - b.years);
  const positions = [];
  const separation = radius * 2 + 0.8;
  const separationSquared = separation ** 2;
  let firstNeighbor = 0;

  for (const point of ordered) {
    const dotY = y(point.years);
    while (positions[firstNeighbor]?.y - dotY >= separation) firstNeighbor++;
    const seed = Number(point.claim.replace(/\D/g, "")) * 0.61803398875;
    let dotX = center;
    let bestClearance = -1;
    // Try several sideways positions. The measured height stays fixed.
    for (let attempt = 0; attempt < 24; attempt++) {
      const fraction = (seed + attempt * 0.75487766624) % 1;
      const candidate = center + (fraction * 2 - 1) * halfWidth;
      let clearance = separationSquared;
      for (let index = firstNeighbor; index < positions.length; index++) {
        const other = positions[index];
        const distance = (other.x - candidate) ** 2 + (other.y - dotY) ** 2;
        clearance = Math.min(distance, clearance);
        if (clearance <= bestClearance) break;
      }
      if (clearance > bestClearance) {
        dotX = candidate;
        bestClearance = clearance;
      }
      if (clearance === separationSquared) break;
    }
    positions.push({ point, x: dotX, y: dotY });
  }

  return positions;
}

function drawPensionPeriodDots(canvas, { points, stats }, selectedPoint) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const context = canvas.getContext("2d");
  if (!width || !height || !context) return [];

  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);
  context.font = "13px system-ui, sans-serif";

  const left = 44;
  const right = width - 15;
  const top = 36;
  const bottom = height - 44;
  const maxYears = Math.max(10, Math.ceil(stats.longest / 10) * 10);
  const logRange = Math.log1p(maxYears);
  const y = (years) => {
    // One continuous scale keeps the long gaps in view without a break in the axis.
    return bottom - Math.log1p(years) / logRange * (bottom - top);
  };
  const lanes = new Map();
  for (const point of points) {
    if (!lanes.has(point.periodIndex)) lanes.set(point.periodIndex, []);
    lanes.get(point.periodIndex).push(point);
  }

  context.fillStyle = "#374c56";
  context.fillText("Years from pension start to certificate", left, 17);
  context.textAlign = "right";
  context.strokeStyle = "#d9d5cb";
  const ticks = [0, 0.5, 1, 2, 5, 10, 20, 40].filter((years) => years < maxYears).concat(maxYears);
  for (const years of ticks) {
    context.fillText(years, left - 8, y(years) + 4);
    context.beginPath();
    context.moveTo(left, y(years));
    context.lineTo(right, y(years));
    context.stroke();
  }

  const laneWidth = (right - left) / lanes.size;
  const radius = lanes.size === 1 ? 2.05 : 1.55;
  const cached = periodDotLayouts.get(points);
  const reuseLayout = cached?.width === width && cached.height === height;
  const dots = reuseLayout ? cached.dots : [];
  context.textAlign = "center";
  for (const [lane, [periodIndex, files]] of [...lanes].entries()) {
    const center = left + (lane + 0.5) * laneWidth;
    const halfWidth = laneWidth * 0.46;
    context.fillStyle = "#374c56";
    context.fillText(periodLabels[periodIndex], center, bottom + 24);
    if (!reuseLayout) dots.push(...placePeriodDots(files, center, halfWidth, y, radius));
  }
  if (!reuseLayout) periodDotLayouts.set(points, { width, height, dots });
  paintPensionDots(context, dots, radius, selectedPoint, 0.88);

  return dots;
}

function drawPensionScatter(canvas, selection, zoomed, selectedPoint) {
  const { points, stats } = selection;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const context = canvas.getContext("2d");
  if (!width || !height || !context) return [];

  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);
  context.font = "13px system-ui, sans-serif";

  const left = width < 500 ? 70 : 78;
  const right = width - 18;
  const plotTop = 39;
  const bottom = height - 50;
  const maxYears = zoomed ? 20 : Math.max(20, Math.ceil(stats.longest / 10) * 10);
  const dates = points.map(({ date }) => date).sort((a, b) => a - b);
  const edgeDate = (fraction) => dates[Math.floor((dates.length - 1) * fraction)];
  const first = edgeDate(zoomed ? 0.01 : 0);
  const last = edgeDate(zoomed ? 0.99 : 1);
  const padding = Math.max(7 * millisecondsPerDay, (last - first) * 0.035);
  const earliest = first - padding;
  const latest = last + padding;
  const x = (years) => left + years / maxYears * (right - left);
  const y = (date) => bottom - (date - earliest) / (latest - earliest) * (bottom - plotTop);
  const dots = points
    .filter(({ date, years }) => date >= earliest && date <= latest && years <= maxYears)
    .map((point) => ({ point, x: x(point.years), y: y(point.date) }));

  context.fillStyle = "#374c56";
  context.fillText("Certificate issue date", left, plotTop - 11);
  context.strokeStyle = "#ceccc2";
  context.beginPath();
  context.moveTo(left, plotTop);
  context.lineTo(left, bottom);
  context.lineTo(right, bottom);
  context.stroke();

  const firstYear = new Date(earliest).getUTCFullYear();
  const lastYear = new Date(latest).getUTCFullYear();
  const span = lastYear - firstYear;
  const yearStep = span > 60 ? 20 : span > 25 ? 5 : span > 8 ? 2 : 1;
  const dateTicks = [];
  if (span < 2) {
    for (let index = 0; index <= 4; index++) {
      const date = first + (last - first) * index / 4;
      const label = monthYear.format(date);
      if (dateTicks.at(-1)?.label !== label) dateTicks.push({ date, label });
    }
  } else {
    for (let year = Math.ceil(firstYear / yearStep) * yearStep; year <= lastYear; year += yearStep) {
      const date = Date.UTC(year, 0, 1);
      if (date >= earliest && date <= latest) dateTicks.push({ date, label: String(year) });
    }
  }
  context.textAlign = "right";
  for (const { date, label } of dateTicks) {
    context.fillText(label, left - 8, y(date) + 4);
    context.beginPath();
    context.moveTo(left, y(date));
    context.lineTo(right, y(date));
    context.stroke();
  }

  if (stats.median <= maxYears) {
    const medianX = x(stats.median);
    context.strokeStyle = "#58656c";
    context.lineWidth = 1;
    context.setLineDash([4, 4]);
    context.beginPath();
    context.moveTo(medianX, plotTop);
    context.lineTo(medianX, bottom);
    context.stroke();
    context.setLineDash([]);
    context.textAlign = "left";
    context.fillText("Median", medianX + 5, plotTop + 16);
  }

  paintPensionDots(context, dots, 2, selectedPoint, 0.72);

  context.fillStyle = "#374c56";
  context.textAlign = "center";
  const tickStep = maxYears === 20 ? 5 : 10;
  for (let years = 0; years <= maxYears; years += tickStep) {
    context.fillText(years, x(years), bottom + 18);
  }
  context.fillText("Years from pension start to certificate", (left + right) / 2, height - 8, right - left + 20);

  return dots;
}

function setupPensionExplorer(canvas, groups) {
  const allPoints = groups.flatMap(({ points }) => points);
  const overall = { points: allPoints, stats: summarizeGaps(allPoints) };
  colorPensionFiles(allPoints, overall.stats);
  const periodPicker = document.querySelector("#scatter-period");
  const fullButton = document.querySelector("#scatter-full");
  const zoomButton = document.querySelector("#scatter-focus");
  const rangeControls = document.querySelector("#scatter-range");
  const placement = document.querySelector("#scatter-placement");
  const placementNote = document.querySelector("#scatter-placement-note");
  const rangeNote = document.querySelector("#scatter-range-note");
  const count = document.querySelector("#gap-fit-count");
  const mean = document.querySelector("#gap-fit-mean");
  const median = document.querySelector("#gap-fit-median");
  const periodNote = document.querySelector("#scatter-period-note");
  const plotArea = document.querySelector("#gap-scatter");
  const tooltip = document.querySelector("#scatter-tooltip");
  const record = document.querySelector("#scatter-record");
  const recordName = document.querySelector("#scatter-record-name");
  const recordStart = document.querySelector("#scatter-record-start");
  const recordApplication = document.querySelector("#scatter-record-application");
  const recordIssued = document.querySelector("#scatter-record-issued");
  const recordGap = document.querySelector("#scatter-record-gap");
  const recordFilingGap = document.querySelector("#scatter-record-filing-gap");
  const recordSource = document.querySelector("#scatter-record-source");
  const nearbyControl = document.querySelector("#scatter-nearby-control");
  const nearbyFile = document.querySelector("#scatter-nearby");
  const search = document.querySelector("#scatter-search");
  const searchNote = document.querySelector("#scatter-search-note");
  const matchControl = document.querySelector("#scatter-match-control");
  const match = document.querySelector("#scatter-match");
  const applicationDates = new Map(Array.from(
    document.querySelectorAll(".certificate-case[data-claim]"),
    (element) => [element.dataset.claim, Date.parse(element.querySelector("time.application-date").dateTime)],
  ));
  const fileByClaim = new Map(allPoints.map((point) => [point.claim, point]));
  const name = (point) => point.name || point.claim;
  const optionLabel = (point) => point.name ? `${point.name} (${point.claim})` : point.claim;
  const searchable = allPoints.map((point) => ({ point, label: optionLabel(point).toLowerCase() }))
    .sort((a, b) => a.label.localeCompare(b.label));
  let selection = overall;
  let dotPositions = [];
  let selectedPoint;
  let zoomed = false;
  let hoveredPoint;
  let searchMatches = [];
  let nearbyPoints = [];

  for (const { period } of groups) periodPicker.add(new Option(period.label, period.id));
  const [q1, q2, q3] = [overall.stats.q1, overall.stats.median, overall.stats.q3].map((value) => value.toFixed(2));
  const quartileLabels = [
    `Up to ${q1}`,
    `${q1}–${q2}`,
    `${q2}–${q3}`,
    `Over ${q3}`,
  ];
  document.querySelectorAll("#gap-distribution-key li").forEach((item, index) => {
    item.querySelector(".gap-key-dot").style.backgroundColor = quartileColors[index];
    item.querySelector(".gap-key-label").textContent = quartileLabels[index];
  });

  function hideTooltip() {
    tooltip.hidden = true;
    hoveredPoint = undefined;
  }

  function redraw() {
    const { points, stats } = selection;
    const byPeriod = placement.value === "periods";
    rangeControls.hidden = byPeriod;
    fullButton.setAttribute("aria-pressed", !zoomed);
    zoomButton.setAttribute("aria-pressed", zoomed);
    canvas.dataset.view = placement.value;
    canvas.dataset.periods = selection.period ? "one" : "all";
    dotPositions = byPeriod
      ? drawPensionPeriodDots(canvas, selection, selectedPoint)
      : drawPensionScatter(canvas, selection, zoomed, selectedPoint);
    placementNote.textContent = byPeriod
      ? "Short gaps have more room. The labeled ticks cover more years toward the top, where the longest gaps are."
      : "Across is the gap from pension start to certificate. Up is the certificate issue date. Some files share the same spot.";
    const visible = dotPositions.length.toLocaleString("en-US");
    const total = points.length.toLocaleString("en-US");
    rangeNote.textContent = dotPositions.length === points.length
      ? `Showing all ${total} files. The longest gap is ${stats.longest.toFixed(2)} years.`
      : `Zoomed in on ${visible} of ${total} files. Choose Full range to see the rest.`;
    canvas.setAttribute("aria-label", byPeriod
      ? `${visible} pension files grouped by legal period and colored by overall gap quartile. The vertical axis gives shorter gaps more space.`
      : `Scatter plot of ${visible} pension files. The horizontal axis is the years from pension start to certificate. The vertical axis is the certificate issue date. The dashed line marks the median gap.`);
  }

  function setZoom(value) {
    zoomed = value;
    hideTooltip();
    setNearby([]);
    redraw();
  }

  function updateSelection() {
    selection = groups.find(({ period }) => period.id === periodPicker.value) ?? overall;
    const { points, stats, period } = selection;
    count.textContent = points.length.toLocaleString("en-US");
    mean.textContent = `${stats.mean.toFixed(2)} years`;
    median.textContent = `${stats.median.toFixed(2)} years`;
    periodNote.hidden = !period;
    periodNote.textContent = period ? `${period.law} ${period.note}` : "";
    selectedPoint = undefined;
    record.hidden = true;
    setZoom(false);
  }

  function datesFor(point) {
    const application = applicationDates.get(point.claim);
    return {
      start: fullDate.format(point.date - point.days * millisecondsPerDay),
      application: application === undefined ? "Date unknown" : fullDate.format(application),
      issued: fullDate.format(point.date),
      filingDays: application === undefined ? undefined : (point.date - application) / millisecondsPerDay,
    };
  }

  function filingInterval(days) {
    if (days === undefined || days < 0) return "Unavailable";
    if (days >= 120) return `${days} days (about ${Math.round(days / 30.44)} months)`;
    if (days >= 14) return `${days} days (about ${Math.round(days / 7)} weeks)`;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }

  function showRecord(point) {
    selectedPoint = point;
    hideTooltip();
    const dates = datesFor(point);
    recordName.textContent = optionLabel(point);
    recordStart.textContent = dates.start;
    recordApplication.textContent = dates.application;
    recordIssued.textContent = dates.issued;
    recordGap.textContent = `${point.years.toFixed(2)} years`;
    recordFilingGap.textContent = filingInterval(dates.filingDays);
    const url = new URL(`https://catalog.archives.gov/id/${point.archiveId}`);
    if (point.page) url.searchParams.set("objectPage", point.page);
    recordSource.href = url.href;
    record.hidden = false;
    if (placement.value === "scatter" && zoomed && !dotPositions.some((dot) => dot.point === point)) setZoom(false);
    else redraw();
  }

  function setNearby(points) {
    nearbyPoints = points;
    nearbyFile.replaceChildren(...points.map((point) => new Option(optionLabel(point), point.claim)));
    nearbyControl.hidden = points.length < 2;
  }

  function pointerPosition(event) {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function hitTest(position, radius) {
    const hits = [];
    for (const dot of dotPositions) {
      const distance = Math.hypot(dot.x - position.x, dot.y - position.y);
      if (distance <= radius) hits.push({ point: dot.point, distance });
    }
    return hits.sort((a, b) => a.distance - b.distance).map(({ point }) => point);
  }

  function showSearchResult(point) {
    const chartContainsPoint = selection.points.includes(point);
    if (!chartContainsPoint) {
      periodPicker.value = "";
      updateSelection();
    }
    setNearby([]);
    showRecord(point);
    record.scrollIntoView({ block: "nearest" });
  }

  periodPicker.addEventListener("change", updateSelection);
  fullButton.addEventListener("click", () => setZoom(false));
  zoomButton.addEventListener("click", () => setZoom(true));
  placement.addEventListener("change", () => {
    hideTooltip();
    setNearby([]);
    redraw();
  });
  nearbyFile.addEventListener("change", () => {
    const point = nearbyPoints.find(({ claim }) => claim === nearbyFile.value);
    if (point) showRecord(point);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const position = pointerPosition(event);
    const [point] = hitTest(position, 7);
    if (!point) {
      hideTooltip();
      return;
    }
    if (point !== hoveredPoint) {
      hoveredPoint = point;
      const dates = datesFor(point);
      tooltip.textContent = `${name(point)} · ${point.years.toFixed(2)} years\nBenefits dated from ${dates.start}\nApplication filed ${dates.application}\nCertificate issued ${dates.issued}`;
      tooltip.hidden = false;
    }
    const leftEdge = plotArea.scrollLeft;
    const rightEdge = leftEdge + plotArea.clientWidth;
    tooltip.style.left = `${Math.max(leftEdge, Math.min(position.x + 14, rightEdge - tooltip.offsetWidth))}px`;
    tooltip.style.top = `${Math.max(0, position.y - tooltip.offsetHeight - 12)}px`;
  });
  canvas.addEventListener("pointerleave", hideTooltip);
  canvas.addEventListener("click", (event) => {
    const points = hitTest(pointerPosition(event), event.pointerType === "touch" ? 15 : 9);
    if (!points.length) return;
    setNearby(points);
    showRecord(points[0]);
    nearbyFile.value = points[0].claim;
    record.scrollIntoView({ block: "nearest" });
  });

  search.addEventListener("input", () => {
    const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    searchMatches = terms.length
      ? searchable.filter(({ label }) => terms.every((term) => label.includes(term)))
      : [];
    const visibleMatches = searchMatches.slice(0, 50);
    matchControl.hidden = !visibleMatches.length;
    match.replaceChildren(new Option("Choose a file", ""), ...visibleMatches.map(({ point }) => new Option(optionLabel(point), point.claim)));
    searchNote.textContent = "";
    if (terms.length && !searchMatches.length) searchNote.textContent = "No matching files.";
    if (searchMatches.length > 50) searchNote.textContent = "Showing the first 50 matches. Add a name or file number to narrow the results.";
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && searchMatches.length === 1) {
      showSearchResult(searchMatches[0].point);
      match.value = searchMatches[0].point.claim;
      match.focus();
    }
  });
  match.addEventListener("change", () => {
    const point = fileByClaim.get(match.value);
    if (point) showSearchResult(point);
  });

  window.addEventListener("resize", () => {
    hideTooltip();
    redraw();
  });
  updateSelection();
  const introduction = fileByClaim.get("W-20243");
  if (introduction) showRecord(introduction);
}

if (scatter && typeof gapPointsByPeriod !== "undefined" && typeof gapRecordsByPeriod !== "undefined") {
  const groups = periods.map((period, index) => {
    const points = decodeGapPoints(gapPointsByPeriod[period.label], gapRecordsByPeriod[period.label], index);
    return { period, points, stats: summarizeGaps(points) };
  });
  setupPensionExplorer(scatter, groups);
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (reduceMotion || !("IntersectionObserver" in window)) {
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

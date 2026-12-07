const periods = [
  {
    id: "before-1836", label: "Before 1836-07-04",
    law: "Before the 1836 law, widows generally relied on unpaid balances from a veteran’s pension or on special acts of Congress.",
    note: "The earlier claims include several benefit start dates and different routes to a pension.",
    source: "https://www.archives.gov/files/research/microfilm/m804.pdf",
  },
  {
    id: "1836-1838", label: "1836-07-04 to 1838-07-06",
    law: "The 1836 law let some widows claim a pension dating back to March 4, 1831.",
    note: "The most common start was already more than five years earlier when Congress passed the law.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00915_00_00-024-0065-0000/pdf/SERIALSET-00915_00_00-024-0065-0000.pdf",
  },
  {
    id: "1838-1843", label: "1838-07-07 to 1843-03-02",
    law: "The 1838 law extended eligibility to qualifying widows who married after their husbands’ service and before 1794. It dated the five-year pension back to March 4, 1836.",
    note: "The most common start was already more than two years earlier when the law passed.",
    source: "https://www.archives.gov/publications/prologue/2008/winter/follow-money.html",
  },
  {
    id: "1843-1844", label: "1843-03-03 to 1844-06-16",
    law: "The 1843 law renewed the earlier benefit for one year starting March 4, 1843.",
    note: "The most common start was the day after the renewal passed, and the median gap was under a year.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "1844-1848", label: "1844-06-17 to 1848-02-01",
    law: "In June 1844, Congress extended the earlier benefit for four more years, effective March 4, 1844.",
    note: "Many certificates still record start dates from earlier provisions, including the 1843 renewal.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "early-1848", label: "1848-02-02 to 1848-07-28",
    law: "The February 1848 law continued pensions for qualifying women during widowhood.",
    note: "Most files in this roughly six-month group recorded a March 1848 start, close to their certificate dates.",
    source: "https://www.archives.gov/files/research/microfilm/m804.pdf",
  },
  {
    id: "1848-1853", label: "1848-07-29 to 1853-02-02",
    law: "The July 1848 law moved the marriage cutoff to 1800 and set March 4, 1848 as the start date.",
    note: "This group spans more than four years of certificates. The same benefit start can appear alongside much later certificates.",
    source: "https://www.govinfo.gov/content/pkg/SERIALSET-00891_00_00-113-0401-0000/pdf/SERIALSET-00891_00_00-113-0401-0000.pdf",
  },
  {
    id: "after-1853", label: "1853-02-03 onward",
    law: "The 1853 law broadened eligibility to cover later marriages of Revolutionary Army veterans. This chart group also includes certificates issued under later laws.",
    note: "A start in 1853 was most common. Many later certificates also record a start in 1848.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-10/pdf/STATUTE-10-Pg154.pdf",
  },
];

const periodLabels = ["Before 1836", "1836–38", "1838–43", "1843–44", "1844–48", "Early 1848", "1848–53", "1853 onward"];
const periodDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const periodMonthDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function readablePeriod(label) {
  const [start, end] = label.split(" to ");
  if (label.startsWith("Before ")) return `Before ${periodDate.format(new Date(start.slice(7)))}`;
  if (!end) return `${periodDate.format(new Date(start.slice(0, 10)))} onward`;
  const startFormat = start.slice(0, 4) === end.slice(0, 4) ? periodMonthDay : periodDate;
  return `${startFormat.format(new Date(start))} – ${periodDate.format(new Date(end))}`;
}

const scatter = document.querySelector("#gap-scatter-overall");
const certificateEpoch = Date.UTC(1800, 0, 1);
const millisecondsPerDay = 86400000;
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const quartileColors = ["#25669c", "#36744e", "#793f87", "#985530"];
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
  const benefitSpan = document.querySelector("#scatter-benefit-span");
  const certificateSpan = document.querySelector("#scatter-certificate-span");
  const plotArea = document.querySelector("#gap-scatter");
  const tooltip = document.querySelector("#scatter-tooltip");
  const recordName = document.querySelector("#scatter-record-name");
  const recordStart = document.querySelector("#scatter-record-start");
  const recordApplication = document.querySelector("#scatter-record-application");
  const recordIssued = document.querySelector("#scatter-record-issued");
  const recordGap = document.querySelector("#scatter-record-gap");
  const recordFilingGap = document.querySelector("#scatter-record-filing-gap");
  const recordSource = document.querySelector("#scatter-record-source");
  const announcement = document.querySelector("#scatter-point-announcement");
  const applicationDates = new Map(Array.from(
    document.querySelectorAll(".certificate-case[data-claim]"),
    (element) => [element.dataset.claim, Date.parse(element.querySelector("time.application-date").dateTime)],
  ));
  let selection = overall;
  let dotPositions = [];
  let followedWidow;
  const followRing = document.querySelector("#scatter-follow-ring");
  const followNote = document.querySelector("#scatter-follow-note");

  function updateFollowedDot() {
    const dot = followedWidow && dotPositions.find(({ point }) => point.claim === followedWidow.claim);
    followRing.hidden = !dot;
    followNote.hidden = !followedWidow;
    followNote.textContent = dot
      ? `${followedWidow.name} · ${dot.point.years.toFixed(2)} years from benefit start to certificate`
      : followedWidow
        ? `${followedWidow.name}’s dot is outside this view. Choose All periods or Full range to see it.`
        : "";
    if (dot && followedWidow.claim === "W-8855") {
      const { point } = dot;
      const startYear = new Date(point.date - point.days * millisecondsPerDay).getUTCFullYear();
      const certificateYear = new Date(point.date).getUTCFullYear();
      followNote.textContent = `${followedWidow.name} · ${startYear} benefit start to ${certificateYear} award correction · ${point.years.toFixed(2)} years`;
    }
    if (dot) {
      followRing.style.left = `${dot.x}px`;
      followRing.style.top = `${dot.y}px`;
      followRing.style.setProperty("--widow-follow-color", followedWidow.color);
    }
  }

  document.addEventListener("widow-follow-change", (event) => {
    followedWidow = event.detail;
    updateFollowedDot();
  });
  let zoomed = false;
  let activeDot;
  let keyboardIndex = 0;
  let dismissTimer;

  for (const { period } of groups) periodPicker.add(new Option(readablePeriod(period.label), period.id));
  document.querySelectorAll("#gap-distribution-key .gap-key-dot").forEach((dot, index) => {
    dot.style.backgroundColor = quartileColors[index];
  });

  function cancelDismissal() {
    clearTimeout(dismissTimer);
    dismissTimer = undefined;
  }

  function hideTooltip() {
    cancelDismissal();
    tooltip.hidden = true;
    activeDot = undefined;
    announcement.textContent = "";
  }

  function deferDismissal() {
    if (!activeDot || dismissTimer !== undefined || tooltip.contains(document.activeElement)) return;
    dismissTimer = setTimeout(hideTooltip, 240);
  }

  function redraw() {
    const { points } = selection;
    const byPeriod = placement.value === "periods";
    rangeControls.hidden = byPeriod;
    fullButton.setAttribute("aria-pressed", !zoomed);
    zoomButton.setAttribute("aria-pressed", zoomed);
    canvas.dataset.view = placement.value;
    canvas.dataset.periods = selection.period ? "one" : "all";
    dotPositions = byPeriod
      ? drawPensionPeriodDots(canvas, selection)
      : drawPensionScatter(canvas, selection, zoomed);
    updateFollowedDot();
    placementNote.textContent = byPeriod
      ? ""
      : "Across is the gap from pension start to certificate. Up is the certificate issue date. Some files share the same spot.";
    const visible = dotPositions.length.toLocaleString("en-US");
    const total = points.length.toLocaleString("en-US");
    rangeNote.textContent = !byPeriod && zoomed && dotPositions.length < points.length
      ? `Zoomed in on ${visible} of ${total} files. Choose Full range to see the rest.`
      : "";
    canvas.setAttribute("aria-label", byPeriod
      ? `${visible} pension files grouped by legal period and colored by overall gap quartile.`
      : `Scatter plot of ${visible} pension files. The horizontal axis is the years from pension start to certificate. The vertical axis is the certificate issue date. The dashed line marks the median gap.`);
  }

  function setZoom(value) {
    zoomed = value;
    hideTooltip();
    keyboardIndex = 0;
    redraw();
  }

  function updateSelection() {
    selection = groups.find(({ period }) => period.id === periodPicker.value) ?? overall;
    const { points, stats, period } = selection;
    count.textContent = points.length.toLocaleString("en-US");
    mean.textContent = `${stats.mean.toFixed(2)} years`;
    median.textContent = `${stats.median.toFixed(2)} years`;
    const dates = points.map(({ date }) => date);
    const starts = points.map(({ date, days }) => date - days * millisecondsPerDay);
    benefitSpan.textContent = `${fullDate.format(Math.min(...starts))} – ${fullDate.format(Math.max(...starts))}`;
    certificateSpan.textContent = `${fullDate.format(Math.min(...dates))} – ${fullDate.format(Math.max(...dates))}`;
    periodNote.hidden = !period;
    periodNote.textContent = period ? `${period.law} ${period.note}` : "";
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

  function positionTooltip() {
    const { x, y } = activeDot;
    const leftEdge = plotArea.scrollLeft;
    const rightEdge = leftEdge + plotArea.clientWidth;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const side = x + width + 8 <= rightEdge ? x + 8 : x - width - 8;
    tooltip.style.left = `${Math.max(leftEdge, Math.min(side, rightEdge - width))}px`;
    tooltip.style.top = `${Math.max(0, Math.min(y - height / 2, canvas.clientHeight - height))}px`;
  }

  function showTooltip(dot, announce = false) {
    cancelDismissal();
    if (activeDot !== dot) {
      activeDot = dot;
      const { point } = dot;
      const dates = datesFor(point);
      recordName.textContent = point.name ? `${point.name} (${point.claim})` : point.claim;
      recordStart.textContent = dates.start;
      recordApplication.textContent = dates.application;
      recordIssued.textContent = dates.issued;
      recordGap.textContent = `${point.years.toFixed(2)} years`;
      recordFilingGap.textContent = filingInterval(dates.filingDays);
      const url = new URL(`https://catalog.archives.gov/id/${point.archiveId}`);
      if (point.page) url.searchParams.set("objectPage", point.page);
      recordSource.href = url.href;
      tooltip.hidden = false;
    }
    positionTooltip();
    if (announce) {
      announcement.textContent = `${recordName.textContent}. ${recordGap.textContent} from benefit start to certificate. Benefits dated from ${recordStart.textContent}. Application filed: ${recordApplication.textContent}. Certificate issued ${recordIssued.textContent}. Application to certificate: ${recordFilingGap.textContent}.`;
    }
  }

  function nearestDot(event, radius) {
    const bounds = canvas.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    let nearest;
    let closest = radius * radius;
    for (const dot of dotPositions) {
      const distance = (dot.x - x) ** 2 + (dot.y - y) ** 2;
      if (distance > closest || (nearest && distance === closest)) continue;
      closest = distance;
      nearest = dot;
    }
    return nearest;
  }

  function showKeyboardDot() {
    const dot = dotPositions[keyboardIndex];
    if (!dot) return;
    const { clientWidth, scrollLeft } = plotArea;
    if (dot.x < scrollLeft || dot.x >= scrollLeft + clientWidth) {
      plotArea.scrollLeft = dot.x - clientWidth / 2;
    }
    showTooltip(dot, true);
  }

  periodPicker.addEventListener("change", updateSelection);
  fullButton.addEventListener("click", () => setZoom(false));
  zoomButton.addEventListener("click", () => setZoom(true));
  placement.addEventListener("change", () => setZoom(zoomed));

  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || tooltip.contains(document.activeElement)) return;
    const dot = nearestDot(event, 7);
    if (dot) showTooltip(dot);
    else deferDismissal();
  });
  canvas.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") deferDismissal();
  });
  tooltip.addEventListener("pointerenter", cancelDismissal);
  tooltip.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "touch") deferDismissal();
  });
  canvas.addEventListener("click", (event) => {
    if (event.pointerType !== "touch" && !event.sourceCapabilities?.firesTouchEvents) return;
    const dot = nearestDot(event, 15);
    if (!dot || dot === activeDot) hideTooltip();
    else showTooltip(dot);
  });
  document.addEventListener("pointerdown", (event) => {
    if (activeDot && !plotArea.contains(event.target)) hideTooltip();
  });
  plotArea.addEventListener("scroll", () => {
    if (activeDot) positionTooltip();
  });
  canvas.addEventListener("focus", () => {
    if (canvas.matches(":focus-visible")) showKeyboardDot();
  });
  canvas.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || !dotPositions.length) return;
    event.preventDefault();
    if (event.key === "Home") keyboardIndex = 0;
    else if (event.key === "End") keyboardIndex = dotPositions.length - 1;
    else if (activeDot) {
      const index = dotPositions.indexOf(activeDot) + (event.key === "ArrowRight" ? 1 : -1);
      keyboardIndex = Math.max(0, Math.min(index, dotPositions.length - 1));
    }
    showKeyboardDot();
  });
  plotArea.addEventListener("focusout", (event) => {
    if (!plotArea.contains(event.relatedTarget)) hideTooltip();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !activeDot) return;
    if (tooltip.contains(document.activeElement)) canvas.focus();
    hideTooltip();
    event.preventDefault();
  });
  window.addEventListener("resize", () => {
    hideTooltip();
    redraw();
  });
  updateSelection();
}

if (typeof screenedGapDataByPeriod !== "undefined") {
  const groups = periods.map((period, index) => {
    const data = screenedGapDataByPeriod[period.label];
    const points = decodeGapPoints(data.points, data.records, index);
    return { period, points, stats: summarizeGaps(points) };
  });
  if (scatter) setupPensionExplorer(scatter, groups);
}

function setupEligibilityTimeline(years) {
  const tabs = [...years.querySelectorAll("a")];
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  years.setAttribute("role", "tablist");
  years.setAttribute("aria-label", "Eligibility by year");

  function selectYear(selectedIndex) {
    tabs.forEach((tab, index) => {
      const selected = index === selectedIndex;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
      panels[index].hidden = !selected;
    });
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.id = `year-${panel.id}`;
    tab.parentElement.setAttribute("role", "presentation");
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectYear(index);
    });
    tab.addEventListener("keydown", (event) => {
      let nextIndex;
      switch (event.key) {
        case "ArrowLeft": nextIndex = (index + tabs.length - 1) % tabs.length; break;
        case "ArrowRight": nextIndex = (index + 1) % tabs.length; break;
        case "Home": nextIndex = 0; break;
        case "End": nextIndex = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectYear(nextIndex);
      tabs[nextIndex].focus();
    });
  });

  const openingYear = tabs.findIndex((tab) => tab.hash === window.location.hash);
  selectYear(openingYear === -1 ? tabs.findIndex((tab) => tab.hash === "#law-1836") : openingYear);
}

const eligibilityYears = document.querySelector("#eligibility-years");
if (eligibilityYears) setupEligibilityTimeline(eligibilityYears);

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

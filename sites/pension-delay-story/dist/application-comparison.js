import { periodLabels } from "./pension-chart-data.js";

export function mountApplicationComparison() {
  const canvas = document.querySelector("#application-certificate-dots");
  const status = document.querySelector(".application-comparison-status");
  const followRing = document.querySelector("#filing-follow-ring");
  const followNote = document.querySelector("#filing-follow-note");
  let followedWidow;
  let positions = new Map();

  function updateFollowedDot() {
    const dot = followedWidow && positions.get(followedWidow.claim);
    followRing.hidden = !dot;
    followNote.hidden = !dot;
    if (!dot) {
      followNote.textContent = "";
      return;
    }
    followRing.style.left = `${dot.x}px`;
    followRing.style.top = `${dot.y}px`;
    followRing.style.setProperty("--widow-follow-color", followedWidow.color);
    if (followedWidow.claim === "W-8855") {
      followNote.textContent = `${followedWidow.name} · ${dot.filing.date.slice(0, 4)} application to ${dot.certificate.date.slice(0, 4)} first certificate · ${dot.days.toLocaleString("en-US")} days`;
      return;
    }
    const filing = formatDate(dot.filing.date);
    const certificate = formatDate(dot.certificate.date);
    followNote.textContent = `${followedWidow.name} · ${dot.days.toLocaleString("en-US")} days from application (${filing}) to certificate (${certificate})`;
  }

  const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
  function formatDate(value) {
    return dateFormat.format(new Date(value));
  }

  document.addEventListener("widow-follow-change", (event) => {
    followedWidow = event.detail;
    updateFollowedDot();
  });
  const yearDays = 365.2425;
  const monthDays = yearDays / 12;
  const ticks = [
    [0, "0"], [monthDays, "1 mo"], [6 * monthDays, "6 mo"], [yearDays, "1 yr"],
    [2 * yearDays, "2 yr"], [5 * yearDays, "5 yr"], [10 * yearDays, "10 yr"],
    [20 * yearDays, "20 yr"], [30 * yearDays, "30 yr"],
  ];

  function medianOfSortedDays(days) {
    if (!days.length) return null;
    return (days[Math.floor((days.length - 1) / 2)] + days[Math.floor(days.length / 2)]) / 2;
  }

  function drawIntervals(pointsByPeriod, periodMedians, periodMeans, medianDays, meanDays, maximumDays) {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const resolution = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * resolution);
    canvas.height = Math.round(height * resolution);
    const context = canvas.getContext("2d");
    if (!context) return;
    context.scale(resolution, resolution);

    const styles = getComputedStyle(canvas);
    const ink = styles.getPropertyValue("--muted-ink");
    const marker = styles.getPropertyValue("--ink");
    const accent = styles.getPropertyValue("--red-dark");
    const typeface = styles.getPropertyValue("--serif");
    const plotTop = 43;
    const plotLeft = width < 520 ? 78 : 108;
    const plotRight = width - 19;
    const axisY = height - 23;
    const rowHeight = (axisY - plotTop) / pointsByPeriod.length;
    const x = (days) => plotLeft + (plotRight - plotLeft) * Math.log1p(days / monthDays) / Math.log1p(maximumDays / monthDays);
    const visibleTicks = width < 600 ? ticks.filter((_, index) => [0, 2, 4, 6, 8].includes(index)) : ticks;
    context.strokeStyle = styles.getPropertyValue("--line");
    context.fillStyle = ink;
    context.font = `12px ${typeface}`;
    context.textAlign = "center";
    context.textBaseline = "top";
    for (const [days, label] of visibleTicks) {
      const tickX = x(days);
      context.beginPath();
      context.moveTo(tickX, plotTop);
      context.lineTo(tickX, axisY);
      context.stroke();
      context.fillText(label, tickX, axisY + 5);
    }
    for (let row = 0; row <= pointsByPeriod.length; row++) {
      const top = plotTop + rowHeight * row;
      context.beginPath();
      context.moveTo(plotLeft, top);
      context.lineTo(plotRight, top);
      context.stroke();
    }

    context.font = `bold 13px ${typeface}`;
    const overallMarkers = [
      { days: medianDays, label: `${medianDays}-Day Overall Median`, color: accent, dash: [4, 3], labelY: 1 },
      { days: meanDays, label: `${Math.round(meanDays)}-Day Overall Mean`, color: marker, dash: [1, 3], labelY: 19 },
    ];
    for (const { days, label, color, dash, labelY } of overallMarkers) {
      const lineX = x(days);
      context.strokeStyle = color;
      context.setLineDash(dash);
      context.beginPath();
      context.moveTo(lineX, plotTop - 7);
      context.lineTo(lineX, axisY);
      context.stroke();
      context.fillStyle = color;
      const labelHalfWidth = context.measureText(label).width / 2;
      const labelX = Math.max(labelHalfWidth + 2, Math.min(lineX, width - labelHalfWidth - 2));
      context.fillText(label, labelX, labelY);
    }
    context.setLineDash([]);

    const dots = new Map();
    context.textAlign = "left";
    pointsByPeriod.forEach((points, index) => {
      const top = plotTop + rowHeight * index;
      const center = top + rowHeight / 2;
      const periodMedian = periodMedians[index];
      const periodMean = periodMeans[index];
      context.fillStyle = ink;
      context.font = `bold 13px ${typeface}`;
      context.fillText(periodLabels[index], 0, center - 21);
      context.font = `11px ${typeface}`;
      context.fillText(`${points.length} files`, 0, center - 8);
      context.font = `bold 11px ${typeface}`;
      context.fillText(periodMedian === null ? "No Median" : `Median ${periodMedian} d`, 0, center + 4);
      context.fillText(periodMean === null ? "No Mean" : `Mean ${Math.round(periodMean)} d`, 0, center + 15);

      if (periodMedian !== null) {
        const markX = x(periodMedian);
        context.strokeStyle = marker;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(markX, top + rowHeight - 11);
        context.lineTo(markX, top + rowHeight - 2);
        context.stroke();
        context.lineWidth = 1;
      }

      context.fillStyle = accent;
      context.globalAlpha = 0.72;
      for (const point of points) {
        const { days, claim_id: claim } = point;
        const claimNumber = Number(claim.replace(/\D/g, ""));
        const offset = (Math.imul(claimNumber, 0x9e3779b1) >>> 0) / 0x100000000;
        const dot = { ...point, x: x(days), y: top + 4 + offset * (rowHeight - 18) };
        dots.set(claim, dot);
        context.beginPath();
        context.arc(dot.x, dot.y, 2.15, 0, 2 * Math.PI);
        context.fill();
      }
      context.globalAlpha = 1;
    });
    return dots;
  }

  async function renderChart() {
    status.textContent = "Loading application intervals…";
    const response = await fetch("./assets/widow-filing-to-certificate.json?v=2");
    if (!response.ok) throw new Error("The application dates could not be loaded.");
    const records = await response.json();
    const pointsByPeriod = periodLabels.map(() => []);
    for (const point of records) pointsByPeriod[point.period].push(point);
    const orderedDays = records.map(({ days }) => days).sort((a, b) => a - b);
    const medianDays = medianOfSortedDays(orderedDays);
    const meanDays = orderedDays.reduce((total, days) => total + days, 0) / orderedDays.length;
    const periodMedians = pointsByPeriod.map((points) => medianOfSortedDays(points.map(({ days }) => days).sort((a, b) => a - b)));
    const periodMeans = pointsByPeriod.map((points) => points.length
      ? points.reduce((total, { days }) => total + days, 0) / points.length
      : null);
    const maximumDays = Math.max(30 * yearDays, orderedDays.at(-1));
    const draw = () => {
      positions = drawIntervals(pointsByPeriod, periodMedians, periodMeans, medianDays, meanDays, maximumDays) ?? new Map();
      updateFollowedDot();
    };
    const periodSummaries = pointsByPeriod.map((points, index) => {
      const median = periodMedians[index] === null ? "no median" : `median ${periodMedians[index]} days`;
      const mean = periodMeans[index] === null ? "no mean" : `mean approximately ${Math.round(periodMeans[index])} days`;
      return `${periodLabels[index]}, ${points.length} files, ${median}, ${mean}`;
    });
    canvas.setAttribute("aria-label", `Application-to-certificate intervals for ${records.length} matched claims. Overall median: ${medianDays} days. Overall mean: approximately ${Math.round(meanDays)} days. ${periodSummaries.join("; ")}.`);
    draw();
    new ResizeObserver(draw).observe(canvas);
    status.textContent = "";
  }

  renderChart().catch(() => {
    status.textContent = "The application intervals could not be loaded.";
  });
}

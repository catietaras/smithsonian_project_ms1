(() => {
  const options = new URLSearchParams(location.search);
  const view = options.get("view");
  if (view !== "plot-opening" && (view !== null || options.has("preview"))) return;

  const story = document.querySelector(".seven-story");
  const opening = story?.querySelector(".story-masthead .story-opening-heading");
  const timelineStart = story?.querySelector("#story-start");
  const timelineHeading = story?.querySelector(".seven-timeline-heading:not([hidden])");
  if (!opening || !timelineStart || !timelineHeading) return;

  const yearDays = 365.2425;
  const monthDays = yearDays / 12;
  const filingColor = "#6b6465";
  const benefitColors = ["#657e9a", "#707e5f", "#a36f80", "#a2784d"];
  const openingColorsByQuartile = new Map(quartileColors.map((color, index) => [color, benefitColors[index]]));
  const palette = getComputedStyle(story);
  const dotGapColor = palette.getPropertyValue("--story-surface").trim();
  const axisColor = palette.getPropertyValue("--story-navy").trim();
  const gridColor = palette.getPropertyValue("--story-grid").trim();
  const benefitTicks = [0, 1, 5, 10, 20, 40, 70].map((years) => [years, String(years)]);
  const benefitAxisLabel = "Years between benefit start and certificate";
  const filingAxisLabel = "Application to certificate";
  const filingTicks = [
    [0, "0"], [monthDays, "1 mo"], [monthDays * 6, "6 mo"],
    [monthDays * 12, "1 yr"], [monthDays * 24, "2 yr"],
    [monthDays * 60, "5 yr"], [monthDays * 120, "10 yr"], [monthDays * 360, "30 yr"],
  ];
  const compactPeriods = ["<1836", "36–38", "38–43", "43–44", "44–48", "Early 48", "48–53", "1853+"];
  const periodSummaries = {
    "before-1836": "Most widows had few ways to get pension money.",
    "1836-1838": "Widows could apply if they married before their husbands’ last period of qualifying service ended.",
    "1838-1843": "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
    "1843-1844": "Congress renewed benefits for eligible widows for one year, starting March 4, 1843.",
    "1844-1848": "Congress extended those renewed pensions for four more years.",
    "early-1848": "Widows who married before 1794 could receive a pension if they could prove their husbands had served at least six months in the Revolutionary War. The pension continued as long as they stayed widowed.",
    "1848-1853": "More widows could qualify if they had married on or before January 1, 1800.",
    "after-1853": "Widows of Revolutionary Army veterans could qualify no matter when they married.",
  };
  const number = new Intl.NumberFormat("en-US");
  const ordinal = new Intl.PluralRules("en-US", { type: "ordinal" });
  const ordinalSuffixes = { one: "st", two: "nd", few: "rd", other: "th" };
  // The index sometimes transcribes an office heading along with the widow's name.
  const locationPrefix = /^(?:New[ -](?:Hampshire|Jersey|York)|North Hampshire|(?:North|South) Carolina|Rhode Island|West Virginia|Alabama|Connecticut|Delaware|Georgia|Illinois|Indiana|Kentucky|Maine|Maryland|Massachusetts|Michigan|Missouri|New Albany|Ohio|Pennsylvania|Tennessee|Vermont|Virginia|Wisconsin|Concord|Montpelier|Burlington|Portsmouth|Philadelphia|Phila\.?|Pittsburg[h]?|Cincinnati|Cinc\.?|Cleveland|Clev\.?|Fayetteville|Indianapolis|Nashville|Albany|Chicago|Mobile|Savannah?|Trenton|Tuscaloosa|Wheeling|Wilmington|City)(?:[.,]*\s+|[.,]*$)/i;
  const benefitHeadingPrefix = /^(?:Rhode[ .-]+Island|R\.?[ ]+Island|York[ .-]+City|N\.?[ .-]+York|N\.?Y\.?|N\.?H(?:amp)?\.?|Mass\.?|Penn(?:a)?\.?|Phil(?:ad)?\.?|Richmond|Bellows Falls|Island|Agency|Report(?:ed)?|Repd?\.?|Record|Pensions?|Mrs\.?|Miss\.?)(?:[.,]*\s+|[.,]*$)/iu;
  const officeWord = /\b(?:agency|agent|arrears|certificate|city|claim|clerk|county|department|district|file|former|heirs?|island|office|pensions?|rep|reported|state|wid|widow|wife|died|mrs|comm|conc)\b/iu;
  const officeSuffix = /(?:^|\s)(?:Albany|Co|Con(?:n)?|Mass|N\.?[ ]?[HYJ]|Pa|Phil(?:ad)?|Va)\.?$/iu;
  const unclearEnding = /\s(?:Ke|Mad|Maf|Mah|Map|Maz|Pen|Res)$/iu;
  const nameWord = /^\p{L}[\p{L}\p{M}]*(?:['’-]\p{L}[\p{L}\p{M}]*)*$/u;
  // A conservative screen for OCR candidates. Unclear readings use the original W identifier.
  const widowGivenNames = new Set(`
    Abby Abiah Abigail Achsah Adah Agnes Alice Amanda Amelia Amy Angelica Ann Anna Annah Anne Annis Asenath Avis Azubah
    Barbara Bathsheba Bethia Bethiah Betsey Betsy Betty Bridget Caroline Carrie Catharine Catherine Cathy Cecilia Celia
    Charity Charlotte Chloe Christiana Christina Clarissa Comfort Cynthia Deborah Delia Desire Diana Dinah Dolly Dorcas
    Dorothy Drusilla Edith Eleanor Eliza Elizabeth Elizabetta Ellen Emilia Emily Emma Ester Esther Eunice Eve Experience
    Fanny Frances Franky Freelove Grace Hannah Harriet Hebe Helena Henrietta Hepsibah Hester Huldah Hulda Irene Isabel
    Isabella Jane Janet Jemima Jerusha Joanna Johanna Judith Julia Juliana Katharine Keziah Levina Linda Lois Louisa
    Lovina Lucinda Lucretia Lucy Lydia Mabel Magdalen Magdalena Magdalene Malinda Marcy Margaret Margaretta Maria Marian
    Marion Martha Mary Matilda Mehitable Mercy Meriam Milly Mindwell Miriam Molly Nabby Nancy Naomi Nelly Olive Olivia
    Pamela Pamelia Patience Patsey Patsy Patty Peggy Penelope Phebe Phoebe Polly Priscilla Prudence Rachael Rachel Rebecca
    Relief Rhoda Rosanna Roxana Ruth Ruthsheba Sabra Sally Salome Sara Sarah Savina Sheba Sibbel Sibel Silence Simona Sophia
    Susa Susan Susanah Susanna Susannah Susy Sybil Sydia Sylvia Tabitha Tamar Thankful Thebe Tryphena Wannah Welthy
    Winifred Zeruah Zilpha Zipporah
  `.toLowerCase().trim().split(/\s+/));
  const key = (claim, archive) => `${claim}|${archive}`;
  const clamp = (value) => Math.min(Math.max(value, 0), 1);
  const mix = (a, b, step) => a + (b - a) * step;
  const ease = (value) => value * value * (3 - 2 * value);
  const progressBetween = (value, start, end) => ease(clamp((value - start) / (end - start)));
  const benefitHoldStart = 0.24;
  const morphStart = 0.33;
  const filingHoldStart = 0.51;
  const filingHoldEnd = 0.80;
  const filingDotScale = 1.12;
  const filingCopyEnd = 0.855;
  const handoffExtension = 0.035;
  const isolateEnd = 0.90 + handoffExtension;
  const holdScale = (morphStart - benefitHoldStart) / (filingHoldEnd - filingHoldStart);
  const scrollScale = 1 + handoffExtension - (filingHoldEnd - filingHoldStart) * (1 - holdScale);

  // Shorten the settled filing chart while keeping the scroll distance of each transition.
  function scrollFraction(step) {
    const held = Math.min(Math.max(step - filingHoldStart, 0), filingHoldEnd - filingHoldStart);
    return (step - held * (1 - holdScale)) / scrollScale;
  }

  function storyStep(progress) {
    const distance = progress * scrollScale;
    const held = Math.min(Math.max(distance - filingHoldStart, 0), morphStart - benefitHoldStart);
    return distance + held * (1 / holdScale - 1);
  }

  function readBenefitPoints() {
    const points = periods.flatMap((period, index) => {
      const group = screenedGapDataByPeriod[period.label];
      return decodeGapPoints(group.points, group.records, index);
    });
    colorPensionFiles(points, summarizeGaps(points));
    for (const point of points) point.color = openingColorsByQuartile.get(point.color);
    return points;
  }

  function displayWidowName(name = "") {
    let cleaned = name;
    while (locationPrefix.test(cleaned)) cleaned = cleaned.replace(locationPrefix, "");
    return cleaned;
  }

  function benefitWidowName(name) {
    let candidate = name?.trim() || "";
    let previous;
    do {
      previous = candidate;
      candidate = displayWidowName(candidate.replace(benefitHeadingPrefix, ""));
    } while (candidate !== previous);

    candidate = candidate.replace(/^[.,–— -]+|[.,–— -]+$/g, "");
    if (officeWord.test(candidate) || officeSuffix.test(candidate) || unclearEnding.test(candidate)) return "";
    const parts = candidate.split(/\s+/);
    const first = parts[0].toLowerCase();
    if (parts.length < 2 || parts.length > 4 || !widowGivenNames.has(first)) return "";
    if (!nameWord.test(parts.at(-1)) || parts.at(-1).length < 2) return "";
    if (parts.some((part) => !nameWord.test(part) && !/^\p{L}\.$/u.test(part))) return "";
    if (new Set(parts.map((part) => part.toLowerCase())).size !== parts.length) return "";
    if (parts.length === 4 && widowGivenNames.has(parts[2].toLowerCase())) return "";
    return parts.join(" ");
  }

  function formatPercentile(rank) {
    return `${number.format(rank)}${ordinalSuffixes[ordinal.select(rank)]} percentile`;
  }

  const durationUnits = Object.fromEntries(["year", "month", "day"].map((unit) => [
    unit, new Intl.NumberFormat("en-US", { style: "unit", unit, unitDisplay: "long" }),
  ]));

  function formatDuration(start, end, days) {
    const endYear = end.getUTCFullYear();
    const endMonth = end.getUTCMonth();
    const lastDay = new Date(Date.UTC(endYear, endMonth + 1, 0)).getUTCDate();
    let months = (endYear - start.getUTCFullYear()) * 12 + endMonth - start.getUTCMonth();
    if (end.getUTCDate() < Math.min(start.getUTCDate(), lastDay)) months -= 1;
    if (months === 0) return durationUnits.day.format(days).replaceAll(" ", "\u00a0");

    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    const parts = [];
    if (years) parts.push(durationUnits.year.format(years).replaceAll(" ", "\u00a0"));
    if (remainingMonths) parts.push(durationUnits.month.format(remainingMonths).replaceAll(" ", "\u00a0"));
    return parts.join(", ");
  }

  function shorterGapShares(sortedDays) {
    const shares = new Map();
    sortedDays.forEach((days, index) => {
      if (!shares.has(days)) shares.set(days, index / sortedDays.length);
    });
    return shares;
  }

  async function prepare() {
    const response = await fetch("./assets/widow-filing-to-certificate.json?v=2");
    if (!response.ok) throw new Error("Filing records unavailable.");
    const records = await response.json();
    const benefitPoints = readBenefitPoints();
    const filingByFile = new Map(records.map((record) => [key(record.claim_id, record.archive_id), record]));
    const benefitKeys = new Set(benefitPoints.map((point) => key(point.claim, point.archiveId)));
    if (records.some((record) => !benefitKeys.has(key(record.claim_id, record.archive_id)))) {
      throw new Error("A filing record does not have a corresponding benefit record.");
    }
    return { benefitPoints, filingByFile, records };
  }

  function mount({ benefitPoints, filingByFile, records }) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    const handoff = document.createElement("canvas");
    const handoffContext = handoff.getContext("2d");
    if (!context || !handoffContext) return;
    canvas.setAttribute("role", "img");
    canvas.tabIndex = 0;
    handoff.className = "plot-handoff-canvas";
    handoff.setAttribute("aria-hidden", "true");

    const scene = document.createElement("section");
    scene.className = "plot-opening";
    scene.style.setProperty("--plot-scroll-scale", String(scrollScale));
    const stage = document.createElement("div");
    stage.className = "plot-opening-stage";
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "./plot-opening.css?v=54";

    const women = [...story.querySelectorAll(".seven-profile")].map((profile) => {
      const thread = profile.dataset.widowThread;
      const claim = story.querySelector(`.widow-thread-key [data-widow-thread="${thread}"]`).dataset.followClaim;
      return {
        claim,
        thread,
        profile,
        name: profile.querySelector("h2").textContent,
        color: getComputedStyle(profile).getPropertyValue("--widow-color").trim(),
        marker: profile.closest(".seven-event").querySelector(".seven-dot"),
      };
    });
    const womenByClaim = new Map(women.map((person) => [person.claim, person]));
    if (!women.every(({ claim }) => records.some((item) => item.claim_id === claim))) return;

    const roster = document.createElement("ul");
    roster.className = "plot-roster";
    roster.setAttribute("aria-label", "The seven widows");
    roster.setAttribute("role", "list");
    for (const woman of women) {
      const { profile } = woman;
      const entry = document.createElement("li");
      entry.dataset.widowThread = woman.thread;
      const placeholder = document.createElement("span");
      placeholder.className = "plot-roster-dot";
      placeholder.setAttribute("aria-hidden", "true");
      woman.rosterDot = placeholder;
      entry.append(placeholder, ...profile.children);
      profile.remove();
      roster.append(entry);
    }

    const total = number.format(benefitPoints.length);
    const sortedBenefitDays = benefitPoints.map(({ days }) => days).sort((a, b) => a - b);
    const benefitMedian = (sortedBenefitDays[Math.floor((sortedBenefitDays.length - 1) / 2)] + sortedBenefitDays[Math.floor(sortedBenefitDays.length / 2)]) / 2;
    const benefitMedianYears = (benefitMedian / yearDays).toFixed(1);
    const benefitMaxYears = (sortedBenefitDays.at(-1) / yearDays).toFixed(1);
    const benefitGapShares = shorterGapShares(sortedBenefitDays);
    const matched = number.format(records.length);
    const days = records.map((record) => record.days).sort((a, b) => a - b);
    const filingGapShares = shorterGapShares(days);
    const median = (days[Math.floor((days.length - 1) / 2)] + days[Math.floor(days.length / 2)]) / 2;
    const filingMedianMonths = (median / monthDays).toFixed(1);
    const filingMaxYears = (days.at(-1) / yearDays).toFixed(1);
    timelineHeading.classList.add("plot-transition-heading");
    const introductionHeading = document.createElement("h2");
    introductionHeading.className = "plot-introduction-heading";
    introductionHeading.textContent = "Meet the seven widows";
    const introduction = document.createElement("div");
    introduction.className = "plot-introduction";
    introduction.append(introductionHeading, roster);
    const benefitCopy = document.createElement("div");
    benefitCopy.className = "plot-chart-copy";
    benefitCopy.setAttribute("aria-hidden", "true");
    const benefitHeading = document.createElement("h2");
    benefitHeading.className = "plot-chart-heading";
    benefitHeading.textContent = "Widows’ pensions dated back years before their certificates were issued.";
    const benefitDeck = document.createElement("p");
    benefitDeck.className = "plot-chart-deck";
    benefitDeck.textContent = `Across ${total} widows’ pension files, the median gap from the benefit start date to the certificate date was ${benefitMedianYears} years, ranging from ${number.format(sortedBenefitDays[0])} days to ${benefitMaxYears} years.`;
    benefitCopy.append(benefitHeading, benefitDeck);
    const filingCopy = document.createElement("div");
    filingCopy.className = "plot-chart-copy";
    filingCopy.setAttribute("aria-hidden", "true");
    const filingHeading = document.createElement("h2");
    filingHeading.className = "plot-chart-heading";
    filingHeading.textContent = "Widows had to wait for the law to change before they could apply.";
    const filingDeck = document.createElement("p");
    filingDeck.className = "plot-chart-deck";
    filingDeck.textContent = `Across ${matched} widows’ pension files, the median gap from the application date to the certificate date was ${filingMedianMonths} months, ranging from ${number.format(days[0])} days to ${filingMaxYears} years.`;
    filingCopy.append(filingHeading, filingDeck);
    const benefitFooter = document.createElement("div");
    benefitFooter.className = "plot-chart-footer";
    benefitFooter.setAttribute("aria-hidden", "true");
    benefitFooter.innerHTML = `
      <p class="plot-chart-period-label" id="plot-benefit-period-label">Certificate dates by legal period</p>
      <div class="plot-benefit-footer-details">
        <div class="plot-benefit-legend">
          <span><i class="plot-benefit-legend-ring" aria-hidden="true"></i> Seven widows</span>
          <span>Shorter gaps <span class="plot-benefit-legend-colors" aria-hidden="true"></span> Longer gaps</span>
        </div>
      </div>`;
    let activePeriod;
    function hidePeriodSummary() {
      if (!activePeriod) return;
      activePeriod.summary.hidden = true;
      activePeriod.button.setAttribute("aria-expanded", "false");
      activePeriod = undefined;
    }
    function createPeriodRow(plot) {
      const row = document.createElement("div");
      row.className = "plot-periods";
      row.setAttribute("role", "group");
      periods.forEach((period, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", periodLabels[index]);
        button.setAttribute("aria-expanded", "false");
        button.textContent = periodLabels[index];
        const summary = document.createElement("p");
        summary.className = "plot-period-summary";
        summary.id = `plot-${plot}-period-summary-${period.id}`;
        summary.textContent = periodSummaries[period.id] ?? period.law;
        summary.hidden = true;
        button.setAttribute("aria-controls", summary.id);
        button.setAttribute("aria-describedby", summary.id);
        function showPeriodSummary() {
          if (activePeriod?.button === button) return;
          hidePeriodSummary();
          summary.hidden = false;
          const center = button.offsetLeft + button.offsetWidth / 2;
          const left = Math.max(0, Math.min(center - summary.offsetWidth / 2, row.clientWidth - summary.offsetWidth));
          summary.style.left = `${left}px`;
          button.setAttribute("aria-expanded", "true");
          activePeriod = { button, summary, row };
        }
        button.addEventListener("pointerenter", (event) => {
          if (event.pointerType !== "touch") showPeriodSummary();
        });
        button.addEventListener("focus", showPeriodSummary);
        button.addEventListener("click", showPeriodSummary);
        row.append(button, summary);
      });
      row.addEventListener("pointerleave", (event) => {
        if (activePeriod?.row === row && event.pointerType !== "touch" && document.activeElement !== activePeriod.button) hidePeriodSummary();
      });
      row.addEventListener("focusout", (event) => {
        if (activePeriod?.row === row && !row.contains(event.relatedTarget)) hidePeriodSummary();
      });
      row.addEventListener("keydown", (event) => {
        if (activePeriod?.row === row && event.key === "Escape") hidePeriodSummary();
      });
      return row;
    }
    const benefitPeriods = createPeriodRow("benefit");
    benefitPeriods.setAttribute("aria-labelledby", "plot-benefit-period-label");
    benefitFooter.prepend(benefitPeriods);
    const filingPeriods = createPeriodRow("filing");
    filingPeriods.setAttribute("aria-labelledby", "plot-filing-period-label");
    const filingFooter = document.createElement("div");
    filingFooter.className = "plot-chart-footer";
    filingFooter.setAttribute("aria-hidden", "true");
    filingFooter.innerHTML = `
      <div class="plot-filing-footer-details">
        <p class="plot-chart-period-label" id="plot-filing-period-label">Certificate dates by legal period</p>
      </div>`;
    filingFooter.prepend(filingPeriods);
    stage.addEventListener("pointerdown", (event) => {
      if (activePeriod && !activePeriod.row.contains(event.target)) hidePeriodSummary();
    });
    const legendColors = benefitFooter.querySelector(".plot-benefit-legend-colors");
    for (const color of benefitColors) {
      const swatch = document.createElement("i");
      swatch.style.backgroundColor = color;
      legendColors.append(swatch);
    }
    const masthead = document.createElement("header");
    masthead.className = "plot-story-title";
    opening.className = "plot-story-heading";
    masthead.append(opening);
    const cue = document.createElement("span");
    cue.className = "plot-opening-scroll-cue";
    cue.setAttribute("aria-hidden", "true");
    cue.textContent = "Scroll to follow the dots ↓";
    cue.hidden = true;
    const tooltip = document.createElement("div");
    tooltip.className = "plot-open-tooltip pension-record-card";
    tooltip.hidden = true;
    tooltip.innerHTML = '<strong></strong><dl aria-live="polite"></dl><p class="plot-open-rank-note" aria-live="polite"><span class="plot-open-percentile"></span><span class="plot-open-rank-comparison"></span></p><button type="button" class="plot-open-close" aria-label="Close pension box" hidden>×</button>';
    const tooltipClose = tooltip.querySelector(".plot-open-close");
    const rankNote = tooltip.querySelector(".plot-open-rank-note");
    const percentile = rankNote.querySelector(".plot-open-percentile");
    const rankComparison = rankNote.querySelector(".plot-open-rank-comparison");
    const highlight = document.createElement("span");
    highlight.className = "plot-open-highlight";
    highlight.setAttribute("aria-hidden", "true");
    highlight.hidden = true;
    const chartHeader = document.createElement("div");
    chartHeader.className = "plot-chart-header";
    chartHeader.append(benefitCopy, filingCopy);
    const measureGuide = story.querySelector(".claim-chart-scene .story-measure-guide");
    if (measureGuide) {
      measureGuide.classList.add("plot-measure-guide");
      measureGuide.querySelector(".claim-date-measures")?.remove();
      measureGuide.setAttribute("aria-hidden", "true");
      chartHeader.append(measureGuide);
    }
    stage.append(canvas, introduction, chartHeader, benefitFooter, filingFooter, cue, highlight, tooltip);
    scene.append(stage, handoff);
    const anchors = new Map([
      [0.26, "opening-benefit"], [0.56, "filing-introduction"], [0.73, "opening-filing"],
      [0.88 + handoffExtension, "opening-people"], [1.05 + handoffExtension, "opening-handoff"],
    ]);
    anchors.forEach((id) => {
      const anchor = document.createElement("span");
      anchor.className = "plot-opening-anchor";
      anchor.id = id;
      anchor.setAttribute("aria-hidden", "true");
      scene.append(anchor);
    });
    story.querySelector("#top").removeAttribute("id");
    masthead.id = "top";
    story.prepend(masthead, scene);
    document.head.append(style);
    document.documentElement.classList.add("plot-opening-view");

    story.querySelector("#application-comparison")?.remove();
    const replacements = new Map([
      ["#findings", "#opening-benefit"], ["#gap-distribution", "#opening-benefit"],
      ["#eligibility", "#opening-benefit"], ["#application-comparison", "#opening-filing"],
    ]);
    for (const link of document.querySelectorAll("a[href^='#']")) {
      const destination = replacements.get(link.getAttribute("href"));
      if (destination) link.setAttribute("href", destination);
    }
    const skip = document.querySelector(".skip-link");
    skip.href = "#story-start";
    skip.textContent = "Skip to the seven widows";

    const ratios = [Math.max(70, ...benefitPoints.map((point) => point.years)), Math.max(monthDays * 360, days.at(-1))];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let layout;
    let frame = 0;
    let renderedPhase;
    let inspectMeasure = null;
    let featuredMeasure = null;
    let chartMorph = 0;
    const dataDotX = (point) => point.filing ? mix(point.x, point.filingX, chartMorph) : point.x;
    const dataDotY = (point) => point.filing ? mix(point.y, point.filingY, chartMorph) : point.y;
    let selectedPoint;
    let selectedMeasure = null;
    let pinned = false;
    let hideTimer;

    function closeTooltip() {
      clearTimeout(hideTimer);
      tooltip.hidden = true;
      tooltipClose.hidden = true;
      handoff.style.clipPath = "";
      highlight.hidden = true;
      selectedPoint = undefined;
      selectedMeasure = null;
      pinned = false;
    }

    function pinTooltip() {
      pinned = true;
      tooltipClose.hidden = false;
      positionTooltip();
    }

    function showPoint(point) {
      clearTimeout(hideTimer);
      if (selectedPoint === point && !tooltip.hidden) return;
      selectedPoint = point;
      selectedMeasure = point.person ? featuredMeasure : inspectMeasure;
      const { item, filing } = point;
      const filingView = selectedMeasure === 1;
      tooltip.style.setProperty("--record-ink", point.person?.color ?? "var(--story-law)");
      const elapsedDays = filingView ? filing.days : item.days;
      const shares = filingView ? filingGapShares : benefitGapShares;
      const shorterShare = shares.get(elapsedDays);
      const gapRank = Math.round(shorterShare * 1000) / 10;
      const start = new Date(filingView ? filing.filing.date : item.date - item.days * millisecondsPerDay);
      const certificate = new Date(filingView ? filing.certificate.date : item.date);
      const rows = [
        [filingView ? "Application Date" : "Benefit start date", fullDate.format(start)],
        ["Certificate date", fullDate.format(certificate)],
        ["Time between", formatDuration(start, certificate, elapsedDays)],
      ];
      const widowName = point.person?.name || benefitWidowName(item.name);
      if (widowName && item.claim) rows.unshift(["File number", item.claim]);
      tooltip.querySelector("strong").textContent = widowName || item.claim || item.archiveId;
      tooltip.querySelector("dl").replaceChildren(...rows.map(([label, value]) => {
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = label;
        detail.textContent = value;
        row.append(term, detail);
        return row;
      }));
      percentile.textContent = formatPercentile(gapRank);
      const comparison = Math.round(filingView ? shorterShare * 100 : gapRank);
      rankComparison.textContent = filingView
        ? `She waited longer after filing than about ${number.format(comparison)}% of the other widows.`
        : `She had a longer pension gap than about ${number.format(comparison)}% of the other widows.`;
      tooltip.hidden = false;
      highlight.hidden = false;
      highlight.style.color = point.person?.color ?? (filingView ? filingColor : point.color);
      positionTooltip();
    }

    function tooltipPosition(dotX, dotY, width, height, filingView) {
      const { featuredPoints, left, right } = layout;
      const top = filingView ? layout.filingTop : layout.benefitTop;
      const bottom = filingView ? layout.filingBottom : layout.benefitBottom;
      const clearance = selectedPoint.person ? 16 : 8;
      const beside = [dotX + clearance, dotX - clearance - width];
      const aboveBelow = [dotY + clearance, dotY - clearance - height];
      const horizontalAlignments = [dotX - width / 2, dotX, dotX - width];
      const verticalAlignments = [dotY - height / 2, dotY, dotY - height];
      const positions = [
        ...verticalAlignments.flatMap((y) => beside.map((x) => [x, y])),
        ...horizontalAlignments.flatMap((x) => aboveBelow.map((y) => [x, y])),
      ].map(([x, y]) => [
        Math.max(left, Math.min(x, right - width)),
        Math.max(top, Math.min(y, bottom - height)),
      ]);
      const clearsDot = ([x, y], markerX, markerY, gap) =>
        markerX <= x - gap || markerX >= x + width + gap ||
        markerY <= y - gap || markerY >= y + height + gap;
      const clearOfSelection = positions.filter((position) => clearsDot(position, dotX, dotY, clearance));
      const clearPosition = clearOfSelection.find((position) => featuredPoints.every((point) =>
        point === selectedPoint || clearsDot(position, point.ringX, point.ringY, 14)
      ));
      const position = clearPosition ?? clearOfSelection[0] ?? positions[0];
      handoff.style.clipPath = "";
      if (!clearPosition) {
        // The rings are painted on a fixed layer above the chart.
        const stageBounds = stage.getBoundingClientRect();
        const boxLeft = stageBounds.left + position[0];
        const boxTop = stageBounds.top + position[1];
        const boxRight = boxLeft + width;
        const boxBottom = boxTop + height;
        handoff.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${boxLeft}px ${boxTop}px, ${boxRight}px ${boxTop}px, ${boxRight}px ${boxBottom}px, ${boxLeft}px ${boxBottom}px, ${boxLeft}px ${boxTop}px)`;
      }
      return position;
    }

    function positionTooltip() {
      const point = selectedPoint;
      const filingView = selectedMeasure === 1;
      const dotX = point.person ? point.ringX : dataDotX(point);
      const dotY = point.person ? point.ringY : dataDotY(point);
      const width = tooltip.offsetWidth;
      const height = tooltip.offsetHeight;
      highlight.style.left = `${dotX}px`;
      highlight.style.top = `${dotY}px`;
      const [left, top] = tooltipPosition(dotX, dotY, width, height, filingView);
      tooltip.style.left = `${left}px`;
      tooltip.style.top = `${top}px`;
    }

    function nearestPoint(points, plotX, plotY, radius, useRingPosition = false) {
      let nearest;
      let distance = radius ** 2;
      for (const point of points) {
        const x = useRingPosition ? point.ringX : dataDotX(point);
        const y = useRingPosition ? point.ringY : dataDotY(point);
        const candidate = (plotX - x) ** 2 + (plotY - y) ** 2;
        if (candidate < distance) {
          nearest = point;
          distance = candidate;
        }
      }
      return nearest;
    }

    function pointAt(pointer) {
      const bounds = canvas.getBoundingClientRect();
      const { clientX, clientY } = pointer;
      const plotX = clientX - bounds.left;
      const plotY = clientY - bounds.top;
      if (featuredMeasure !== null) {
        const featuredRadius = pointer.pointerType === "touch" ? 22 : 16;
        const featured = nearestPoint(layout.featuredPoints, plotX, plotY, featuredRadius, true);
        if (featured) return featured;
      }
      if (inspectMeasure === null) return;
      const source = inspectMeasure === 1 ? layout.filingPoints : layout.points;
      return nearestPoint(source, plotX, plotY, 12);
    }

    function separateBenefitRings(points, left, column) {
      // Horizontal position within a period is just spacing. Keep the period and measured gap fixed.
      const spacing = Math.min(28, column - 4);
      points.forEach((point, index) => {
        for (const other of points.slice(index + 1)) {
          if (point.item.periodIndex !== other.item.periodIndex ||
            Math.hypot(point.x - other.x, point.y - other.y) >= spacing) continue;
          const [first, second] = point.x <= other.x ? [point, other] : [other, point];
          const start = left + point.item.periodIndex * column + 2;
          const end = start + column - 4;
          const midpoint = (first.x + second.x) / 2;
          first.x = Math.max(start, Math.min(midpoint - spacing / 2, end - spacing));
          second.x = first.x + spacing;
        }
      });
    }

    stage.addEventListener("pointermove", (pointer) => {
      if ((featuredMeasure === null && inspectMeasure === null) || pinned || pointer.pointerType === "touch") return;
      clearTimeout(hideTimer);
      if (tooltip.contains(pointer.target)) return;
      const point = pointAt(pointer);
      if (point) showPoint(point);
      else hideTimer = setTimeout(closeTooltip, 160);
    });
    stage.addEventListener("pointerleave", () => {
      if (!pinned) closeTooltip();
    });
    canvas.addEventListener("click", (pointer) => {
      if (featuredMeasure === null && inspectMeasure === null) return;
      const point = pointAt(pointer);
      if (!point || (pinned && selectedPoint === point)) closeTooltip();
      else {
        showPoint(point);
        pinTooltip();
      }
    });
    tooltipClose.addEventListener("click", () => {
      closeTooltip();
      canvas.focus({ preventScroll: true });
    });
    stage.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !tooltip.hidden) {
        closeTooltip();
        canvas.focus({ preventScroll: true });
        return;
      }
      if (event.target !== canvas || inspectMeasure === null ||
          !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const points = inspectMeasure === 1 ? layout.filingPoints : layout.points;
      const current = points.indexOf(selectedPoint);
      const delta = event.key === "ArrowLeft" ? -1 : 1;
      const next = event.key === "Home" ? 0 : event.key === "End" ? points.length - 1
        : current < 0 && delta < 0 ? points.length - 1 : (current + delta + points.length) % points.length;
      showPoint(points[next]);
      pinTooltip();
    });
    stage.addEventListener("focusout", (event) => {
      if (!stage.contains(event.relatedTarget)) closeTooltip();
    });

    function resize() {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (!width || !height) return;
      closeTooltip();
      hidePeriodSummary();
      const labels = width < 620 ? compactPeriods : periodLabels;
      for (const row of [benefitPeriods, filingPeriods]) {
        [...row.querySelectorAll("button")].forEach((button, index) => {
          button.textContent = labels[index];
        });
      }
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      handoff.width = canvas.width;
      handoff.height = canvas.height;
      handoffContext.setTransform(scale, 0, 0, scale, 0, 0);
      const left = width < 550 ? 35 : 70;
      const right = width - (width < 550 ? 13 : 32);
      benefitFooter.style.left = `${left}px`;
      benefitFooter.style.right = `${width - right}px`;
      filingFooter.style.left = `${left}px`;
      filingFooter.style.right = `${width - right}px`;
      const chartTop = Math.max(70, height * 0.14);
      const headerBottom = chartHeader.offsetTop + chartHeader.offsetHeight;
      const benefitTop = Math.max(chartTop, headerBottom + 28);
      const filingTop = Math.max(chartTop, headerBottom + 28);
      const filingBottom = filingFooter.offsetTop - 3;
      const benefitBottom = benefitFooter.offsetTop - 3;
      const column = (right - left) / periodLabels.length;
      const y = (value, measure) => {
        const unit = measure === 0 ? 1 : monthDays;
        const top = measure === 0 ? benefitTop : filingTop;
        const bottom = measure === 0 ? benefitBottom : filingBottom;
        return bottom - Math.log1p(value / unit) / Math.log1p(ratios[measure] / unit) * (bottom - top);
      };
      const x = (period, fraction) => left + (period + 0.055 + fraction * 0.89) * column;
      const radius = width < 550 ? 1.05 : 1.65;
      const points = benefitPoints.map((item) => {
        const filing = filingByFile.get(key(item.claim, item.archiveId));
        const fraction = (Math.imul(Number(item.archiveId), 0x9e3779b1) >>> 0) / 0x100000000;
        return {
          item,
          x: x(item.periodIndex, fraction),
          y: y(item.years, 0),
          color: item.color,
          filing,
          filingX: filing ? x(filing.period, fraction) : 0,
          filingY: filing ? y(filing.days, 1) : 0,
          person: womenByClaim.get(item.claim),
        };
      });
      const featuredPoints = points.filter((point) => point.person && point.filing);
      separateBenefitRings(featuredPoints, left, column);
      for (const woman of women) {
        const dot = getComputedStyle(woman.marker, "::before");
        woman.ringWidth = parseFloat(dot.borderTopWidth);
        const diameter = parseFloat(dot.width) + (dot.boxSizing === "border-box" ? 0 : 2 * woman.ringWidth);
        woman.ringRadius = (diameter - woman.ringWidth) / 2;
        woman.ringBackground = dot.backgroundColor;
      }
      const runway = scene.offsetHeight - height;
      anchors.forEach((id, fraction) => {
        document.getElementById(id).style.setProperty("--spot", `${runway * scrollFraction(fraction)}px`);
      });
      const byColor = benefitColors.map((color) => ({
        color,
        unmatched: points.filter((point) => point.color === color && !point.filing && !point.person),
        matched: points.filter((point) => point.color === color && point.filing && !point.person),
      }));
      layout = { width, height, left, right, benefitTop, benefitBottom, filingTop, filingBottom, y, radius, byColor, runway, points,
        filingPoints: points.filter((point) => point.filing),
        backgroundFilingPoints: points.filter((point) => point.filing && !point.person),
        featuredPoints };
      queueFrame();
    }

    function chartAxes(morph, visibility) {
      const { width, left, right, benefitTop, benefitBottom, filingTop, filingBottom, y } = layout;
      context.font = `${width < 550 ? 9 : 12}px system-ui, sans-serif`;
      context.textBaseline = "middle";
      context.lineWidth = 1;
      const drawTicks = (ticks, measure, opacity) => {
        context.globalAlpha = opacity * visibility;
        context.fillStyle = axisColor;
        context.strokeStyle = gridColor;
        context.textAlign = "right";
        for (const [value, tick] of ticks) {
          const at = y(value, measure);
          context.beginPath();
          context.moveTo(left, at);
          context.lineTo(right, at);
          context.stroke();
          context.fillText(tick, left - 6, at);
        }
      };
      drawTicks(benefitTicks, 0, 1 - morph);
      drawTicks(filingTicks, 1, morph);
      context.save();
      context.globalAlpha = visibility;
      const axisMiddle = morph === 0 ? (benefitTop + benefitBottom) / 2 : (filingTop + filingBottom) / 2;
      context.translate(width < 550 ? 10 : 20, axisMiddle);
      context.rotate(-Math.PI / 2);
      context.textAlign = "center";
      context.fillText(morph === 0 ? benefitAxisLabel : filingAxisLabel, 0, 0);
      context.restore();
      context.globalAlpha = 1;
    }

    function batchDots(points, color, opacity, radius, coordinates) {
      if (opacity <= 0) return;
      context.fillStyle = color;
      context.globalAlpha = opacity;
      context.beginPath();
      for (const point of points) {
        const [x, y] = coordinates(point);
        context.moveTo(x + radius, y);
        context.arc(x, y, radius, 0, Math.PI * 2);
      }
      context.fill();
      context.globalAlpha = 1;
    }

    function paintRing(person, x, y) {
      handoffContext.globalAlpha = 1;
      handoffContext.fillStyle = person.ringBackground;
      handoffContext.beginPath();
      handoffContext.arc(x, y, person.ringRadius, 0, Math.PI * 2);
      handoffContext.fill();
      handoffContext.strokeStyle = person.ringBackground;
      handoffContext.lineWidth = person.ringWidth + 3;
      handoffContext.stroke();
      handoffContext.strokeStyle = person.color;
      handoffContext.lineWidth = person.ringWidth;
      handoffContext.stroke();
    }

    function paintChartDot(person, x, y, settled, plotRadius) {
      const fullRadius = person.ringRadius + (person.ringWidth + 3) / 2;
      const radius = mix(fullRadius, plotRadius, settled);
      if (settled > 0) {
        const gap = 1.15 * settled;
        const lineWidth = 1.1 * settled;
        handoffContext.beginPath();
        handoffContext.arc(x, y, radius + gap + lineWidth / 2, 0, Math.PI * 2);
        handoffContext.fillStyle = dotGapColor;
        handoffContext.fill();
        handoffContext.strokeStyle = person.color;
        handoffContext.lineWidth = lineWidth;
        handoffContext.stroke();
      }
      handoffContext.beginPath();
      handoffContext.arc(x, y, radius, 0, Math.PI * 2);
      handoffContext.fillStyle = person.color;
      handoffContext.fill();
    }

    function clearHandoff() {
      handoffContext.clearRect(0, 0, layout.width, layout.height);
      for (const { marker } of women) {
        marker.classList.remove("plot-anchor-in-flight");
      }
    }

    function drawHandoff(isolate, scroll, entry, morph, settled) {
      const { width, height, featuredPoints, radius, runway } = layout;
      const stageBox = stage.getBoundingClientRect();
      const plotRadius = morph === 0 ? radius : radius * filingDotScale;
      const start = runway * scrollFraction(0.86 + handoffExtension);
      const lockHeight = height - 40;
      const align = reduced.matches ? 0 : progressBetween(scroll, start, runway);
      const reducedCut = reduced.matches && scroll >= runway;
      handoffContext.clearRect(0, 0, width, height);
      if (reducedCut) return clearHandoff();

      for (const point of featuredPoints) {
        const { person, filingX, filingY, x: benefitX, y: benefitY } = point;
        if (isolate <= 0) {
          person.marker.classList.remove("plot-anchor-in-flight");
          let ringX = mix(benefitX, filingX, morph);
          let ringY = mix(benefitY, filingY, morph);
          if (entry < 1) {
            const seat = person.rosterDot.getBoundingClientRect();
            ringX = mix(seat.left + seat.width / 2 - stageBox.left, ringX, entry);
            ringY = mix(seat.top + seat.height / 2 - stageBox.top, ringY, entry);
          }
          point.ringX = ringX;
          point.ringY = ringY;
          paintChartDot(person, stageBox.left + ringX, stageBox.top + ringY, settled, plotRadius);
          continue;
        }
        const target = person.marker.getBoundingClientRect();
        const targetX = target.left + target.width / 2;
        const targetY = target.top + target.height / 2;
        // Land in timeline order as each real event dot enters the viewport.
        const landing = scroll + targetY - lockHeight;
        const travel = reduced.matches ? 0 : progressBetween(scroll, start, landing);
        const inFlight = reduced.matches || scroll < landing;
        person.marker.classList.toggle("plot-anchor-in-flight", inFlight);
        if (!inFlight) continue;
        paintRing(person, mix(stageBox.left + filingX, targetX, align), mix(filingY, lockHeight, travel));
      }
    }

    function render() {
      frame = 0;
      if (!layout) return;
      const { width, height, byColor, backgroundFilingPoints, radius, runway } = layout;
      const scroll = -scene.getBoundingClientRect().top;
      const progress = storyStep(clamp(scroll / runway));
      const headingOpacity = reduced.matches ? 1 : progressBetween(progress, filingCopyEnd, isolateEnd);
      let headingOffset = 0;
      if (!reduced.matches && headingOpacity > 0) {
        const landingTop = timelineStart.getBoundingClientRect().top;
        const handoffStart = runway * scrollFraction(0.86 + handoffExtension);
        const travel = progressBetween(scroll, handoffStart, runway);
        const travelTop = travel * Math.max(0, height * 0.75 - timelineHeading.offsetHeight);
        // Release the heading into its natural place as the timeline catches up.
        headingOffset = Math.min(0, travelTop - landingTop);
      }
      timelineHeading.style.setProperty("--timeline-heading-offset", `${headingOffset}px`);
      timelineHeading.toggleAttribute("data-in-transit", headingOffset < 0);
      timelineHeading.style.opacity = headingOpacity;
      timelineHeading.setAttribute("aria-hidden", String(headingOpacity < 0.01));
      const lastMarkerReached = women.at(-1).marker.getBoundingClientRect().top < 0;
      if (scroll < -height || (scroll > runway && lastMarkerReached)) {
        if (selectedPoint) closeTooltip();
        inspectMeasure = null;
        featuredMeasure = null;
        clearHandoff();
        return;
      }
      const step = reduced.matches
        ? (progress < 0.18 ? 0 : progress < 0.4 ? 0.26 : progress < filingCopyEnd ? 0.74 : isolateEnd)
        : progress;
      const morph = progressBetween(step, morphStart, filingHoldStart);
      chartMorph = morph;
      const entry = progressBetween(step, 0.075, benefitHoldStart);
      const benefitSettled = progressBetween(step, 0.19, benefitHoldStart) *
        (1 - progressBetween(step, morphStart - 0.035, morphStart));
      const filingSettled = progressBetween(step, filingHoldStart - 0.035, filingHoldStart) *
        (1 - progressBetween(step, filingHoldEnd - 0.035, filingHoldEnd));
      const introductionOpacity = 1 - progressBetween(step, 0.075, 0.15);
      const isolate = progressBetween(step, filingHoldEnd, isolateEnd);
      // Keep ordinary dots inspectable while they are shown, including during the morph.
      const nextMeasure = step >= 0.18 && isolate === 0 ? (step < 0.47 ? 0 : 1) : null;
      const nextFeatured = introductionOpacity < 0.01 && isolate === 0 ? (step < 0.47 ? 0 : 1) : null;
      if (selectedPoint && selectedMeasure !== (selectedPoint.person ? nextFeatured : nextMeasure)) closeTooltip();
      inspectMeasure = nextMeasure;
      featuredMeasure = nextFeatured;
      const filingReveal = progressBetween(step, 0.47, filingHoldStart);
      const filingCopyOpacity = filingReveal * (1 - progressBetween(step, filingHoldEnd, filingCopyEnd));
      const benefitAxes = progressBetween(step, 0.18, 0.23) * (1 - progressBetween(step, 0.38, 0.46));
      const filingAxes = filingCopyOpacity;
      const benefitOpacity = mix(0.29, 0.94, entry) * (1 - morph);
      if (measureGuide) {
        const guideOpacity = progressBetween(step, 0.18, 0.23) * (1 - progressBetween(step, filingHoldEnd, filingCopyEnd));
        measureGuide.style.opacity = guideOpacity;
        measureGuide.setAttribute("aria-hidden", String(guideOpacity < 0.01));
      }
      benefitCopy.style.opacity = benefitAxes;
      benefitCopy.setAttribute("aria-hidden", String(benefitAxes < 0.01));
      filingCopy.style.opacity = filingCopyOpacity;
      filingCopy.setAttribute("aria-hidden", String(filingCopyOpacity < 0.01));
      benefitFooter.style.opacity = benefitAxes;
      benefitFooter.setAttribute("aria-hidden", String(benefitAxes < 0.01));
      filingFooter.style.opacity = filingAxes;
      filingFooter.setAttribute("aria-hidden", String(filingAxes < 0.01));
      const activeAxes = activePeriod?.row === filingPeriods ? filingAxes : benefitAxes;
      if (activePeriod && activeAxes < 0.01) hidePeriodSummary();
      context.clearRect(0, 0, width, height);
      chartAxes(step < 0.47 ? 0 : 1, Math.max(benefitAxes, filingAxes));

      const filingPosition = (point) => [dataDotX(point), dataDotY(point)];
      for (const { color, unmatched, matched } of byColor) {
        batchDots(unmatched, color, benefitOpacity, radius, (point) => [point.x, point.y]);
        batchDots(matched, color, benefitOpacity, radius, filingPosition);
      }
      batchDots(backgroundFilingPoints, filingColor, morph * (1 - isolate) * 0.94, radius * filingDotScale, filingPosition);

      drawHandoff(isolate, scroll, entry, morph, benefitSettled + filingSettled);
      if (selectedPoint) positionTooltip();
      introduction.style.opacity = introductionOpacity;
      introduction.setAttribute("aria-hidden", String(introductionOpacity < 0.01));
      cue.style.opacity = introductionOpacity;
      cue.hidden = introductionOpacity < 0.01;

      const phase = step < 0.47 ? "benefit" : step < filingCopyEnd ? "filing" : "people";
      if (phase !== renderedPhase) {
        renderedPhase = phase;
        scene.dataset.stage = phase;
        measureGuide?.setAttribute("aria-label", phase === "filing"
          ? "This chart measures application date to certificate date"
          : "This chart measures benefit start to certificate date");
        canvas.setAttribute("aria-label", {
          benefit: `${benefitAxisLabel} for ${total} pension files, grouped by certificate date and legal period. Rings mark the seven widows. Use the arrow keys to inspect a dot.`,
          filing: `${matched} matched files showing time from application to certificate. The median is ${median} days. Use the arrow keys to inspect a dot.`,
          people: `Seven highlighted claims: ${women.map(({ name }) => name).join(", ")}. The timeline follows below.`,
        }[phase]);
      }
    }

    function queueFrame() {
      if (!frame) frame = requestAnimationFrame(render);
    }

    style.addEventListener("load", () => {
      resize();
      const alias = replacements.get(location.hash);
      const target = document.getElementById((alias ?? location.hash).slice(1));
      if (target) target.scrollIntoView();
    }, { once: true });
    new ResizeObserver(resize).observe(stage);
    addEventListener("scroll", queueFrame, { passive: true });
    reduced.addEventListener("change", queueFrame);
  }

  prepare().then(mount).catch((error) => {
    const fallbackTitle = opening.closest(".story-masthead");
    if (fallbackTitle) fallbackTitle.hidden = false;
    console.warn("Plot opening preview unavailable:", error);
  });
})();

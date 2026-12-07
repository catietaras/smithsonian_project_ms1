(() => {
  const options = new URLSearchParams(location.search);
  const view = options.get("view");
  if (view !== "plot-opening" && (view !== null || options.has("preview"))) return;

  const story = document.querySelector(".seven-story");
  const opening = story?.querySelector(".seven-opening > .story-opening-heading");
  if (!opening) return;

  const monthDays = 365.2425 / 12;
  const filingColor = "#6b6465";
  const benefitColors = ["#676260", "#55504e", "#45403f", "#342f2e"];
  const openingColorsByQuartile = new Map(quartileColors.map((color, index) => [color, benefitColors[index]]));
  const palette = getComputedStyle(story);
  const axisColor = palette.getPropertyValue("--story-navy").trim();
  const gridColor = palette.getPropertyValue("--story-grid").trim();
  const medianColor = palette.getPropertyValue("--story-label").trim();
  const benefitTicks = [0, 1, 5, 10, 20, 40, 70].map((years) => [years, String(years)]);
  const benefitAxisLabel = "Years between benefit start and certificate";
  const filingTicks = [
    [0, "0"], [monthDays, "1 mo"], [monthDays * 6, "6 mo"],
    [monthDays * 12, "1 yr"], [monthDays * 24, "2 yr"],
    [monthDays * 60, "5 yr"], [monthDays * 120, "10 yr"], [monthDays * 360, "30 yr"],
  ];
  const compactPeriods = ["<1836", "36–38", "38–43", "43–44", "44–48", "Early 48", "48–53", "1853+"];
  const periodSummaries = {
    "before-1836": "Most widows had few ways to get pension money.",
    "1836-1838": "Some widows could apply if they had married before their husbands finished serving.",
    "1838-1843": "Widows who married after their husbands served could also apply if they married before 1794.",
    "1843-1844": "Congress restarted some pensions that had run out, for one year.",
    "1844-1848": "Congress extended those renewed pensions for four more years.",
    "early-1848": "Widows covered by the 1838 law could keep their pensions as long as they stayed widowed.",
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

  function formatBenefitDuration(start, end, days) {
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

  function makeCopy(phase, heading, description) {
    const copy = document.createElement("div");
    copy.className = "plot-opening-copy";
    copy.dataset.phase = phase;
    const title = document.createElement("h2");
    title.textContent = heading;
    const paragraph = document.createElement("p");
    paragraph.textContent = description;
    copy.append(title, paragraph);
    return copy;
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
    const stage = document.createElement("div");
    stage.className = "plot-opening-stage";
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = "./plot-opening.css?v=33";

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
    for (const { thread } of women) {
      for (const path of story.querySelectorAll(`.seven-threads path[data-widow-thread="${thread}"]`)) {
        path.style.setProperty("--plot-thread-opacity", `var(--plot-${thread}-opacity, 1)`);
      }
    }

    const roster = document.createElement("ul");
    roster.className = "plot-roster";
    roster.setAttribute("aria-label", "The seven widows");
    roster.setAttribute("role", "list");
    for (const woman of women) {
      const { profile } = woman;
      const year = profile.querySelector(".seven-year");
      profile.parentElement.append(year);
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
    const shorterGapShares = new Map();
    const sortedBenefitDays = benefitPoints.map(({ days }) => days).sort((a, b) => a - b);
    sortedBenefitDays.forEach((gap, index) => {
      if (!shorterGapShares.has(gap)) shorterGapShares.set(gap, index / sortedBenefitDays.length);
    });
    const matched = number.format(records.length);
    const days = records.map((record) => record.days).sort((a, b) => a - b);
    const median = (days[Math.floor((days.length - 1) / 2)] + days[Math.floor(days.length / 2)]) / 2;
    const differentCertificateCount = records.filter((record) => !record.uses_plotted_certificate_date).length;
    const filingCopy = makeCopy("filing", "How long after they filed?",
      `At least half of the ${matched} claims with both dates had a certificate within ${median} days of filing. In ${number.format(differentCertificateCount)} cases, this chart uses a different certificate from the same file.`);
    const peopleCopy = makeCopy("people", "What made them wait?",
      "Follow the seven widows from the events that shaped their claims to what happened when they filed.");
    const introductionHeading = document.createElement("h2");
    introductionHeading.className = "plot-introduction-heading";
    introductionHeading.textContent = "Meet the seven widows";
    const introduction = document.createElement("div");
    introduction.className = "plot-introduction";
    introduction.append(introductionHeading, roster);
    const benefitHeading = document.createElement("h2");
    benefitHeading.className = "plot-benefit-heading";
    benefitHeading.setAttribute("aria-hidden", "true");
    benefitHeading.textContent = "A widow’s pension typically started about three and a half years before the government made it official.";
    const benefitFooter = document.createElement("div");
    benefitFooter.className = "plot-benefit-footer";
    benefitFooter.setAttribute("aria-hidden", "true");
    benefitFooter.innerHTML = `
      <div class="plot-benefit-periods" role="group" aria-labelledby="plot-benefit-period-label"></div>
      <p class="plot-benefit-period-label" id="plot-benefit-period-label">Certificate dates by legal period</p>
      <div class="plot-benefit-footer-details">
        <div class="plot-benefit-legend">
          <span><i class="plot-benefit-legend-ring" aria-hidden="true"></i> Seven widows</span>
          <span>Shorter gaps <span class="plot-benefit-legend-colors" aria-hidden="true"></span> Longer gaps</span>
        </div>
        <p class="plot-benefit-count">${total} pension files</p>
      </div>`;
    const periodRow = benefitFooter.querySelector(".plot-benefit-periods");
    let activePeriod;
    function hidePeriodSummary() {
      if (!activePeriod) return;
      activePeriod.summary.hidden = true;
      activePeriod.button.setAttribute("aria-expanded", "false");
      activePeriod = undefined;
    }
    periods.forEach((period, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", periodLabels[index]);
      button.setAttribute("aria-expanded", "false");
      button.textContent = periodLabels[index];
      const summary = document.createElement("p");
      summary.className = "plot-period-summary";
      summary.id = `plot-period-summary-${period.id}`;
      summary.textContent = periodSummaries[period.id] ?? period.law;
      summary.hidden = true;
      button.setAttribute("aria-controls", summary.id);
      button.setAttribute("aria-describedby", summary.id);
      function showPeriodSummary() {
        if (activePeriod?.button === button) return;
        hidePeriodSummary();
        summary.hidden = false;
        const center = button.offsetLeft + button.offsetWidth / 2;
        const left = Math.max(0, Math.min(center - summary.offsetWidth / 2, periodRow.clientWidth - summary.offsetWidth));
        summary.style.left = `${left}px`;
        button.setAttribute("aria-expanded", "true");
        activePeriod = { button, summary };
      }
      button.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") showPeriodSummary();
      });
      button.addEventListener("focus", showPeriodSummary);
      button.addEventListener("click", showPeriodSummary);
      periodRow.append(button, summary);
    });
    periodRow.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "touch" && document.activeElement !== activePeriod?.button) hidePeriodSummary();
    });
    periodRow.addEventListener("focusout", (event) => {
      if (!periodRow.contains(event.relatedTarget)) hidePeriodSummary();
    });
    periodRow.addEventListener("keydown", (event) => {
      if (event.key === "Escape") hidePeriodSummary();
    });
    stage.addEventListener("pointerdown", (event) => {
      if (!periodRow.contains(event.target)) hidePeriodSummary();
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
    cue.textContent = "Scroll to compare ↓";
    const tooltip = document.createElement("div");
    tooltip.className = "plot-open-tooltip";
    tooltip.hidden = true;
    tooltip.innerHTML = '<strong></strong><dl aria-live="polite"></dl><p class="plot-open-rank-note" aria-live="polite" hidden><span class="plot-open-percentile"></span><span class="plot-open-rank-comparison"></span></p><button type="button" class="plot-open-close" aria-label="Close pension box" hidden>×</button>';
    const tooltipClose = tooltip.querySelector(".plot-open-close");
    const rankNote = tooltip.querySelector(".plot-open-rank-note");
    const percentile = rankNote.querySelector(".plot-open-percentile");
    const rankComparison = rankNote.querySelector(".plot-open-rank-comparison");
    const fileLink = document.createElement("a");
    fileLink.textContent = "Open pension file";
    fileLink.target = "_blank";
    fileLink.rel = "noopener noreferrer";
    const highlight = document.createElement("span");
    highlight.className = "plot-open-highlight";
    highlight.setAttribute("aria-hidden", "true");
    highlight.hidden = true;
    stage.append(canvas, introduction, benefitHeading, benefitFooter, filingCopy, peopleCopy, cue, highlight, tooltip);
    scene.append(stage, handoff);
    const anchors = new Map([
      [0.26, "opening-benefit"], [0.56, "filing-introduction"], [0.73, "opening-filing"],
      [0.88, "opening-people"], [1.05, "opening-handoff"],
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

    // Keep the filing research available after the story without repeating the chart.
    story.after(document.getElementById("application-comparison"));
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
      tooltip.dataset.measure = filingView ? "filing" : "benefit";
      tooltip.style.setProperty("--record-ink", point.person?.color ?? "var(--story-law)");
      const gapRank = Math.round(shorterGapShares.get(item.days) * 1000) / 10;
      const date = (value) => fullDate.format(new Date(value));
      const benefitStart = new Date(item.date - item.days * millisecondsPerDay);
      const rows = filingView
        ? [["Filed", date(filing.filing.date)], ["Certificate date", date(filing.certificate.date)], ["Days between", number.format(filing.days)]]
        : [
            ["Benefit start date", date(benefitStart)],
            ["Certificate date", date(item.date)],
            ["Time between", formatBenefitDuration(benefitStart, new Date(item.date), item.days)],
          ];
      const widowName = point.person?.name || (filingView ? displayWidowName(item.name) : benefitWidowName(item.name));
      const headingFileNumber = !filingView && !widowName ? item.claim : "";
      if (item.claim && !headingFileNumber) rows.unshift(["File number", item.claim]);
      tooltip.querySelector("strong").textContent = widowName || (filingView ? "Pension file" : item.claim || item.archiveId);
      tooltip.querySelector("dl").replaceChildren(...rows.map(([label, value]) => {
        const row = document.createElement("div");
        const term = document.createElement("dt");
        const detail = document.createElement("dd");
        term.textContent = label;
        detail.textContent = value;
        row.append(term, detail);
        return row;
      }));
      rankNote.hidden = filingView;
      percentile.textContent = filingView ? "" : formatPercentile(gapRank);
      rankComparison.textContent = filingView ? "" : `Longer than about ${number.format(Math.round(gapRank))}% of gaps in this plot.`;
      if (filingView) {
        const page = filing.certificate.page;
        fileLink.href = `https://catalog.archives.gov/id/${item.archiveId}${page ? `?objectPage=${page}` : ""}`;
        tooltip.append(fileLink);
      } else {
        fileLink.remove();
      }
      tooltip.hidden = false;
      highlight.hidden = false;
      highlight.style.color = point.person?.color ?? (filingView ? filingColor : point.color);
      positionTooltip();
    }

    function tooltipPosition(dotX, dotY, width, height, filingView) {
      const { featuredPoints } = layout;
      const left = filingView ? 8 : layout.left;
      const right = filingView ? layout.width - 8 : layout.right;
      const top = filingView ? 8 : layout.benefitTop;
      const bottom = filingView ? layout.height - 8 : layout.benefitBottom;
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
      const copyBounds = filingCopy.getBoundingClientRect();
      if (inspectMeasure === 1 && Number(filingCopy.style.getPropertyValue("--copy-opacity")) > 0.55 &&
        clientX >= copyBounds.left && clientX <= copyBounds.right &&
        clientY >= copyBounds.top && clientY <= copyBounds.bottom) return;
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
      [...periodRow.querySelectorAll("button")].forEach((button, index) => {
        button.textContent = labels[index];
      });
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      handoff.width = canvas.width;
      handoff.height = canvas.height;
      handoffContext.setTransform(scale, 0, 0, scale, 0, 0);
      const left = width < 550 ? 35 : 70;
      const right = width - (width < 550 ? 13 : 32);
      benefitHeading.style.left = `${left}px`;
      benefitHeading.style.right = `${width - right}px`;
      benefitFooter.style.left = `${left}px`;
      benefitFooter.style.right = `${width - right}px`;
      const filingTop = Math.max(70, height * 0.14);
      const benefitTop = Math.max(filingTop, benefitHeading.offsetTop + benefitHeading.offsetHeight + 32);
      const filingBottom = height - 55;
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
        document.getElementById(id).style.setProperty("--spot", `${runway * fraction}px`);
      });
      const byColor = benefitColors.map((color) => ({
        color,
        unmatched: points.filter((point) => point.color === color && !point.filing && !point.person),
        matched: points.filter((point) => point.color === color && point.filing && !point.person),
      }));
      layout = { width, height, left, right, benefitTop, benefitBottom, filingBottom, column, y, radius, byColor, runway, points,
        filingPoints: points.filter((point) => point.filing),
        backgroundFilingPoints: points.filter((point) => point.filing && !point.person),
        featuredPoints };
      queueFrame();
    }

    function chartAxes(morph, visibility) {
      const { width, left, right, benefitTop, benefitBottom, filingBottom, column, y } = layout;
      const bottom = morph === 0 ? benefitBottom : filingBottom;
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
      if (morph === 0) {
        context.save();
        context.globalAlpha = visibility;
        context.translate(width < 550 ? 10 : 20, (benefitTop + bottom) / 2);
        context.rotate(-Math.PI / 2);
        context.textAlign = "center";
        context.fillText(benefitAxisLabel, 0, 0);
        context.restore();
      } else {
        context.textAlign = "left";
        context.fillText("Time from filing to certificate", left, 23);
      }
      context.globalAlpha = visibility;
      context.textAlign = "center";
      if (morph > 0) {
        const labels = width < 620 ? compactPeriods : periodLabels;
        labels.forEach((text, index) => context.fillText(text, left + column * (index + 0.5), bottom + 19));
        context.globalAlpha = morph * visibility;
        context.strokeStyle = medianColor;
        context.fillStyle = medianColor;
        const at = y(median, 1);
        context.setLineDash([4, 4]);
        context.beginPath();
        context.moveTo(left, at);
        context.lineTo(right, at);
        context.stroke();
        context.setLineDash([]);
      }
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

    function clearHandoff() {
      handoffContext.clearRect(0, 0, layout.width, layout.height);
      for (const { thread, marker } of women) {
        marker.classList.remove("plot-anchor-in-flight");
        story.style.removeProperty(`--plot-${thread}-opacity`);
      }
    }

    function drawHandoff(isolate, scroll, entry, morph) {
      const { width, height, featuredPoints, runway } = layout;
      const stageBox = stage.getBoundingClientRect();
      const start = runway * 0.86;
      const lockHeight = height - 40;
      const align = reduced.matches ? 0 : progressBetween(scroll, start, runway);
      const reducedCut = reduced.matches && scroll >= runway;
      handoffContext.clearRect(0, 0, width, height);
      if (reducedCut) return clearHandoff();

      for (const point of featuredPoints) {
        const { person, filingX, filingY, x: benefitX, y: benefitY } = point;
        const opacity = `--plot-${person.thread}-opacity`;
        if (isolate <= 0) {
          person.marker.classList.remove("plot-anchor-in-flight");
          story.style.setProperty(opacity, "0");
          let ringX = mix(benefitX, filingX, morph);
          let ringY = mix(benefitY, filingY, morph);
          if (entry < 1) {
            const seat = person.rosterDot.getBoundingClientRect();
            ringX = mix(seat.left + seat.width / 2 - stageBox.left, ringX, entry);
            ringY = mix(seat.top + seat.height / 2 - stageBox.top, ringY, entry);
          }
          point.ringX = ringX;
          point.ringY = ringY;
          paintRing(person, stageBox.left + ringX, stageBox.top + ringY);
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
        const reveal = inFlight ? 0 : progressBetween(scroll, landing, landing + height * 0.13);
        story.style.setProperty(opacity, reveal);
        if (!inFlight) continue;
        paintRing(person, mix(stageBox.left + filingX, targetX, align), mix(filingY, lockHeight, travel));
      }
    }

    function render() {
      frame = 0;
      if (!layout) return;
      const { width, height, byColor, backgroundFilingPoints, radius, runway } = layout;
      const scroll = -scene.getBoundingClientRect().top;
      const lastMarkerReached = women.at(-1).marker.getBoundingClientRect().top < 0;
      if (scroll < -height || (scroll > runway && lastMarkerReached)) {
        if (selectedPoint) closeTooltip();
        inspectMeasure = null;
        featuredMeasure = null;
        clearHandoff();
        return;
      }
      const progress = clamp(scroll / runway);
      const step = reduced.matches
        ? (progress < 0.18 ? 0 : progress < 0.4 ? 0.26 : progress < 0.66 ? 0.57 : progress < 0.82 ? 0.74 : 0.9)
        : progress;
      const morph = progressBetween(step, 0.33, 0.51);
      chartMorph = morph;
      const entry = progressBetween(step, 0.075, 0.24);
      const introductionOpacity = 1 - progressBetween(step, 0.075, 0.15);
      const isolate = progressBetween(step, 0.80, 0.90);
      // Keep ordinary dots inspectable while they are shown, including during the morph.
      const nextMeasure = step >= 0.18 && isolate === 0 ? (step < 0.47 ? 0 : 1) : null;
      const nextFeatured = introductionOpacity < 0.01 && isolate === 0 ? (step < 0.47 ? 0 : 1) : null;
      if (selectedPoint && selectedMeasure !== (selectedPoint.person ? nextFeatured : nextMeasure)) closeTooltip();
      inspectMeasure = nextMeasure;
      featuredMeasure = nextFeatured;
      const travel = reduced.matches ? 0 : progressBetween(scroll, runway * 0.88, runway + height * 0.92);
      const filingVisibility = progressBetween(step, 0.47, 0.53) * (1 - progressBetween(step, 0.61, 0.68));
      const peopleVisibility = progressBetween(step, 0.83, 0.89) * (1 - progressBetween(travel, 0.24, 0.57));
      const benefitAxes = progressBetween(step, 0.18, 0.23) * (1 - progressBetween(step, 0.38, 0.46));
      const filingAxes = progressBetween(step, 0.68, 0.73) * (1 - isolate);
      const benefitOpacity = mix(0.29, 0.94, entry) * (1 - morph);
      benefitHeading.style.opacity = benefitAxes;
      benefitHeading.setAttribute("aria-hidden", String(benefitAxes < 0.01));
      benefitFooter.style.opacity = benefitAxes;
      benefitFooter.setAttribute("aria-hidden", String(benefitAxes < 0.01));
      if (benefitAxes < 0.01) hidePeriodSummary();
      context.clearRect(0, 0, width, height);
      chartAxes(step < 0.47 ? 0 : 1, Math.max(benefitAxes, filingAxes));

      const filingPosition = (point) => [dataDotX(point), dataDotY(point)];
      for (const { color, unmatched, matched } of byColor) {
        batchDots(unmatched, color, benefitOpacity, radius, (point) => [point.x, point.y]);
        batchDots(matched, color, benefitOpacity, radius, filingPosition);
      }
      batchDots(backgroundFilingPoints, filingColor, morph * (1 - isolate) * 0.94, radius * 1.12, filingPosition);

      drawHandoff(isolate, scroll, entry, morph);
      if (selectedPoint) positionTooltip();
      introduction.style.opacity = introductionOpacity;
      introduction.setAttribute("aria-hidden", String(introductionOpacity < 0.01));

      for (const [copy, opacity, offset] of [
        [filingCopy, filingVisibility, -progressBetween(step, 0.61, 0.68) * height * 0.28],
        [peopleCopy, peopleVisibility, 0],
      ]) {
        copy.style.setProperty("--copy-opacity", opacity);
        copy.style.setProperty("--copy-offset", `${offset}px`);
        copy.setAttribute("aria-hidden", String(opacity < 0.01));
      }
      const phase = step < 0.47 ? "benefit" : step < 0.82 ? "filing" : "people";
      if (phase !== renderedPhase) {
        renderedPhase = phase;
        scene.dataset.stage = phase;
        cue.textContent = {
          benefit: "Scroll to follow the dots ↓",
          filing: "Scroll to follow their claims ↓",
          people: "Follow their stories ↓",
        }[phase];
        canvas.setAttribute("aria-label", {
          benefit: `${benefitAxisLabel} for ${total} pension files, grouped by certificate date and legal period. Rings mark the seven widows. Use the arrow keys to inspect a dot.`,
          filing: `${matched} matched files showing time from filing to certificate. The median is ${median} days. Use the arrow keys to inspect a dot.`,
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

  prepare().then(mount).catch((error) => console.warn("Plot opening preview unavailable:", error));
})();

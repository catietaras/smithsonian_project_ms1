import {
  lawLabels, stickyLawLabels, rightSideCopy, recordNotes, recordTitles, sharedRecordNotes, highlightTestimony,
} from "./timeline-content.js";

export function mountSevenWidowsTimeline() {
  const story = document.querySelector(".story-chronology");
  const timelineHeading = story.querySelector(".seven-timeline-heading");
  const benefitIcon = story.querySelector("#seven-benefit-symbol").content.firstElementChild;
  const eventLabels = {
    widow: "Widow",
    death: "Widow Death",
    story: "Event in Her Story",
    history: "Historical Event",
    law: "Change in Pension Laws",
    obstacle: "Obstacle in the Pension Process",
    benefit: "Benefit Start Date",
    filing: "Application Filed",
    certificate: "Certificate Issued",
    continuation: "Pension Record Continues After Death",
  };

  function eventLabel(kind, thread) {
    const label = document.createElement("span");
    label.className = "seven-event-type";
    if (thread) label.dataset.widowThread = thread;
    const symbol = kind === "benefit" ? benefitIcon.cloneNode(true) : document.createElement("span");
    symbol.classList.add("seven-event-symbol");
    symbol.dataset.eventSymbol = kind === "death" ? "widow" : kind;
    symbol.setAttribute("aria-hidden", "true");
    label.append(symbol, eventLabels[kind]);
    return label;
  }

  function labelInline(date, kind, thread) {
    date.classList.add("seven-inline-meta");
    date.append(" ", eventLabel(kind, thread));
  }
  const profiles = new Map(
    [...document.getElementById("seven-introductions").content.children]
      .map((profile) => [profile.dataset.widowThread, profile]),
  );
  const lawCaptions = [];

  function addHighlightTestimony(heading, { quote, source, file, page }) {
    const testimony = document.createElement("figure");
    testimony.className = "seven-record-testimony";
    const quotation = document.createElement("blockquote");
    quotation.textContent = `“${quote}”`;
    const attribution = document.createElement("figcaption");
    const link = document.createElement("a");
    link.href = `https://catalog.archives.gov/id/${file}?objectPage=${page}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.dataset.recordSource = "";
    link.textContent = `Page ${page}`;
    link.setAttribute("aria-label", `Page ${page} of the source for ${source}`);
    attribution.append(source, " ", link);
    testimony.append(quotation, attribution);
    heading.after(testimony);
  }

  const benefitStarts = {
    esther: "esther-covered",
    rebecca: "backdated-starts",
    chloe: "chloe-covered",
    catharine: "catharine-covered",
    dinah: "backdated-starts",
    mary: "backdated-starts",
    pamela: "backdated-starts",
  };
  // Levels emphasize the role of the event in the claim story. They carry no time scale.
  const bendDepths = [0, 1.1, 2.1, 3.2, 4.4, 5.8];
  const bendIntensityByEvent = {
    "law-scroll-1836": { chloe: 4 },
    "law-1837": { mary: 3, catharine: 3 },
    "pamela-proof": { pamela: 5 },
    "goode-heirs": { rebecca: 2 },
    "oakley-second-award": { catharine: 4 },
  };
  const benefitDates = new Set(Object.values(benefitStarts));
  const filingDates = new Set([
    "rebecca-files", "pamela-files", "dinah-filing-date", "mary-filing-date",
    "catharine-filing-date", "chloe-filing-date", "esther-files",
  ]);
  const certificateDates = new Set([
    "mary-certificate-date", "catharine-certificate-date", "widow-comparison",
    "rebecca-first-certificate", "chloe-certificate-date", "chloe-renewal-certificate",
    "pamela-certificate", "esther-certificate",
  ]);
  const eventSymbol = (id) => {
    if (benefitDates.has(id)) return "benefit";
    if (filingDates.has(id)) return "filing";
    if (certificateDates.has(id)) return "certificate";
    return "story";
  };
  // Read the authored rows before replacing their presentation markup.
  const events = [...story.querySelectorAll(".chronology-beat[id]")]
    .filter((row) => !row.hidden || eventSymbol(row.id) !== "story")
    .map((row) => ({
      row,
      thread: row.dataset.widowThread,
      year: row.querySelector(".chronology-year"),
      heading: row.querySelector("h2, h3, h4"),
    }))
    .filter(({ year, heading }) => year && heading);
  // Place later introductions to the right of the lines already on the page.
  const threads = [...new Set(events.map(({ thread }) => thread).filter(Boolean))];
  const position = new Map(events.map(({ row }, index) => [row.id, index]));
  const masthead = story.querySelector(".story-masthead");
  const spans = threads.map((thread) => [
    events.findIndex((event) => event.thread === thread),
    events.findLastIndex((event) => event.thread === thread),
  ]);
  const deathPositions = {
    dinah: position.get("dinah-dies"),
    pamela: position.get("pamela-dies"),
    chloe: position.get("chloe-dies"),
    rebecca: position.get("rebecca-dies"),
    esther: position.get("esther-1906"),
  };
  const chloeLapse = position.get("chloe-lapse");
  const chloeRenewal = position.get("chloe-renewal");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const firstDotHeight = 23;
  const introductionDotHeight = 26;

  function lane(step, track) {
    return 9 + track * 12 + 2.6 * Math.sin(step * 0.43 + track * 0.57);
  }

  function threadField(className) {
    const field = document.createElementNS(svgNamespace, "svg");
    field.classList.add(className);
    field.setAttribute("viewBox", "0 0 100 100");
    field.setAttribute("preserveAspectRatio", "none");
    field.setAttribute("aria-hidden", "true");
    return field;
  }

  function threadPath(thread, points) {
    const path = document.createElementNS(svgNamespace, "path");
    path.dataset.widowThread = thread;
    path.setAttribute("vector-effect", "non-scaling-stroke");
    path.setAttribute("d", points);
    return path;
  }

  function obstaclePath(top, x, bottom, depth, anchor) {
    const points = [
      [top, 0],
      [x - depth, anchor * 0.62],
      [x, anchor],
      [x - depth * 0.42, anchor + (100 - anchor) * 0.13],
      [bottom, 100],
    ];
    const line = [`M ${top} 0`];
    for (let i = 1; i < points.length; i += 1) {
      const [previousX, previousY] = points[i - 1];
      const [nextX, nextY] = points[i];
      const controlOffset = (nextY - previousY) * 0.4;
      line.push(`C ${previousX} ${previousY + controlOffset} ${nextX} ${nextY - controlOffset} ${nextX} ${nextY}`);
    }
    return line.join(" ");
  }

  function drawThreads(event, index, anchor = 50) {
    const field = threadField("seven-threads");
    const remaining = 100 - anchor;
    const bendIntensities = bendIntensityByEvent[event.row.id];
    threads.forEach((thread, track) => {
      const [start, end] = spans[track];
      if (index < start || index > end) return;
      const x = lane(index, track);
      const top = lane(index - 0.5, track);
      const bottom = lane(index + 0.5, track);
      const before = `M ${top} 0 C ${top} ${anchor * 0.42} ${x} ${anchor * 0.58} ${x} ${anchor}`;
      const after = `C ${x} ${anchor + remaining * 0.42} ${bottom} ${anchor + remaining * 0.58} ${bottom} 100`;
      const dashed = index > deathPositions[thread];
      const intensity = bendIntensities?.[thread];
      let line = index === start ? `M ${x} ${introductionDotHeight} V ${anchor}` : before;
      if (index !== end) line += ` ${after}`;
      if (intensity) {
        line = obstaclePath(top, x, bottom, bendDepths[intensity], anchor);
      }
      if (index === 0) {
        line = `M ${x} ${firstDotHeight} V 82 C ${x} 90 ${bottom} 94 ${bottom} 100`;
      }
      const path = threadPath(thread, line);
      if (intensity) path.classList.add("seven-claim-obstacle");
      const pressure = 1 + 0.09 * Math.sin(index * 0.42 + track * 1.1);
      path.style.setProperty("--seven-ink-pressure", pressure.toFixed(3));
      if (dashed) path.classList.add("seven-file-after");
      if (thread === "chloe" && index >= chloeLapse && index <= chloeRenewal) {
        if (index === chloeLapse) path.setAttribute("d", before);
        else if (index === chloeRenewal) path.setAttribute("d", `M ${x} ${anchor} ${after}`);
        else return;
      }
      if (index === deathPositions[thread] && index !== end) {
        const continuation = path.cloneNode();
        continuation.setAttribute("d", `M ${x} ${anchor} ${after}`);
        continuation.classList.add("seven-file-after");
        path.setAttribute("d", before);
        field.append(continuation);
      }
      field.append(path);
    });
    const existingField = event.row.querySelector(":scope > .seven-threads");
    if (existingField) existingField.replaceWith(field);
    else event.row.prepend(field);
  }

  let openRecord;
  const recordResize = new ResizeObserver(fitOpenRecord);

  function fitOpenRecord() {
    if (!openRecord) return;
    const { button, panel, row } = openRecord;
    const inset = 12;
    const viewportHeight = window.innerHeight;
    panel.style.removeProperty("--record-shift-y");
    row.style.removeProperty("--record-extra-space");
    if (getComputedStyle(panel).position !== "absolute") return;
    const anchor = button.getBoundingClientRect();
    // A card only needs viewport fitting while its marker is in view.
    if (anchor.bottom <= 0 || anchor.top >= viewportHeight) return;
    const bounds = panel.getBoundingClientRect();
    let top = bounds.top;
    if (bounds.height <= viewportHeight - 2 * inset) {
      const above = anchor.top - inset - bounds.height;
      if (bounds.bottom > viewportHeight - inset && above >= inset) top = above;
      top = Math.max(inset, Math.min(top, viewportHeight - inset - bounds.height));
    } else {
      const extra = Math.ceil(bounds.bottom + inset - row.getBoundingClientRect().bottom);
      if (extra > 0) row.style.setProperty("--record-extra-space", `${extra}px`);
    }
    panel.style.setProperty("--record-shift-y", `${top - bounds.top}px`);
  }

  window.addEventListener("resize", fitOpenRecord);

  function closeRecord(restoreFocus = false) {
    if (!openRecord) return;
    const { button, panel, row } = openRecord;
    if (restoreFocus && panel.contains(document.activeElement)) button.focus();
    openRecord = null;
    recordResize.unobserve(panel);
    row.style.removeProperty("--record-extra-space");
    button.setAttribute("aria-expanded", "false");
    panel.hidden = true;
    queueLawCaption();
  }

  function showRecord(record, pinned = false) {
    if (openRecord?.pinned && openRecord !== record && !pinned) return;
    const opening = openRecord !== record;
    if (opening) closeRecord();
    openRecord = record;
    record.pinned = pinned || (record.pinned && !record.panel.hidden);
    record.button.setAttribute("aria-expanded", "true");
    record.panel.style.setProperty("--record-x", record.x);
    record.panel.hidden = false;
    if (opening) {
      fitOpenRecord();
      recordResize.observe(record.panel);
      updateLawCaption();
    }
  }

  const monthAndDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
  events.forEach((event, index) => {
    const { row, thread, year, heading } = event;
    const caption = year.textContent.trim();
    const lawLabel = lawLabels[row.id];
    const stickyLaw = stickyLawLabels[row.id] ?? lawLabel ?? row.dataset.stickyLaw;
    const label = heading.cloneNode(true);
    label.querySelectorAll("[data-one-widow-copy], [data-claim-date-copy], [data-widow-copy]")
      .forEach((alternative) => alternative.remove());
    const dateLabel = heading.querySelector(".story-date-label");
    const dayLabel = (dateLabel?.querySelector("[data-claim-date-copy]") ??
      label.querySelector(".story-date-label"))?.textContent.trim();
    label.querySelector(".story-date-label")?.remove();
    const title = label.textContent.trim() || heading.querySelector("[data-widow-copy]")?.textContent.trim();
    const isoDate = year.getAttribute("datetime");
    const fullDay = /^\d{4}-\d{2}-\d{2}$/.test(isoDate ?? "") ? isoDate : "";
    const datedDay = dayLabel || (fullDay && monthAndDay.format(new Date(fullDay)));
    const dateSeparator = /\d$/.test(datedDay) ? ", " : " ";
    const recordDate = [datedDay, caption].filter(Boolean).join(dateSeparator);
    const panel = document.createElement("div");
    panel.className = "seven-record pension-record-card";
    panel.id = `${row.id}-record`;
    panel.hidden = true;
    const recordYear = document.createElement("p");
    recordYear.className = "seven-record-year";
    recordYear.textContent = recordDate;
    panel.append(recordYear);
    if (!row.hasAttribute("data-record-dates-in-copy")) {
      heading.querySelector(".story-date-label")?.remove();
    }
    panel.append(...[...row.children].filter((child) => child !== year));
    heading.classList.add("seven-record-title");
    if (recordTitles[row.id]) heading.textContent = recordTitles[row.id];
    if (row.id in recordNotes) {
      panel.querySelectorAll("p:not(.seven-record-year, [data-record-detail], [data-record-detail] p)")
        .forEach((paragraph) => paragraph.remove());
      let previous = heading;
      for (const note of [recordNotes[row.id], sharedRecordNotes[row.id]].filter(Boolean)) {
        const paragraph = document.createElement("p");
        paragraph.textContent = note;
        previous.after(paragraph);
        previous = paragraph;
      }
    }
    if (highlightTestimony[row.id]) addHighlightTestimony(heading, highlightTestimony[row.id]);
    const waits = panel.querySelector("[data-timeline-waits]");
    if (waits) {
      waits.querySelectorAll("[data-right-duration]").forEach((value) => {
        value.textContent = value.dataset.rightDuration;
      });
      waits.hidden = false;
    }
    panel.querySelector(".widow-start-percentile")?.classList.add("seven-legacy-marker");
    year.remove();

    const marker = document.createElement("div");
    marker.className = "seven-marker";
    const track = threads.indexOf(thread);
    row.append(marker);
    row.hidden = false;
    row.classList.add("seven-event");
    drawThreads(event, index);

    const historical = row.hasAttribute("data-historical-event");
    const historyTitle = row.dataset.historicalEvent;
    if (historical) row.classList.add("seven-history");
    const impacted = thread ? [thread] : (row.dataset.widowStop ?? "").split(" ");
    const marked = threads.filter((name) =>
      impacted.includes(name) &&
      row.querySelector(`svg path[data-widow-thread="${name}"]`));
    const notesOnly = marked.length === 0;
    if (track >= 0 && index === spans[track][0]) {
      const profile = profiles.get(thread).cloneNode(true);
      profile.className = "seven-profile";
      profile.style.setProperty("--profile-lane", lane(index, track) / 100);
      row.append(profile);
      row.classList.add("seven-introduction");
      row.style.setProperty("--dot-y", `${introductionDotHeight}%`);
    }

    if (index === 0) {
      row.classList.add("seven-opening");
      row.style.setProperty("--dot-y", `${firstDotHeight}%`);
    }
    const entryCopy = rightSideCopy[row.id] ?? [];
    const hasContextDetails = notesOnly && row.id !== "war-ends";
    const copy = document.createElement("div");
    copy.className = "seven-event-copy";
    const hasContextHeading = stickyLaw || historyTitle || hasContextDetails;
    if (hasContextHeading) {
      const contextHeading = document.createElement("h3");
      contextHeading.className = "seven-context-heading";
      contextHeading.textContent = (rightSideCopy[row.id]?.[0] ?? lawLabel ?? row.dataset.stickyLaw ?? historyTitle) || title;
      copy.append(contextHeading);
    }
    if (lawLabel) row.classList.add("seven-law");
    if (stickyLaw) {
      lawCaptions.push({ row, marker: year, date: row.dataset.lawDate ?? recordDate, label: stickyLaw });
    }
    const paragraphs = hasContextHeading && rightSideCopy[row.id] ? entryCopy.slice(1) : entryCopy;
    if (paragraphs.length) {
      const narrative = document.createElement("div");
      narrative.className = "seven-narration";
      for (const paragraph of paragraphs) {
        const text = document.createElement("p");
        text.textContent = paragraph;
        narrative.append(text);
      }
      copy.append(narrative);
    }
    const symbol = historical ? "history" : eventSymbol(row.id);
    const widowDeath = index === deathPositions[thread];
    const widowMarker = index === spans[track]?.[0] || widowDeath;
    const widowKind = widowDeath ? "death" : "widow";
    const kind = lawLabel ? "law" : widowMarker && !historical ? widowKind : symbol;
    const labelThread = thread ?? (marked.length === 1 ? marked[0] : undefined);
    const obstacle = row.querySelector(".seven-threads .seven-claim-obstacle");
    const continuation = thread && row.querySelector(`.seven-threads .seven-file-after[data-widow-thread="${thread}"]`);

    if (copy.childElementCount) {
      year.className = "seven-year";
      year.textContent = recordDate;
      copy.prepend(year);
      // A bend or dashed thread identifies the main story beat when no milestone symbol applies.
      if (kind === "story" && obstacle) {
        labelInline(year, "obstacle", obstacle.dataset.widowThread);
      } else if (kind === "story" && continuation) {
        labelInline(year, "continuation", thread);
      } else {
        labelInline(year, kind, labelThread);
      }
      row.append(copy);
    }
    if (row.id === "war-ends") return;

    let hoverExit;
    const keepOpen = () => window.clearTimeout(hoverExit);
    const leave = () => {
      keepOpen();
      hoverExit = window.setTimeout(() => {
        if (openRecord?.panel === panel && !openRecord.pinned && !containsRecord(document.activeElement)) closeRecord();
      }, 250);
    };
    const trigger = document.createElement("button");
    const dotPositions = marked.map((name) => lane(index, threads.indexOf(name)));
    const left = dotPositions[0] ?? 50;
    const right = dotPositions.at(-1) ?? left;
    trigger.type = "button";
    trigger.dataset.eventSymbol = widowMarker ? "widow" : symbol;
    if (kind !== "story" || (!obstacle && !continuation)) {
      recordYear.append(" ", eventLabel(kind, labelThread));
    }
    if (widowMarker && historical) recordYear.append(" ", eventLabel(widowKind, thread));
    if (obstacle) recordYear.append(" ", eventLabel("obstacle", obstacle.dataset.widowThread));
    if (continuation) recordYear.append(" ", eventLabel("continuation", thread));
    trigger.setAttribute("aria-label", `${recordDate} · ${notesOnly ? lawLabel ?? title : title}`);
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", panel.id);
    if (marked.length > 1) {
      trigger.className = "seven-dot-group";
      trigger.style.setProperty("--group-start", `${left}%`);
      trigger.style.setProperty("--group-span", `${right - left}%`);
      marked.forEach((name, dotIndex) => {
        const dot = symbol === "benefit" ? benefitIcon.cloneNode(true) : document.createElement("span");
        dot.classList.add("seven-group-dot");
        dot.dataset.widowThread = name;
        dot.setAttribute("aria-hidden", "true");
        dot.style.setProperty("--group-dot-progress", (dotPositions[dotIndex] - left) / (right - left));
        trigger.append(dot);
      });
    } else if (marked.length === 1) {
      trigger.className = "seven-dot";
      trigger.dataset.widowThread = marked[0];
      trigger.style.setProperty("--dot-x", `${left}%`);
      if (symbol === "benefit") {
        const icon = benefitIcon.cloneNode(true);
        trigger.append(icon);
      }
    } else {
      trigger.className = "seven-context-rail";
    }
    marker.append(trigger);
    row.append(panel);
    const containsRecord = (target) => trigger.contains(target) || panel.contains(target);
    const record = { button: trigger, panel, row, contains: containsRecord, x: (left + right) / 200, pinned: false };
    event.record = record;
    trigger.addEventListener("pointerenter", (pointer) => {
      if (pointer.pointerType !== "mouse") return;
      keepOpen();
      showRecord(record);
    });
    trigger.addEventListener("pointerleave", leave);
    trigger.addEventListener("focus", () => showRecord(record));
    trigger.addEventListener("click", () => {
      if (openRecord === record && record.pinned) closeRecord();
      else showRecord(record, true);
    });
    panel.addEventListener("pointerenter", keepOpen);
    panel.addEventListener("pointerleave", leave);
    panel.addEventListener("toggle", (event) => {
      if (openRecord === record && event.target.open) record.pinned = true;
    }, true);
    row.addEventListener("focusout", (event) => {
      if (openRecord?.panel === panel && !containsRecord(event.relatedTarget)) closeRecord();
    });
  });

  const fireRecord = document.getElementById("early-pension-files-record");
  const certificateDatesDetails = document.createElement("details");
  certificateDatesDetails.className = "chronology-support";
  const certificateDatesSummary = document.createElement("summary");
  certificateDatesSummary.textContent = "Certificate Dates in the Dataset";
  certificateDatesDetails.append(
    certificateDatesSummary,
    story.querySelector(".chronology-analysis-note"),
    story.querySelector(".period-chart-note"),
  );
  fireRecord.append(certificateDatesDetails);
  const lawRecord = document.getElementById("law-1878-record");
  const lawHistory = story.querySelector("#law-history");
  lawRecord.append(lawHistory);
  // The scanned excerpts supersede the full-view galleries in these cards.
  const recordScans = new Map(
    [...document.getElementById("seven-record-scans").content.children]
      .map((scans) => [scans.dataset.recordRow, scans]),
  );

  function recordSource(link) {
    const url = new URL(link.href);
    const page = new URLSearchParams(url.hash.slice(1)).get("page");
    if (url.hostname === "catalog.archives.gov") {
      const file = url.pathname.match(/^\/id\/(\d+)\/?$/)?.[1];
      if (file) return { document: `nara:${file}`, page: url.searchParams.get("objectPage") };
    }
    if (url.hostname === "huggingface.co" && url.pathname.startsWith("/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/")) {
      const file = url.pathname.match(/\/(\d+)\.pdf$/i)?.[1];
      if (file) return { document: `nara:${file}`, page };
    }
    if (/\.pdf$/i.test(url.pathname)) return { document: `${url.origin}${url.pathname}${url.search}`, page };
    return { document: url.href, page: null };
  }

  story.querySelectorAll(".seven-record").forEach((panel) => {
    const scans = recordScans.get(panel.closest(".seven-event").id);
    if (scans) {
      panel.querySelectorAll(".timeline-source-pages, .wc-certificates").forEach((gallery) => gallery.remove());
      panel.append(scans.cloneNode(true));
    }
    const citationContainers = new Set();
    const scanLink = panel.querySelector(".seven-record-scans a[href]");
    const sources = scanLink ? [recordSource(scanLink)] : [];
    panel.querySelectorAll('a[href]:not([href^="#"], .seven-record-scans a, .seven-record-testimony a)').forEach((link) => {
      if (link.hasAttribute("data-record-source")) {
        const source = recordSource(link);
        const repeated = sources.some((other) => other.document === source.document &&
          (!source.page || !other.page || other.page === source.page));
        if (!repeated) {
          sources.push(source);
          return;
        }
      }
      if (link.matches(".timeline-source-page > a")) {
        link.replaceWith(link.querySelector("img"));
      } else if (link.matches(".wc-certificate-scan")) {
        link.parentElement.querySelector("figcaption")?.remove();
        link.replaceWith(link.querySelector("img"));
      } else if (link.matches(".law-timeline > a")) {
        const content = document.createElement("div");
        content.append(...link.childNodes);
        link.replaceWith(content);
      } else {
        citationContainers.add(link.parentElement);
        link.remove();
      }
    });
    citationContainers.forEach((container) => {
      while (container.lastChild?.nodeType === Node.TEXT_NODE) {
        const text = container.lastChild;
        text.data = text.data.replace(/[\s·]+$/, "");
        if (text.data) break;
        text.remove();
      }
      if (container.matches("p") && !container.textContent.trim() && !container.children.length) {
        container.remove();
      }
    });
    panel.querySelectorAll("details.chronology-support").forEach((details) => {
      if (details.children.length === 1) details.remove();
    });
  });

  events.forEach((event) => {
    if (!event.record) return;
    const { button, panel } = event.record;
    if (button.matches(".seven-context-rail") && !panel.querySelector("p:not(.seven-record-year), img, details, a[href]")) {
      button.remove();
      panel.remove();
      delete event.record;
    }
  });

  const ending = document.createElement("p");
  ending.className = "seven-duration";
  ending.innerHTML = "<strong>53 years</strong>\n<span>From her benefit start date to her death.</span>";
  const estherEnding = document.querySelector("#esther-1906 .seven-narration");
  const finalSentence = document.createElement("p");
  finalSentence.textContent = "She was the last Revolutionary War widow on the Pension Bureau’s roll.";
  estherEnding.append(ending, finalSentence);
  masthead.hidden = true;
  masthead.removeAttribute("id");
  story.querySelector(".story-prologue").id = "top";
  timelineHeading.hidden = false;
  story.classList.add("seven-story");

  const anchoredRows = events.flatMap((event, index) => {
    const { row } = event;
    const hasCopy = Boolean(row.querySelector(":scope > .seven-event-copy"));
    return (hasCopy || event.record) && !row.classList.contains("seven-introduction") &&
      row.id !== "esther-1906" ? [{ event, index, hasCopy }] : [];
  });
  function alignThreadAnchors() {
    const anchors = anchoredRows.map(({ event: { row, record }, hasCopy }) => {
      const field = row.querySelector(":scope > .seven-threads").getBoundingClientRect();
      let lead = parseFloat(getComputedStyle(row).gridTemplateRows);
      if (!hasCopy) {
        const marker = record.button.getBoundingClientRect();
        lead = marker.top + marker.height / 2 - field.top;
      }
      return field.height > 0 && Number.isFinite(lead) ? lead / field.height * 100 : 50;
    });
    anchoredRows.forEach((item, rowIndex) => {
      const anchor = anchors[rowIndex];
      if (item.anchor === anchor) return;
      drawThreads(item.event, item.index, anchor);
      item.anchor = anchor;
    });
  }
  alignThreadAnchors();
  const threadLayout = new ResizeObserver(alignThreadAnchors);
  anchoredRows.forEach(({ event }) => threadLayout.observe(event.row));

  const threadName = document.createElement("span");
  threadName.className = "seven-thread-name";
  threadName.hidden = true;
  threadName.setAttribute("aria-hidden", "true");
  story.append(threadName);

  let threadNameWidth = 0;
  function hideThreadName() {
    threadName.hidden = true;
  }

  story.addEventListener("pointermove", (event) => {
    const thread = event.pointerType === "mouse"
      ? event.target.closest(".seven-threads path")?.dataset.widowThread
      : undefined;
    if (!thread) {
      hideThreadName();
      return;
    }

    if (threadName.hidden || threadName.dataset.widowThread !== thread) {
      threadName.dataset.widowThread = thread;
      threadName.textContent = profiles.get(thread).querySelector("h2").textContent;
      threadName.hidden = false;
      threadNameWidth = threadName.offsetWidth;
    }
    const x = Math.min(event.clientX + 14, document.documentElement.clientWidth - threadNameWidth - 8);
    const y = Math.max(18, Math.min(event.clientY, window.innerHeight - 18));
    threadName.style.left = `${x}px`;
    threadName.style.top = `${y}px`;
  });
  story.addEventListener("pointerleave", hideThreadName);
  window.addEventListener("scroll", hideThreadName, { passive: true });

  const lawCaption = document.createElement("div");
  lawCaption.className = "seven-law-caption";
  const lawCopy = document.createElement("div");
  const lawYear = document.createElement("span");
  lawYear.className = "seven-law-caption-year";
  const lawName = document.createElement("span");
  lawName.className = "seven-law-caption-name";
  lawCopy.append(lawYear, lawName);
  lawCaption.append(lawCopy);
  story.prepend(lawCaption);

  const conclusion = story.querySelector("#story-conclusion");
  let activeLaw;
  let lawCaptionFrame = 0;
  function updateLawCaption() {
    const viewportHeight = window.innerHeight;
    const openBounds = openRecord?.panel.getBoundingClientRect();
    const visibleRecordPosition = openBounds && openBounds.bottom > 0 && openBounds.top < viewportHeight
      ? position.get(openRecord.row.id) : undefined;
    const readingLine = viewportHeight / 2;
    let latestLaw;
    let nextDateTop = Infinity;
    for (const law of lawCaptions) {
      const { top } = law.marker.getBoundingClientRect();
      // An open record keeps the context of its own timeline row, even if the next law is on screen.
      const isAhead = visibleRecordPosition === undefined
        ? top > readingLine : position.get(law.row.id) > visibleRecordPosition;
      if (isAhead) {
        nextDateTop = top;
        break;
      }
      latestLaw = law;
    }
    if (latestLaw !== activeLaw) {
      activeLaw?.row.removeAttribute("data-law-stuck");
      if (latestLaw) {
        const dateLabel = latestLaw.row.hasAttribute("data-sticky-law") ? "Private Act of" : "Law of";
        lawYear.textContent = `${dateLabel} ${latestLaw.date}`;
        lawName.textContent = latestLaw.label;
      }
      activeLaw = latestLaw;
    }
    const captionBottom = lawCaption.getBoundingClientRect().bottom;
    const nextSectionTop = visibleRecordPosition === undefined
      ? Math.min(nextDateTop, conclusion.getBoundingClientRect().top) : Infinity;
    const showCaption = Boolean(activeLaw) && nextSectionTop > captionBottom;
    lawCaption.toggleAttribute("data-active", showCaption);
    if (activeLaw) {
      const inlineTop = activeLaw.marker.getBoundingClientRect().top;
      activeLaw.row.toggleAttribute("data-law-stuck", showCaption && inlineTop < captionBottom);
    }
  }

  function queueLawCaption() {
    if (!lawCaptionFrame) {
      lawCaptionFrame = requestAnimationFrame(() => {
        lawCaptionFrame = 0;
        updateLawCaption();
      });
    }
  }

  window.addEventListener("scroll", queueLawCaption, { passive: true });
  window.addEventListener("resize", queueLawCaption);
  new ResizeObserver(queueLawCaption).observe(story);
  queueLawCaption();

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openRecord) {
      event.preventDefault();
      closeRecord(true);
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (openRecord && !openRecord.contains(event.target)) closeRecord();
  });
  const landsBelowCaption = (row) =>
    ["pamela-certificate", "rebecca-revision"].includes(row.id) || lawCaptions.some((law) => law.row === row);
  const openLinkedRecord = () => {
    const target = document.getElementById(location.hash.slice(1));
    const event = events.find(({ row }) => row === target || row.contains(target));
    if (!event?.record) return;
    event.row.scrollIntoView({ block: "start", behavior: "instant" });
    showRecord(event.record, true);
    if (landsBelowCaption(event.row) && (target === event.row || target === event.record.panel)) {
      updateLawCaption();
      const date = event.row.querySelector(".seven-event-copy > .seven-year");
      if (date && lawCaption.hasAttribute("data-active")) {
        const offset = lawCaption.getBoundingClientRect().bottom + 16;
        window.scrollBy({ top: date.getBoundingClientRect().top - offset, behavior: "instant" });
      }
    } else if (target !== event.row && target.getClientRects().length) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    }
    fitOpenRecord();
    updateLawCaption();
  };
  window.addEventListener("hashchange", openLinkedRecord);
  window.addEventListener("pension:plot-layout-ready", () => {
    const target = document.getElementById(location.hash.slice(1));
    if (!openRecord?.row.contains(target)) return;
    if (landsBelowCaption(openRecord.row)) openLinkedRecord();
  });
  if (location.hash) openLinkedRecord();
}

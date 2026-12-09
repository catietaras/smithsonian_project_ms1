(() => {
  const options = new URLSearchParams(location.search);
  if (options.has("preview") || ["full", "presentation"].includes(options.get("view"))) return;

  const story = document.querySelector(".story-chronology");
  const timelineTitle = story.querySelector("#seven-timeline-title");
  const benefitIcon = story.querySelector("#seven-benefit-symbol").content.firstElementChild;
  const eventLabels = {
    widow: "Widow’s story",
    story: "Event in her story",
    history: "Historical event",
    law: "Change in pension laws",
    obstacle: "Obstacle in the pension process",
    benefit: "Benefits began to count",
    filing: "Claim filed",
    certificate: "Certificate issued",
    continuation: "Pension record continues after death",
  };

  function eventLabel(kind, thread) {
    const label = document.createElement("span");
    label.className = "seven-event-type";
    if (thread) label.dataset.widowThread = thread;
    const symbol = kind === "benefit" ? benefitIcon.cloneNode(true) : document.createElement("span");
    symbol.classList.add("seven-event-symbol");
    symbol.dataset.eventSymbol = kind;
    symbol.setAttribute("aria-hidden", "true");
    label.append(symbol, eventLabels[kind]);
    return label;
  }

  function labelInline(copy, kind, thread) {
    const year = copy.querySelector(":scope > .seven-year");
    const metadata = year ?? document.createElement("span");
    if (!year) {
      metadata.className = "seven-year";
      metadata.classList.add("seven-type-only");
      copy.prepend(metadata);
    }
    metadata.classList.add("seven-inline-meta");
    metadata.append(" ", eventLabel(kind, thread));
  }
  const profiles = new Map(
    [...document.getElementById("seven-introductions").content.children]
      .map((profile) => [profile.dataset.widowThread, profile]),
  );
  const lawLabels = {
    "law-in-opening": "Half pay for widows of officers who died in service",
    "law-1792": "Congress reopens early half-pay claims",
    "law-scroll-1836": "Widows who married before their husbands finished serving can apply",
    "law-1837": "Women widowed a second time can apply",
    "law-1838": "Some widows who married after their husbands served can apply",
    "law-1842": "Another way to apply after remarriage",
    "chloe-renewal": "Congress renews earlier pensions",
    "law-1844-extension": "Congress extends pensions for four years",
    "law-1848": "Congress moves the marriage cutoff to Jan. 2, 1800",
    "law-1853": "Congress drops the marriage cutoff for Army widows",
    "law-1855": "Navy widows can qualify regardless of marriage date",
    "law-1878": "Shorter military service can qualify",
  };
  const lawCaptions = [];
  const sentences = {
    "walden-fort-griswold": "Mary and Andrew had been married less than eight months when he was killed defending Fort Griswold.",
    "war-ends": "The Revolutionary War ended. Most of these women still had decades to wait before they could apply.",
    "early-pension-files": "The fire appears to have destroyed some of the earliest pension records.",
    "damon-marriage": "Esther was 21 when she married Noah. He was around 75. Her mother said Esther worked to support herself.",
    "oakley-second-widowhood": "Catharine’s accounts give different years for when she lost her second husband. Both put his death before the 1836 law.",
    "law-1837": "Mary and Catharine had both lost their second husbands before the cutoff. They could now apply.",
    "walden-first-certificate": "Mary applied 55 years and seven months after Andrew died. A witness said friends and the town were helping her get by.",
    "widow-comparison": "Dinah filed in March. Her award counted back to 1831.",
    "rebecca-first-certificate": "Rebecca’s first certificate set her pension at $260 a year.",
    "law-1838": "Chloe could apply for five years of benefits counting back to March 1836.",
    "pamela-proof": "Witnesses disagreed on how long Samuel served. A Senate committee reported that the Pension Office had put Pamela’s claim on hold.",
    "chloe-lapse": "Chloe’s first pension ran out. The break marks roughly two years without coverage.",
    "dinah-dies": "Dinah died. The Pension Office later noted that she was paid through that day.",
    "chloe-renewal": "Chloe’s coverage resumed on March 4.",
    "pamela-dies": "Pamela died while her claim was still pending.",
    "law-1848": "Women who qualified could keep the pension as long as they remained widows.",
    "pamela-certificate": "Pamela’s certificate came six years after she died. It named her five surviving children. Her benefits counted through her death. The file gives no payment date.",
    "law-1853": "Esther married too late to qualify under the earlier laws. This change let her apply after Noah died.",
    "esther-certificate": "The first plot starts with the February law. Esther’s roll counts from Noah’s death on July 2, just under three years before her certificate.",
    "oakley-second-award": "Catharine received a second pension for William Oakley’s service. Officials deducted what she’d already been paid for the years the two awards overlapped.",
    "rebecca-revision": "New service records raised Rebecca’s pension to $480 a year for the same period. The correction came 39 years after she died. The file gives no payment date for her heirs.",
    "esther-1905": "Congress passed a law just for Esther. Her pension doubled from $12 to $24 a month.",
    "esther-1906": "The seven widow pension stories span 131 years, from the day Esther’s future husband began serving to the day she died at 92.",
  };
  const storyNotes = {
    "mccullar-marriage": "Chloe and William married after he said he’d finished serving.",
    "richard-goode-death": "Rebecca remembered Richard dying around 1800. Her certificates say 1807.",
    "backdated-starts": "Dinah, Mary, Pamela, and Rebecca all had benefits counted from this date, years before they filed.",
    "catharine-covered": "Catharine’s first pension counted from the day William Douglass died.",
    "mary-certificate-date": "Mary’s first certificate awarded her $80 a year.",
    "catharine-certificate-date": "Catharine received her first certificate for William Douglass’s service.",
    "oakley-first-award": "The Secretary of War ruled that William Oakley’s own pension wouldn’t reduce Catharine’s first award.",
    "chloe-certificate-date": "Chloe received her first certificate. This is the one in the filing plot.",
    "walden-child-payment": "A Treasury letter says what period a payment for Mary’s child covered. It gives no payment date.",
    "chloe-renewal-certificate": "Chloe received her renewal certificate. The first plot measures the time from when renewed benefits began to count.",
    "chloe-dies": "The National Archives estimates Chloe died between Sept. 4, 1845 and March 4, 1846.",
    "oakley-first-award-revised": "Officials revised Catharine’s first award so it ended when her second began. This is the certificate in the first plot.",
  };
  const recordNotes = {
    "noah-damon-first-service": "",
    "walden-fort-griswold": "Andrew had gone back to defend the fort as a volunteer. Mary said she had no means of support after he died.",
    "mccullar-marriage": "They married in Barre, Massachusetts.",
    "early-pension-files": "The surviving records don’t establish when the first payment was made or how many early awards there were.",
    "richard-goode-death": "Rebecca remembered Richard dying around 1800. Her certificates give 1807.",
    "walden-second-widowhood": "Mary remembered marrying Isaac about four years and five months after Andrew died. She and a witness said Isaac died in September, but gave different days.",
    "backdated-starts": "",
    "oakley-douglass-death": "",
    "catharine-covered": "Her benefits counted from William Douglass’s death.",
    "damon-marriage": "Esther’s mother said the town agreed to support Noah alone and took some of Esther’s savings for his expenses.",
    "oakley-second-widowhood": "In one sworn statement, Catharine said she married William Oakley in 1834 and he died in 1835. In the other, she gave 1833 for the marriage and 1834 for his death.",
    "law-scroll-1836": "Some awards counted back to March 4, 1831. Pamela’s certificate cites Section 3 of the law.",
    "law-1837": "A widow who remarried could apply if her second husband had died by July 4, 1836.",
    "mary-certificate-date": "",
    "catharine-certificate-date": "",
    "walden-first-certificate": "The award was $80 a year.",
    "oakley-first-award": "The first award was $30 a year.",
    "widow-comparison": "Dinah’s award was $105 a year.",
    "rebecca-first-certificate": "An examiner said the award credited Richard with 13 months as a captain.",
    "law-1838": "The marriage cutoff was Jan. 1, 1794.",
    "chloe-certificate-date": "",
    "chloe-first-payment": "",
    "pamela-petition": "She asked for benefits dating back to March 4, 1831.",
    "pamela-proof": "The committee accepted Pamela’s marriage date and found proof of six months of service.",
    "walden-child-payment": "The Treasury letter gives no payment date.",
    "chloe-lapse": "Chloe went about two years without coverage.",
    "pamela-senate-recommendation": "The committee and the Commissioner of Pensions found proof of six months of service.",
    "law-1842": "Women widowed again by the time they applied could claim under the 1838 law.",
    "chloe-renewal": "The law renewed earlier pensions for one year beginning March 4.",
    "chloe-renewal-certificate": "Her renewed benefits counted from March 4, 1843.",
    "law-1844-extension": "The extension counted from March 4, 1844. Chloe marked a receipt on July 27.",
    "chloe-last-payment": "The payment covered benefits through Sept. 4.",
    "chloe-dies": "The National Archives estimates she died between Sept. 4, 1845, when she marked her pension paperwork, and March 4, 1846, when her next payment was due.",
    "law-1848": "The July law covered marriages before Jan. 2, 1800.",
    "pamela-heirs-proof": "Affidavits in Seneca County, New York, established that Pamela died a widow in 1843.",
    "pamela-certificate": "Benefits counted from March 4, 1831, through her death. The file gives no payment date for her children.",
    "law-1853": "A House committee had recommended keeping the cutoff three years earlier. Catharine’s representative later used the new law to ask for an increase.",
    "esther-covered": "The start date in the roll was the day Noah died.",
    "esther-files": "",
    "esther-certificate": "The first plot uses the Feb. 3, 1853 law date. Esther’s roll counts from July 2, 1853.",
    "oakley-second-award": "The Oakley award was $105.27 a year from Feb. 3, 1853, less payments from her first award for the same years. The certificate gives no payment date.",
    "oakley-first-award-revised": "The revision raised her first award to $59.16 a year and ended it when the Oakley award began.",
    "rebecca-revision": "The correction raised her pension from $260 to $480 a year for the same period. The file gives no payment date for her heirs.",
    "esther-1906": "",
  };
  const recordTitles = {
    "backdated-starts": "Benefits begin to count for Dinah, Mary, Pamela, and Rebecca",
    "widow-comparison": "Dinah’s pension certificate",
    "chloe-renewal-certificate": "Chloe’s renewal certificate",
    "pamela-senate-recommendation": "A Senate committee proposes $20 a year",
    "pamela-certificate": "Pamela’s certificate names her children",
    "esther-certificate": "Esther’s pension certificate",
  };
  const benefitStarts = {
    esther: "esther-covered",
    rebecca: "backdated-starts",
    chloe: "chloe-covered",
    catharine: "catharine-covered",
    dinah: "backdated-starts",
    mary: "backdated-starts",
    pamela: "backdated-starts",
  };
  // Each point is [vertical offset from the event dot, horizontal turn].
  // The shapes evoke the documented process; their dimensions carry no time scale.
  const obstacleBends = {
    "law-scroll-1836": { chloe: [[-26, 1], [-13, 3.4], [22, 1.3]] },
    "law-1837": {
      mary: [[-24, 2.3], [22, 1.2]],
      catharine: [[-19, 2.5], [30, 1.7]],
    },
    "pamela-petition": { pamela: [[-27, 2.2], [21, 3.3], [34, 1.5]] },
    "pamela-proof": { pamela: [[-35, 1.5], [-23, 5.8], [-12, 2.8], [12, 6.2], [24, 2.7], [36, 4.3]] },
    "pamela-senate-recommendation": { pamela: [[-28, 3.6], [-13, 1.1], [17, 4.6], [32, 2.2]] },
    "pamela-heirs-proof": { pamela: [[-26, 1.6], [26, 2.7]] },
    "goode-heirs": { rebecca: [[-29, 3.8]] },
    "law-1853": { esther: [[-30, 3.6], [-16, 3.6], [24, 1.7]] },
    "oakley-second-award": { catharine: [[-33, 1.5], [-17, 4.5], [14, 2.6], [28, 4.8]] },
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
  const pamelaTrack = threads.indexOf("pamela");
  const pamelaBenefit = position.get(benefitStarts.pamela);
  const pamelaFiling = position.get("pamela-files");
  const pamelaCertificate = position.get("pamela-certificate");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const firstDotHeight = 23;
  const introductionDotHeight = 26;

  function bendProgress(step, start, end) {
    const progress = Math.max(0, Math.min(1, (step - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  function lane(step, track) {
    const x = 9 + track * 12 + 2.6 * Math.sin(step * 0.43 + track * 0.57);
    if (track !== pamelaTrack || step <= pamelaBenefit || step >= pamelaCertificate) return x;
    // Use row positions for the sweep. The certificate labels give the actual durations.
    const shallow = 5.5 * bendProgress(step, pamelaBenefit, pamelaBenefit + 0.5);
    const deeper = 8 * bendProgress(step, pamelaFiling, pamelaFiling + 0.5);
    const returnToLane = bendProgress(step, pamelaCertificate - 0.65, pamelaCertificate);
    return x + (shallow + deeper) * (1 - returnToLane);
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

  function obstaclePath(top, x, bottom, profile, stretch) {
    const points = [...profile, [0, 0]].sort(([a], [b]) => a - b)
      .map(([offset, depth]) => [x - depth, 50 + offset * stretch]);
    points.unshift([top, 0]);
    points.push([bottom, 100]);
    const line = [`M ${top} 0`];
    for (let i = 1; i < points.length; i += 1) {
      const [previousX, previousY] = points[i - 1];
      const [nextX, nextY] = points[i];
      const controlOffset = (nextY - previousY) * 0.4;
      line.push(`C ${previousX} ${previousY + controlOffset} ${nextX} ${nextY - controlOffset} ${nextX} ${nextY}`);
    }
    return line.join(" ");
  }

  function drawThreads(event, index) {
    const field = threadField("seven-threads");
    const obstacles = event.row.dataset.claimObstacle;
    const obstacleThreads = obstacles === undefined ? [] : obstacles ? obstacles.split(" ") : [event.thread];
    threads.forEach((thread, track) => {
      const [start, end] = spans[track];
      if (index < start || index > end) return;
      const x = lane(index, track);
      const top = lane(index - 0.5, track);
      const bottom = lane(index + 0.5, track);
      const before = `M ${top} 0 C ${top} 21 ${x} 29 ${x} 50`;
      const after = `C ${x} 71 ${bottom} 79 ${bottom} 100`;
      const dashed = index > deathPositions[thread];
      const obstacle = obstacleThreads.includes(thread);
      let line = index === start ? `M ${x} ${introductionDotHeight} V 50` : before;
      if (index !== end) line += ` ${after}`;
      if (obstacle) {
        const profile = obstacleBends[event.row.id]?.[thread] ?? [[-24, 2.3], [23, 1.5]];
        line = obstaclePath(top, x, bottom, profile, sentences[event.row.id] ? 0.3 : 1);
      }
      if (index === 0) {
        line = `M ${x} ${firstDotHeight} V 82 C ${x} 90 ${bottom} 94 ${bottom} 100`;
      }
      const path = threadPath(thread, line);
      if (obstacle) path.classList.add("seven-claim-obstacle");
      const pressure = 1 + 0.09 * Math.sin(index * 0.42 + track * 1.1);
      path.style.setProperty("--seven-ink-pressure", pressure.toFixed(3));
      if (dashed) path.classList.add("seven-file-after");
      if (thread === "chloe" && index >= chloeLapse && index <= chloeRenewal) {
        if (index === chloeLapse) path.setAttribute("d", before);
        else if (index === chloeRenewal) path.setAttribute("d", `M ${x} 50 ${after}`);
        else return;
      }
      if (index === deathPositions[thread] && index !== end) {
        const continuation = path.cloneNode();
        continuation.setAttribute("d", `M ${x} 50 ${after}`);
        continuation.classList.add("seven-file-after");
        path.setAttribute("d", before);
        field.append(continuation);
      }
      field.append(path);
    });
    event.row.prepend(field);
  }

  let openRecord;
  function closeRecord(restoreFocus = false) {
    if (!openRecord) return;
    const { button, panel } = openRecord;
    if (restoreFocus && panel.contains(document.activeElement)) button.focus();
    openRecord = null;
    button.setAttribute("aria-expanded", "false");
    panel.hidden = true;
  }

  function showRecord(record, pinned = false) {
    if (openRecord?.pinned && openRecord !== record && !pinned) return;
    if (openRecord !== record) closeRecord();
    openRecord = record;
    record.pinned = pinned || (record.pinned && !record.panel.hidden);
    record.button.setAttribute("aria-expanded", "true");
    record.panel.style.setProperty("--record-x", record.x);
    record.panel.hidden = false;
  }

  const monthAndDay = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  let previousYear;
  let previousDate;
  events.forEach((event, index) => {
    const { row, thread, year, heading } = event;
    const caption = year.textContent.trim();
    const lawLabel = lawLabels[row.id];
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
    const recordDate = [datedDay, caption].filter(Boolean).join(", ");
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
    if (recordTitles[row.id]) heading.textContent = recordTitles[row.id];
    if (row.id in recordNotes) {
      panel.querySelectorAll("p:not(.seven-record-year)").forEach((paragraph) => paragraph.remove());
      const note = recordNotes[row.id];
      if (note) {
        const paragraph = document.createElement("p");
        paragraph.textContent = note;
        heading.after(paragraph);
      }
    }
    panel.querySelector(".widow-start-percentile")?.classList.add("seven-legacy-marker");
    year.className = "seven-year";
    year.textContent = caption;
    year.setAttribute("aria-hidden", "true");

    const marker = document.createElement("div");
    marker.className = "seven-marker";
    const track = threads.indexOf(thread);
    row.append(marker);
    row.hidden = false;
    row.classList.add("seven-event");
    drawThreads(event, index);

    const historical = row.hasAttribute("data-historical-event");
    const historyLabel = row.dataset.historicalEvent;
    if (historical) row.classList.add("seven-history");
    const impacted = thread ? [thread] : (row.dataset.widowStop ?? "").split(" ");
    const marked = threads.filter((name) =>
      impacted.includes(name) &&
      row.querySelector(`svg path[data-widow-thread="${name}"]`));
    const notesOnly = marked.length === 0;
    const calendarYear = caption.match(/^(?:c\.\s+)?(\d{4})$/)?.[1];
    const repeatsYear = calendarYear !== undefined && calendarYear === previousYear;
    const shortDate = repeatsYear && (!fullDay || fullDay !== previousDate) ? datedDay : "";
    const inlineDates = row.hasAttribute("data-inline-dates");
    year.hidden = Boolean(historyLabel) || repeatsYear || inlineDates;
    previousYear = calendarYear;
    previousDate = fullDay;
    if (notesOnly) year.remove();
    if (track >= 0 && index === spans[track][0]) {
      const profile = profiles.get(thread).cloneNode(true);
      profile.className = "seven-profile";
      if (!year.hidden) profile.prepend(year);
      profile.style.setProperty("--profile-lane", lane(index, track) / 100);
      row.append(profile);
      row.classList.add("seven-introduction");
      row.style.setProperty("--dot-y", `${introductionDotHeight}%`);
    }

    if (index === 0) {
      row.classList.add("seven-opening");
      row.style.setProperty("--dot-y", `${firstDotHeight}%`);
    }
    if (historyLabel) {
      const label = document.createElement("div");
      label.className = "seven-history-heading";
      const [date, eventTitle] = historyLabel.split(" · ", 2);
      label.append(date, " ", eventLabel("history"), " · ", eventTitle);
      row.append(label);
    }

    const lineNote = storyNotes[row.id] ?? row.dataset.lineNote;
    const sentence = sentences[row.id];
    const hasContextDetails = notesOnly && row.id !== "war-ends";
    const copy = document.createElement("div");
    copy.className = "seven-event-copy";
    let contextHeading;
    if (lawLabel || hasContextDetails) {
      contextHeading = document.createElement("h3");
      contextHeading.className = "seven-context-heading";
      copy.append(contextHeading);
    }
    if (lawLabel) {
      row.classList.add("seven-law");
      contextHeading.textContent = lawLabel;
      lawCaptions.push({ id: row.id, copy, year: caption, label: lawLabel });
    }
    if (sentence || lineNote) {
      const narrative = document.createElement("div");
      narrative.className = sentence ? "seven-narration" : "seven-narration seven-line-note";
      const text = document.createElement("p");
      text.textContent = sentence ?? lineNote;
      narrative.append(text);
      const waits = panel.querySelector("[data-timeline-waits]");
      if (waits) {
        waits.querySelectorAll("[data-right-duration], [data-right-label]").forEach((value) => {
          value.textContent = value.dataset.rightDuration ?? value.dataset.rightLabel;
        });
        waits.hidden = false;
        waits.classList.add("seven-wait-comparison");
        narrative.prepend(waits);
      }
      copy.append(narrative);
      if (sentence) row.classList.add("seven-beat");
    }
    const symbol = historical ? "history" : eventSymbol(row.id);
    const widowMarker = index === spans[track]?.[0] || index === deathPositions[thread];
    const kind = lawLabel ? "law" : widowMarker && !historical ? "widow" : symbol;
    const labelThread = thread ?? (marked.length === 1 ? marked[0] : undefined);
    const obstacle = row.querySelector(".seven-threads .seven-claim-obstacle");
    const continuation = thread && row.querySelector(`.seven-threads .seven-file-after[data-widow-thread="${thread}"]`);

    if (copy.childElementCount) {
      const date = repeatsYear ? shortDate : recordDate;
      if (date && !year.closest(".seven-profile") && !inlineDates) {
        year.textContent = date;
        year.hidden = false;
        year.removeAttribute("aria-hidden");
        copy.prepend(year);
      }
      // A bend or dashed thread identifies the main story beat when no milestone symbol applies.
      if (kind === "story" && obstacle) {
        labelInline(copy, "obstacle", obstacle.dataset.widowThread);
      } else if (kind === "story" && continuation) {
        labelInline(copy, "continuation", thread);
      } else {
        labelInline(copy, kind, labelThread);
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
    const left = dotPositions[0] ?? 0;
    const right = dotPositions.at(-1) ?? left;
    trigger.type = "button";
    trigger.dataset.eventSymbol = widowMarker ? "widow" : symbol;
    recordYear.append(" ", eventLabel(kind, labelThread));
    if (widowMarker && historical) recordYear.append(" ", eventLabel("widow", thread));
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
      trigger.className = "seven-context-trigger";
      trigger.textContent = lawLabel ?? title;
      contextHeading.replaceChildren(trigger);
      heading.hidden = true;
      copy.append(panel);
    }
    if (!notesOnly) {
      marker.append(trigger, panel);
    }
    const containsRecord = (target) => trigger.contains(target) || panel.contains(target);
    const record = { button: trigger, panel, contains: containsRecord, x: `${(left + right) / 2}%`, pinned: false };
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
    row.addEventListener("focusout", (event) => {
      if (openRecord?.panel === panel && !containsRecord(event.relatedTarget)) closeRecord();
    });
  });

  const fireRecord = document.getElementById("early-pension-files-record");
  const certificateDatesDetails = document.createElement("details");
  certificateDatesDetails.className = "chronology-support";
  const certificateDatesSummary = document.createElement("summary");
  certificateDatesSummary.textContent = "Certificate dates in the dataset";
  certificateDatesDetails.append(certificateDatesSummary, story.querySelector(".chronology-analysis-note"));
  fireRecord.append(certificateDatesDetails);
  const lawRecord = document.getElementById("law-1878-record");
  const lawHistory = story.querySelector("#law-history");
  lawHistory.querySelector("summary").after(story.querySelector(".period-chart-note"));
  lawRecord.append(lawHistory);

  story.querySelectorAll(".seven-record").forEach((panel) => {
    const citationContainers = new Set();
    panel.querySelectorAll('a[href]:not([href^="#"])').forEach((link) => {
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
    const { button, panel } = event.record ?? {};
    if (button?.matches(".seven-context-trigger") && !panel.querySelector("p:not(.seven-record-year), img, details, a[href]")) {
      button.replaceWith(button.textContent);
      panel.remove();
      delete event.record;
    }
  });

  const ending = document.createElement("p");
  ending.className = "seven-duration";
  ending.innerHTML = "<strong>53 years</strong>\n<span>From the start date on Esther’s pension roll to her death.</span>";
  const estherEnding = document.querySelector("#esther-1906 .seven-narration");
  const finalSentence = document.createElement("p");
  finalSentence.textContent = "She was the last Revolutionary War widow on the Pension Bureau’s roll.";
  estherEnding.prepend(ending);
  estherEnding.append(finalSentence);
  masthead.hidden = true;
  masthead.removeAttribute("id");
  story.querySelector(".story-prologue").id = "top";
  timelineTitle.hidden = false;
  story.classList.add("seven-story");

  const lawCaption = document.createElement("div");
  lawCaption.className = "seven-law-caption";
  const lawLink = document.createElement("a");
  const lawYear = document.createElement("span");
  lawYear.className = "seven-law-caption-year";
  const lawName = document.createElement("span");
  lawName.className = "seven-law-caption-name";
  lawLink.append(lawYear, lawName);
  lawCaption.append(lawLink);
  story.prepend(lawCaption);

  const conclusion = story.querySelector("#story-conclusion");
  let activeLaw;
  let lawCaptionFrame = 0;
  function updateLawCaption() {
    lawCaptionFrame = 0;
    let latestLaw;
    let nextLawTop = Infinity;
    for (const law of lawCaptions) {
      const { top, bottom } = law.copy.getBoundingClientRect();
      if (bottom > 0) {
        nextLawTop = top;
        break;
      }
      latestLaw = law;
    }
    if (latestLaw && latestLaw !== activeLaw) {
      lawLink.href = `#${latestLaw.id}`;
      const dateLabel = latestLaw.year.includes("–") ? "Laws of" : "Law of";
      lawYear.textContent = `${dateLabel} ${latestLaw.year}`;
      lawName.textContent = latestLaw.label;
    }
    activeLaw = latestLaw;
    // Measure the wrapped caption so it clears before the next law reaches it.
    const captionBottom = lawCaption.getBoundingClientRect().bottom;
    const nextSectionTop = Math.min(nextLawTop, conclusion.getBoundingClientRect().top);
    lawCaption.toggleAttribute("data-active", Boolean(activeLaw) && nextSectionTop > captionBottom);
  }

  function queueLawCaption() {
    if (!lawCaptionFrame) lawCaptionFrame = requestAnimationFrame(updateLawCaption);
  }

  window.addEventListener("scroll", queueLawCaption, { passive: true });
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
  const openLinkedRecord = () => {
    const target = document.getElementById(location.hash.slice(1));
    const event = events.find(({ row }) => row === target || row.contains(target));
    if (!event?.record) return;
    showRecord(event.record, true);
    // A deep link can point into record content that was previously hidden.
    (target === event.row ? event.row : target).scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", openLinkedRecord);
  if (location.hash) openLinkedRecord();
})();

(() => {
  const options = new URLSearchParams(location.search);
  if (options.has("preview") || ["full", "presentation"].includes(options.get("view"))) return;

  const story = document.querySelector(".story-chronology");
  const timelineHeading = story.querySelector(".seven-timeline-heading");
  const benefitIcon = story.querySelector("#seven-benefit-symbol").content.firstElementChild;
  const eventLabels = {
    widow: "Widow",
    story: "Event in her story",
    history: "Historical event",
    law: "Change in pension laws",
    obstacle: "Obstacle in the pension process",
    benefit: "Benefit Start Date",
    filing: "Application filed",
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

  function labelInline(date, kind, thread) {
    date.classList.add("seven-inline-meta");
    date.append(" ", eventLabel(kind, thread));
  }
  const profiles = new Map(
    [...document.getElementById("seven-introductions").content.children]
      .map((profile) => [profile.dataset.widowThread, profile]),
  );
  const lawLabels = {
    "law-in-opening": "Half pay for widows of officers who died in service",
    "law-1792": "Congress reopens early half-pay claims",
    "law-scroll-1836": "Widows who married before their husbands’ last period of qualifying service ended can apply",
    "law-1837": "Women widowed a second time can apply",
    "law-1838": "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
    "law-1842": "Another way to apply after remarriage",
    "chloe-renewal": "Congress renews benefits for eligible widows for one year",
    "law-1844-extension": "Congress extends the 1843 renewal for four more years",
    "law-feb-1848": "Qualifying pensions can last through widowhood",
    "law-1848": "Congress widens eligibility to marriages through Jan. 1, 1800",
    "law-1853": "Congress drops the marriage cutoff for Army widows",
    "law-1855": "Navy widows can qualify regardless of marriage date",
    "law-1878": "Shorter military service can qualify",
  };
  const stickyLawLabels = {
    "law-in-opening": "Widows of qualifying officers who died in service could receive seven years of half pay.",
    "law-1792": "Congress reopens eligible half-pay claims for two years.",
    "law-1837": "Women whose second husbands had died by July 4, 1836 could apply based on their first husbands’ service.",
    "law-1838": "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
    "law-1842": "Women whose second husbands had died by the time they applied could claim under the 1838 law.",
    "law-1844-extension": "In 1843, Congress restored expired widow pensions for one year. The 1844 law added four more years, starting March 4, 1844.",
    "law-feb-1848": "Widows who married before 1794 could receive a pension while widowed if they could prove their husbands had served at least six months in the Revolutionary War.",
    "law-1853": "Congress removes the marriage cutoff for widows of Revolutionary Army veterans.",
    "law-1855": "Congress removes the marriage cutoff for widows of Revolutionary Navy veterans.",
    "law-1878": "A widow could qualify if her husband had served fourteen days or taken part in a military engagement.",
    "esther-1905": "Congress doubles Esther Damon’s pension, from $12 to $24 a month.",
  };
  const lawCaptions = [];
  const sentences = {
    "walden-fort-griswold": "Mary Walden said she had no means of support when Andrew was killed defending Fort Griswold. At the time, the pension provision covered only qualifying officers’ widows.",
    "war-ends": "The Revolutionary War ended. Congress would take decades to widen pension eligibility for veterans’ widows.",
    "early-pension-files": "The fire appears to have destroyed some of the earliest pension records.",
    "damon-marriage": "Esther was 21 when she married Noah. He was around 75. Her mother said Esther worked to support herself.",
    "law-scroll-1836": "Dinah Van Cleef and Pamela Allen had married men who served after their weddings. Both could claim under the new law, and both had benefits counted back to 1831.",
    "law-1837": "Mary Walden and Catharine Oakley could apply after being widowed twice. Mary had been in her second widowhood for nearly 12 years when the law changed. Her certificate was issued 59 days after she filed.",
    "widow-comparison": "Dinah’s certificate took 140 days from filing and counted benefits back more than six years to 1831.",
    "rebecca-first-certificate": "Rebecca Goode’s first certificate was issued 412 days after she filed. That’s the gap in the second chart.",
    "law-1838": "Chloe McCullar had married after William finished serving. Once the law covered marriages like hers, she could apply for five years of benefits.",
    "pamela-proof": "Pamela Allen turned to Congress after the Pension Office put her claim on hold. Witnesses had given different accounts of how long Samuel served.",
    "chloe-lapse": "Chloe’s first pension ran out. The break marks roughly two years without coverage.",
    "chloe-renewal": "Congress restored Chloe’s coverage for one year. Her renewed benefits counted from March 1843.",
    "law-1844-extension": "Chloe marked a receipt in July 1844 for installments from her one-year renewal. Congress had just extended coverage for four more years.",
    "pamela-dies": "Pamela died while her claim was still pending.",
    "law-feb-1848": "Chloe’s pension had already run out once. She died before the February law, which let qualifying women keep their pensions for as long as they remained widowed.",
    "law-1848": "Esther Damon was 21 when she married Noah in 1835, after the new cutoff. By the time Noah died in 1853, Congress had removed the cutoff for Revolutionary Army widows.",
    "pamela-certificate": "Pamela’s certificate was issued nearly 12½ years after she filed. By then she had been dead for six years, and it named her five surviving children. The certificate was issued in 1849 under the 1836 law.",
    "law-1853": "Dropping the marriage cutoff let Esther apply after Noah died. Catharine’s representative cited the same law to ask for an increase in her first pension.",
    "esther-certificate": "Esther’s own certificate was issued 184 days after she filed.",
    "oakley-second-award": "Catharine received a second pension based on William Oakley’s service. That left officials to sort out the years when her two pensions overlapped.",
    "rebecca-revision": "New service evidence changed Rebecca’s award 39 years after she died. The first chart uses this corrected certificate, nearly 57 years after her benefits began to count.",
    "esther-1905": "The private act raised her pension from $12 to $24 a month, nearly 49 years after her certificate was issued.",
    "esther-1906": "Esther Damon died at 92.",
  };
  const storyNotes = {
    "mccullar-marriage": "Chloe and William married after he said he’d finished serving.",
    "richard-goode-death": "Rebecca’s testimony and certificates give different years for Richard’s death.",
    "backdated-starts": "Dinah, Mary, Pamela, and Rebecca all had benefits counted from this date, years before they filed.",
    "catharine-covered": "Catharine’s first pension counted from the day William Douglass died.",
    "chloe-certificate-date": "Chloe’s first certificate was issued 37 days after she filed. The second chart uses this first award.",
    "chloe-first-payment": "Chloe’s first recorded payment came in May, after her February certificate.",
    "chloe-renewal-certificate": "Chloe’s renewal certificate was issued 444 days after her restored benefits began to count. The first chart follows this renewal.",
    "oakley-first-award-revised": "Officials revised Catharine’s first award so it ended when her second began. The first chart follows that revision, nearly 26 years after the original benefit start. The second chart uses her first certificate from 1837.",
  };
  const recordNotes = {
    "noah-damon-first-service": "",
    "walden-fort-griswold": "Mary and Andrew had been married less than eight months. Andrew had gone back to defend the fort as a volunteer.",
    "early-pension-files": "The surviving records don’t establish when the first payment was made or how many early awards there were.",
    "richard-goode-death": "Rebecca remembered Richard dying around 1800. Her certificates give 1807.",
    "walden-second-widowhood": "Isaac died before the July 1836 cutoff. That mattered when the 1837 amendment let widows like Mary claim through their first husbands.",
    "backdated-starts": "",
    "oakley-douglass-death": "",
    "catharine-covered": "Her pension counted from the day her first husband died. The first chart measures from that date to the 1858 revision.",
    "damon-marriage": "Esther’s mother said the town agreed to support Noah alone and took some of Esther’s savings for his expenses.",
    "oakley-second-widowhood": "Catharine gave different years for William Oakley’s death. Both accounts put it before the July 1836 cutoff, so either date left her eligible under the remarriage rule.",
    "law-scroll-1836": "The law covered qualifying marriages that took place before the husband’s last period of service ended. Chloe’s marriage came after William finished serving. Pamela’s certificate cites Section 3 of this law.",
    "law-1837": "A widow who remarried could apply if her second husband had died by July 4, 1836.",
    "mary-certificate-date": "Mary’s certificate set her pension at $80 a year.",
    "catharine-certificate-date": "",
    "walden-first-certificate": "Mary filed 55 years and seven months after Andrew died. A witness said friends and the town helped her get by.",
    "widow-comparison": "Dinah’s award was $105 a year.",
    "rebecca-first-certificate": "The $260 annual award credited Richard with 13 months as a captain.",
    "law-1838": "The marriage had to take place after the husband’s last period of service and before January 1, 1794.",
    "chloe-certificate-date": "The five-year award counted back to March 4, 1836.",
    "chloe-first-payment": "Chloe’s agent collected six installments in one payment on May 11, 1839.",
    "pamela-petition": "Pamela sent witness statements to support her claim that Samuel had served about two years.",
    "walden-child-payment": "The letter records the period covered. The payment date is unknown.",
    "chloe-lapse": "The five-year term began in March 1836 and expired in March 1841.",
    "law-1842": "Women widowed again by the time they applied could claim under the 1838 law.",
    "chloe-renewal-certificate": "Her renewed benefits counted from March 4, 1843.",
    "chloe-last-payment": "The payment covered benefits through Sept. 4.",
    "chloe-dies": "The National Archives places her death between her last signed voucher on Sept. 4, 1845 and the next payment due March 4, 1846.",
    "pamela-heirs-proof": "The affidavits established who survived Pamela and could be named on her certificate.",
    "law-1853": "A House committee had recommended keeping a marriage cutoff three years earlier.",
    "esther-covered": "The first chart uses July 2, 1853, the benefit start date recorded on Esther’s pension roll.",
    "esther-files": "",
    "esther-certificate": "Esther filed on Oct. 25, 1855.",
    "oakley-first-award-revised": "The revision set her first award at $59.16 a year.",
    "rebecca-revision": "The correction credited Richard with two years of service and raised the annual award from $260 to $480 for the same benefit period. The file gives no payment date for her heirs.",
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

  function obstaclePath(top, x, bottom, profile, stretch, anchor) {
    const points = [...profile, [0, 0]].sort(([a], [b]) => a - b)
      .map(([offset, depth]) => {
        const available = offset < 0 ? anchor : 100 - anchor;
        return [x - depth, anchor + offset * stretch * (available / 50)];
      });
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

  function drawThreads(event, index, anchor = 50) {
    const field = threadField("seven-threads");
    const remaining = 100 - anchor;
    const obstacles = event.row.dataset.claimObstacle;
    const obstacleThreads = obstacles === undefined ? [] : obstacles ? obstacles.split(" ") : [event.thread];
    threads.forEach((thread, track) => {
      const [start, end] = spans[track];
      if (index < start || index > end) return;
      const x = lane(index, track);
      const top = lane(index - 0.5, track);
      const bottom = lane(index + 0.5, track);
      const before = `M ${top} 0 C ${top} ${anchor * 0.42} ${x} ${anchor * 0.58} ${x} ${anchor}`;
      const after = `C ${x} ${anchor + remaining * 0.42} ${bottom} ${anchor + remaining * 0.58} ${bottom} 100`;
      const dashed = index > deathPositions[thread];
      const obstacle = obstacleThreads.includes(thread);
      let line = index === start ? `M ${x} ${introductionDotHeight} V ${anchor}` : before;
      if (index !== end) line += ` ${after}`;
      if (obstacle) {
        const profile = obstacleBends[event.row.id]?.[thread] ?? [[-24, 2.3], [23, 1.5]];
        line = obstaclePath(top, x, bottom, profile, sentences[event.row.id] ? 0.3 : 1, anchor);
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
  let previousVisibleYear;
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
    const calendarYear = caption.match(/^\d{4}$/)?.[0];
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
    const lineNote = storyNotes[row.id] ?? row.dataset.lineNote;
    const sentence = sentences[row.id];
    const hasContextDetails = notesOnly && row.id !== "war-ends";
    const copy = document.createElement("div");
    copy.className = "seven-event-copy";
    let contextHeading;
    if (stickyLaw || historyTitle || hasContextDetails) {
      contextHeading = document.createElement("h3");
      contextHeading.className = "seven-context-heading";
      contextHeading.textContent = lawLabel ?? row.dataset.stickyLaw ?? historyTitle ?? "";
      copy.append(contextHeading);
    }
    if (lawLabel) row.classList.add("seven-law");
    if (stickyLaw) {
      lawCaptions.push({ row, marker: year, date: row.dataset.lawDate ?? recordDate, label: stickyLaw });
    }
    if (sentence || lineNote) {
      const narrative = document.createElement("div");
      narrative.className = "seven-narration";
      const text = document.createElement("p");
      text.textContent = sentence ?? lineNote;
      narrative.append(text);
      copy.append(narrative);
    }
    const symbol = historical ? "history" : eventSymbol(row.id);
    const widowMarker = index === spans[track]?.[0] || index === deathPositions[thread];
    const kind = lawLabel ? "law" : widowMarker && !historical ? "widow" : symbol;
    const labelThread = thread ?? (marked.length === 1 ? marked[0] : undefined);
    const obstacle = row.querySelector(".seven-threads .seven-claim-obstacle");
    const continuation = thread && row.querySelector(`.seven-threads .seven-file-after[data-widow-thread="${thread}"]`);

    if (copy.childElementCount) {
      const repeatsYear = calendarYear && calendarYear === previousVisibleYear;
      year.className = "seven-year";
      year.textContent = repeatsYear && datedDay ? datedDay : recordDate;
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
      previousVisibleYear = calendarYear;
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
  certificateDatesDetails.append(
    certificateDatesSummary,
    story.querySelector(".chronology-analysis-note"),
    story.querySelector(".period-chart-note"),
  );
  fireRecord.append(certificateDatesDetails);
  const lawRecord = document.getElementById("law-1878-record");
  const lawHistory = story.querySelector("#law-history");
  lawRecord.append(lawHistory);
  const estherStartRecord = document.getElementById("esther-covered-record");
  const estherRoll = document.querySelector("#esther-certificate-record .timeline-source-pages");
  estherStartRecord.append(estherRoll);

  story.querySelectorAll(".seven-record").forEach((panel) => {
    const citationContainers = new Set();
    panel.querySelectorAll('a[href]:not([href^="#"], [data-record-source])').forEach((link) => {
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
  timelineHeading.hidden = false;
  story.classList.add("seven-story");

  const rowsWithCopy = events.flatMap((event, index) =>
    event.row.querySelector(":scope > .seven-event-copy") &&
    !event.row.classList.contains("seven-introduction") &&
    event.row.id !== "esther-1906" ? [{ event, index }] : [],
  );
  function alignThreadAnchors() {
    const anchors = rowsWithCopy.map(({ event: { row } }) => {
      const lead = parseFloat(getComputedStyle(row).gridTemplateRows);
      const fieldHeight = row.querySelector(":scope > .seven-threads").getBoundingClientRect().height;
      return fieldHeight > 0 && Number.isFinite(lead) ? lead / fieldHeight * 100 : 50;
    });
    rowsWithCopy.forEach((item, rowIndex) => {
      const anchor = anchors[rowIndex];
      if (item.anchor === anchor) return;
      drawThreads(item.event, item.index, anchor);
      item.anchor = anchor;
    });
  }
  alignThreadAnchors();
  const threadLayout = new ResizeObserver(alignThreadAnchors);
  rowsWithCopy.forEach(({ event }) => threadLayout.observe(event.row));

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
    let nextDateTop = Infinity;
    for (const law of lawCaptions) {
      const { top } = law.marker.getBoundingClientRect();
      if (top > 0) {
        nextDateTop = top;
        break;
      }
      latestLaw = law;
    }
    if (latestLaw !== activeLaw) {
      activeLaw?.row.removeAttribute("data-law-stuck");
      if (latestLaw) {
        lawLink.href = `#${latestLaw.row.id}`;
        const dateLabel = latestLaw.row.hasAttribute("data-sticky-law") ? "Private act of" : "Law of";
        lawYear.textContent = `${dateLabel} ${latestLaw.date}`;
        lawName.textContent = latestLaw.label;
      }
      activeLaw = latestLaw;
    }
    // Let the next inline date enter the caption area before pinning it.
    const captionBottom = lawCaption.getBoundingClientRect().bottom;
    const nextSectionTop = Math.min(nextDateTop, conclusion.getBoundingClientRect().top);
    const showCaption = Boolean(activeLaw) && nextSectionTop > captionBottom;
    lawCaption.toggleAttribute("data-active", showCaption);
    activeLaw?.row.toggleAttribute("data-law-stuck", showCaption);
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

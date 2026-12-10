(() => {
  const options = new URLSearchParams(location.search);
  if (options.has("preview") || ["full", "presentation"].includes(options.get("view"))) return;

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
    ...Object.fromEntries(periods.map(({ timelineLaw, law }) => [timelineLaw, law])),
    "law-1792": "Congress reopens eligible half-pay claims for two years.",
    "law-1837": "Women whose second husbands had died by July 4, 1836 could apply based on their first husbands’ service.",
    "law-1842": "Women whose second husbands had died by the time they applied could claim under the 1838 law.",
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
    "early-pension-files": "The fire appears to have destroyed early pension records, leaving gaps in what we know about the first awards.",
    "mccullar-second-enlistment": "William said he served the full term. By his account, his service ended before he married Chloe. That timing mattered under the 1836 law.",
    "walden-fort-griswold": "Mary and Andrew had been married less than eight months. Andrew had gone back to defend the fort as a volunteer.",
    "richard-goode-death": "Rebecca’s sworn declaration places Richard’s death around 1800. Her certificates give 1807.",
    "walden-second-widowhood": "Isaac died before the July 4, 1836 cutoff. Mary had been widowed a second time for nearly 12 years when the 1837 amendment let her apply through Andrew’s service.",
    "backdated-starts": "The first chart measures each gap from March 4, 1831 to the certificate date used for that widow.",
    "oakley-douglass-death": "",
    "catharine-covered": "Her pension counted from the day her first husband died. The first chart measures from that date to the 1858 revision.",
    "damon-marriage": "Esther married Noah in 1835, decades after the marriage cutoffs Congress would set in 1838 and 1848.",
    "oakley-second-widowhood": "Catharine gave different years for William Oakley’s death. Both accounts put it before the July 1836 cutoff, so either date left her eligible under the remarriage rule.",
    "law-scroll-1836": "Pamela’s certificate cites Section 3. Chloe had married after William finished serving, so that section didn’t cover her marriage.",
    "law-1837": "Mary Walden and Catharine Oakley could apply through their first husbands’ service because each had already been widowed a second time by the cutoff.",
    "mary-certificate-date": "Mary’s award counted back to March 4, 1831.",
    "catharine-certificate-date": "This award was based on William Douglass’s service. The second chart uses this first certificate.",
    "walden-first-certificate": "Nearly 56 years had passed since Andrew died. A witness said friends and the town helped Mary get by.",
    "widow-comparison": "The first chart measures from Dinah’s backdated benefit start. The second measures from the day she applied.",
    "rebecca-first-certificate": "The second chart uses this first certificate. Officials credited Richard with 13 months as a captain.",
    "law-1838": "The law let Chloe apply even though she married after William finished serving. Her five-year award counted back to March 4, 1836.",
    "chloe-certificate-date": "The second chart uses this first certificate. Her five-year award counted back to March 4, 1836.",
    "chloe-first-payment": "After her certificate was issued in February, Chloe’s agent collected six installments in one payment on May 11, 1839.",
    "pamela-petition": "Pamela sent witness statements to support her claim that Samuel had served about two years.",
    "pamela-proof": "A Senate committee found that the evidence established six months of Samuel’s service.",
    "walden-child-payment": "April 10 is the date of the Treasury letter. It gives the dates the payment covered but doesn’t say when it was made.",
    "chloe-lapse": "The five-year term began in March 1836 and expired in March 1841.",
    "law-1842": "Women widowed again by the time they applied could claim under the 1838 law.",
    "chloe-renewal": "Chloe’s renewed benefits began to count on March 4, 1843, the day after Congress passed the law.",
    "chloe-renewal-certificate": "The first chart uses this renewal certificate and measures from March 4, 1843, when her renewed benefits began to count.",
    "law-1844-extension": "Chloe’s July 27 receipt covered two installments under the earlier one-year renewal.",
    "chloe-last-payment": "The payment covered benefits through Sept. 4.",
    "chloe-dies": "The National Archives places her death between her last signed voucher on Sept. 4, 1845 and the next payment due March 4, 1846.",
    "pamela-senate-recommendation": "The committee found evidence of six months of Samuel’s service and recommended a separate bill. Pamela’s eventual certificate cited the 1836 law.",
    "pamela-heirs-proof": "The court recorded affidavits confirming that Pamela died a widow and identifying her five surviving children.",
    "pamela-certificate": "Pamela’s award covered March 4, 1831 through May 5, 1843, the day she died.",
    "law-1853": "A House committee had recommended keeping a marriage cutoff three years earlier.",
    "esther-covered": "Esther’s roll counts her benefits from the day Noah died, July 2, 1853. The first chart uses that date.",
    "esther-files": "",
    "esther-certificate": "Esther filed on Oct. 25, 1855.",
    "oakley-first-award-revised": "The interval below begins on March 1, 1832, when benefits from Catharine’s first pension began to count.",
    "rebecca-revision": "New records credited Richard with two years of service. Officials raised Rebecca’s award for the same benefit period.",
    "esther-1905": "",
    "esther-1906": "",
  };
  const recordTitles = {
    "mccullar-marriage": "Chloe McCullar marries William",
    "backdated-starts": "Benefits begin to count for Dinah, Mary, Pamela, and Rebecca",
    "walden-first-certificate": "Mary Walden’s long wait to apply",
    "widow-comparison": "Dinah’s pension certificate",
    "chloe-renewal-certificate": "Chloe’s renewal certificate",
    "pamela-senate-recommendation": "A Senate committee recommends a pension for Pamela Allen",
    "pamela-certificate": "Pamela’s certificate names her children",
    "esther-certificate": "Esther’s pension certificate",
    "esther-1905": "The Pension Office records Esther Damon’s increase",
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
      panel.querySelectorAll("p:not(.seven-record-year, [data-record-detail], [data-record-detail] p)")
        .forEach((paragraph) => paragraph.remove());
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
    const widowDeath = index === deathPositions[thread];
    const widowMarker = index === spans[track]?.[0] || widowDeath;
    const widowKind = widowDeath ? "death" : "widow";
    const kind = lawLabel ? "law" : widowMarker && !historical ? widowKind : symbol;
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
        const dateLabel = latestLaw.row.hasAttribute("data-sticky-law") ? "Private Act of" : "Law of";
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

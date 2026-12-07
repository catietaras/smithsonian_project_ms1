(() => {
  const options = new URLSearchParams(location.search);
  if (options.has("preview") || ["full", "presentation"].includes(options.get("view"))) return;

  const story = document.querySelector(".story-chronology");
  const profiles = new Map(
    [...document.getElementById("seven-introductions").content.children]
      .map((profile) => [profile.dataset.widowThread, profile]),
  );
  const lawLabels = {
    "law-in-opening": "Half pay for widows of officers who died in service",
    "law-1792": "Congress reopens early half-pay claims",
    "law-scroll-1836": "Widows who married before their husbands finished serving can apply",
    "law-1837": "Congress makes room for women widowed again",
    "law-1838": "Some widows who married after their husbands served can apply",
    "law-1842": "Widows who remarried get another way to apply",
    "chloe-renewal": "Congress renews earlier pensions",
    "law-1844-extension": "Congress extends pensions for four years",
    "law-1848": "Congress moves the marriage cutoff to 1800",
    "law-1853": "The date of a wedding no longer bars an Army widow’s claim",
    "law-1855": "Navy widows can qualify regardless of marriage date",
    "law-1878": "Shorter military service can qualify",
  };
  const sentences = {
    "walden-fort-griswold": "Less than eight months after Mary and Andrew married, he was killed defending Fort Griswold.",
    "war-ends": "The war ended in 1783, and decades passed before most of these women could make a pension claim.",
    "early-pension-files": "Some of the earliest pension records appear to have burned in a War Department fire, leaving us with only part of the story.",
    "damon-marriage": "Esther married Noah in 1835, sixty years after he first served.",
    "oakley-second-widowhood": "Catharine had lost two husbands by 1835, and each man’s service would become the basis of a separate pension.",
    "law-1837": "Mary and Catharine had both remarried and lost their second husbands before Congress changed the rules to let women in their situation apply.",
    "walden-first-certificate": "Mary was getting by with help from friends and the town when she filed, nearly 56 years after Andrew died, and her certificate came in 59 days.",
    "widow-comparison": "Dinah waited 140 days after filing, and the award counted benefits starting more than six years before her certificate came.",
    "rebecca-first-certificate": "Rebecca Goode received her first certificate in 1838, more than a year after giving her sworn declaration.",
    "law-1838": "Chloe had married after William finished serving, and this new law gave her a chance to claim.",
    "pamela-proof": "Three years after Pamela filed, her case reached the Senate while the Pension Office was still asking for proof of Samuel’s service.",
    "chloe-lapse": "Chloe had started receiving her pension in 1839, and in 1841 the years covered by her first award ran out.",
    "dinah-dies": "Dinah died in 1842, and the Pension Office later recorded that she had been paid through the day she died.",
    "chloe-renewal": "Chloe went two years without coverage before Congress renewed the earlier pensions in 1843.",
    "pamela-dies": "Officials still hadn’t issued a certificate when Pamela died in 1843.",
    "law-1848": "Women who married before January 2, 1800 could now draw a pension for as long as they remained widows.",
    "pamela-certificate": "When officials finally issued Pamela’s certificate, more than twelve years after she filed, they named her five children.",
    "law-1853": "The new law meant Esther’s 1835 marriage could count after all.",
    "esther-certificate": "Once Esther filed, it took 184 days for her certificate to come.",
    "oakley-second-award": "When Catharine secured a pension on William Oakley’s service in 1857, officials deducted payments she had already received for the same years.",
    "rebecca-revision": "Rebecca’s heirs asked for an increase, and nearly forty years after she died, newly found service records raised her award for the same years.",
    "esther-1905": "Almost fifty years after Esther received her certificate, Congress passed a law specifically for her, doubling her pension from $12 to $24 a month.",
    "esther-1906": "When Esther died in 1906, 131 years after Noah first served, she was the last Revolutionary War widow on the Pension Bureau’s roll.",
  };
  const extraDates = new Set(["esther-covered"]);
  const events = [...story.querySelectorAll(".chronology-beat[id]")]
    .filter((row) => !row.hidden || extraDates.has(row.id))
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
  const opening = masthead.querySelector(".story-opening-heading");
  const spans = threads.map((thread) => [
    events.findIndex((event) => event.thread === thread),
    events.findLastIndex((event) => event.thread === thread),
  ]);
  const afterDeath = {
    dinah: position.get("dinah-dies"),
    pamela: position.get("pamela-dies"),
    rebecca: position.get("rebecca-dies"),
  };
  const chloeLapse = position.get("chloe-lapse");
  const chloeRenewal = position.get("chloe-renewal");
  const estherStart = position.get("esther-covered");
  const svgNamespace = "http://www.w3.org/2000/svg";
  const firstDotHeight = 23;
  const introductionDotHeight = 26;
  const lane = (step, track) => 9 + track * 12 + 2.6 * Math.sin(step * 0.43 + track * 0.57);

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

  function drawThreads(event, index) {
    const field = threadField("seven-threads");
    threads.forEach((thread, track) => {
      const [start, end] = spans[track];
      if (index < start || index > end) return;
      const x = lane(index, track);
      const top = lane(index - 0.5, track);
      const bottom = lane(index + 0.5, track);
      const before = `M ${top} 0 C ${top} 21 ${x} 29 ${x} 50`;
      const after = `C ${x} 71 ${bottom} 79 ${bottom} 100`;
      let line = index === start ? `M ${x} ${introductionDotHeight} V 50` : before;
      if (index !== end) line += ` ${after}`;
      if (index === 0) {
        line = `M ${x} ${firstDotHeight} V 82 C ${x} 90 ${bottom} 94 ${bottom} 100`;
      }
      const path = threadPath(thread, line);
      const pressure = 1 + 0.05 * Math.sin(index * 0.63 + track * 1.1);
      path.style.setProperty("--seven-ink-pressure", pressure.toFixed(3));
      if (index > afterDeath[thread]) path.classList.add("seven-file-after");
      if (thread === "chloe" && index >= chloeLapse && index <= chloeRenewal) {
        if (index === chloeLapse) path.setAttribute("d", before);
        else if (index === chloeRenewal) path.setAttribute("d", `M ${x} 50 ${after}`);
        else return;
      }
      if (thread === "esther" && index > estherStart) path.classList.add("seven-pension");
      if (index === afterDeath[thread] && index !== end) {
        const continuation = path.cloneNode();
        continuation.setAttribute("d", `M ${x} 50 ${after}`);
        continuation.classList.add("seven-file-after");
        path.setAttribute("d", before);
        field.append(continuation);
      }
      field.append(path);
      if (thread === "esther" && index === estherStart) {
        const pension = path.cloneNode();
        pension.classList.add("seven-pension", "seven-pension-start");
        field.append(pension);
      }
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

  let previousYear;
  events.forEach((event, index) => {
    const { row, thread, year, heading } = event;
    const caption = year.textContent.trim();
    const lawLabel = lawLabels[row.id];
    const label = heading.cloneNode(true);
    label.querySelectorAll("[data-one-widow-copy], [data-claim-date-copy], [data-widow-copy]")
      .forEach((alternative) => alternative.remove());
    const title = label.textContent.trim() || heading.querySelector("[data-widow-copy]")?.textContent.trim();
    const panel = document.createElement("div");
    panel.className = "seven-record";
    panel.id = `${row.id}-record`;
    panel.hidden = true;
    const recordYear = document.createElement("p");
    recordYear.className = "seven-record-year";
    recordYear.textContent = caption;
    panel.append(recordYear);
    panel.append(...[...row.children].filter((child) => child !== year));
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

    const impacted = thread ? [thread] : (row.dataset.widowStop ?? "").split(" ");
    const showAcrossLines = ["early-pension-files", "war-ends"].includes(row.id);
    const marked = threads.filter((name) =>
      (showAcrossLines || impacted.includes(name)) &&
      row.querySelector(`svg path[data-widow-thread="${name}"]`));
    const notesOnly = marked.length === 0;
    // An approximate date can share a year label with the surrounding events.
    // The original caption remains on the dot and in the record.
    const calendarYear = caption.match(/^(?:c\.\s+)?(\d{4})$/)?.[1];
    year.hidden = !lawLabel && !notesOnly && calendarYear !== undefined && calendarYear === previousYear;
    previousYear = calendarYear;
    if (notesOnly) {
      year.remove();
      marker.classList.add("seven-context-marker");
    }
    if (track >= 0 && index === spans[track][0]) {
      const profile = profiles.get(thread).cloneNode(true);
      profile.className = "seven-profile";
      profile.prepend(year);
      profile.style.setProperty("--profile-lane", lane(index, track) / 100);
      row.append(profile);
      row.classList.add("seven-introduction");
      row.style.setProperty("--dot-y", `${introductionDotHeight}%`);
    }

    if (index === 0) {
      row.classList.add("seven-opening");
      row.style.setProperty("--dot-y", `${firstDotHeight}%`);
      row.prepend(opening);
    }

    const sentence = sentences[row.id];
    let lawCopy;
    let lawHeading;
    if (lawLabel) {
      row.classList.add("seven-law");
      lawCopy = document.createElement("div");
      lawCopy.className = "seven-law-copy";
      lawHeading = document.createElement("h3");
      lawHeading.className = "seven-law-heading";
      const change = document.createElement("span");
      change.className = "seven-law-change";
      change.textContent = lawLabel;
      lawHeading.append(change);
      lawCopy.append(lawHeading);
      row.append(lawCopy);
    }
    if (sentence) {
      const narrative = document.createElement("div");
      narrative.className = "seven-narration";
      const text = document.createElement("p");
      text.textContent = sentence;
      narrative.append(text);
      (lawCopy ?? row).append(narrative);
      row.classList.add("seven-beat");
    }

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
    trigger.setAttribute("aria-label", `${caption} · ${title}`);
    trigger.setAttribute("aria-expanded", "false");
    trigger.setAttribute("aria-controls", panel.id);
    if (marked.length > 1) {
      trigger.className = "seven-dot-group";
      trigger.style.setProperty("--group-start", `${left}%`);
      trigger.style.setProperty("--group-span", `${right - left}%`);
      marked.forEach((name, dotIndex) => {
        const dot = document.createElement("span");
        dot.className = "seven-group-dot";
        dot.dataset.widowThread = name;
        dot.setAttribute("aria-hidden", "true");
        dot.style.setProperty("--group-dot-progress", (dotPositions[dotIndex] - left) / (right - left));
        trigger.append(dot);
      });
    } else if (marked.length === 1) {
      trigger.className = "seven-dot";
      trigger.dataset.widowThread = marked[0];
      trigger.style.setProperty("--dot-x", `${left}%`);
    } else {
      trigger.className = "seven-year seven-context-date";
      trigger.textContent = caption;
    }
    marker.append(trigger, panel);
    if (lawHeading) {
      const date = notesOnly ? trigger : year;
      date.className = "seven-law-date";
      date.removeAttribute("aria-hidden");
      lawHeading.prepend(date);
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
  fireRecord.append(story.querySelector(".chronology-analysis-note"));
  const lawRecord = document.getElementById("law-1878-record");
  lawRecord.append(story.querySelector(".period-chart-note"), story.querySelector("#law-history"));

  const ending = document.createElement("p");
  ending.className = "seven-duration";
  ending.innerHTML = "<strong>About 53 years</strong><span>From July 1853, when Esther’s benefits began on paper, to her death in 1906.</span>";
  document.querySelector("#esther-1906 .seven-narration").append(ending);
  masthead.hidden = true;
  masthead.removeAttribute("id");
  story.querySelector(".story-prologue").id = "top";
  story.classList.add("seven-story");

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
    if (!event) return;
    showRecord(event.record, true);
    // A deep link can point into record content that was previously hidden.
    (target === event.row ? event.row : target).scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", openLinkedRecord);
  if (location.hash) openLinkedRecord();
})();

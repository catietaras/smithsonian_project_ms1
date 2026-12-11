export function mountSevenWidowsTimeline() {
  const story = document.querySelector(".seven-story");
  const events = [...story.querySelectorAll(".seven-event")].map((row) => ({
    row, thread: row.dataset.widowThread,
  }));

  // Levels emphasize the role of the event in the claim story. They carry no time scale.
  const bendDepths = [0, 1.1, 2.1, 3.2, 4.4, 5.8];
  const bendIntensityByEvent = {
    "law-scroll-1836": { chloe: 4 },
    "law-1837": { mary: 3, catharine: 3 },
    "pamela-proof": { pamela: 5 },
    "goode-heirs": { rebecca: 2 },
    "oakley-second-award": { catharine: 4 },
  };

  // Place later introductions to the right of the lines already on the page.
  const threads = [...new Set(events.map(({ thread }) => thread).filter(Boolean))];
  const position = new Map(events.map(({ row }, index) => [row.id, index]));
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

  const names = new Map([...story.querySelectorAll(".seven-profile")].map((profile) => [
    profile.dataset.widowThread, profile.querySelector("h2").textContent,
  ]));
  const lawCaptions = [];

  // Position the authored markers and attach the record interactions.
  events.forEach((event, index) => {
    const { row, thread } = event;
    const marker = row.querySelector(".seven-marker > button");
    const panel = row.querySelector(":scope > .seven-record");
    const profile = row.querySelector(":scope > .seven-profile");
    const date = row.querySelector(".seven-year[data-law-caption]");
    if (date) lawCaptions.push({ row, marker: date, date: date.dataset.lawLabel, label: date.dataset.lawCaption });
    drawThreads(event, index);
    if (profile) {
      profile.style.setProperty("--profile-lane", lane(index, threads.indexOf(thread)) / 100);
      row.style.setProperty("--dot-y", `${introductionDotHeight}%`);
    }
    if (index === 0) row.style.setProperty("--dot-y", `${firstDotHeight}%`);
    if (!marker || !panel) return;

    const dots = [...marker.querySelectorAll(".seven-group-dot")];
    const anchors = dots.length ? dots : marker.matches(".seven-dot") ? [marker] : [];
    const positions = anchors.map((dot) => lane(index, threads.indexOf(dot.dataset.widowThread)));
    const left = positions[0] ?? 50;
    const right = positions.at(-1) ?? left;
    if (dots.length) {
      marker.style.setProperty("--group-start", `${left}%`);
      marker.style.setProperty("--group-span", `${right - left}%`);
      dots.forEach((dot, dotIndex) => {
        dot.style.setProperty("--group-dot-progress", (positions[dotIndex] - left) / (right - left));
      });
    } else if (anchors.length) {
      marker.style.setProperty("--dot-x", `${left}%`);
    }

    const contains = (target) => marker.contains(target) || panel.contains(target);
    const record = { button: marker, panel, row, contains, x: (left + right) / 200, pinned: false };
    event.record = record;

    let hoverExit;
    const keepOpen = () => window.clearTimeout(hoverExit);
    const closeAfterHover = () => {
      keepOpen();
      hoverExit = window.setTimeout(() => {
        if (openRecord === record && !record.pinned && !contains(document.activeElement)) closeRecord();
      }, 250);
    };
    marker.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      keepOpen();
      showRecord(record);
    });
    marker.addEventListener("pointerleave", closeAfterHover);
    marker.addEventListener("focus", () => showRecord(record));
    marker.addEventListener("click", () => {
      if (openRecord === record && record.pinned) closeRecord();
      else showRecord(record, true);
    });
    panel.addEventListener("pointerenter", keepOpen);
    panel.addEventListener("pointerleave", closeAfterHover);
    panel.addEventListener("toggle", (event) => {
      if (openRecord === record && event.target.open) record.pinned = true;
    }, true);
    row.addEventListener("focusout", (event) => {
      if (openRecord === record && !contains(event.relatedTarget)) closeRecord();
    });
  });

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
      threadName.textContent = names.get(thread);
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
        lawYear.textContent = latestLaw.date;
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

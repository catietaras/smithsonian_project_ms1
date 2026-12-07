const scrollChapters = [...document.querySelectorAll("[data-scroll-chapter]:not(.seven-story [data-scroll-chapter])")].map((element) => ({
  element,
  revealInOrder: element.hasAttribute("data-scroll-reveal"),
  steps: [...element.querySelectorAll("[data-scroll-step]")],
  panels: [...element.querySelectorAll("[data-scroll-panel]")],
  tabs: element.dataset.scrollTabs
    ? new Map([...document.getElementById(element.dataset.scrollTabs).querySelectorAll("[role='tab']")]
      .map((tab) => [tab.getAttribute("aria-controls"), tab]))
    : null,
}));
const scrollTabPlayback = window.matchMedia("(min-height: 610px) and (prefers-reduced-motion: no-preference)");

const widowThreadKey = document.querySelector(".widow-thread-key");
const widowRails = document.querySelector(".widow-thread-rails");
const widowTimeline = widowRails?.closest(".story-chronology");
const viewOptions = new URLSearchParams(window.location.search);
const presentationMode = viewOptions.get("view") === "presentation";
const visualSample = viewOptions.get("preview") === "timeline-visual";
const claimDates = viewOptions.get("preview") === "claim-dates";
const editorialTimeline = claimDates || viewOptions.get("preview") === "editorial-timeline";
const editorialMode = editorialTimeline || viewOptions.get("preview") === "editorial-scroll";
document.documentElement.classList.toggle("presentation-view", presentationMode);
document.documentElement.classList.toggle("timeline-visual-preview", visualSample);
document.documentElement.classList.toggle("editorial-scroll-preview", editorialMode);
document.documentElement.classList.toggle("editorial-timeline-preview", editorialTimeline);
document.documentElement.classList.toggle("claim-dates-preview", claimDates);
if (widowThreadKey && widowTimeline && !widowTimeline.classList.contains("seven-story")) {
  const followEntries = new Map(
    [...widowThreadKey.querySelectorAll("[data-follow-claim]")].map((entry) => [entry.dataset.widowThread, entry]),
  );
  const followTargets = [...widowTimeline.querySelectorAll("[data-widow-thread]")];
  const followButtons = [...widowTimeline.querySelectorAll("[data-follow-widow]")];
  const followAll = widowThreadKey.querySelector("[data-follow-all]");
  const timelineEntries = [...widowTimeline.querySelectorAll(".chronology-beat")]
    .filter((row) => claimDates || !row.hasAttribute("data-claim-date-only"));
  const timelineEntrySet = new Set(timelineEntries);
  const sharedStops = [...widowTimeline.querySelectorAll("[data-widow-stop]")];
  const fullYearLabels = [...widowTimeline.querySelectorAll(".chronology-year-label")]
    .filter((label) => timelineEntrySet.has(label.closest(".chronology-beat")));
  const chartScenes = ["#scatter-follow-ring", "#filing-follow-ring"].map((selector) => {
    const ring = widowTimeline.querySelector(selector);
    return { ring, scene: ring?.closest(".claim-chart-scene, #application-comparison") };
  }).filter(({ scene }) => scene);
  const chartTraveler = widowTimeline.querySelector(".widow-chart-traveler");
  const sampleStart = visualSample ? widowTimeline.querySelector("#law-scroll-1836") : null;
  const sampleEnd = sampleStart?.closest("#periods");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const milestonePause = 550;
  let followedThread;
  let currentStop;
  let previousScroll = window.scrollY;
  let scrollIntentUntil = 0;
  let pausedUntil = 0;
  let pausedScroll = 0;
  let touchY;
  let pinnedYear;
  let revealedEntries = 0;
  let visibleEntries = timelineEntries;
  let yearLabels = fullYearLabels;
  let editorialEntry;

  const filterTimelineEntries = (thread, preservePosition = true) => {
    const pinLine = readingHeight();
    const key = widowThreadKey.getBoundingClientRect();
    const currentChart = chartScenes.find(({ scene }) => {
      const { top, bottom } = scene.getBoundingClientRect();
      return top <= pinLine && bottom > pinLine;
    })?.scene;
    const anchor = preservePosition && key.top <= 1
      ? currentChart ?? visibleEntries.find((row) => row.getBoundingClientRect().bottom >= pinLine)
      : null;
    const anchorTop = anchor?.getBoundingClientRect().top;
    const years = new Set();
    yearLabels = thread || editorialMode ? [] : fullYearLabels;
    for (const row of timelineEntries) {
      const { widowThread, widowStop } = row.dataset;
      const followed = row.hasAttribute("data-widow-followed");
      const otherWidow = !!thread && !!(widowThread || widowStop) && !followed;
      const outsideArticle = claimDates
        ? !row.matches(".chronology-law-header, .chronology-analysis-note, [data-claim-date-keep], [data-claim-date-only]")
        : editorialMode && !editorialTimeline && (thread ? !followed : !row.hasAttribute("data-editorial-beat"));
      row.hidden = otherWidow || outsideArticle;
      row.removeAttribute("data-timeline-revealed");
      row.removeAttribute("data-focused-year");
      if ((!thread && !editorialMode) || row.hidden) continue;
      const label = row.querySelector(".chronology-year-label, .chronology-repeat-year");
      if (!label) continue;
      const year = label.textContent.trim().replace(/^c\. (?=\d{4}$)/, "");
      if (years.has(year)) continue;
      years.add(year);
      row.setAttribute("data-focused-year", "");
      yearLabels.push(label);
    }
    visibleEntries = timelineEntries.filter((row) => !row.hidden);
    revealedEntries = 0;
    if (anchor && !anchor.hidden) {
      window.scrollBy({ top: anchor.getBoundingClientRect().top - anchorTop, behavior: "instant" });
    } else if (anchor) {
      const index = timelineEntries.indexOf(anchor);
      const replacement = timelineEntries.slice(index + 1).find((row) => !row.hidden) ??
        visibleEntries.at(-1);
      const replacementTop = replacement?.getBoundingClientRect().top;
      if (replacementTop !== undefined) {
        window.scrollBy({ top: replacementTop - Math.max(key.bottom + 8, anchorTop), behavior: "instant" });
      }
    }
  };

  const followWidow = (thread) => {
    if (thread === followedThread) return;
    followedThread = thread;
    pausedUntil = 0;
    scrollIntentUntil = 0;
    const entry = followEntries.get(followedThread);
    const detail = entry ? {
      claim: entry.dataset.followClaim,
      name: entry.textContent.trim(),
      color: getComputedStyle(entry).getPropertyValue("--widow-color").trim(),
    } : null;
    widowTimeline.toggleAttribute("data-following-widow", !!entry);
    followAll?.setAttribute("aria-pressed", String(!entry));
    for (const target of followTargets) {
      target.toggleAttribute("data-widow-followed", target.dataset.widowThread === followedThread);
    }
    for (const row of sharedStops) {
      row.toggleAttribute("data-widow-followed", row.dataset.widowStop.split(" ").includes(followedThread));
    }
    for (const control of followButtons) {
      control.setAttribute("aria-pressed", String(control.closest("[data-widow-thread]").hasAttribute("data-widow-followed")));
    }
    filterTimelineEntries(followedThread);
    previousScroll = window.scrollY;
    document.dispatchEvent(new CustomEvent("widow-follow-change", { detail }));
    alignWidowThreads();
  };
  followAll?.addEventListener("click", () => followWidow(undefined));
  for (const button of followButtons) {
    button.addEventListener("click", () => {
      const thread = button.closest("[data-widow-thread]").dataset.widowThread;
      followWidow(thread === followedThread ? undefined : thread);
    });
  }
  if (presentationMode) {
    for (const link of widowTimeline.querySelectorAll("[data-presentation-widow]")) {
      link.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        followWidow(link.dataset.presentationWidow);
      });
    }
  }

  const rails = [...widowRails.children].map((rail) => {
    const name = rail.dataset.widowThread;
    const thread = `[data-widow-thread="${name}"]`;
    const dates = [...widowTimeline.querySelectorAll(`.chronology-beat${thread} > .chronology-year`)]
      .filter((marker) => timelineEntrySet.has(marker.parentElement));
    const markers = [...widowTimeline.querySelectorAll(
      `.chronology-beat${thread} > .chronology-year, [data-widow-stop~="${name}"] > .chronology-year`,
    )].filter((marker) => timelineEntrySet.has(marker.parentElement));
    return { rail, first: dates[0], last: dates.at(-1), name, markers, stops: [] };
  });
  const readingHeight = () => Math.round(window.innerHeight * 0.35);
  const revealReachedEntries = () => {
    if (!followedThread) return;
    const revealLine = window.innerHeight * 0.78;
    while (revealedEntries < visibleEntries.length &&
        visibleEntries[revealedEntries].getBoundingClientRect().top <= revealLine) {
      visibleEntries[revealedEntries].setAttribute("data-timeline-revealed", "");
      revealedEntries += 1;
    }
  };
  const updatePinnedYear = () => {
    const pinLine = readingHeight();
    const lastTimelineEntry = visibleEntries.at(-1);
    let label;
    let shift = 0;
    if (lastTimelineEntry && lastTimelineEntry.getBoundingClientRect().bottom > pinLine) {
      const nextIndex = yearLabels.findIndex((year) => {
        const anchor = editorialTimeline ? year.closest(".chronology-beat") : year.parentElement;
        return anchor.getBoundingClientRect().top > pinLine;
      });
      label = nextIndex === -1 ? yearLabels.at(-1) : yearLabels[nextIndex - 1];
      if (label) {
        const date = label.parentElement.getBoundingClientRect();
        const nextTop = yearLabels[nextIndex]?.parentElement.getBoundingClientRect().top ?? Infinity;
        const upcomingBreak = chartScenes
          .map(({ scene }) => scene.getBoundingClientRect())
          .find(({ bottom }) => bottom > pinLine);
        if (!upcomingBreak || upcomingBreak.top > pinLine) {
          const bottomLimit = Math.min(editorialTimeline ? Infinity : nextTop, upcomingBreak?.top ?? Infinity);
          const offset = Math.min(pinLine - date.height / 2, bottomLimit - date.height) - date.top;
          shift = editorialTimeline ? offset : Math.max(0, offset);
          if (sampleStart && !sampleStart.hidden && sampleStart.getBoundingClientRect().top <= pinLine &&
              sampleEnd.getBoundingClientRect().bottom > pinLine) {
            shift = widowThreadKey.getBoundingClientRect().bottom + 12 - date.top;
          }
        } else if (editorialTimeline) {
          label = undefined;
        }
      }
    }
    if (!shift && !editorialTimeline) label = undefined;
    if (label !== pinnedYear) {
      pinnedYear?.removeAttribute("data-year-pinned");
      label?.setAttribute("data-year-pinned", "");
      pinnedYear = label;
    }
    label?.style.setProperty("--chronology-year-shift", `${shift}px`);
  };
  const updateChartTraveler = (thread, timelineBounds, viewportLine) => {
    if (!chartTraveler) return;
    const scene = thread && !reducedMotion.matches && chartScenes.find(({ scene }) => {
      const { top, bottom } = scene.getBoundingClientRect();
      return top <= viewportLine && bottom > viewportLine;
    });
    widowTimeline.toggleAttribute("data-widow-chart-travel", !!scene);
    if (!scene) return;

    const bounds = scene.scene.getBoundingClientRect();
    const railBounds = thread.rail.getBoundingClientRect();
    const railX = railBounds.left + railBounds.width / 2;
    const railEnd = timelineBounds.top + thread.end;
    const railY = Math.min(railEnd, Math.max(timelineBounds.top + thread.start, viewportLine));
    const ring = scene.ring.getBoundingClientRect();
    const hasChartPoint = !scene.ring.hidden && ring.width > 0;
    let x = railX;
    let y = viewportLine;
    let opacity = 1;

    if (hasChartPoint) {
      const targetX = ring.left + ring.width / 2;
      const targetY = ring.top + ring.height / 2;
      const runway = window.innerHeight * 0.65;
      const hold = Math.min(100, Math.max(0, (bounds.bottom - targetY) * 0.25));
      const approach = Math.min(runway, Math.max(1, targetY - bounds.top));
      const departure = Math.min(runway, Math.max(1, bounds.bottom - targetY - hold));
      const distance = targetY > viewportLine
        ? (targetY - viewportLine) / approach
        : Math.max(0, viewportLine - targetY - hold) / departure;
      const progress = Math.max(0, 1 - distance);
      const eased = progress * progress * (3 - 2 * progress);
      const hasRailAfterChart = railEnd > bounds.bottom;
      const baseY = targetY > viewportLine ? railY : viewportLine;
      x += (targetX - x) * eased;
      y = baseY + (targetY - baseY) * eased;
      // At convergence the chart’s existing ring takes over.
      opacity = progress === 1 ? 0 : 1;
      if (!hasRailAfterChart && viewportLine > targetY + hold) {
        // Return to the left gutter and fade at the end of an already-complete rail.
        opacity = Math.min(1, progress * 4);
      }
    } else if (railEnd < viewportLine) {
      opacity = 0;
    }
    chartTraveler.dataset.widowThread = thread.name;
    chartTraveler.style.setProperty("--widow-travel-x", `${x - timelineBounds.left}px`);
    chartTraveler.style.setProperty("--widow-travel-y", `${y - timelineBounds.top}px`);
    chartTraveler.style.setProperty("--widow-travel-opacity", opacity);
  };
  const updateWidowMarker = () => {
    revealReachedEntries();
    const timelineBounds = widowTimeline.getBoundingClientRect();
    const viewportLine = readingHeight();
    const readingLine = viewportLine - timelineBounds.top;
    let stop;
    for (const thread of rails) {
      const position = Math.min(thread.end, Math.max(thread.start, readingLine));
      const active = thread.name === followedThread;
      const showMarker = !reducedMotion.matches && (!followedThread || active);
      thread.rail.style.setProperty("--widow-marker-offset", `${position - thread.start}px`);
      thread.rail.toggleAttribute("data-widow-marker-visible", showMarker);
      if (active) stop = thread.stops.find(({ y }) => Math.abs(y - readingLine) <= 1)?.row;
    }
    if (currentStop !== stop) {
      currentStop?.removeAttribute("data-widow-current-stop");
      stop?.setAttribute("data-widow-current-stop", "");
      currentStop = stop;
    }
    updatePinnedYear();
    updateChartTraveler(rails.find(({ name }) => name === followedThread), timelineBounds, viewportLine);
    if (editorialMode) {
      const entry = visibleEntries.find((row) => {
        const { top, bottom } = row.getBoundingClientRect();
        return top <= viewportLine && bottom > viewportLine;
      });
      if (entry !== editorialEntry) {
        editorialEntry?.removeAttribute("data-editorial-active");
        entry?.setAttribute("data-editorial-active", "");
        editorialEntry = entry;
      }
    }
  };
  const alignWidowThreads = () => {
    const timelineTop = widowTimeline.getBoundingClientRect().top;
    const keyHeight = widowThreadKey.getBoundingClientRect().height;
    const markerY = (marker) => marker.getBoundingClientRect().top - timelineTop +
      parseFloat(getComputedStyle(marker).fontSize) / 2;
    const spans = rails.filter(({ name }) => !followedThread || name === followedThread).map((thread) => {
      const markers = editorialMode ? thread.markers.filter((marker) => !marker.parentElement.hidden) : thread.markers;
      const start = editorialMode ? markers[0] : thread.first;
      const end = editorialMode ? markers.at(-1) : thread.last;
      thread.rail.toggleAttribute("data-rail-empty", !start);
      return {
        thread,
        start: start ? markerY(start) : 0,
        end: end ? markerY(end) : 0,
        stops: markers.map((marker) => ({ y: markerY(marker), row: marker.parentElement })),
      };
    });
    spans.forEach(({ thread, start, end, stops }) => {
      const { rail } = thread;
      thread.start = start;
      thread.end = end;
      thread.stops = stops.filter(({ y }) => y >= start && y <= end);
      thread.pauseStops = (presentationMode || editorialMode) && !claimDates
        ? thread.stops.filter(({ row }) => row.matches(".chronology-law-header, [data-presentation-stop]"))
        : thread.stops;
      rail.style.setProperty("--widow-thread-start", `${start}px`);
      rail.style.setProperty("--widow-thread-length", `${Math.max(0, end - start)}px`);
    });
    widowTimeline.style.setProperty("--widow-key-height", `${keyHeight}px`);
    if (sampleStart && !sampleStart.hidden) {
      const contentStart = sampleStart.lastElementChild.getBoundingClientRect().left;
      const timelineLeft = widowTimeline.getBoundingClientRect().left;
      widowTimeline.style.setProperty("--timeline-sample-copy-x", `${contentStart - timelineLeft}px`);
    }
    updateWidowMarker();
  };

  if (editorialTimeline) {
    const foldEntry = (elements, label, name) => {
      const detail = document.createElement("details");
      detail.className = "chronology-support editorial-entry-details";
      const summary = document.createElement("summary");
      summary.textContent = label;
      if (name) summary.setAttribute("aria-label", `${label} for ${name}`);
      elements[0].before(detail);
      detail.append(summary, ...elements);
    };
    if (claimDates) {
      const dateNote = widowTimeline.querySelector(".chronology-analysis-note > p");
      const earlyNote = widowTimeline.querySelector(".period-chart-note");
      if (dateNote) foldEntry([dateNote], "Why most files start here");
      if (earlyNote) foldEntry([earlyNote], "Why early certificates are scarce");
      for (const name of followEntries.keys()) {
        const rows = timelineEntries.filter((row) => row.dataset.widowThread === name);
        const percentile = rows[0]?.querySelector(".widow-start-percentile");
        const firstDate = rows.find((row) => row.hasAttribute("data-claim-date-keep") ||
          row.hasAttribute("data-claim-date-only"));
        const content = firstDate?.querySelector(":scope > div");
        if (!percentile || !content) continue;
        content.classList.add("widow-thread-start");
        content.prepend(percentile);
      }
    }
    for (const row of timelineEntries) {
      const content = row.querySelector(":scope > div");
      const heading = content?.querySelector(":scope > :is(h2, h3, h4)");
      if (!heading) continue;
      if (row.hasAttribute("data-editorial-beat")) {
        const scans = content.querySelector(":scope > .timeline-source-pages");
        if (scans) foldEntry([scans], "View record scans");
        continue;
      }
      if (claimDates && row.matches(".chronology-law-header, [data-claim-date-only], [data-claim-date-explanation]")) continue;
      const items = [...content.children].slice([...content.children].indexOf(heading) + 1)
        .filter((item) => !item.hasAttribute("data-claim-date-copy"));
      if (items.length && !(items.length === 1 && items[0].tagName === "DETAILS")) {
        const hasOnlyLinks = items.every((item) => item.textContent.trim() === item.querySelector("a")?.textContent.trim());
        foldEntry(items, hasOnlyLinks ? "Source" : "Details", heading.textContent.trim());
      }
    }
  }
  if (editorialMode) filterTimelineEntries(undefined, false);
  alignWidowThreads();
  if ("ResizeObserver" in window) {
    const threadLayout = new ResizeObserver(alignWidowThreads);
    threadLayout.observe(widowTimeline);
    threadLayout.observe(widowThreadKey);
  }
  const chartPointObserver = new MutationObserver(updateWidowMarker);
  for (const { ring } of chartScenes) {
    chartPointObserver.observe(ring, { attributes: true, attributeFilter: ["hidden", "style"] });
  }
  const noteScrollIntent = (down) => {
    if (down) scrollIntentUntil = performance.now() + 650;
    else {
      pausedUntil = 0;
      scrollIntentUntil = 0;
    }
  };
  window.addEventListener("wheel", (event) => {
    if (!followedThread || reducedMotion.matches || event.ctrlKey || event.deltaY === 0 ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    noteScrollIntent(event.deltaY > 0);
    if (event.deltaY > 0 && performance.now() < pausedUntil) event.preventDefault();
  }, { passive: false });
  window.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.("input, select, textarea, [contenteditable], [role=slider]") ||
        (event.key === " " && event.target.closest?.("button, summary"))) return;
    if (["ArrowDown", "PageDown", " "].includes(event.key)) {
      noteScrollIntent(!event.shiftKey || event.key !== " ");
    } else if (["ArrowUp", "PageUp", "Home", "End", "Escape", "Tab"].includes(event.key)) {
      noteScrollIntent(false);
    }
  });
  window.addEventListener("touchstart", (event) => {
    touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  }, { passive: true });
  window.addEventListener("touchmove", (event) => {
    if (touchY === undefined || event.touches.length !== 1) return;
    const y = event.touches[0].clientY;
    if (y !== touchY) noteScrollIntent(y < touchY);
    touchY = y;
  }, { passive: true });
  window.addEventListener("hashchange", () => noteScrollIntent(false));

  let markerFrame = 0;
  window.addEventListener("scroll", () => {
    if (markerFrame) return;
    markerFrame = window.requestAnimationFrame(() => {
      markerFrame = 0;
      const scroll = window.scrollY;
      const now = performance.now();
      if (followedThread && !reducedMotion.matches && scroll > previousScroll &&
          now < scrollIntentUntil) {
        const timelineStart = widowTimeline.getBoundingClientRect().top + scroll;
        const thread = rails.find(({ name }) => name === followedThread);
        const previousLine = previousScroll - timelineStart + readingHeight();
        const stop = thread.pauseStops.find(({ y }) => y > previousLine);
        const target = stop ? Math.ceil(timelineStart + stop.y - readingHeight()) : Infinity;
        if (now < pausedUntil || target <= scroll) {
          if (now >= pausedUntil) {
            pausedScroll = target;
            pausedUntil = now + milestonePause;
          }
          window.scrollTo({ top: pausedScroll, behavior: "instant" });
        }
      }
      previousScroll = window.scrollY;
      updateWidowMarker();
    });
  }, { passive: true });
  window.addEventListener("resize", alignWidowThreads);
  reducedMotion.addEventListener("change", updateWidowMarker);
}

function updateScrollChapters() {
  const readingLine = window.innerHeight * 0.54;
  for (const { element, steps, panels, revealInOrder, tabs } of scrollChapters) {
    const reached = steps.findLast((step) => step.getBoundingClientRect().top <= readingLine);
    if (tabs && (!scrollTabPlayback.matches || !reached || element.getBoundingClientRect().bottom < readingLine)) {
      continue;
    }
    const current = reached ?? steps[0];
    const key = current.dataset.scrollStep;
    if (element.dataset.scrollActive === key) continue;
    if (tabs?.has(key)) {
      const focusedPanel = document.activeElement?.closest("[role='tabpanel']");
      if (focusedPanel && element.contains(focusedPanel)) continue;
      // Reuse the year selector and keep manual selections until the next scroll beat.
      const tab = tabs.get(key);
      if (tab.getAttribute("aria-selected") !== "true") tab.click();
    }
    element.dataset.scrollActive = key;
    if (revealInOrder) {
      for (const step of steps) {
        step.setAttribute("data-scroll-revealed", "");
        if (step === current) break;
      }
    }
    for (const panel of panels) {
      panel.hidden = panel.dataset.scrollPanel !== key;
    }
  }
}

let scrollUpdatePending = false;
function queueScrollChapterUpdate() {
  if (scrollUpdatePending) return;
  scrollUpdatePending = true;
  window.requestAnimationFrame(() => {
    scrollUpdatePending = false;
    updateScrollChapters();
  });
}

if (scrollChapters.length) {
  for (const { element, tabs } of scrollChapters) {
    const enhancement = element.querySelector("[data-scroll-enhancement]");
    if (enhancement) enhancement.hidden = false;
    element.classList.add("scroll-ready");
    if (tabs) element.addEventListener("focusout", queueScrollChapterUpdate);
  }
  updateScrollChapters();
  window.addEventListener("scroll", queueScrollChapterUpdate, { passive: true });
  window.addEventListener("resize", queueScrollChapterUpdate);
  window.addEventListener("pageshow", queueScrollChapterUpdate);
  scrollTabPlayback.addEventListener("change", queueScrollChapterUpdate);
}

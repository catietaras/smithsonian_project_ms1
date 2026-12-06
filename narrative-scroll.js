const scrollChapters = [...document.querySelectorAll("[data-scroll-chapter]")].map((element) => ({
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
if (widowThreadKey && widowTimeline) {
  const rails = [...widowRails.children].map((rail) => {
    const thread = `[data-widow-thread="${rail.dataset.widowThread}"]`;
    const first = widowTimeline.querySelector(`.widow-thread-start${thread}`);
    const dates = widowTimeline.querySelectorAll(`.chronology-beat${thread} .chronology-year`);
    return { rail, first, last: dates[dates.length - 1] };
  });
  const alignWidowThreads = () => {
    const timelineTop = widowTimeline.getBoundingClientRect().top;
    const keyHeight = widowThreadKey.getBoundingClientRect().height;
    const markerY = (marker) => marker.getBoundingClientRect().top - timelineTop +
      parseFloat(getComputedStyle(marker, "::before").insetBlockStart);
    const spans = rails.map(({ rail, first, last }) => ({
      rail, start: markerY(first), end: markerY(last),
    }));
    spans.forEach(({ rail, start, end }) => {
      rail.style.setProperty("--widow-thread-start", `${start}px`);
      rail.style.setProperty("--widow-thread-length", `${Math.max(0, end - start)}px`);
    });
    widowTimeline.style.setProperty("--widow-key-height", `${keyHeight}px`);
  };

  alignWidowThreads();
  if ("ResizeObserver" in window) {
    const threadLayout = new ResizeObserver(alignWidowThreads);
    threadLayout.observe(widowTimeline);
    threadLayout.observe(widowThreadKey);
  }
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

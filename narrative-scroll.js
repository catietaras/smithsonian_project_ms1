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
if (widowThreadKey) {
  const timeline = widowThreadKey.closest(".story-chronology");
  const rows = [...widowThreadKey.querySelectorAll("[data-widow-thread]")];
  const alignWidowThreads = () => {
    const timelineTop = timeline.getBoundingClientRect().top;
    const starts = rows.map((row) => {
      const bounds = row.getBoundingClientRect();
      return bounds.top - timelineTop + bounds.height / 2;
    });
    rows.forEach((row, index) => row.style.setProperty("--widow-thread-start", `${starts[index]}px`));
    widowThreadKey.setAttribute("data-rails-ready", "");
  };

  alignWidowThreads();
  if ("ResizeObserver" in window) {
    const threadLayout = new ResizeObserver(alignWidowThreads);
    threadLayout.observe(widowThreadKey.closest(".story-masthead"));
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

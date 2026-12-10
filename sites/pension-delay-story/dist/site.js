import { mountBenefitExplorer } from "./app.js";
import { mountApplicationComparison } from "./application-comparison.js";
import { mountFullTimeline } from "./narrative-scroll.js";
import { mountPlotOpening } from "./plot-opening.js";
import { mountSevenWidowsTimeline } from "./seven-widows.js";

function revealSupportingNotes() {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
  }
}

const options = new URLSearchParams(location.search);
const view = options.get("view");
const usesFullTimeline = options.has("preview") || view === "full" || view === "presentation";

if (usesFullTimeline) {
  await mountBenefitExplorer();
  revealSupportingNotes();
  mountFullTimeline(view, options.get("preview"));
  mountApplicationComparison();
} else {
  mountSevenWidowsTimeline();
  revealSupportingNotes();
  if (view === null || view === "plot-opening") mountPlotOpening();
}

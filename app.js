const fullscreenToggle = document.getElementById("fullscreen-toggle");
const fullscreenHelp = document.getElementById("fullscreen-help");
const fullscreenOpen = document.getElementById("fullscreen-open");

fullscreenToggle.hidden = false;
document.addEventListener("fullscreenchange", () => {
  fullscreenToggle.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  fullscreenHelp.hidden = true;
});

fullscreenToggle.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    fullscreenOpen.href = window.location.href;
    fullscreenHelp.hidden = !fullscreenHelp.hidden;
  }
});

const periods = [
  { id: "before-1836", label: "Before 1836-07-04", files: 125, median: 2.87, long: 29.6, arrears: 43.2, note: "Nearly three in ten gaps lasted at least ten years." },
  { id: "1836-1838", label: "1836-07-04 to 1838-07-06", files: 454, median: 5.96, long: 0.2, arrears: 90.7, note: "More than nine in ten pages mention arrears." },
  { id: "1838-1843", label: "1838-07-07 to 1843-03-02", files: 962, median: 4.03, long: 3.2, arrears: 94.4, note: "This period has the largest share of pages that mention arrears." },
  { id: "1843-1844", label: "1843-03-03 to 1844-06-16", files: 537, median: 0.90, long: 4.7, arrears: 9.3, note: "The typical gap fell below one year." },
  { id: "1844-1848", label: "1844-06-17 to 1848-02-01", files: 577, median: 3.01, long: 19.8, arrears: 13.5, note: "Almost one in five gaps lasted at least ten years." },
  { id: "early-1848", label: "1848-02-02 to 1848-07-28", files: 94, median: 0.31, long: 9.6, arrears: 4.3, note: "This small group has the lowest typical gap." },
  { id: "1848-1853", label: "1848-07-29 to 1853-02-02", files: 784, median: 2.87, long: 20.8, arrears: 9.8, note: "The typical gap was 2.87 years, but one in five gaps lasted at least ten years." },
  { id: "after-1853", label: "1853-02-03 onward", files: 1388, median: 5.22, long: 20.5, arrears: 4.8, note: "The typical gap was 5.22 years, the longest after 1836." },
];

const storyOrder = [
  "top",
  "eligibility",
  "periods",
  "findings",
  "anomalies",
  "meaning",
  "options",
  "stories",
  "evidence",
  "method",
];
const main = document.querySelector("main");
if (main) {
  storyOrder.forEach((id) => {
    const section = document.getElementById(id);
    if (section) main.appendChild(section);
  });
}

const chart = document.querySelector("#period-chart");
const detailPeriod = document.querySelector("#detail-period");
const detailMedian = document.querySelector("#detail-median");
const detailFiles = document.querySelector("#detail-files");
const detailLong = document.querySelector("#detail-long");
const detailArrears = document.querySelector("#detail-arrears");
const detailNote = document.querySelector("#detail-note");

function selectPeriod(period, button) {
  document.querySelectorAll(".period-bar").forEach((item) => {
    item.classList.toggle("active", item === button);
    item.setAttribute("aria-pressed", item === button ? "true" : "false");
  });
  detailPeriod.textContent = period.label;
  detailMedian.textContent = period.median.toFixed(2);
  detailFiles.textContent = period.files.toLocaleString();
  detailLong.textContent = `${period.long.toFixed(1)}%`;
  detailArrears.textContent = `${period.arrears.toFixed(1)}%`;
  detailNote.textContent = period.note;
}

if (chart) {
  periods.forEach((period) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "period-bar";
    button.setAttribute("aria-pressed", "false");
    button.innerHTML = `
      <span class="period-name">${period.label}</span>
      <span class="bar-track"><span class="bar-fill" style="width: ${(period.median / 6) * 100}%">${period.median.toFixed(2)}</span></span>
    `;
    button.addEventListener("click", () => selectPeriod(period, button));
    chart.appendChild(button);
    if (period.id === "after-1853") selectPeriod(period, button);
  });
}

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

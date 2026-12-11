// The period order also defines certificate groups and chart columns.
const periods = [
  {
    id: "before-1836", label: "Before 1836-07-04",
    law: "In 1780, Congress granted seven years of half pay to widows of officers who died in service. In 1836, Congress expanded who could apply.",
  },
  {
    id: "1836-1838", label: "1836-07-04 to 1838-07-06",
    law: "Widows could apply if their husbands had served at least six months in the Revolutionary War and they had married before their husbands finished serving.",
  },
  {
    id: "1838-1843", label: "1838-07-07 to 1843-03-02",
    law: "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
  },
  {
    id: "1843-1844", label: "1843-03-03 to 1844-06-16",
    law: "Five-year pensions under the 1838 law expired in 1841. Congress restored them for one year starting March 4, 1843.",
  },
  {
    id: "1844-1848", label: "1844-06-17 to 1848-02-01",
    law: "In 1843, Congress restored expired widow pensions for one year. The 1844 law added four more years, starting March 4, 1844.",
  },
  {
    id: "early-1848", label: "1848-02-02 to 1848-07-28",
    law: "Widows who married before January 1, 1794 could receive a pension if they could prove their husbands had served at least six months in the Revolutionary War. The pension continued as long as they stayed widowed.",
  },
  {
    id: "1848-1853", label: "1848-07-29 to 1853-02-02",
    law: "The July 1848 law expanded eligibility to widows who married on or before January 1, 1800.",
  },
  {
    id: "after-1853", label: "1853-02-03 onward",
    law: "Widows of Revolutionary Army veterans could qualify no matter when they married.",
  },
];

const periodLabels = ["Before 1836", "1836–38", "1838–43", "1843–44", "1844–48", "Early 1848", "1848–53", "1853 onward"];
const certificateEpoch = Date.UTC(1800, 0, 1);
const millisecondsPerDay = 86400000;
const fullDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const quartileColors = ["#25669c", "#36744e", "#793f87", "#985530"];

function decodeGapPoints(encoded, records, periodIndex) {
  const bytes = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  return Array.from({ length: bytes.length / 4 }, (_, index) => {
    const offset = index * 4;
    const date = certificateEpoch + view.getUint16(offset, true) * millisecondsPerDay;
    const days = view.getUint16(offset + 2, true);
    const [claim, name, archiveId, page] = records[index];
    return { date, days, years: days / 365.2425, claim, name: name?.trim(), archiveId, page, periodIndex };
  });
}

function summarizeGaps(points) {
  const gaps = points.map(({ years }) => years).sort((a, b) => a - b);
  const mean = gaps.reduce((sum, years) => sum + years, 0) / gaps.length;
  const percentile = (fraction) => {
    const index = (gaps.length - 1) * fraction;
    const lower = Math.floor(index);
    return gaps[lower] + (gaps[Math.ceil(index)] - gaps[lower]) * (index - lower);
  };
  return { mean, q1: percentile(0.25), median: percentile(0.5), q3: percentile(0.75), longest: gaps.at(-1) };
}

function colorPensionFiles(points, { q1, median, q3 }) {
  const cutoffs = [q1, median, q3, Infinity];
  for (const point of points) {
    const quartile = cutoffs.findIndex((cutoff) => point.years <= cutoff);
    point.color = quartileColors[quartile];
  }
}

// Decode a fresh set of points so each chart can assign its own palette.
export async function loadBenefitPoints() {
  const { screenedGapDataByPeriod } = await import("./gap-screened.js?v=5");
  return periods.flatMap(({ label }, periodIndex) => {
    const { points, records } = screenedGapDataByPeriod[label];
    return decodeGapPoints(points, records, periodIndex);
  });
}

export { periods, periodLabels, millisecondsPerDay, fullDate, quartileColors, summarizeGaps, colorPensionFiles };

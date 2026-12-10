// The period order also defines certificate groups and chart columns.
const periods = [
  {
    id: "before-1836", label: "Before 1836-07-04",
    timelineLaw: "law-in-opening",
    law: "In 1780, Congress granted seven years of half pay to widows of officers who died in service. In 1836, Congress expanded who could apply.",
    note: "The earlier claims include several benefit start dates and different routes to a pension.",
  },
  {
    id: "1836-1838", label: "1836-07-04 to 1838-07-06",
    timelineLaw: "law-scroll-1836",
    law: "Widows could apply if their husbands had served at least six months in the Revolutionary War and they had married before their husbands finished serving.",
    note: "March 4, 1831 was the most common benefit start date, more than five years before Congress passed the law.",
  },
  {
    id: "1838-1843", label: "1838-07-07 to 1843-03-02",
    timelineLaw: "law-1838",
    law: "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
    note: "The law dated the five-year pension back to March 4, 1836, more than two years before it passed.",
  },
  {
    id: "1843-1844", label: "1843-03-03 to 1844-06-16",
    timelineLaw: "chloe-renewal",
    law: "Five-year pensions under the 1838 law expired in 1841. Congress restored them for one year starting March 4, 1843.",
    note: "The most common start was the day after the renewal passed, and the median gap was under a year.",
  },
  {
    id: "1844-1848", label: "1844-06-17 to 1848-02-01",
    timelineLaw: "law-1844-extension",
    law: "In 1843, Congress restored expired widow pensions for one year. The 1844 law added four more years, starting March 4, 1844.",
    note: "Many certificates still record start dates from earlier provisions, including the 1843 renewal.",
  },
  {
    id: "early-1848", label: "1848-02-02 to 1848-07-28",
    timelineLaw: "law-feb-1848",
    law: "Widows who married before January 1, 1794 could receive a pension if they could prove their husbands had served at least six months in the Revolutionary War. The pension continued as long as they stayed widowed.",
    note: "Most files in this roughly six-month group recorded a March 1848 start, close to their certificate dates.",
  },
  {
    id: "1848-1853", label: "1848-07-29 to 1853-02-02",
    timelineLaw: "law-1848",
    law: "The July 1848 law expanded eligibility to widows who married on or before January 1, 1800.",
    note: "The law set March 4, 1848 as the benefit start date. This group spans more than four years of certificates, so the same benefit start can appear alongside much later certificates.",
  },
  {
    id: "after-1853", label: "1853-02-03 onward",
    timelineLaw: "law-1853",
    law: "Widows of Revolutionary Army veterans could qualify no matter when they married.",
    note: "This group also includes certificates issued under later laws. A start in 1853 was most common. Many later certificates also record a start in 1848.",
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
export async function readBenefitGroups() {
  const { screenedGapDataByPeriod } = await import("./gap-screened.js?v=5");
  return periods.map((period, periodIndex) => {
    const { points, records } = screenedGapDataByPeriod[period.label];
    return { period, points: decodeGapPoints(points, records, periodIndex) };
  });
}

export { periods, periodLabels, millisecondsPerDay, fullDate, quartileColors, summarizeGaps, colorPensionFiles };

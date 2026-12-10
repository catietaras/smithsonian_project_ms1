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
    "law-1792": "Congress reopened early half-pay claims",
    "law-scroll-1836": "Widows who married before their husbands finished serving could apply",
    "law-1837": "Women widowed a second time could apply",
    "law-1838": "Widows who married after their husbands finished serving could apply if they married before January 1, 1794.",
    "law-1842": "Women widowed again could apply under the 1838 law",
    "chloe-renewal": "Congress renewed benefits for eligible widows for one year",
    "law-1844-extension": "Congress extended the 1843 renewal for four more years",
    "law-feb-1848": "Congress allowed pensions to continue through widowhood",
    "law-1848": "Congress widened eligibility to marriages through January 1, 1800",
    "law-1853": "Congress dropped the marriage cutoff for Army widows",
    "law-1855": "Navy widows could qualify regardless of marriage date",
    "law-1878": "Shorter military service could qualify",
    "esther-1905": "Congress raised Esther Damon’s pension",
  };
  const stickyLawLabels = {
    ...Object.fromEntries(periods.map(({ timelineLaw, law }) => [timelineLaw, law])),
    "law-1792": "Congress reopened eligible half-pay claims for two years.",
    "law-1837": "Women whose second husbands had died by July 4, 1836 could apply based on their first husbands’ service.",
    "law-1842": "Women whose second husbands had died by the time they applied could claim under the 1838 law.",
    "law-1848": "Widows who married on or before January 1, 1800, could qualify for a pension.",
    "law-1855": "Congress removed the marriage cutoff for widows of Revolutionary Navy veterans.",
    "law-1878": "A widow could qualify if her husband had served fourteen days or taken part in a military engagement.",
    "esther-1905": "Congress doubled Esther Damon’s pension, from $12 to $24 a month.",
  };
  const lawCaptions = [];
  const rightSideCopy = {
    "walden-fort-griswold": [
      "Mary lost her first husband",
      "Mary Walden said she had no means of support after Andrew Baker was killed defending Fort Griswold. He’d gone back as a volunteer. The law at the time covered officers’ widows.",
    ],
    "war-ends": [
      "The war ended",
      "The 1780 law still offered half pay only to widows of officers who had died in service.",
    ],
    "early-pension-files": [
      "A fire at the War Department",
      "The fire appears to have destroyed some of the earliest pension records. That leaves gaps in what we know about the half-pay claims.",
    ],
    "damon-marriage": [
      "Esther married Noah at 21",
      "Noah was about 75. They married decades after he finished serving, a detail that would matter when Congress set marriage cutoffs.",
    ],
    "law-scroll-1836": [
      "Dinah could apply for a pension",
      "The 1836 law covered widows who married before their husbands finished serving. Dinah Van Cleef married Garret before his service ended, and he had served at least six months. Her pension counted back to 1831, more than five years before the law passed.",
    ],
    "law-1837": [
      "Mary could finally apply",
      "Mary’s first husband died fighting in the Revolutionary War. She remarried and was widowed again. Nearly 12 years after her second husband died, the amendment let women like Mary apply based on their first husbands’ service.",
    ],
    "rebecca-first-certificate": [
      "Rebecca waited 1 year, 1 month, and 16 days after filing",
      "Rebecca applied under the 1836 law. Her heirs would later ask officials to count more of Richard’s service.",
    ],
    "law-1838": [
      "Chloe could now apply",
      "Widows who married after their husbands finished serving could apply if they married before January 1, 1794. Chloe met the cutoff. Her pension counted back to March 1836.",
    ],
    "pamela-proof": [
      "Pamela’s claim stalled",
      "The 1836 law covered Pamela’s marriage, but witnesses gave different accounts of how long Samuel had served.",
    ],
    "chloe-lapse": [
      "Chloe’s pension ran out",
      "Her award under the 1838 law lasted five years.",
    ],
    "law-1842": [
      "Women widowed again could apply",
      "The 1842 law let women claim under the 1838 law if their second husbands had died by the time they applied.",
    ],
    "chloe-renewal": [
      "Chloe’s pension restarted",
      "Chloe’s five-year pension ended in 1841. Congress restored it for one year in 1843. She had qualified under the 1838 law because she married before 1794, even though William had already finished serving.",
    ],
    "pamela-dies": [
      "Pamela died before her first award",
      "The 1843 renewal was for widows whose pensions had run out. Pamela was still waiting for her first award.",
    ],
    "law-1844-extension": [
      "Congress extended the renewal",
      "The extension continued the 1843 renewal for four more years.",
    ],
    "law-feb-1848": [
      "Pensions could last through widowhood",
      "Chloe had already gone two years without coverage. She died before Congress let eligible widows keep their pensions as long as they stayed widowed.",
    ],
    "law-1848": [
      "Esther still couldn’t apply",
      "Congress extended eligibility to widows who married through January 1, 1800. Esther Damon had married Noah in 1835.",
    ],
    "pamela-certificate": [
      "Pamela died while waiting",
      "The Pension Office put her claim on hold while it asked for more proof of Samuel’s service. Six years after she died, officials issued a certificate under the 1836 law naming her five surviving children. They could claim the benefits Pamela was owed up to her death.",
    ],
    "goode-heirs": [
      "Rebecca’s heirs asked for an increase",
      "The amount depended on how much of Richard’s service officials counted.",
    ],
    "law-1853": [
      "Catharine sought a higher pension",
      "Catharine Oakley already had a pension when Congress dropped the marriage cutoff for Army widows. Her representative used the new law to ask for an increase.",
    ],
    "esther-covered": [
      "Esther’s pension counted from Noah’s death",
      "Once Congress dropped the marriage cutoff, Esther could apply as Noah’s widow.",
    ],
    "esther-certificate": [
      "Esther waited 184 days after filing",
      "She qualified through Noah’s Army service under the 1853 law.",
    ],
    "oakley-second-award": [
      "Catharine’s pensions overlapped",
      "Her second pension was based on William Oakley’s service. Officials had to work out what she was owed for the years both pensions covered.",
    ],
    "rebecca-revision": [
      "Rebecca’s award increased after her death",
      "Rebecca had been dead for 39 years when new evidence of Richard’s service led officials to raise her award.",
    ],
    "esther-1905": [
      "Congress doubled Esther’s pension",
      "Congress passed a law just for Esther nearly 49 years after her certificate was issued.",
    ],
    "esther-1906": ["Esther Damon died at 92"],
    "mccullar-marriage": [
      "Chloe married William after his service",
      "William said he’d finished serving before they married. The 1780 law was for widows of officers who died in service, so his earlier service gave her no claim.",
    ],
    "richard-goode-death": [
      "Rebecca’s file gives two dates for Richard’s death",
      "Both dates put her widowhood after the early half-pay claims window had closed.",
    ],
    "backdated-starts": [
      "Four awards counted back to 1831",
      "Dinah, Mary, Pamela, and Rebecca all had benefits that started counting more than five years before Congress passed the 1836 law.",
    ],
    "catharine-covered": [
      "Catharine’s pension counted from William’s death",
      "Her first certificate was issued five years later, in 1837.",
    ],
    "chloe-certificate-date": [
      "Chloe waited 37 days after filing",
      "The 1838 law let Chloe apply for her first pension.",
    ],
    "chloe-first-payment": [
      "Chloe’s first recorded payment",
      "Her pension counted back to March 1836 under the 1838 law. Her first recorded payment came more than three years after that start date.",
    ],
    "oakley-first-award-revised": [
      "Officials revised Catharine’s first pension",
      "Because the two awards covered some of the same years, officials ended the first when the second began.",
    ],
  };
  const recordNotes = {
    "early-pension-files": "The fire appears to have destroyed early pension records, leaving gaps in what we know about the first awards.",
    "mccullar-second-enlistment": "William said he served the full term. By his account, his service ended before he married Chloe. That timing mattered under the 1836 law.",
    "walden-fort-griswold": "Mary and Andrew had been married less than eight months. Andrew had gone back to defend the fort as a volunteer.",
    "richard-goode-death": "Rebecca’s sworn declaration places Richard’s death around 1800. Her certificates give 1807.",
    "walden-second-widowhood": "Isaac died before the July 4, 1836 cutoff. Mary had been widowed a second time for nearly 12 years when the 1837 amendment let her apply through Andrew’s service.",
    "backdated-starts": "Dinah’s, Mary’s, Pamela’s, and Rebecca’s awards all counted from March 4, 1831. The first chart measures from that date to the certificate date used for each widow.",
    "oakley-douglass-death": "",
    "catharine-covered": "Her pension counted from the day her first husband died. The first chart measures from that date to the 1858 revision.",
    "damon-marriage": "Esther married Noah in 1835, decades after the marriage cutoffs Congress would set in 1838 and 1848.",
    "oakley-second-widowhood": "Catharine gave different years for William Oakley’s death. Both accounts put it before the July 1836 cutoff, so she could apply under the 1837 amendment.",
    "law-scroll-1836": "Garret’s record credited him with 21 months of service. Dinah’s certificate was issued 140 days after she filed.",
    "law-1837": "Mary filed on April 29, 1837, and her certificate was issued 59 days later.",
    "mary-certificate-date": "She filed on April 29, 1837. Her certificate was issued 59 days later, and her benefits counted back to March 4, 1831.",
    "catharine-certificate-date": "This was her first certificate, issued for William Douglass’s service. The plot measures the time from her application to this certificate.",
    "walden-first-certificate": "Nearly 56 years had passed since Andrew died. A witness said friends and the town helped Mary get by.",
    "oakley-first-award": "The Secretary of War ruled that William Oakley’s pension during their marriage should not reduce her first award.",
    "widow-comparison": "Dinah applied on March 14, 1837. Her certificate records March 4, 1831, as her benefit start date.",
    "rebecca-first-certificate": "The second chart uses this first certificate. Officials credited Richard with 13 months as a captain.",
    "law-1838": "The law let Chloe apply even though she married after William finished serving. Her five-year award counted back to March 4, 1836.",
    "chloe-certificate-date": "The second chart uses this first certificate. Her five-year award counted back to March 4, 1836.",
    "chloe-first-payment": "Chloe’s agent collected six installments in one payment after her certificate was issued in February.",
    "pamela-petition": "Pamela sent witness statements to support her claim that Samuel had served about two years.",
    "pamela-proof": "A Senate committee found that the evidence established six months of Samuel’s service.",
    "walden-child-payment": "The letter gives the period the payment covered. It doesn’t record the day it was made.",
    "chloe-lapse": "The five-year term began in March 1836 and expired in March 1841.",
    "law-1842": "Women widowed again by the time they applied could claim under the 1838 law.",
    "chloe-renewal": "Chloe’s renewed benefits began to count on March 4, 1843, the day after Congress passed the law.",
    "chloe-renewal-certificate": "Chloe’s renewed benefits counted from March 4, 1843. The first chart uses this renewal certificate.",
    "law-1844-extension": "Chloe’s July 27 receipt covered two installments under the earlier one-year renewal.",
    "chloe-last-payment": "The payment covered benefits through Sept. 4.",
    "chloe-dies": "The National Archives places her death between her last signed voucher on Sept. 4, 1845 and the next payment due March 4, 1846.",
    "pamela-senate-recommendation": "The committee found evidence of six months of Samuel’s service and recommended a separate bill. Pamela’s eventual certificate cited the 1836 law.",
    "pamela-heirs-proof": "The court affidavits also confirm that Pamela was still a widow when she died.",
    "pamela-certificate": "Pamela’s award covered March 4, 1831, through May 5, 1843, the day she died. In 1848, a court identified the five surviving children officials later named on the certificate.",
    "law-1853": "The request concerned Catharine’s first pension, based on William Douglass’s service.",
    "esther-covered": "Esther’s roll counts her benefits from the day Noah died. The first chart uses that entry.",
    "esther-files": "",
    "esther-certificate": "Esther filed on Oct. 25, 1855.",
    "oakley-first-award-revised": "The interval below begins on March 1, 1832, when benefits from Catharine’s first pension began to count.",
    "rebecca-revision": "Officials credited Richard with two years of service and raised the annual award from $260 to $480 for the same benefit period.",
    "esther-1905": "The Pension Office recorded the change from $12 to $24 a month.",
    "esther-1906": "",
  };
  const recordTitles = {
    "law-in-opening": "Seven years of half pay",
    "walden-fort-griswold": "Mary’s account of Andrew’s death at Fort Griswold",
    "mccullar-marriage": "The marriage date in Chloe’s pension file",
    "law-1792": "The 1792 act’s two-year filing window",
    "early-pension-files": "The National Archives account of the lost records",
    "richard-goode-death": "Rebecca’s declaration places Richard’s death around 1800",
    "backdated-starts": "The benefit start date on Dinah’s certificate",
    "catharine-covered": "March 1, 1832 on Catharine’s pension roll",
    "law-scroll-1836": "Dinah’s testimony about Garret’s service after their wedding",
    "law-1837": "Mary’s own words about losing Andrew",
    "mary-certificate-date": "Mary’s first pension certificate",
    "walden-first-certificate": "How Mary got by before she could apply",
    "catharine-certificate-date": "Catharine’s certificate in the second scatter plot",
    "oakley-first-award": "Catharine’s $30-a-year pension",
    "widow-comparison": "Dinah’s pension certificate",
    "law-1838": "The marriage cutoff in the 1838 act",
    "chloe-first-payment": "Chloe’s agent collected six installments at once",
    "pamela-proof": "A Senate committee found evidence of six months of service",
    "chloe-lapse": "The gap in Chloe’s payment record",
    "pamela-senate-recommendation": "A Senate committee recommended a pension for Pamela Allen",
    "law-1842": "The 1842 amendment on remarried widows",
    "chloe-renewal": "Judge Bancroft’s note that Chloe couldn’t come to court",
    "pamela-dies": "A doctor recorded Pamela’s death",
    "chloe-renewal-certificate": "Chloe’s renewal certificate",
    "law-1844-extension": "Chloe’s July 27 receipt",
    "law-feb-1848": "The eligibility rules in the February 1848 act",
    "pamela-certificate": "What Pamela could tell Congress about Samuel’s service",
    "goode-heirs": "The letter forwarding the heirs’ request",
    "law-1853": "Catharine’s account of drawing rations while William served",
    "esther-covered": "July 2, 1853 on Esther’s pension roll",
    "law-1855": "The 1855 act for Navy widows",
    "esther-certificate": "Esther’s pension certificate",
    "oakley-first-award-revised": "The revised certificate for Catharine’s first pension",
    "law-1878": "Fourteen days of service or one engagement",
    "rebecca-revision": "The two letters Rebecca had about Richard’s service",
    "esther-1905": "How Esther supported herself, in her mother’s words",
    "esther-1906": "The Pension Bureau’s account of Esther’s death",
  };
  const sharedRecordNotes = {
    "law-scroll-1836": "Pamela Allen’s certificate cited Section 3, and Rebecca Goode applied under the same law. Mary Walden and Catharine Oakley could apply after the 1837 amendment covered women widowed twice. Chloe McCullar had married after William finished serving and qualified under the 1838 law.",
    "law-1837": "Catharine Oakley also qualified because her second husband died before the cutoff. Officials issued her certificate 59 days after she filed, the same wait as Mary’s.",
    "law-1853": "Dropping the marriage cutoff also meant Esther Damon could apply after Noah died, even though they had married in 1835.",
  };
  const highlightTestimony = {
    "law-scroll-1836": {
      quote: "he was away from home in service, almost the whole time after they were married",
      source: "Dinah Van Cleef’s declaration",
      file: 111446541,
      page: 4,
    },
    "law-1837": {
      quote: "from joy & pleasure to mourning and sorrow",
      source: "Mary Walden on her first husband’s death",
      file: 53866376,
      page: 5,
    },
    "chloe-renewal": {
      quote: "unable to attend court, or leave her room",
      source: "Judge Bancroft on Chloe’s 1839 application",
      file: 144178250,
      page: 12,
    },
    "pamela-certificate": {
      quote: "she is unable to state the different times of his service",
      source: "Pamela Allen’s 1840 petition to Congress",
      file: 53808041,
      page: 46,
    },
    "law-1853": {
      quote: "I was there with him during that time and drew his rations.",
      source: "Catharine Oakley’s 1837 declaration",
      file: 196319131,
      page: 22,
    },
    "rebecca-revision": {
      quote: "she has no documentary evidence of the services of her said husband except two letters",
      source: "Rebecca Goode’s 1837 declaration",
      file: 54688275,
      page: 6,
    },
    "esther-1905": {
      quote: "Esther went out to work to maintain herself",
      source: "Testimony of Elizabeth Frink, Esther’s mother",
      file: 54364648,
      page: 10,
    },
  };

  function addHighlightTestimony(heading, { quote, source, file, page }) {
    const testimony = document.createElement("figure");
    testimony.className = "seven-record-testimony";
    const quotation = document.createElement("blockquote");
    quotation.textContent = `“${quote}”`;
    const attribution = document.createElement("figcaption");
    const link = document.createElement("a");
    link.href = `https://catalog.archives.gov/id/${file}?objectPage=${page}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.dataset.recordSource = "";
    link.textContent = `Page ${page}`;
    link.setAttribute("aria-label", `Page ${page} of the source for ${source}`);
    attribution.append(source, " ", link);
    testimony.append(quotation, attribution);
    heading.after(testimony);
  }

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

  const monthAndDay = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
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
    const dateSeparator = /\d$/.test(datedDay) ? ", " : " ";
    const recordDate = [datedDay, caption].filter(Boolean).join(dateSeparator);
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
    heading.classList.add("seven-record-title");
    if (recordTitles[row.id]) heading.textContent = recordTitles[row.id];
    if (row.id in recordNotes) {
      panel.querySelectorAll("p:not(.seven-record-year, [data-record-detail], [data-record-detail] p)")
        .forEach((paragraph) => paragraph.remove());
      let previous = heading;
      for (const note of [recordNotes[row.id], sharedRecordNotes[row.id]].filter(Boolean)) {
        const paragraph = document.createElement("p");
        paragraph.textContent = note;
        previous.after(paragraph);
        previous = paragraph;
      }
    }
    if (highlightTestimony[row.id]) addHighlightTestimony(heading, highlightTestimony[row.id]);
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
    const entryCopy = rightSideCopy[row.id] ?? (row.dataset.lineNote ? [row.dataset.lineNote] : []);
    const hasContextDetails = notesOnly && row.id !== "war-ends";
    const copy = document.createElement("div");
    copy.className = "seven-event-copy";
    const hasContextHeading = stickyLaw || historyTitle || hasContextDetails;
    if (hasContextHeading) {
      const contextHeading = document.createElement("h3");
      contextHeading.className = "seven-context-heading";
      contextHeading.textContent = (rightSideCopy[row.id]?.[0] ?? lawLabel ?? row.dataset.stickyLaw ?? historyTitle) || title;
      copy.append(contextHeading);
    }
    if (lawLabel) row.classList.add("seven-law");
    if (stickyLaw) {
      lawCaptions.push({ row, marker: year, date: row.dataset.lawDate ?? recordDate, label: stickyLaw });
    }
    const paragraphs = hasContextHeading && rightSideCopy[row.id] ? entryCopy.slice(1) : entryCopy;
    if (paragraphs.length) {
      const narrative = document.createElement("div");
      narrative.className = "seven-narration";
      for (const paragraph of paragraphs) {
        const text = document.createElement("p");
        text.textContent = paragraph;
        narrative.append(text);
      }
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
      year.className = "seven-year";
      year.textContent = recordDate;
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
    const left = dotPositions[0] ?? 50;
    const right = dotPositions.at(-1) ?? left;
    trigger.type = "button";
    trigger.dataset.eventSymbol = widowMarker ? "widow" : symbol;
    if (kind !== "story" || (!obstacle && !continuation)) {
      recordYear.append(" ", eventLabel(kind, labelThread));
    }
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
      trigger.className = "seven-context-rail";
    }
    marker.append(trigger);
    row.append(panel);
    const containsRecord = (target) => trigger.contains(target) || panel.contains(target);
    const record = { button: trigger, panel, row, contains: containsRecord, x: (left + right) / 200, pinned: false };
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
    panel.addEventListener("toggle", (event) => {
      if (openRecord === record && event.target.open) record.pinned = true;
    }, true);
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

  const recordScans = new Map(
    [...document.getElementById("seven-record-scans").content.children]
      .map((scans) => [scans.dataset.recordRow, scans]),
  );

  function recordSource(link) {
    const url = new URL(link.href);
    const page = new URLSearchParams(url.hash.slice(1)).get("page");
    if (url.hostname === "catalog.archives.gov") {
      const file = url.pathname.match(/^\/id\/(\d+)\/?$/)?.[1];
      if (file) return { document: `nara:${file}`, page: url.searchParams.get("objectPage") };
    }
    if (url.hostname === "huggingface.co" && url.pathname.startsWith("/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/")) {
      const file = url.pathname.match(/\/(\d+)\.pdf$/i)?.[1];
      if (file) return { document: `nara:${file}`, page };
    }
    if (/\.pdf$/i.test(url.pathname)) return { document: `${url.origin}${url.pathname}${url.search}`, page };
    return { document: url.href, page: null };
  }

  story.querySelectorAll(".seven-record").forEach((panel) => {
    const scans = recordScans.get(panel.closest(".seven-event").id);
    if (scans) {
      panel.querySelectorAll(".timeline-source-pages, .wc-certificates").forEach((gallery) => gallery.remove());
      panel.append(scans.cloneNode(true));
    }
    const citationContainers = new Set();
    const scanLink = panel.querySelector(".seven-record-scans a[href]");
    const sources = scanLink ? [recordSource(scanLink)] : [];
    panel.querySelectorAll('a[href]:not([href^="#"], .seven-record-scans a, .seven-record-testimony a)').forEach((link) => {
      if (link.hasAttribute("data-record-source")) {
        const source = recordSource(link);
        const repeated = sources.some((other) => other.document === source.document &&
          (!source.page || !other.page || other.page === source.page));
        if (!repeated) {
          sources.push(source);
          return;
        }
      }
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
    if (!event.record) return;
    const { button, panel } = event.record;
    if (button.matches(".seven-context-rail") && !panel.querySelector("p:not(.seven-record-year), img, details, a[href]")) {
      button.remove();
      panel.remove();
      delete event.record;
    }
  });

  const ending = document.createElement("p");
  ending.className = "seven-duration";
  ending.innerHTML = "<strong>53 years</strong>\n<span>From her benefit start date to her death.</span>";
  const estherEnding = document.querySelector("#esther-1906 .seven-narration");
  const finalSentence = document.createElement("p");
  finalSentence.textContent = "She was the last Revolutionary War widow on the Pension Bureau’s roll.";
  estherEnding.append(ending, finalSentence);
  masthead.hidden = true;
  masthead.removeAttribute("id");
  story.querySelector(".story-prologue").id = "top";
  timelineHeading.hidden = false;
  story.classList.add("seven-story");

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
        const dateLabel = latestLaw.row.hasAttribute("data-sticky-law") ? "Private Act of" : "Law of";
        lawYear.textContent = `${dateLabel} ${latestLaw.date}`;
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
})();

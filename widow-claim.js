// Dates tied to a single award and checked against the source pages below.
const scanCheckedWidowWaits = {
  "196216029": {
    year: "1853",
    start: "1853-12-12",
    end: "1854-02-20",
    note: "Nancy lived in Athens Township, Ohio. Joel, a private in the Virginia Continental Line, died a month before she made her declaration. The county clerk found no marriage record, so her brother David’s testimony about attending the wedding helped document it.",
    sources: [
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/196214015-196223083/196216029.pdf#page=15", "Sworn declaration"],
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/196214015-196223083/196216029.pdf#page=3", "Certificate entry"],
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/196214015-196223083/196216029.pdf#page=22", "Witness affidavit"],
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/196214015-196223083/196216029.pdf#page=39", "Clerk’s letter"],
    ],
  },
  "54699187": {
    year: "1836",
    start: "1840-09-02",
    startLabel: "Application recorded",
    end: "1842-11-08",
    note: "Mary lived in Lancaster County, Pennsylvania. Her claim was suspended for more proof of marriage. Her brother gave an affidavit before the Pension Office issued the certificate.",
    sources: [],
  },
  "111718571": {
    year: "1838",
    start: "1839-04-22",
    end: "1847-01-19",
    note: "Hannah lived in Fowler, Ohio. Her certificate credited Daniel with 11 months and 21 days of military service.",
    sources: [
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/111712797-111722225/111718571.pdf#page=4", "Sworn declaration"],
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/111712797-111722225/111718571.pdf#page=24", "Certificate entry"],
    ],
  },
  "53808041": {
    year: "1836",
    start: "1837-02-01",
    end: "1849-07-24",
    note: "The Pension Office had suspended the claim for more proof by 1840. The certificate was issued after Pamela died and named her children as payees.",
    sources: [
      ["https://www.govinfo.gov/content/pkg/SERIALSET-00359_00_00-060-0337-0000/pdf/SERIALSET-00359_00_00-060-0337-0000.pdf", "Senate report"],
      ["https://huggingface.co/datasets/RevolutionCrossroads/nara_revolutionary_war_pension_files_PDFs/resolve/main/media/pdfs/53802249-53812594/53808041.pdf#page=2", "Certificate"],
    ],
  },
};

const widowMarriageLaws = {
  "1836": {
    date: "1836-07-04",
    rule: "The 1836 law covered qualifying widows who married before their husbands finished serving.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-5/pdf/STATUTE-5-Pg127.pdf#page=2",
  },
  "1838": {
    date: "1838-07-07",
    rule: "The 1838 law opened a route for qualifying widows who married after service and before January 1, 1794.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-5/pdf/STATUTE-5-Pg303.pdf",
  },
  "1848": {
    date: "1848-07-29",
    rule: "The 1848 law extended eligibility to qualifying widows who married on or before January 1, 1800.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-9/pdf/STATUTE-9-Pg266.pdf#page=1",
  },
  "1853": {
    date: "1853-02-03",
    rule: "The 1853 law opened a route for qualifying Revolutionary Army widows who married after January 1, 1800.",
    source: "https://www.govinfo.gov/content/pkg/STATUTE-10/pdf/STATUTE-10-Pg154.pdf",
  },
};

async function setupWidowClaimExplorer(people) {
  const explorer = document.querySelector("#widow-claim-explorer");
  if (!explorer) return;

  let data = { applications: {}, awards: {}, branches: {} };
  try {
    const response = await fetch("./assets/widow-claim-waits.json?v=2");
    if (!response.ok) throw new Error("Claim evidence is unavailable");
    data = await response.json();
  } catch {
    explorer.querySelector("#widow-game-date-status").hidden = false;
  }
  const waits = { ...data.applications, ...scanCheckedWidowWaits };
  const search = explorer.querySelector("#widow-claim-search");
  const select = explorer.querySelector("#widow-claim-person");
  const count = explorer.querySelector("#widow-claim-count");
  const profile = explorer.querySelector(".widow-claim-profile");
  const name = explorer.querySelector("#widow-claim-name");
  const file = explorer.querySelector("#widow-claim-file");
  const paths = explorer.querySelector("#widow-claim-paths");
  const evidence = explorer.querySelector("#widow-claim-evidence");
  const result = explorer.querySelector("#widow-claim-result");
  const story = explorer.querySelector("#widow-claim-story");
  const sources = explorer.querySelector("#widow-claim-sources");
  const caseTimeline = explorer.querySelector("#widow-claim-case-timeline");
  const wait = explorer.querySelector("#widow-claim-wait");
  const waitUnknown = explorer.querySelector("#widow-claim-wait-unknown");
  const gameChoices = explorer.querySelector("#widow-game-choices");
  const gameQuestion = explorer.querySelector("#widow-game-question");
  const gameOptions = explorer.querySelector("#widow-game-options");
  const sceneDate = explorer.querySelector("#widow-game-scene-date");
  const replay = explorer.querySelector("#widow-game-replay");
  const restart = explorer.querySelector("#widow-game-restart");
  const next = explorer.querySelector("#widow-game-next");
  const gameContext = explorer.querySelector("#widow-game-context");
  const lawSources = explorer.querySelector("#widow-game-law-sources");
  const gameWait = explorer.querySelector("#widow-game-wait");
  const gameWaitTitle = explorer.querySelector("#widow-game-wait-title");
  const gameWaitText = explorer.querySelector("#widow-game-wait-text");
  const gameLawWait = explorer.querySelector("#widow-game-law-wait");
  const reveal = explorer.querySelector("#widow-game-reveal");
  const ordered = [...people].sort((a, b) => a.name.localeCompare(b.name) || a.file.localeCompare(b.file));
  const byId = new Map(people.map((person) => [person.id, person]));
  const byLaw = new Map([["all", people]]);
  for (const person of people) {
    for (const { year } of person.laws) {
      if (!byLaw.has(year)) byLaw.set(year, []);
      byLaw.get(year).push(person);
    }
  }
  const pools = new Map(byLaw);
  for (const [key, branch] of Object.entries(data.branches)) {
    pools.set(key, branch.ids.map((id) => byId.get(id)));
  }
  const remainingByLaw = new Map();
  let caseToReveal;
  const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
  const number = new Intl.NumberFormat("en-US");

  function populateMatches() {
    const words = search.value.toLowerCase().trim().split(/\s+/);
    const matching = ordered.filter((person) => {
      const text = `${person.name} ${person.file}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
    const placeholder = new Option(matching.length ? "Select a widow" : "No matching widows", "");
    select.replaceChildren(placeholder, ...matching.map((person) => (
      new Option(`${person.name} · ${person.file}`, person.id)
    )));
    select.disabled = matching.length === 0;
    count.textContent = `${number.format(matching.length)} ${matching.length === 1 ? "profile" : "profiles"}`;
  }

  function addSources(container, entries) {
    entries.forEach(({ url, label }, index) => {
      if (index) container.append(" · ");
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = label;
      container.append(link);
    });
  }

  function daysBetween(start, end) {
    return (Date.parse(end) - Date.parse(start)) / 86400000;
  }

  function waitLabel(details) {
    const days = daysBetween(details.start, details.end);
    const duration = `${number.format(days)} ${days === 1 ? "day" : "days"}`;
    if (!details.award) return `${duration} to a certificate`;
    return days ? `Benefits went back ${duration}` : "Benefits started on the certificate date";
  }

  function timingFor(person) {
    const application = waits[person.id];
    const award = data.awards[person.id];
    if (application || !award) return application;
    const [start, end, page] = award;
    const pdf = person.laws.flatMap((law) => law.sources).map(({ url }) => url.split("#")[0])
      .find((url) => url.startsWith("https://huggingface.co/") && url.endsWith(`/${person.id}.pdf`));
    const sources = pdf && page ? [[`${pdf}#page=${page}`, "Read the certificate record"]] : [];
    return { start, end, startLabel: "Benefit start on paper", award: true, sources };
  }

  function timingStartLabel(details) {
    return details.startLabel || (details.year ? "Sworn declaration" : "Application or declaration");
  }

  function showCaseTimeline(details, law) {
    caseTimeline.replaceChildren();
    const lawYear = law?.sources.length && /^\d{4}$/.test(law.year) ? law.year : null;
    caseTimeline.hidden = !details && !lawYear;
    if (caseTimeline.hidden) return false;

    const title = document.createElement("figcaption");
    title.textContent = details ? waitLabel(details) : "Pension law in her file";
    caseTimeline.append(title);

    if (lawYear) {
      const label = document.createElement("p");
      label.className = "widow-claim-timeline-law";
      const year = document.createElement("time");
      year.dateTime = lawYear;
      year.textContent = lawYear;
      const lawName = document.createElement("strong");
      lawName.append(year, " law");
      const effect = document.createElement("span");
      effect.textContent = law.description;
      label.append(lawName, effect);
      caseTimeline.append(label);
    }
    if (!details) return Boolean(lawYear);

    const start = Date.parse(details.start);
    const end = Date.parse(details.end);
    const lawStart = lawYear ? Date.parse(`${lawYear}-01-01`) : start;
    const lawEnd = lawYear ? Date.parse(`${Number(lawYear) + 1}-01-01`) : end;
    const origin = Math.min(start, lawStart);
    const span = Math.max(end, lawEnd) - origin;
    const offset = (date) => `${span ? (date - origin) / span * 100 : 50}%`;
    const plot = document.createElement("div");
    plot.className = "widow-claim-timeline-plot";
    plot.setAttribute("aria-hidden", "true");
    plot.style.setProperty("--claim-start", offset(start));
    plot.style.setProperty("--claim-end", offset(end));
    if (lawYear) {
      const band = document.createElement("span");
      band.className = "widow-claim-law-year";
      band.style.setProperty("--law-start", offset(lawStart));
      band.style.setProperty("--law-end", offset(lawEnd));
      plot.append(band);
    }
    caseTimeline.append(plot);

    const dates = document.createElement("dl");
    dates.className = "widow-claim-timeline-dates";
    const events = [
      [timingStartLabel(details), details.start],
      ["Certificate issued", details.end],
    ];
    const sameDay = details.start === details.end;
    caseTimeline.classList.toggle("widow-claim-timeline-award", Boolean(details.award));
    for (const [label, date] of sameDay
      ? [[`${events[0][0]} and certificate issue`, details.start]]
      : events) {
      const event = document.createElement("div");
      const term = document.createElement("dt");
      term.textContent = label;
      const value = document.createElement("dd");
      const time = document.createElement("time");
      time.dateTime = date;
      time.textContent = dateFormatter.format(new Date(date));
      value.append(time);
      event.append(term, value);
      dates.append(event);
    }
    caseTimeline.append(dates);
    return Boolean(lawYear);
  }

  function showWait(details, hasTimeline) {
    wait.replaceChildren();
    wait.hidden = true;
    if (!details) return;
    if (!hasTimeline) {
      const title = document.createElement("strong");
      title.textContent = waitLabel(details);
      const dates = document.createElement("p");
      dates.textContent = `${timingStartLabel(details)} ${dateFormatter.format(new Date(details.start))} · Certificate ${dateFormatter.format(new Date(details.end))}`;
      wait.append(title, dates);
    }
    if (!details.year) {
      const scope = document.createElement("p");
      scope.textContent = details.award
        ? "The benefit start tells us when the money was owed. Her filing date is unclear. The certificate may come from another stage of her claim."
        : "These dates were matched in the application-date review for this pension file. The dated award may come from another stage in her claim.";
      wait.append(scope);
    }
    if (details.note) {
      const note = document.createElement("p");
      note.textContent = details.note;
      wait.append(note);
    }
    if (details.sources.length) {
      const noteSources = document.createElement("p");
      addSources(noteSources, details.sources.map(([url, label]) => ({ url, label })));
      wait.append(noteSources);
    }
    wait.hidden = !wait.childElementCount;
  }

  function showPath(person, law, button, game = false) {
    for (const choice of paths.children) choice.setAttribute("aria-pressed", String(choice === button));
    result.textContent = game ? person.name : `${person.name} under the ${law.year} pension law`;
    story.textContent = law.description;
    sources.replaceChildren();
    addSources(sources, law.sources);
    const timing = game ? timingFor(person) : waits[person.id];
    const pathTiming = game || !timing?.year || timing.year === law.year ? timing : null;
    story.hidden = showCaseTimeline(game ? pathTiming : null, game ? law : null);
    showWait(pathTiming, game);
    waitUnknown.hidden = !!pathTiming;
    evidence.hidden = false;
    result.focus();
  }

  function showProfile(person) {
    evidence.hidden = true;
    profile.hidden = !person;
    paths.replaceChildren();
    if (!person) return;
    name.textContent = person.name;
    file.textContent = `Pension file ${person.file}`;
    for (const law of person.laws) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `${law.year} law`;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-controls", evidence.id);
      button.addEventListener("click", () => showPath(person, law, button));
      paths.append(button);
    }
  }

  function choose(question, options, context = "", focus = true, date = "") {
    caseToReveal = null;
    replay.hidden = true;
    gameWait.hidden = true;
    showProfile(null);
    gameChoices.hidden = false;
    sceneDate.textContent = date;
    sceneDate.hidden = !date;
    gameQuestion.textContent = question;
    gameContext.textContent = context;
    gameContext.hidden = !context;
    lawSources.hidden = true;
    lawSources.replaceChildren();
    gameOptions.replaceChildren(...options.map(({ label, run }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", run);
      return button;
    }));
    if (focus) gameQuestion.focus();
  }

  function drawCase(year) {
    let remaining = remainingByLaw.get(year);
    if (!remaining?.length) {
      remaining = [...pools.get(year)];
      for (let i = remaining.length - 1; i > 0; i--) {
        const swap = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[swap]] = [remaining[swap], remaining[i]];
      }
      // Open each pool with a timed case when available, then use the full pool.
      if (!remainingByLaw.has(year)) {
        const timed = remaining.findIndex((person) => waits[person.id]);
        if (timed >= 0) remaining.push(...remaining.splice(timed, 1));
      }
      remainingByLaw.set(year, remaining);
    }
    return remaining.pop();
  }

  function showGameWait(pool, lawWait = "") {
    const person = drawCase(pool);
    const timing = timingFor(person);
    const year = data.branches[pool]?.year ?? pool;
    const law = person.laws.find((entry) => entry.year === (year === "all" ? timing?.year : year))
      ?? person.laws[0];
    caseToReveal = { person, law, pool, lawWait };
    replay.hidden = true;
    evidence.hidden = true;
    gameChoices.hidden = true;
    gameWait.hidden = false;
    gameWaitTitle.textContent = timing ? waitLabel(timing) : "See what happened to her claim";
    if (!timing) {
      gameWaitText.textContent = "You can still read the story while the date data is unavailable.";
    } else if (timing.award) {
      gameWaitText.textContent = "That’s the span from the date benefits began on paper to the recorded certificate. Her filing date is unclear.";
    } else {
      gameWaitText.textContent = "That’s the time from a recorded application or sworn declaration to a certificate in this pension file.";
    }
    gameLawWait.textContent = lawWait;
    gameLawWait.hidden = !lawWait;
    gameWaitTitle.focus();
  }

  function chooseRecordedLaw() {
    const years = [...byLaw.keys()].filter((year) => year !== "all").sort();
    choose("Which law would you like to explore?", [
      { label: `Any law · ${number.format(people.length)} widows`, run: () => showGameWait("all") },
      ...years.map((year) => ({
        label: `${year} · ${number.format(byLaw.get(year).length)}`,
        run: () => showGameWait(year),
      })),
    ], "Each story comes from a widow’s pension file. A widow can appear under several laws if her file mentions several.");
  }

  function checkMarriageRule(qualifyingYear) {
    const current = widowMarriageLaws["1836"];
    const qualifying = widowMarriageLaws[qualifyingYear];
    const waitDays = daysBetween(current.date, qualifying.date);
    const date = dateFormatter.format(new Date(qualifying.date));
    const lawWait = `Your path opened on ${date}, ${number.format(waitDays)} days after the law of July 1836.`;
    const preferred = { "1848": "cutoff1848", "1853": "cutoff1853" }[qualifyingYear];
    const pool = pools.has(preferred) ? preferred : qualifyingYear;
    choose("Your marriage date bars your claim", [
      {
        label: `Continue to ${qualifyingYear}`,
        run: () => {
          choose("Congress changes the rules", [
            { label: "Prepare my sworn claim", run: () => showGameWait(pool, lawWait) },
            ...(qualifyingYear === "1838" && pools.has("proof1838") ? [
              { label: "Look for a missing marriage record", run: () => followMarriageProof(lawWait) },
            ] : []),
            { label: "Go back", run: () => checkMarriageRule(qualifyingYear) },
          ], `${qualifying.rule} You can now try to prove your marriage and your husband’s service.`, true, date);
          addSources(lawSources, [{ url: qualifying.source, label: `Read the ${qualifyingYear} law` }]);
          lawSources.hidden = false;
        },
      },
      { label: "Go back", run: askAboutMarriage },
    ], `The new law requires you to have married before your husband finished serving. You’ll have to wait until ${date} for a law that covers your marriage date.`, true, "July 1836");
    addSources(lawSources, [{ url: current.source, label: "Read the 1836 law" }]);
    lawSources.hidden = false;
  }

  function askAboutMarriage() {
    choose("When did you marry?", [
      { label: "Before January 1, 1794", run: () => checkMarriageRule("1838") },
      { label: "From January 1, 1794 through January 1, 1800", run: () => checkMarriageRule("1848") },
      { label: "After January 1, 1800", run: () => checkMarriageRule("1853") },
      { label: "Go back", run: () => startGame() },
    ], "Your husband served in the Revolutionary Army. You married after he came home. Now the year of your wedding will decide how long you have to wait for a change in the law.", true, "July 1836");
  }

  function storyOutcome(date, title, context, pool, back, lawWait = "") {
    choose(title, [
      { label: "See where this claim leads", run: () => showGameWait(pool, lawWait) },
      { label: "Go back", run: back },
    ], context, true, date);
  }

  function followService() {
    choose("The Pension Office needs proof", [
      {
        label: "Ask officials to check his service records",
        run: () => storyOutcome("1836", "The dates of his service are now part of your claim",
          "The office must decide whether the records place him in service after your wedding. The women who made this case sometimes had to supply more evidence.",
          pools.has("service1836") ? "service1836" : "1836", followService),
      },
      ...(pools.has("switch1836") ? [{
        label: "The records place our wedding after his service. Try again under a later law.",
        run: () => storyOutcome("July 1838", "There’s a new way to apply",
          "If the office places your wedding after his last service and before 1794, you can ask it to consider your claim under the new law. You still have to prove the marriage.",
          "switch1836", followService),
      }] : []),
      { label: "Go back", run: () => startGame() },
    ], "Your marriage date can qualify you. Now you need to show when you married and that your husband was still serving after the wedding.", true, "July 1836");
  }

  function followMarriageProof(lawWait) {
    storyOutcome("After July 1838", "You need another way to prove you married",
      "Written proof can be hard to get. Some widows had to find witnesses or ask family members for records before their claims could go forward.",
      "proof1838", () => checkMarriageRule("1838"), lawWait);
  }

  function followRemarriage() {
    choose("Your second marriage complicates the claim", [
      {
        label: "Pursue a claim under the 1836 law",
        run: () => storyOutcome("1837", "Congress amends the law",
          "Women widowed again can ask officials to consider a claim based on an earlier husband’s service. The timing of that marriage and his service still matters.",
          "remarry1837", followRemarriage),
      },
      {
        label: "Pursue a claim under the law for marriages after service",
        run: () => storyOutcome("1842", "The remarriage rule changes again",
          "The law now extends the 1838 route to women widowed again after remarriage. You can ask the office to reconsider the claim on your first husband’s service.",
          "remarry1842", followRemarriage),
      },
      { label: "Go back", run: () => startGame() },
    ], "You’ve been widowed twice. You want to claim a pension based on your first husband’s Revolutionary War service.", true, "July 1836");
  }

  function followPension() {
    choose("You already have a pension", [
      {
        label: "Apply to keep receiving it under the new law",
        run: () => storyOutcome("1848", "You have to make another claim",
          "A new law lets qualifying widows receive pensions for as long as they remain widowed. Your earlier award is now part of the case you bring.",
          "renewal1848", followPension),
      },
      {
        label: "Go to the years when my pension stops",
        run: () => choose("Your pension stops coming", [
          {
            label: "Ask the Pension Office to put me back on the rolls",
            run: () => storyOutcome("During or after the Civil War", "You ask officials to restore your pension",
              "Getting back on the rolls becomes a claim of its own. The file can show both the earlier award and the effort to get it restored.",
              "restore1853", followPension),
          },
          {
            label: "Ask to be paid for the years I missed",
            run: () => storyOutcome("1878", "Restoring your pension leaves a question",
              "Getting back on the rolls leaves the missed payments unresolved. You ask officials to pay for the years when your pension had stopped.",
              "restore1878", followPension),
          },
          { label: "Go back", run: followPension },
        ], "Your pension had already been awarded. Now you have to find out whether you can get it restored.", true, "The Civil War years and after"),
      },
      { label: "Go back", run: () => startGame() },
    ], "You’re a Revolutionary War widow who has already made it onto the pension rolls. Congress has passed a new pension law.", true, "1848");
  }

  function startGame(focus = true) {
    const otherPaths = pools.has("remarry1837") && pools.has("remarry1842")
      ? [{ label: "I remarried and was widowed again", run: followRemarriage }]
      : [];
    const pensionPath = ["renewal1848", "restore1853", "restore1878"].every((key) => pools.has(key))
      ? [{ label: "Start in 1848 with a pension already awarded", run: followPension }]
      : [];
    choose("When did you marry?", [
      { label: "Before my husband finished serving", run: followService },
      { label: "After he came home from the war", run: askAboutMarriage },
      ...otherPaths,
      ...pensionPath,
      { label: "Browse all widow stories", run: chooseRecordedLaw },
    ], "You’re a widow. Your husband fought in the Revolutionary War, and Congress has just passed a pension law. The first thing the Pension Office wants to know is whether you were married while he served.", focus, "July 1836");
  }

  reveal.addEventListener("click", () => {
    if (!caseToReveal) return;
    gameWait.hidden = true;
    replay.hidden = false;
    next.hidden = pools.get(caseToReveal.pool).length === 1;
    next.textContent = "Follow another widow on this path";
    showPath(caseToReveal.person, caseToReveal.law, null, true);
  });
  next.addEventListener("click", () => showGameWait(caseToReveal.pool, caseToReveal.lawWait));
  restart.addEventListener("click", () => startGame());
  search.addEventListener("input", () => {
    populateMatches();
    if (profile.hidden === false) showProfile(null);
  });
  select.addEventListener("change", () => {
    startGame(false);
    gameChoices.hidden = !!select.value;
    showProfile(byId.get(select.value));
  });
  populateMatches();
  startGame(false);
  explorer.hidden = false;

  return (person) => {
    if (search.value) {
      search.value = "";
      populateMatches();
    }
    select.value = person.id;
    startGame(false);
    gameChoices.hidden = true;
    showProfile(person);
    name.focus();
  };
}

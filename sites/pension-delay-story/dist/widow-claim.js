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

async function setupWidowClaimExplorer(people) {
  const explorer = document.querySelector("#widow-claim-explorer");
  if (!explorer) return;

  let applications = {};
  try {
    const response = await fetch("./assets/widow-claim-waits.json?v=2");
    if (!response.ok) throw new Error("Claim evidence is unavailable");
    ({ applications } = await response.json());
  } catch {
    explorer.querySelector("#widow-claim-date-status").hidden = false;
  }
  const waits = { ...applications, ...scanCheckedWidowWaits };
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
  const wait = explorer.querySelector("#widow-claim-wait");
  const waitUnknown = explorer.querySelector("#widow-claim-wait-unknown");
  const ordered = [...people].sort((a, b) => a.name.localeCompare(b.name) || a.file.localeCompare(b.file));
  const byId = new Map(people.map((person) => [person.id, person]));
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
    return `${duration} to a certificate`;
  }

  function timingStartLabel(details) {
    return details.startLabel || (details.year ? "Sworn declaration" : "Application or declaration");
  }

  function showWait(details) {
    wait.replaceChildren();
    wait.hidden = true;
    if (!details) return;
    const title = document.createElement("strong");
    title.textContent = waitLabel(details);
    const dates = document.createElement("p");
    dates.textContent = `${timingStartLabel(details)} ${dateFormatter.format(new Date(details.start))} · Certificate ${dateFormatter.format(new Date(details.end))}`;
    wait.append(title, dates);
    if (!details.year) {
      const scope = document.createElement("p");
      scope.textContent = "These dates were matched in the application-date review for this pension file. The dated award may come from another stage in her claim.";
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

  function showPath(person, law, button) {
    for (const choice of paths.children) choice.setAttribute("aria-pressed", String(choice === button));
    result.textContent = `${person.name} under the ${law.year} pension law`;
    story.textContent = law.description;
    sources.replaceChildren();
    addSources(sources, law.sources);
    const timing = waits[person.id];
    const pathTiming = !timing?.year || timing.year === law.year ? timing : null;
    showWait(pathTiming);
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

  search.addEventListener("input", () => {
    populateMatches();
    if (profile.hidden === false) showProfile(null);
  });
  select.addEventListener("change", () => {
    showProfile(byId.get(select.value));
  });
  populateMatches();
  explorer.hidden = false;

  return (person) => {
    if (search.value) {
      search.value = "";
      populateMatches();
    }
    select.value = person.id;
    showProfile(person);
    name.focus();
  };
}

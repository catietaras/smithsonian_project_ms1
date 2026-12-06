(() => {
  const grid = document.querySelector("#widow-period-grid");
  const tools = document.querySelector("#widow-grid-tools");
  const filters = document.querySelector("#widow-filter-options");
  const shuffle = document.querySelector("#shuffle-widows");
  const status = document.querySelector("#widow-grid-status");
  if (!grid || !tools || !filters || !shuffle || !status) return;

  const size = 9;
  const storageKey = "pension-story-person-grid-v1";
  const featured = Array.from(grid.children, (card) => card.dataset.widowId);
  const formatCount = new Intl.NumberFormat("en-US");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cardReveal = "IntersectionObserver" in window
    ? new IntersectionObserver((entries, observer) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          target.removeAttribute("data-grid-pending");
          observer.unobserve(target);
        }
      }, { rootMargin: "0px 0px -8% 0px" })
    : null;
  let activeLaw = "all";
  const pools = new Map();
  let records;
  let duplicateNames;
  let followClaim;

  function readProgress() {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) ?? {};
    } catch {
      return {};
    }
  }

  const saved = readProgress();

  function saveProgress() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(pools)));
    } catch {
      // The current session can still shuffle if local storage is unavailable.
    }
  }

  function shuffled(ids) {
    const order = [...ids];
    for (let i = order.length - 1; i > 0; i--) {
      const swap = Math.floor(Math.random() * (i + 1));
      [order[i], order[swap]] = [order[swap], order[i]];
    }
    return order;
  }

  function makePool(ids, law) {
    const allowed = new Set(ids);
    const previous = saved[law];
    if (Array.isArray(previous?.order) && previous.order.length === ids.length
        && new Set(previous.order).size === ids.length
        && previous.order.every((id) => allowed.has(id))
        && Number.isInteger(previous.offset) && previous.offset >= 0 && previous.offset < ids.length) {
      return previous;
    }

    const first = featured.filter((id) => allowed.has(id));
    const firstSet = new Set(first);
    return { order: [...first, ...shuffled(ids.filter((id) => !firstSet.has(id)))], offset: 0 };
  }

  function makeText(tag, content, className) {
    const element = document.createElement(tag);
    element.textContent = content;
    if (className) element.className = className;
    return element;
  }

  function renderCard(person) {
    const card = document.createElement("li");
    card.dataset.widowId = person.id;
    const heading = makeText("h3", person.name);
    if (followClaim) {
      const nameButton = makeText("button", person.name, "widow-grid-name");
      nameButton.type = "button";
      nameButton.setAttribute("aria-controls", "widow-claim-explorer");
      nameButton.addEventListener("click", () => followClaim(person));
      heading.replaceChildren(nameButton);
    }
    card.append(heading);

    if (duplicateNames.has(person.name.toLowerCase())) {
      card.append(makeText("p", `Pension file ${person.file}`, "widow-file-id"));
    }

    const lawSteps = document.createElement("ol");
    lawSteps.className = "widow-law-steps";
    lawSteps.setAttribute("aria-label", "Legal history");
    lawSteps.setAttribute("role", "list");
    lawSteps.id = `widow-history-${person.id}`;
    const otherSteps = [];

    for (const law of person.laws) {
      const entry = document.createElement("li");
      if (law.year === activeLaw) entry.className = "widow-law-match";
      else if (activeLaw !== "all") {
        entry.hidden = true;
        otherSteps.push(entry);
      }
      entry.append(makeText("span", law.year, "widow-period-label"), makeText("p", law.description));

      const citations = makeText("p", "", "widow-period-source");
      law.sources.forEach(({ url, label }, index) => {
        if (index) citations.append(" · ");
        const link = makeText("a", label);
        link.href = url;
        link.target = "_blank";
        link.rel = "noreferrer";
        link.setAttribute("aria-label", `${label} for ${person.name}, ${law.year}`);
        citations.append(link);
      });
      entry.append(citations);
      lawSteps.append(entry);
    }

    card.append(lawSteps);
    if (otherSteps.length) {
      const showLabel = "Show full claim history";
      const hideLabel = `Show only the ${activeLaw} law`;
      const toggle = makeText("button", showLabel, "widow-history-toggle");
      toggle.type = "button";
      toggle.setAttribute("aria-controls", lawSteps.id);
      toggle.setAttribute("aria-expanded", "false");
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "false";
        for (const step of otherSteps) step.hidden = !expanded;
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.textContent = expanded ? hideLabel : showLabel;
      });
      card.append(toggle);
    }
    return card;
  }

  function render() {
    const { order, offset } = pools.get(activeLaw);
    const current = order.slice(offset, offset + size);
    const cards = current.map((id) => renderCard(records.get(id)));
    const revealOnScroll = cardReveal && !reducedMotion.matches;
    cardReveal?.disconnect();
    if (revealOnScroll) {
      for (const card of cards) card.setAttribute("data-grid-pending", "");
    }
    grid.replaceChildren(...cards);
    if (revealOnScroll) {
      for (const card of cards) cardReveal.observe(card);
    }

    for (const button of filters.children) {
      button.setAttribute("aria-pressed", String(button.dataset.law === activeLaw));
    }
    const count = formatCount.format(order.length);
    const noun = order.length === 1 ? "widow" : "widows";
    const position = current.length === order.length ? count : `${offset + 1}–${offset + current.length} of ${count}`;
    const selection = activeLaw === "all" ? "" : ` linked to the ${activeLaw} law`;
    status.textContent = `Showing ${position} ${noun}${selection}.`;
    shuffle.hidden = order.length <= size;
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-law]");
    if (!button || !pools.has(button.dataset.law)) return;
    activeLaw = button.dataset.law;
    render();
  });

  shuffle.addEventListener("click", () => {
    const pool = pools.get(activeLaw);
    const next = pool.offset + size;
    if (next < pool.order.length) {
      pool.offset = next;
    } else {
      const justShown = new Set(pool.order.slice(pool.offset));
      // Start a new cycle with people outside the previous group when possible.
      pool.order = [
        ...shuffled(pool.order.filter((id) => !justShown.has(id))),
        ...shuffled([...justShown]),
      ];
      pool.offset = 0;
    }
    saveProgress();
    render();
  });

  async function load() {
    const response = await fetch("./assets/widow-period-records.json?v=33");
    if (!response.ok) throw new Error("Widow records are unavailable");
    const people = await response.json();
    records = new Map(people.map((person) => [person.id, person]));
    if (typeof setupWidowClaimExplorer === "function") followClaim = await setupWidowClaimExplorer(people);

    const names = new Set();
    duplicateNames = new Set();
    const byLaw = new Map([["all", people.map(({ id }) => id)]]);
    for (const person of people) {
      const name = person.name.toLowerCase();
      if (names.has(name)) duplicateNames.add(name);
      names.add(name);

      for (const law of person.laws) {
        if (!byLaw.has(law.year)) byLaw.set(law.year, []);
        byLaw.get(law.year).push(person.id);
      }
    }

    const laws = ["all", ...[...byLaw.keys()].filter((law) => law !== "all").sort()];
    for (const law of laws) {
      pools.set(law, makePool(byLaw.get(law), law));
      const button = makeText("button", law === "all" ? "All laws" : law);
      button.type = "button";
      button.dataset.law = law;
      button.setAttribute("aria-controls", grid.id);
      filters.append(button);
    }

    const linkedLaw = new URL(window.location.href).searchParams.get("widow-law");
    if (pools.has(linkedLaw)) activeLaw = linkedLaw;
    render();
    tools.hidden = false;
  }

  load().catch(() => {
    filters.parentElement.hidden = true;
    shuffle.hidden = true;
    status.textContent = "The rest of the widow records could not load. Reload to try again.";
    tools.hidden = false;
  });
})();

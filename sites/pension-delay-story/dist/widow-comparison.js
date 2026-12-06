document.querySelectorAll(".widow-comparison .wc-person").forEach((panel) => {
  const plot = panel.querySelector(".wc-milestones");
  const events = Array.from(plot.querySelectorAll(".wc-event"));
  const labels = events.map((event) => event.querySelector(".wc-event-label"));
  const readout = panel.querySelector(".wc-event-readout");
  const [eventName, eventDate] = readout.children;
  let selected = plot.querySelector('[aria-pressed="true"]');

  function placeDots(width) {
    if (width <= 0) return;
    const tiers = [];
    const radius = events[0].offsetWidth / 2;
    const gap = 6;
    plot.style.setProperty("--label-max", `${width / 2 - radius - gap}px`);
    const labelWidths = labels.map((label) => label?.offsetWidth ?? 0);

    events.forEach((event, index) => {
      const x = parseFloat(event.style.getPropertyValue("--at")) * width / 100;
      const labelWidth = labelWidths[index];
      const sides = labelWidth && x > width / 2 ? ["left", "right"] : ["right", "left"];
      const choices = sides.map((side) => ({
        side,
        start: x - radius - (side === "left" ? labelWidth : 0),
        end: x + radius + (side === "right" ? labelWidth : 0),
      })).filter(({ side, start, end }) => !labelWidth || (side === "left" ? start >= 0 : end <= width));
      let tier = 0;
      while (tiers[tier] && !choices.some(({ start, end }) => (
        tiers[tier].every((used) => end + gap <= used.start || start >= used.end + gap)
      ))) tier += 1;
      const choice = choices.find(({ start, end }) => (
        !tiers[tier] || tiers[tier].every((used) => end + gap <= used.start || start >= used.end + gap)
      ));
      tiers[tier] ??= [];
      tiers[tier].push(choice);
      event.style.setProperty("--tier", tier);
      event.dataset.labelSide = choice.side;
    });

    plot.style.setProperty("--tiers", tiers.length);
  }

  function showEvent(event) {
    const [name, date] = event.getAttribute("aria-label").split(" · ");
    eventName.textContent = name;
    eventDate.textContent = date;
  }

  events.forEach((event) => {
    event.addEventListener("pointerenter", () => showEvent(event));
    event.addEventListener("pointerleave", () => showEvent(selected));
    event.addEventListener("focus", () => showEvent(event));
    event.addEventListener("blur", () => showEvent(selected));
    event.addEventListener("click", () => {
      selected.setAttribute("aria-pressed", "false");
      event.setAttribute("aria-pressed", "true");
      selected = event;
      showEvent(event);
    });
  });

  placeDots(plot.clientWidth);
  new ResizeObserver(([entry]) => placeDots(entry.contentRect.width)).observe(plot);
  document.fonts.ready.then(() => placeDots(plot.clientWidth));
});

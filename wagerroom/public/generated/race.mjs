export const delayBalance = true;
export function result(r, { popup, summary, modal, render }) {
  if (!r.lanes) return popup("Result", summary);
  popup(
    "Quarter mile",
    r.lanes
      .map(
        (l, i) =>
          `<b>${r.options[i]}</b><div class="track"><div class="car ${i ? "orange" : ""}" style="--time:${l.elapsed}ms;--wait:${l.reaction}ms"></div></div>`,
      )
      .join("") +
      "<p>Engine generated · Timing includes reaction and elapsed time.</p>",
  );
  modal.getBoundingClientRect();
  modal.classList.add("racing");
  const animation = setTimeout(
    () => {
      render();
      popup("Race result", summary);
    },
    Math.max(...r.lanes.map((l) => l.time)) + 100,
  );
  return () => {
    clearTimeout(animation);
    modal.classList.remove("racing");
    render();
  };
}

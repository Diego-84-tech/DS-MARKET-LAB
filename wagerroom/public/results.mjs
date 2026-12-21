export function outcome(r, { s, money, button, popup, modal, render }) {
  const summary = `<div class="num">${r.status} · ${money(r.paid)}</div><p>${r.detail}</p><p>Stake ${money(r.stake)} · Balance ${money(s.player.cash)}</p>${button("close", "Done", "primary")}`;
  if (r.lanes) {
    popup(
      "Quarter mile",
      r.lanes
        .map(
          (l, i) =>
            `<b>${s.catalog.race.options[i]}</b><div class="track"><div class="car ${i ? "orange" : ""}" style="--time:${l.elapsed}ms;--wait:${l.reaction}ms"></div></div>`,
        )
        .join("") +
        "<p>Engine generated · Timing includes reaction and elapsed time.</p>",
    );
    modal.getBoundingClientRect();
    modal.classList.add("racing");
    return setTimeout(
      () => {
        render();
        popup("Race result", summary);
      },
      Math.max(...r.lanes.map((l) => l.time)) + 100,
    );
  } else
    popup(
      "Result",
      (r.flips ? "<b>" + r.flips.join("　") + "</b>" : "") + summary,
    );
}

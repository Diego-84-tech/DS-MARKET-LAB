export function outcome(r, view, ui) {
  const { s, button, money, popup } = ui;
  const g = s.catalog[r.game];
  const title = r.practice
    ? r.target
      ? r.beaten
        ? "Target beaten"
        : "Target not beaten"
      : "Practice result"
    : r.status + " · " + money(r.paid);
  const receipt = r.practice
    ? (r.target ? "Target " + r.target.score + " · " : "") +
      "Practice · No balance change"
    : "Stake " + money(r.stake) + " · Balance " + money(s.player.cash);
  const share =
    r.canShare && g?.ranking
      ? "<small>Optional · Share only your best score under a player alias. Anyone with the test link can see it.</small>" +
        button("post/" + r.id + "/" + r.game, "Submit to Top 10")
      : "";
  const summary = `<div class="num">${title}</div><p>${r.detail}</p><p>${receipt}</p>${share}${button("close", "Done", "primary")}`;
  if (view?.result) return view.result(r, { ...ui, summary });
  popup("Result", summary);
}

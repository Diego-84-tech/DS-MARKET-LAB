export function leaderboard(id, { s, popup, button, row, list }) {
  const game = s.catalog[id],
    ranking = game.ranking;
  const entries = s.boards[id];
  const rows = entries
    .map(({ alias, score, key, mine }, i) =>
      row(
        "#" + (i + 1) + " · " + (mine ? "You" : alias),
        score + " " + ranking.unit,
        ranking.limit === score
          ? "<small>Perfect score</small>"
          : button("target/" + id + "/" + key, "Challenge", "primary"),
      ),
    )
    .join("");
  popup(
    game.name + " · Top 10",
    "<p>" +
      ranking.description +
      "</p><small>Practice only · Browser scores are unverified. Each player’s best shared score counts once.</small>" +
      list(
        rows ||
          row("No scores shared yet", "Play a practice round to set a target."),
      ) +
      button("practice/" + id, "Practice now", "primary") +
      (entries.some((e) => e.mine)
        ? button("withdraw/" + id, "Remove my shared scores")
        : ""),
  );
}
export function challenge(id, key, { s, popup, button }) {
  const { ranking, name } = s.catalog[id],
    entry = s.boards[id].find((r) => r.key === key);
  const rank = s.boards[id].indexOf(entry) + 1;
  popup(
    "Challenge #" + rank,
    "<small>" +
      name +
      " · " +
      entry.alias +
      '</small><div class="num">' +
      (ranking.direction === "higher" ? "Beat " : "Get below ") +
      entry.score +
      " " +
      ranking.unit +
      "</div><p>" +
      ranking.description +
      "</p><p>This target stays fixed for your round. No virtual money is at stake.</p>" +
      button("practice/" + id + "/" + key, "Start challenge", "primary") +
      button("board/" + id, "Back to Top 10"),
  );
}

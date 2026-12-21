export function picker(s) {
  return (
    '<label>Tracker<select name="tracker"><option value="">Confirm final winner</option>' +
    s.platform.contests
      .map((x) => '<option value="' + x.id + '">' + x.name + "</option>")
      .join("") +
    '</select></label><label hidden id="match-title">Match title<input disabled name="title" required minlength="3" maxlength="56" placeholder="Example: Saturday pool match"></label>'
  );
}
export function tracker(r, ref, { form, options }) {
  const t = r.tracker;
  const status = t.conflict
    ? "Reports differ. Confirm the correct result together and resubmit."
    : t.mine != null
      ? "Your report is saved. Waiting for agreement."
      : t.pending
        ? "Your opponent reported. Enter your result independently."
        : "Both players must report the same result.";
  const inputs = t.target
    ? options(r.names)
    : r.names
        .map(
          (name, i) =>
            "<label>" +
            name +
            " · " +
            t.label +
            '<input type="number" required min="0" max="999999" step="0.001" name="value' +
            i +
            '" placeholder="Enter ' +
            (t.lower ? "seconds" : "points") +
            '"></label>',
        )
        .join("");
  return (
    "<p>" +
    status +
    " Spectator bets lock with the first report.</p>" +
    form(
      "track",
      ref +
        '<input type="hidden" name="sequence" value="' +
        t.round +
        '">' +
        inputs,
      t.target ? "Report game " + t.round : "Report both results",
    )
  );
}
export function scoreboard(r) {
  const t = r.tracker;
  if (!t) return "";
  return (
    '<div class="position"><b>' +
    t.name +
    (t.target ? " · First to " + t.target : "") +
    "</b><small>" +
    (t.target || (r.closed && !r.closed.abandoned && r.names.length === 2)
      ? t.score.join(" – ")
      : t.label + " · ties return stakes") +
    "</small></div>"
  );
}
export function pollForm({ s, form }) {
  return (
    '<details class="box"><summary>Create a community poll instead</summary><p>Start a ' +
    s.deadlines.community / 60000 +
    "-minute vote. Other players can vote or predict which side wins.</p>" +
    form(
      "createPoll",
      '<label>Question<select name="topic">' +
        s.platform.polls
          .map(([name]) => "<option>" + name + "</option>")
          .join("") +
        "</select></label>",
      "Create poll & enter",
    ) +
    "</details>"
  );
}
export function poll(r, ref, { form, options, stake }) {
  const notice =
    "<small>" +
    r.ballotCount +
    " votes · At least " +
    r.minimum +
    " required. Ties or too few votes return stakes. Results stay hidden until closing.</small>";
  if (r.voted != null)
    return notice + "<p>Your vote · " + r.names[r.voted] + "</p>";
  return (
    notice +
    "<p>Vote or predict the majority. Choose one.</p>" +
    form("vote", ref + options(r.names), "Vote for free") +
    "<details><summary>Predict the winning choice</summary>" +
    form(
      "spectate",
      ref + options(r.names, [2, 2]) + stake(),
      "Place virtual bet",
    ) +
    "</details>"
  );
}

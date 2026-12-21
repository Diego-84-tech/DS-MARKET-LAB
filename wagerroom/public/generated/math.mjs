export function active(q, { popup, timer, form, button, modal }) {
  popup(
    q.name,
    '<div class="line"><b>Question ' +
      q.number +
      " / " +
      q.total +
      "</b>" +
      timer(q.end) +
      "</div>" +
      (q.practice
        ? '<small class="good">' +
          (q.target
            ? "Beat " + q.target.score + " correct · Practice"
            : "Practice · No stake") +
          "</small>"
        : "") +
      '<h2 class="center math">' +
      q.question +
      "</h2>" +
      form(
        "answer",
        '<input name="answer" required type="number" min="0" max="999" inputmode="numeric" aria-label="Answer" placeholder="Your answer">',
        "Submit answer",
      ) +
      button("finish", "Finish now"),
  );
  modal.querySelector("input").focus();
}

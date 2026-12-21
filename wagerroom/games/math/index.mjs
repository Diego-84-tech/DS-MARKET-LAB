import { math, grade } from "../../engines/quiz.mjs";
function finish(round) {
  const outcome = grade(round, round.answers);
  return {
    ...outcome,
    score: round.questions.filter((q, i) => round.answers[i] === q[1]).length,
  };
}
export default {
  id: "math",
  version: 1,
  order: 30,
  public: {
    name: "Speed Math",
    type: "Pop Quiz",
    icon: "Markets",
    shortcut: { image: "images/quiz.jpg", title: "Pop Quiz", order: 20 },
    options: ["50+ correct"],
    rules:
      "100 arithmetic questions. Get at least 50 right in 60 seconds. The timer keeps running if you leave.",
    returns: [2],
    ranking: {
      unit: "correct",
      direction: "higher",
      limit: 100,
      description:
        "Most correct answers in 60 seconds. Ties do not beat the target.",
    },
  },
  run(random) {
    return { state: { ...math(random), answers: [] }, duration: 60000 };
  },
  // Accept in-flight rounds from 0.1.1.
  legacy({ questions, answers, target }) {
    return { questions, answers, target };
  },
  view(q) {
    return {
      question: q.questions[q.answers.length][0],
      number: q.answers.length + 1,
      total: q.questions.length,
    };
  },
  input(q, { type, value }) {
    if (
      type !== "answer" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > 999
    )
      throw Error("Enter a whole number from 0 to 999");
    q.answers.push(value);
    if (q.answers.length === q.questions.length) return finish(q);
  },
  finish,
};

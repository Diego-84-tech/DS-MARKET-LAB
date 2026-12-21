export function math(random) {
  const int = (n) => Math.floor(random() * n);
  const questions = Array.from({ length: 100 }, () => {
    const op = int(3),
      a = int(11),
      b = int(11);
    return [
      [a + " + " + b, a + b],
      [Math.max(a, b) + " − " + Math.min(a, b), Math.abs(a - b)],
      [a + " × " + b, a * b],
    ][op];
  });
  return { questions, seconds: 60, target: 50 };
}
export function grade(round, answers) {
  const score = round.questions.filter((q, i) => answers[i] === q[1]).length;
  return {
    winner: score >= round.target ? 0 : 1,
    detail: score + " correct out of " + round.questions.length,
  };
}

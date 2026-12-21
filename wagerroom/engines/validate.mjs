export function validate(g, id) {
  const p = g?.public;
  if (
    !g ||
    g.id !== id ||
    !Number.isSafeInteger(g.version) ||
    g.version < 1 ||
    !p?.name ||
    !p.rules ||
    typeof g.run !== "function"
  )
    throw Error("Invalid game " + id);
  if (
    [
      "close",
      "board",
      "target",
      "practice",
      "post",
      "withdraw",
      "daily",
      "refill",
      "room",
      "share",
      "create",
      "finish",
      "retry",
      "constructor",
    ].includes(id)
  )
    throw Error("Reserved action " + id);
  if (p.practiceOnly && !p.practice && !p.ranking)
    throw Error("Missing practice action " + id);
  if (
    !p.practiceOnly &&
    (!Array.isArray(p.options) ||
      !p.options.length ||
      p.returns?.length !== p.options.length ||
      !p.returns.every((n) => Number.isFinite(n) && n > 0))
  )
    throw Error("Invalid payout choices " + id);
  if (
    [g.input, g.view, g.finish].some(Boolean) &&
    ![g.input, g.view, g.finish].every((f) => typeof f === "function")
  )
    throw Error("Incomplete round API " + id);
  if (
    p.ranking &&
    (!["higher", "lower"].includes(p.ranking.direction) || !p.ranking.unit)
  )
    throw Error("Invalid ranking " + id);
}

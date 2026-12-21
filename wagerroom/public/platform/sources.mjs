// A private preview. Only allowlisted summaries reach the display.
function valid(ok) {
  if (!ok)
    throw Error("Incomplete or incompatible record. Check the selected game.");
}
const count = (n) => Number.isSafeInteger(n) && n >= 0;
function nova({ totalCodesCracked, timedWins, bestStreak, timedBestSolve }) {
  valid(
    [totalCodesCracked, timedWins, bestStreak].every(count) &&
      (timedBestSolve == null ||
        (Number.isFinite(timedBestSolve) && timedBestSolve >= 0)),
  );
  return {
    summary: [
      ["Codes cracked", totalCodesCracked],
      ["Best streak", bestStreak],
      ["Timed wins", timedWins],
      ["Best timed solve", timedBestSolve == null ? "—" : timedBestSolve + "s"],
    ],
  };
}
const meters = { quarter: 402.336, half: 804.672, mile: 1609.344 };
function apex({ car, strip, distance, et, reaction, samples }) {
  valid(
    [car, strip].every(
      (k) => typeof k === "string" && /^[a-z0-9-]{1,48}$/i.test(k),
    ) &&
      typeof distance === "string" &&
      Object.hasOwn(meters, distance) &&
      Number.isFinite(et) &&
      et > 0 &&
      Number.isFinite(reaction) &&
      reaction >= 0 &&
      Array.isArray(samples) &&
      samples.length > 2 &&
      samples.length <= 1600,
  );
  const trace = samples.map((pair, i) => {
    valid(
      Array.isArray(pair) &&
        pair.length === 2 &&
        pair.every((n) => Number.isFinite(n) && n >= 0),
    );
    const [time, pos] = pair;
    valid(
      i
        ? time >= samples[i - 1][0] && pos >= samples[i - 1][1]
        : time === 0 && pos === 0,
    );
    return [time, pos];
  });
  const total = et + reaction,
    finish = meters[distance];
  valid(
    Math.abs(trace.at(-1)[0] - total) < 0.01 &&
      Math.abs(trace.at(-1)[1] - finish) < 0.01,
  );
  return {
    trace,
    finish,
    total,
    summary: [
      ["Car", car],
      ["Strip", strip],
      ["Distance", distance],
      ["Reaction", reaction.toFixed(3) + "s"],
      ["Elapsed", et.toFixed(3) + "s"],
      ["Finish", total.toFixed(3) + "s"],
    ],
  };
}
export const sources = [
  {
    id: "nova",
    name: "NOVA CODE",
    read: nova,
    hint: "Use a practice backup JSON. Only totals and timed records are shown. Puzzles, codes and guesses stay private.",
  },
  {
    id: "apex",
    name: "Apex Rush",
    read: apex,
    hint: "Use a drag record JSON with time and distance samples. No automatic transfer yet.",
  },
];
export function importPanel() {
  return (
    '<details class="box imports"><summary>Game data · Private preview</summary><p>Inspect a record in this browser. No uploads, rankings or stakes.</p>' +
    sources
      .map(
        (source) =>
          "<details><summary>" +
          source.name +
          "</summary><p>" +
          source.hint +
          '</p><label>Open JSON file<input type="file" accept=".json,application/json" data-import="' +
          source.id +
          '"></label><div aria-live="polite"></div></details>',
      )
      .join("") +
    "</details>"
  );
}
export async function inspectFile(input) {
  const target = input.parentElement.nextElementSibling;
  target.replaceChildren();
  try {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2e6) throw Error("Choose a JSON file under 2 MB.");
    const source = sources.find((x) => x.id === input.dataset.import);
    const result = source.read(JSON.parse(await file.text()));
    if (input.files[0] !== file) return;
    for (const [key, value] of result.summary) {
      const row = document.createElement("p");
      row.textContent = key + " · " + value;
      target.append(row);
    }
    if (result.trace) {
      const pts = result.trace
        .map(([time, pos]) =>
          [
            10 + (600 * time) / result.total,
            155 - (140 * pos) / result.finish,
          ].join(","),
        )
        .join(" ");
      target.insertAdjacentHTML(
        "beforeend",
        '<svg role="img" aria-label="Recorded distance over time" class="trace" viewBox="0 0 620 170"><path stroke="#77818a" d="M10 0V155H620" fill="none"/><polyline stroke="#25ef84" fill="none" stroke-width="3" points="' +
          pts +
          '"/></svg><small>Recorded distance over time</small>',
      );
    }
  } catch (e) {
    target.textContent =
      e instanceof SyntaxError || e instanceof TypeError
        ? "Unable to read JSON."
        : e.message;
  }
}

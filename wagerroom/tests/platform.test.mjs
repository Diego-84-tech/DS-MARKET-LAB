import test from "node:test";
import assert from "node:assert/strict";
import { handle, empty, tick } from "../engine.mjs";
import { games } from "../engines/registry.mjs";
import { inputGate } from "../public/input-gate.mjs";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  cpSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function play(db, id, action = "state", req = {}, ms = 0) {
  const draft = structuredClone(db);
  const res = handle(
    draft,
    id,
    { action, revision: db.players[id]?.revision ?? 0, ...req },
    100000 + ms,
    () => 0.1,
  );
  Object.assign(db, draft);
  return res;
}
function score(db, id, n) {
  const round = play(db, id, "practice", { game: "math" }).active.id;
  for (let i = 0; i < n; i++) play(db, id, "answer", { answer: 2, round });
  return play(db, id, "finish", { round }).result;
}
test("practice leaves money unchanged, posting is opt-in, one best score per alias and visible target is pinned", () => {
  const db = empty();
  const r = score(db, "a", 3);
  assert.equal(play(db, "b").boards.math.length, 0);
  assert.throws(() => play(db, "b", "publishScore", { round: r.id }));
  const board = play(db, "a", "publishScore", { round: r.id, score: 99 }).boards
    .math;
  assert.equal(board[0].score, 3);
  const target = board[0].key;
  const q = play(db, "b", "practice", {
    game: "math",
    target,
    score: 3,
  }).active;
  play(db, "a", "publishScore", { round: score(db, "a", 5).id });
  assert.throws(() =>
    play(db, "c", "practice", { game: "math", target, score: 3 }),
  );
  for (let i = 0; i < 4; i++)
    play(db, "b", "answer", { answer: 2, round: q.id });
  const finished = play(db, "b", "finish", { round: q.id });
  assert.equal(finished.result.beaten, true);
  assert.equal(finished.result.target.score, 3);
  assert.equal(finished.player.history.length, 1);
  assert.equal(finished.player.cash, 100000);
  assert.equal(finished.boards.math.length, 1);
  assert.equal(play(db, "a", "withdrawScore").boards.math.length, 0);
});
test("top ten sorted, ties are not wins and zero is ineligible", () => {
  const db = empty();
  for (let i = 1; i <= 11; i++)
    play(db, "a" + i, "publishScore", { round: score(db, "a" + i, i).id });
  const board = play(db, "b").boards.math;
  assert.deepEqual(
    board.map((x) => x.score),
    [11, 10, 9, 8, 7, 6, 5, 4, 3, 2],
  );
  const q = play(db, "b", "practice", {
    game: "math",
    target: board[9].key,
    score: 2,
  }).active;
  for (let i = 0; i < 2; i++)
    play(db, "b", "answer", { round: q.id, answer: 2 });
  assert.equal(play(db, "b", "finish", { round: q.id }).result.beaten, false);
  assert.ok(!score(db, "b", 0).canShare);
});
test("legacy paid quiz resumes with hidden answer, drains while paused and cannot settle twice", () => {
  const db = empty(),
    g = games.math;
  play(db, "a");
  db.players.a.active = {
    id: "old",
    game: "math",
    name: "Speed Math",
    questions: [["1 + 1", 2]],
    answers: [],
    end: 111111,
    target: 1,
    pick: 0,
    mult: 2,
    stake: 500,
  };
  db.players.a.cash -= 500;
  g.enabled = false;
  try {
    const state = play(db, "a");
    assert.equal(state.active.question, "1 + 1");
    assert.equal(state.catalog.math, undefined);
    assert.throws(() => play(db, "b", "practice", { game: "math" }));
    assert.equal(
      play(db, "a", "answer", { round: "old", answer: 2 }).player.cash,
      100500,
    );
    assert.throws(() => play(db, "a", "finish", { round: "old" }));
  } finally {
    delete g.enabled;
  }
});
test("a new folder installs a non-numeric, multi-step practice module without changing shared code", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "wr-mod-"));
  try {
    for (const dir of ["engines", "games", "public"])
      cpSync(dir, join(tmp, dir), { recursive: true });
    cpSync("discover.mjs", join(tmp, "discover.mjs"));
    const dir = join(tmp, "games", "probe");
    mkdirSync(dir);
    writeFileSync(
      join(dir, "index.mjs"),
      `export default {id:'probe',version:1,public:{name:'Probe',practiceOnly:true,practice:true,rules:'Test'},run:()=>({state:{secret:42,entries:[]},duration:5000}),view:s=>({count:s.entries.length}),input(s,e){if(e.type!=='add')throw Error('Wrong action');s.entries.push(e.value)},finish:s=>({winner:0,detail:s.entries.join('-')})}`,
    );
    writeFileSync(join(dir, "view.mjs"), "export function active(){}");
    execFileSync(process.execPath, ["discover.mjs"], { cwd: tmp });
    const modules = (await import(join(tmp, "engines/modules.mjs"))).default;
    assert.ok(
      (await import(join(tmp, "public/generated/_views.mjs"))).default.probe
        .active,
    );
    games.probe = modules.probe;
    const db = empty();
    const q = play(db, "test", "practice", { game: "probe" }).active;
    assert.equal(q.secret, undefined);
    assert.throws(() =>
      play(db, "other", "play", { game: "probe", stake: 500, pick: 0 }),
    );
    play(db, "test", "input", { round: q.id, type: "add", value: "blue" });
    assert.equal(play(db, "test").active.count, 1);
    games.probe.enabled = false;
    assert.throws(() => play(db, "other", "practice", { game: "probe" }));
    tick(db, 108000);
    assert.equal(db.players.test.last.detail, "blue");
    assert.equal(db.players.test.cash, 100000);
    rmSync(dir, { recursive: true });
    execFileSync(process.execPath, ["discover.mjs"], { cwd: tmp });
    assert.ok(
      !readFileSync(join(tmp, "engines/modules.mjs"), "utf8").includes("probe"),
    );
  } finally {
    delete games.probe;
    rmSync(tmp, { recursive: true, force: true });
  }
});
test("input gate rejects pre-holds, early taps, repeats, focus loss and stale events", () => {
  const g = inputGate();
  g.down("p1", 1);
  assert.equal(g.arm().invalid, "release-first");
  g.up("p1");
  g.arm();
  assert.equal(g.down("p2", 3).invalid, "false-start");
  g.up("p2");
  g.arm();
  g.cue(10);
  assert.ok(g.down("space", 11, true).invalid);
  g.interrupt();
  g.arm();
  assert.ok(g.interrupt().invalid);
  g.arm();
  g.cue(20);
  assert.ok(g.down("p1", 19).invalid);
  g.up("p1");
  g.arm();
  g.cue(25);
  assert.equal(g.down("p1", 100).elapsed, 75);
  assert.equal(g.down("p1", 102), undefined);
});
test("versioned rules finish old active games after an upgrade", () => {
  const db = empty();
  const q = play(db, "a", "practice", { game: "math" }).active;
  const old = games.math;
  games.math = {
    ...old,
    version: 2,
    previous: { 1: old },
    finish: () => {
      throw Error("wrong version");
    },
  };
  try {
    assert.equal(play(db, "a", "finish", { round: q.id }).result.version, 1);
    assert.throws(() =>
      play(db, "a", "practice", { game: "math", version: 1 }),
    );
  } finally {
    games.math = old;
  }
});

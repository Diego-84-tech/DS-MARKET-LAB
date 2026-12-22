import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  lobby,
  pvp,
  pvn,
  selectRooms,
  previews,
} from "../public/platform/lobby.mjs";
const open = {
  id: "one",
  kind: "PVP",
  mySeat: -1,
  names: ["Player"],
  name: "Pool",
  stake: 500,
};
const live = {
  ...open,
  id: "two",
  names: ["Player", "Rival"],
  tracker: { target: 3, score: [2, 1] },
};
const hidden = {
  ...open,
  id: "private",
  private: true,
  mySeat: 0,
  name: "Hidden",
};
const done = {
  ...live,
  id: "done",
  closed: { detail: "Won" },
  ticket: { stake: 500 },
};
const rooms = [hidden, done, open, live, { ...open, kind: "Community" }];
const ui = {
  s: { rooms, catalog: {} },
  timer: () => "01:30",
  money: (c) => "$" + c / 100,
  button: (id, label) => '<button data-go="' + id + '">' + label + "</button>",
};
test("public room feeds separate challenges, live matches, invites and personal history", () => {
  assert.deepEqual(selectRooms(rooms), [open, live]);
  assert.deepEqual(selectRooms(rooms, "explore", "live"), [live]);
  assert.deepEqual(selectRooms(rooms, "explore", "open"), [open]);
  assert.deepEqual(selectRooms(rooms, "mine"), [hidden, done]);
  assert.deepEqual(selectRooms(rooms, "invites"), [hidden]);
  assert.doesNotMatch(lobby(ui), /Hidden/);
  assert.match(pvp(ui, "explore", "all"), /2 – 1/);
  assert.match(pvp(ui, "mine", "all"), /Won/);
});
test("lobby follows game availability and never invents a match", () => {
  const empty = { ...ui, s: { rooms: [], catalog: {} } };
  assert.match(lobby(empty), /No public rooms/);
  assert.doesNotMatch(pvp(empty, "explore", "all"), /Watch match/);
  assert.doesNotMatch(lobby(empty), /sample-game/);
  empty.s.catalog["sample-game"] = {
    hero: { lines: ["New game"], image: "test.jpg" },
  };
  assert.match(lobby(empty), /sample-game/);
});
test("PVN links to Quick Draw and the playable card table and previews the other games", () => {
  const view = pvn(ui);
  assert.match(view, /data-go="table"/);
  assert.match(view, /data-go="Quick Draw"/);
  for (const [i, [name, , , , image]] of previews.entries()) {
    assert.ok(view.includes(name) && view.includes("preview/" + i));
    assert.ok(
      existsSync(
        new URL("../public/images/" + image + ".png", import.meta.url),
      ),
    );
  }
  assert.doesNotMatch(view, /data-act=|<form/);
});

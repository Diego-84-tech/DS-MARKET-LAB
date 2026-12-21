import test from "node:test";
import assert from "node:assert/strict";
import { api } from "../api.mjs";
import { empty } from "../engine.mjs";
test("three isolated browser sessions create, join, back and confirm a race", async () => {
  let db = empty();
  const store = (fn) => {
    const copy = structuredClone(db);
    const result = fn(copy);
    db = copy;
    return result;
  };
  function session() {
    let cookie = "",
      revision;
    return async (action, fields = {}) => {
      const res = await api(
        new Request("http://localhost/api/game", {
          method: "POST",
          headers: { "Content-Type": "application/json", cookie },
          body: JSON.stringify({ action, revision, ...fields }),
        }),
        store,
      );
      assert.equal(res.status, 200);
      if (!cookie) cookie = res.headers.get("set-cookie").split(";")[0];
      const out = await res.json();
      revision = out.player.revision;
      return out;
    };
  }
  // Initialize a new profile before sending the first mutation.
  const a = session(),
    b = session(),
    c = session();
  await a("state");
  await b("state");
  await c("state");
  await a("register", { name: "RacerOne" });
  await b("register", { name: "RacerTwo" });
  await c("register", { name: "Watcher" });
  const { rooms } = await a("create", {
    name: "Quarter-mile foot race",
    stake: 1000,
    minutes: 20,
  });
  const room = rooms[0].id;
  await b("join", { room });
  await c("spectate", { room, stake: 2500, pick: 1 });
  await a("report", { room, pick: 1 });
  await b("report", { room, pick: 1 });
  assert.equal((await c("state")).player.cash, 102500);
  assert.equal((await a("state")).player.cash, 99000);
  assert.equal((await b("state")).player.cash, 101000);
});

import test from "node:test";
import assert from "node:assert/strict";
import { deck, draw, dealFlip } from "../engines/cards.mjs";
import { quote } from "../public/platform/odds.mjs";
import { handle, empty } from "../engine.mjs";
import { tiers } from "../platform/limits.mjs";
test("52 unique cards, 44 legal openers and all 51 remaining opponents match the quotes", () => {
  const cards = deck();
  assert.equal(new Set(cards.map((c) => c.rank + c.suit)).size, 52);
  assert.equal(draw(cards, () => 51).rank, 14);
  assert.equal(cards.length, 51);
  const pairs = new Set();
  for (let i = 0; i < 44; i++) {
    let wins = 0,
      ties = 0;
    for (let j = 0; j < 51; j++) {
      const indexes = [i, j];
      const { player, echo } = dealFlip((size) => {
        const index = indexes.shift();
        assert.ok(index < size);
        return index;
      });
      assert.notEqual(player.id, echo.id);
      assert.ok(player.rank >= 3 && player.rank <= 13);
      pairs.add(player.id + ":" + echo.id);
      if (player.rank === echo.rank) ties++;
      if (player.rank > echo.rank) wins++;
    }
    assert.equal(ties, 3);
    const rank = Math.floor(i / 4) + 3;
    for (const side of ["higher", "lower"]) {
      const q = quote(rank, side, 2000);
      assert.equal(q.wins, side === "higher" ? wins : 48 - wins);
      assert.equal(q.mult, 2);
      assert.equal(q.paid, 4000);
    }
  }
  assert.equal(pairs.size, 2244);
  assert.equal(quote(7, "lower", 2000).paid, 4000);
  assert.equal(quote(7, "higher", 2000).paid, 4000);
  assert.equal(quote(3, "higher", 100).paid, 200);
});
function run() {
  const db = empty();
  const play = (action = "state", data = {}, now = 5000) => {
    const clone = structuredClone(db);
    const response = handle(
      clone,
      "guest",
      { action, revision: db.players.guest?.revision ?? 0, ...data },
      now,
    );
    Object.assign(db, clone);
    return response;
  };
  function force(rank, other) {
    const h = db.players.guest.flip;
    h.player = deck()[(rank - 2) * 4];
    h.echo = deck()[(other - 2) * 4 + 1];
    return h.id;
  }
  return { play, force, db };
}
test("deals are private, survive refresh, reject tampering and pay even money exactly once", () => {
  const { play, force } = run();
  play("flipDeal", { tier: 0 });
  const hand = force(7, 14);
  assert.equal(play().platform.flip.hand.echo, undefined);
  assert.equal(play().platform.flip.hand.id, hand);
  assert.equal(play().player.cash, 100000);
  assert.throws(() => play("flipDeal", { tier: 0 }));
  const bet = { hand, side: "lower", stake: 2000, payout: 4000, tier: 0 };
  for (const patch of [
    { stake: 2500 },
    { hand: "fake" },
    { side: "x" },
    { tier: 1 },
    { payout: 9999 },
  ]) {
    assert.throws(() => play("flipWager", { ...bet, ...patch }));
  }
  const out = play("flipWager", bet);
  assert.equal(out.player.cash, 102000);
  assert.equal(out.platform.flip.hand.echo.rank, 14);
  assert.equal(out.platform.profiles.own.groups["Flip the Card"].wins, 1);
  assert.throws(() => play("flipWager", bet));
  assert.equal(play().player.cash, 102000);
  play("flipDeal", { tier: 0 });
  const next = force(13, 14);
  assert.throws(() => play("flipWager", bet));
  assert.equal(
    play("flipWager", {
      hand: next,
      tier: 0,
      side: "higher",
      stake: 100,
      payout: 200,
    }).player.cash,
    101900,
  );
});
test("tie returns immediately. Double up previews fresh odds, can be cancelled or played, and cannot go above public limits", () => {
  const { play, force, db } = run();
  const tie = (stake) => {
    if (!db.players.guest?.flip) play("flipDeal", { tier: 0 });
    return play("flipWager", {
      hand: force(8, 8),
      side: "lower",
      stake,
      payout: stake * 2,
      tier: 0,
    }).platform.flip.hand;
  };
  let tied = tie(2000);
  assert.equal(tied.canDouble, false);
  assert.throws(() => play("flipDeal", { double: true, hand: tied.id }));
  play("flipSplit", { hand: tied.id });
  assert.throws(() => play("flipSplit", { hand: tied.id }));
  tied = tie(100);
  const preview = play("flipDeal", { double: true, hand: tied.id }).platform
    .flip.hand;
  assert.equal(preview.doubled, 200);
  assert.equal(preview.echo, undefined);
  assert.equal(play("flipSplit", { hand: preview.id }).player.cash, 100000);
  tied = tie(500);
  play("flipDeal", { double: true, hand: tied.id });
  const hand = force(8, 6);
  assert.throws(() =>
    play("flipWager", { hand, stake: 500, side: "higher", payout: 1000 }),
  );
  const won = play("flipWager", {
    hand,
    stake: 1000,
    side: "higher",
    payout: 2000,
  });
  assert.equal(won.player.cash, 101000);
  assert.equal(won.platform.profiles.own.groups["Flip the Card"].draws, 3);
  assert.equal(won.player.profit, 1000);
});
test("virtual club eligibility, expiry, affordability and explicit dues are enforced on the server", () => {
  const { play, db, force } = run();
  const bronze = { tier: 1, dues: tiers[1].dues };
  play();
  assert.throws(() => play("joinClub", bronze));
  db.players.guest.cash = 500000;
  assert.throws(() => play("joinClub", { ...bronze, dues: 0 }));
  const member = play("joinClub", bronze);
  assert.equal(member.player.cash, 450000);
  assert.equal(member.platform.profiles.own.wagered, 0);
  assert.throws(() => play("joinClub", bronze));
  play("flipDeal", { tier: 1 });
  const bet = {
    hand: force(8, 7),
    stake: 10000,
    side: "higher",
    tier: 1,
    payout: 20000,
  };
  assert.throws(() =>
    play("flipWager", bet, member.platform.flip.member.until),
  );
  assert.equal(play("flipWager", bet).player.cash, 460000);
  play("flipDeal", { tier: 0 });
  db.players.guest.cash = 50;
  assert.throws(() =>
    play("flipWager", {
      ...bet,
      hand: force(8, 7),
      stake: 100,
      payout: 200,
      tier: 0,
    }),
  );
});

test("every permitted stake wins its own amount, even with only the stake left", () => {
  for (const tier of tiers)
    for (const stake of tier.stakes) {
      const { play, force, db } = run();
      play();
      const p = db.players.guest;
      if (tier.id) p.membership = { id: tier.id, until: 10000 };
      p.cash = stake;
      play("flipDeal", { tier: tier.id });
      const out = play("flipWager", {
        tier: tier.id,
        hand: force(13, 4),
        stake,
        side: "higher",
        payout: stake * 2,
      });
      assert.equal(out.player.cash, stake * 2);
      assert.equal(out.player.profit, stake);
      assert.equal(play("flipDeal", { tier: tier.id }).player.cash, stake * 2);
    }
});

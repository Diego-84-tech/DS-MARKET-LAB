import { quote, label, rankName } from "./odds.mjs";
const pct = (n, d) => ((n * 100) / d).toFixed(2) + "%";
const names = { higher: "↑ Higher", lower: "↓ Lower" };
let side = "higher",
  stake = 500,
  tierId = 0,
  seen;
const chip = (n) => "$" + (n / 100).toLocaleString("en-US");
function face(c) {
  const rank = rankName(c.rank);
  return `<div class="playing-card ${"♦♥".includes(c.suit) ? "red" : ""}" aria-label="${label(c)}"><b>${rank}</b><span>${c.suit}</span><b>${rank}</b></div>`;
}
const back = '<div class="playing-card reverse"><b>W</b></div>';
export function clubsView({ s, button, money, list, row }) {
  const { tiers, member } = s.platform.flip;
  return (
    "<p>Flip the Card · Join for 30 days with virtual funds. The available balance requirement is checked at entry. No automatic renewal.</p>" +
    (member
      ? '<p class="good">' +
        tiers[member.id].name +
        " active until " +
        new Date(member.until).toLocaleDateString() +
        "</p>"
      : "") +
    "<h2>Table limits</h2>" +
    list(
      tiers
        .map((t) =>
          row(
            t.name + " · " + chip(t.stakes[0]) + "–" + chip(t.stakes.at(-1)),
            t.id
              ? money(t.minimum) + " minimum · " + money(t.dues) + " dues"
              : "Always available",
            !t.id || member?.id === t.id
              ? button("table/" + t.id, "Play", "primary")
              : !member && s.player.cash >= t.minimum
                ? button("club/" + t.id, "Review")
                : "Locked",
          ),
        )
        .join(""),
    )
  );
}
export function table({ s, button, money }) {
  const { tiers, hand: h, member } = s.platform.flip;
  if (!h) return button("table/0", "Deal public hand", "primary");
  if (!member || member.id !== tierId) tierId = 0;
  const tier = tiers[h.status || h.doubled ? h.tier : tierId];
  if (!tier.stakes.includes(stake)) stake = tier.stakes[0];
  const amount = h.stake ?? h.doubled ?? stake;
  const pick = h.side ?? side;
  const odds = quote(h.player.rank, pick, amount);
  const result = h.status;
  const animate = result && seen !== h.id;
  if (result) seen = h.id;
  const options = Object.entries(names)
    .map(([key, title]) => {
      const q = quote(h.player.rank, key, amount);
      return button(
        "choose/" + key,
        `<b>${title}</b><span>${pct(q.wins, 48)} · ${q.mult.toFixed(2)}×</span>`,
        key === side ? "chosen" : "",
      );
    })
    .join("");
  const showOptions = !result && !h.doubled && member;
  const header = `<div class="line"><b>${tier.name} · Round ${h.number}</b>${showOptions ? button("tier/" + (tierId ? 0 : member.id), "Use " + (tierId ? "Public" : tiers[member.id].name)) : "<span>VS ECHO</span>"}</div>`;
  const cards = `<div class="felt">${header}<div class="dealt"><div>${face(h.player)}You</div><small>VS</small><div><div class="turn ${animate ? "reveal" : ""}">${!result || animate ? back : ""}${result ? face(h.echo) : ""}</div>Echo · NPC</div></div><small>Aces high · A fresh 52-card deck each round</small></div>`;
  const explanation = `<details class="math-info"><summary>How are my odds calculated?</summary>
 <p>Your card must be ${pick} than Echo’s. Of the 51 remaining cards, ${odds.wins} win, ${odds.losses} lose and 3 tie.</p>
 <div class="odds-band" aria-hidden="true"><i style="flex:${odds.wins}"></i><i style="flex:${odds.losses}"></i><i style="flex:3"></i></div>
 <div class="prob"><span>Win ${pct(odds.wins, 51)}</span><span>Lose ${pct(odds.losses, 51)}</span><span>Tie ${pct(3, 51)}</span></div>
 <p>Ties return your stake. Among the other 48 cards, your chance is ${odds.wins} ÷ 48 = ${pct(odds.wins, 48)}. The multiplier is 48 ÷ ${odds.wins} ≈ ${odds.mult.toFixed(2)}×.</p>
 <p>${money(amount)} × 48 ÷ ${odds.wins} = ${money(odds.paid)} including your stake. We round only the final return to cents.</p>
 <small>We redeal your twos and aces automatically. Echo can draw either. Suits never break a tie.</small></details>`;
  let controls;
  if (result) {
    const net = h.paid - amount,
      tie = result === "Tie";
    controls = `<div role="status" class="outcome${animate ? " delayed" : ""}"><h2 class="${net < 0 ? "negative" : "good"}">${tie ? "Tie · stake returned" : (net > 0 ? "You won " : "You lost ") + money(Math.abs(net))}</h2><p>You chose ${pick} · ${label(h.player)} vs ${label(h.echo)}</p><p>Wager ${money(amount)} · Returned ${money(h.paid)}</p></div>`;
    if (tie)
      controls +=
        '<p>Split keeps your refund. Double Up lets you see a fresh hand before committing twice the stake.</p><div class="flip-row">' +
        button("split", "Split") +
        (h.canDouble
          ? button("double", "Double Up · " + chip(amount * 2), "primary")
          : "") +
        "</div>" +
        (h.canDouble
          ? ""
          : "<small>Doubling exceeds your balance or table limit.</small>");
    else controls += button("again", "Play again", "primary full");
  } else {
    const blocked =
      amount > s.player.cash || (h.doubled && h.tier && member?.id !== h.tier);
    controls = `<h3>My card is…</h3><div class="flip-row">${options}</div><small>Win chances exclude ties · 3 of 51 cards tie</small>
 <h3>Virtual wager</h3>${h.doubled ? "<p>Double Up · " + money(amount) + " · No funds committed yet</p>" : '<div class="flip-row stakes">' + tier.stakes.map((n) => button("amount/" + n, chip(n), n === stake ? "chosen" : "")).join("") + "</div>"}
 <div class="line payoff">Win returns <b>${money(odds.paid)} (+${money(odds.paid - amount)})</b></div>
 ${blocked ? '<p class="negative">Check your balance or table access.</p>' : button("betFlip", "Bet " + chip(amount) + " & flip", "primary full")}
 ${h.doubled ? button("split", "Split instead · keep refund", "full") : ""}`;
  }
  return (
    '<div class="flip-wrap">' +
    cards +
    '<section class="betbox">' +
    controls +
    explanation +
    button("PVN", "Leave table", "full") +
    "</section></div>"
  );
}
export function routeFlip(k, ui, send, enter) {
  const { button, popup, s, render, money } = ui;
  const { hand: h, tiers, member } = s.platform.flip;
  const [cmd, arg] = k.split("/");
  if (cmd === "club") {
    const t = tiers[arg];
    return popup(
      "Join " + t.name + "?",
      "<p>" +
        money(t.dues) +
        " in virtual dues for 30 days. No auto-renewal. This guest membership depends on your browser cookie. Your remaining balance will be " +
        money(s.player.cash - t.dues) +
        ".</p>" +
        button("joinTier/" + arg, "Pay " + money(t.dues), "primary"),
    );
  }
  if (cmd === "joinTier")
    return send("joinClub", { tier: +arg, dues: tiers[arg].dues });
  if (cmd === "table") {
    tierId = arg == null ? (member?.id ?? 0) : +arg;
    if (h && (!h.status || h.status === "Tie")) return enter();
    return send("flipDeal", { tier: tierId });
  }
  if (cmd === "again") {
    tierId = member?.id === h.tier ? h.tier : 0;
    return send("flipDeal", { tier: tierId });
  }
  if (cmd === "split") return send("flipSplit", { hand: h.id });
  if (cmd === "double") return send("flipDeal", { double: true, hand: h.id });
  if (cmd === "betFlip") {
    const amount = h.doubled ?? stake;
    return send("flipWager", {
      hand: h.id,
      tier: tierId,
      stake: amount,
      side,
      payout: quote(h.player.rank, side, amount).paid,
    });
  }
  const expanded = document.querySelector(".math-info")?.open;
  if (cmd === "choose") side = arg;
  if (cmd === "amount") stake = +arg;
  if (cmd === "tier") tierId = +arg;
  render();
  if (expanded) document.querySelector(".math-info").open = true;
}

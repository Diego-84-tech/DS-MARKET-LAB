# WagerRoom 0.1.0 · development

Private virtual-money prototype on DS-MARKET-LAB's development branch. Market Lab 0.9.0 remains on main. This branch serves only wagerroom/public and wagerroom/functions. Do not merge this branch into Market Lab or connect automatic publishing. The WagerRoom project has no Git link.

Use Node 24. From the repository root run `npm ci`, `npm --prefix wagerroom test`, then `npm --prefix wagerroom start` for a loopback session on port 4179. Development records stay in the ignored wagerroom/.runtime directory. Separate browser profiles simulate different players.

## Replacement guide

- Replace individual files in public/images or update public/assets.mjs for paths and lobby tiles. public/directory.mjs holds the preview tables and clubs. public/style.css contains the theme and layout.
- Update settings.mjs for the starting balance, stakes, rewards, room durations and probation. Use cents and milliseconds. Preserve existing wallet balances.
- Change the run function in engines/registry.mjs for a game. An instant engine takes a random number source and returns winner (option index or -1 for tie), detail and optional display fields. No player, wager or balance enters a simulation. Delayed games return questions, target and seconds with a grade function. Keep keys stable for in-progress rounds. public/results.mjs handles race animation and flip results.
- engines/wallet.mjs adapts the original dist/engine.mjs binary settlement. engines/rooms.mjs owns PVP and Community deadlines and forfeitures. engine.mjs coordinates them. A private invitation is a bearer link for the open seat.
- api.mjs accepts a transactional store callback. server.mjs uses local file replacement. store.mjs uses conditional Netlify Blobs writes. The scheduled function processes deadlines, and API requests also reconcile expired rooms. There is no dependency on the former cloud ledger or trading jobs.

## 0.1.0 verification and boundaries

Ten automated tests pass, including a three-session wager and a replacement simulator. Browser flows passed at 1366 and 320 CSS pixels in Chromium and 390 in WebKit. Tested lobby, race, ten flips, timed math, PVP registration and creation, secret numbers, wallet rewards, persistence, navigation and preview directories. No physical phone, live storage or scheduled function verification. Before these changes, 96 of 99 inherited Market Lab tests passed. Two chat tests and one research retry test failed. The original expiry safeguards were left alone.

Development-only browser identities last 30 days. Clearing cookies loses access. Before public use replace these with authenticated accounts, migrate the single development snapshot to transactional per-player storage, test deployment and abuse controls, and balance rewards. PVP templates collect a final winner only. Only the secret number generator is in Community. The race uses estimated elapsed time with simple lane graphics. Poker and clubs are preview directories. Other planned games, external feeds, transfers, sponsorships, NPCs and investments are outside this first playable increment.

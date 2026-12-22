# WagerRoom 0.5.3

[Platform module guide](PLATFORM.md) · [Game module guide](MODULES.md) · [Development roadmap](ROADMAP.md)

Choose **PVN → Play now**. Pick whether your visible card ranks higher or lower than Echo’s card and select your virtual wager. Expand **How are my odds calculated?** to see winning, losing and tying card counts. Every win returns your stake plus an equal profit. After a win or loss the next hand arrives automatically, with no new wager until you tap Bet. Split keeps a refunded stake and deals a new hand. Double Up previews another hand at twice the stake, subject to affordability and table limits. No extra charge until you confirm.

Open the top-right portrait to edit your name and bio, customize an avatar, and look up a player. The optional phone number stays in this browser. The public card shows aggregate statistics, including private match totals without private room details. Player ID is a lookup key only and cannot recover a guest session.

The lobby opens PVP and PVN rooms. Explore lists active public matches. My matches includes backed and entered rooms in the recent feed. Invites shows outstanding private rooms visible to this browser. PVN opens Flip the Card against Echo. Quick Draw offers practice, NPCs, personal and player ghosts, a top-ten record list, random matching and live duels. The two sequence games remain previews.

Markets offers simulated indices, line and candle charts and private JSON inspection. PVP supports series, times and scores. Community accepts polls and the Wallet lists pending stakes.

Open Pop Quiz for Speed Math practice and the optional Top 10. Challenges compare against a visible score and never charge a stake. Practice scores are unverified. Guest profiles remain browser-specific. Open **Profile → My ghost** to disable sharing, manage a separate virtual reserve or explicitly enable competitive matches. Named players enter passive matching after five valid taps and competitive matching requires ten. Each round draws from the latest 50 attempts. The 0.1.0 notes below are historical. · development

[Open the development site](https://development--wagerroom.netlify.app) · [Netlify project](https://app.netlify.com/projects/wagerroom)

GitHub pushes to `development` automatically update the WagerRoom branch deploy. Verify Netlify's ready branch deploy matches the pushed commit. Only `wagerroom/public` and `wagerroom/functions` belong to this app. The URL is for testing and can be accessed by anyone with the link. Use fictional test data only.

## Before going live

**Do not create the production branch until the owner explicitly authorizes launch.** Netlify reserves the name `wagerroom-production` for production. Creating it may publish immediately. At launch, verify accounts and separate production storage from the development data, then create that branch from the approved, tested WagerRoom commit on `development`. Check the production deployment and version. Never deploy WagerRoom from `main` or merge it there. That branch preserves DS Market Lab 0.9.0.

## Local verification

Use Node 24. From the repository root run `npm ci`, `npm --prefix wagerroom test`, then `npm --prefix wagerroom start` for a loopback session on port 4179. Development records stay in the ignored wagerroom/.runtime directory. Separate browser profiles simulate different players.

## Original replacement guide (0.1.0, superseded by MODULES.md)

- Replace individual files in public/images or update public/assets.mjs for paths and lobby tiles. public/directory.mjs holds preview casino tables. platform/limits.mjs defines membership, limits and virtual dues. public/style.css contains the theme and layout.
- Update settings.mjs for the starting balance, stakes, rewards, room durations and probation. Use cents and milliseconds. Preserve existing wallet balances.
- Change the run function in engines/registry.mjs for a game. An instant engine takes a random number source and returns winner (option index or -1 for tie), detail and optional display fields. No player, wager or balance enters a simulation. Delayed games return questions, target and seconds with a grade function. Keep keys stable for in-progress rounds. public/results.mjs handles race animation and flip results.
- engines/wallet.mjs adapts the original dist/engine.mjs binary settlement. engines/rooms.mjs owns PVP and Community deadlines and forfeitures. engine.mjs coordinates them. A private invitation is a bearer link for the open seat.
- api.mjs accepts a transactional store callback. server.mjs uses local file replacement. store.mjs uses conditional Netlify Blobs writes. The scheduled function processes deadlines, and API requests also reconcile expired rooms. There is no dependency on the former cloud ledger or trading jobs.

## 0.1.0 verification and boundaries

Ten automated tests pass, including a three-session wager and a replacement simulator. Browser flows passed at 1366 and 320 CSS pixels in Chromium and 390 in WebKit. Tested lobby, race, ten flips, timed math, PVP registration and creation, secret numbers, wallet rewards, persistence, navigation and preview directories. No physical phone, live storage or scheduled function verification. Before these changes, 96 of 99 inherited Market Lab tests passed. Two chat tests and one research retry test failed. The original expiry safeguards were left alone.

Development-only browser identities last 30 days. Clearing cookies loses access. Before public use replace these with authenticated accounts, migrate the single development snapshot to transactional per-player storage, test deployment and abuse controls, and balance rewards. PVP templates collect a final winner only. Only the secret number generator is in Community. The race uses estimated elapsed time with simple lane graphics. Poker and clubs are preview directories. Other planned games, external feeds, transfers, sponsorships, NPCs and investments are outside this first playable increment.

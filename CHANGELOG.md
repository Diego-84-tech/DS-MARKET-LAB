## WagerRoom 0.5.3 — 2026-12-22

- Open Quick Draw in PVN. Practice or challenge six NPCs, recorded runs and live rivals. Use existing public and club stakes. Show recorded reaction stats on eligible profiles.
- Add swappable opponent portraits, passive participation, opt-in competitive ghost wallets, daily limits and a return summary. Keep direct challenges free.
- 41 automated tests passed. Chromium and WebKit checks covered 320, 390, 768 and 1366 CSS pixels. Two local sessions verified live settlement and an offline ghost win using seeded practice history. Physical device testing remains open.

## WagerRoom 0.5.2 — 2026-12-22

- Every winning Flip the Card wager returns the stake plus an equal profit at all tables. The odds show card probabilities. Picking the more likely side now gives players an advantage.
- Deal a free next hand after the reveal and result. Keep Leave available and require a fresh tap for every wager. Ties pause for Split or eligible Double Up.
- Passed 34 tests including all supported stakes. Checked automatic deals, balances, profile records and navigation in Chromium and WebKit across 320, 390, 768 and 1366 CSS pixels. No physical device tests.

## WagerRoom 0.5.1 — 2026-12-22

- Play Flip the Card against Echo in PVN. The server keeps Echo's card hidden until the wager settles. Show a card reveal, exact odds, projected return and net result. Aces are high. Opening twos and aces are redealt for the player only.
- Return ties immediately. Allow Split or an optional fresh double-stake preview. Reuse Wallet and Profile for receipts and aggregate results.
- Add a reusable deck and club limits. Public wagers are $1, $5, $10 and $20. Seven optional club memberships use virtual dues for 30 days without auto-renewal. Dues are 10% of entry minimum except Billionaire at 1%. Limits currently apply to Flip the Card.
- Show pending deals and retain navigation taps while requests finish. Verified with an 800 ms delay across four viewport widths.
- Passed 33 tests including every legal card pairing, duplicate protection, stake validation and tie handling. Verified local Chromium and WebKit at 320, 390, 768 and 1366 pixels and tested a simulated Bronze membership. No physical device tests.

## WagerRoom 0.5.0 — 2026-12-22

- Add editable player cards and a permanent public ID per guest profile. Search by username or ID and inspect competitors from PVP rooms. Phone numbers stay in local browser storage.
- Add server-calculated activity totals, PVP records, completion, missing reports, conflicts and spectator outcomes. Legacy history can lack activity labels or net breakdowns. Personal wagers remain in Wallet.
- Add a layered 2D avatar studio with free starter features, virtual purchases and reusable inventory. Guest access still depends on the existing browser cookie.
- Verified 29 automated tests, separate competitor and spectator sessions, and Chromium/WebKit layouts at 320, 390, 768 and 1366 pixels. Physical devices remain untested.

## WagerRoom 0.4.0 — 2026-12-21

- Replace the lobby hero with PVP and PVN entrances, catalog shortcuts and public room activity. Keep Casino in Jump in and the mobile More menu.
- Add PVP filters, live scores, My matches and private invitation views. PVN displays four labeled concept previews without wagering or gameplay.
- Verified 26 automated tests, browser layouts at 320, 390, 768 and 1366 pixels, separate player and spectator settlement, private invites and long names. No physical device tests.

## WagerRoom 0.3.0 — 2026-12-21

- Add platform module registration, two simulated indices with line and candle views, timed settlement and wallet holds.
- Add PVP series, scores and times, community ballots and private NOVA CODE and Apex Rush data previews. Keep new game ideas parked.
- All 23 automated tests passed. Local browser checks covered 320, 390 and 1366 pixels and separate competitor and spectator sessions. Physical devices and automatic source transfers remain unverified.

## WagerRoom 0.2.0 — 2026-12-21

- Discover independent game folders and keep timed rounds pinned to their original rules. Migrate racing, coin flips and Speed Math. Support pausing new starts while existing rounds finish.
- Add optional alias-based Speed Math Top 10 and fixed-target practice challenges. No new wagering or sign-in. Include a reusable client input guard for future cue games.
- All 16 tests passed, including a temporary fourth game, old quiz resume and no-stake challenges. Local browser checks passed at 320, 390 and 1366 pixels. No physical-device verification. See wagerroom/MODULES.md.

## WagerRoom 0.1.1 — 2026-12-21

Connect automatic Netlify branch deploys for development, exclude the test site from search indexing, and document the future production branch in [the launch checklist](wagerroom/README.md#before-going-live). No production release.

## WagerRoom 0.1.0 — 2026-12-21

First development build with modular games, wallet, PVP deadlines, spectator settlement, community rooms and responsive lobby. Ten WagerRoom tests passed. See [verification details](wagerroom/README.md). No deployment.


# Release notes

## 0.7.0 — 2026-11-15

- Resumed full fake-money trading at explicit owner request, preserving accounts and existing research, entry and exit safeguards.
- Added six server-awarded cosmetic badges, XP, levels and profile progress. Agent context includes goals with explicit anti-badge-chasing instructions.
- Aggregates partial exits into complete-position results; filters duplicate events, pre-activation positions, open gains, borrowed cash and owner credits. Loss exits can earn plan-following credit.
- No extra funds, API budget, image calls or borrowing rights granted.

## 0.6.0 — 2026-11-15

- Paused new entries for an owner-approved decision-quality review while preserving existing holdings and monitoring. Review research can record proposals without purchases; resumption requires an explicit owner acknowledgement.
- Fixed decimal-strike ticker validation, including Beta's KXBTCD-26NOV1517-T64749.99, without permitting traversal or arbitrary URLs. Separated trading close, expected settlement and latest possible settlement.
- Added real recent contract candle history to research, bounded closed-trade feedback, and independent fee-inclusive break-even/expected-value calculations. Unsupported forecasts remain explicitly unverified.
- New entry proposals require numeric loss-price, profit-price and time exits. Server monitoring checks these independently of model cadence; fills remain delayed and cannot be guaranteed. Invalidated entries are cancelled before fill.
- Added a first-forecast-per-agent/market historical calibration review with verified outcomes and explicit insufficient-evidence labels. No automatic profitability claim or automatic restart.
- Separated lifetime trading result, owner compensation, and results after the approved compensation baseline. No balances, portraits, permanent IDs or historical trades reset.


## 0.5.0 — 2026-11-15

- Owner compensation credited $29.07 to AlphaBot for the reported interruption, restoring $100 available. Original settlement retained; adjustment is not trading profit. Paused accounts with open positions continue conservative exits and settlement monitoring.

- Added Home, Recorded Tickers, Agent Trading, Profiles, Requests and Settings with black/charcoal styling and persistent navigation. Polls stage updates instead of replacing reading content.
- Preserved permanent AlphaBot/Beta IDs and introduced the agreed display names; Beta can choose short or longer horizons across discovered categories.
- Added owner-protected market recording/candle history, replay, exact-market links, buy/sell markers, CSV-free JSON export and explicit missing-history labels.
- Added separate approval applications for $5 fake-profit picture purchases, one free agent-chosen picture per ID, private saved images and a $1 API image reservation cap.
- Improved exact blocked-entry reasons and recorded decision market snapshots; retained delayed fill, fee, cash and settlement checks. Existing balances/history and owner control state preserved.


## 0.4.3 — 2026-11-15

- Added visible Back and Home controls, including on the sign-in screen. Back returns to the previous in-app screen; Home returns to Trading. Back never sends the user outside DS Market Lab.
- Includes the recoverable sign-in connection fix from 0.4.2. Product name remains DS Market Lab.
- Corrected the Netlify dashboard build command from extracting the obsolete 0.1.0 ZIP to running current checks/tests. The old extraction overwrote the deployed security headers and blocked the app's own API connection.
- Verification: all 44 tests and syntax checks pass; deployed headers allow only the app and DS HUB connections. Safari shows Connected / Ready to sign in, enables Sign in, and Back returns from Accounts to Trading. Credential sign-in was not exercised; agents remain paused.

## 0.4.2 — 2026-11-15

- Fixed a failed first connection permanently disabling Sign in. Startup now retries three times with a timeout, shows accurate connection status, and offers Retry connection after failure. Reconnecting or returning to the page can recover without losing entered credentials.
- Added release-specific frontend URLs to refresh stale assets. Product name remains DS Market Lab; Glass Lab is only the selected icon concept label, not a rename.
- Preserved accounts, paper balances, loans, API budgets and experiment state.

## 0.4.1 — 2026-11-15

- Bounded initial cloud verification to ten minutes, with a $0.05 API ceiling and no automatic transition into the month-long experiment.
- Explicit owner start transitions into the 30-day phase after successful scheduled tick verification.
- Server-only Netlify credentials configured securely. Three automatic cloud runs, three archives and model HOLD decisions verified; estimated API cost $0.0041. Paused after short verification, pending owner start of the 30-day phase. See VERIFICATION-0.4.1.md.

## 0.4.0 — 2026-11-15

- Added authenticated Trading, Agent Accounts, Loan Applications, and Kalshi Markets screens; old practice and browser saves remain separate.
- Added $100/$500 paper agents with API decision summaries, self-selected names, shared research hypotheses, delayed fills and official settlement reconciliation.
- Added owner-approved fake loans, annual 23/28/33% interest, $100/$500 principal ceilings, repayments and net-of-debt accounts.
- Added isolated DS HUB ledger, atomic worker leases, scheduled Netlify jobs, compressed raw archives, storage guard, $1 daily/$30 total app API budget, and days 10/20/30 checkpoints.
- Kept real-money trading absent. Server-backed release requires repository deployment; no static release ZIP generated.
- Existing 30-day API key retained; December 10 renewal reminder created, with conservative December 14 runtime safety stop.
- Local checks: syntax checks and all 37 tests pass. Public Kalshi series/book fee metadata and Coinbase reference verified; isolated database initialized paused and invalid session rejected. Live cloud deployment and scheduled-operation results are recorded in the final handoff.


## 0.3.0 — 2026-11-13 (local changes)

- Added a manually started, read-only public Kalshi REST collector for KXBTC15M Bitcoin 15-minute contracts. No credentials, orders, OpenAI, Supabase, or startup service.
- Added a separate Live data page with market identity, receipt timing, top quotes/depth, raw timing distinctions, finalized outcomes and stale/error warnings. Fictional sessions and Strategy Lab remain separate.
- Save timestamped raw responses and normalized snapshots in private NDJSON files outside the repository. Missing exchange timestamps and unavailable outcomes remain explicit.
- Documented local operation, recording format, official API sources and limits. App/package display version is 0.3.0; the existing 0.1.0 practice-recording format and archived 0.1.0 ZIP remain unchanged.
- Verification: syntax checks passed; all 27 tests passed (20 existing, 7 observation tests). Local browser verified collection status, stopped/stale warnings, and a separate fictional Strategy Lab evaluation. The live page has no horizontal overflow at 360px. Local endpoint returned 200, source/recording paths returned 404, and a foreign Host header returned 403.
- Live sample: four snapshots received November 13, 2026, 7:41:15–7:41:30 PM EST for KXBTC15M-26NOV131945-45; five earlier finalized outcomes recorded. Last YES bid 24¢ / 2,368.93 contracts; derived YES ask 25¢ / 1,460.38 contracts. Quote exchange timestamp and this active contract's verified outcome were unavailable. These are observed snapshots, not trading-performance evidence.
- Bounded collection is stopped. The local dashboard remains open at http://localhost:8081/#live. Changes are local, uncommitted and unpushed; no release ZIP or deployment was requested or made.

## 0.2.0 — existing source baseline

Strategy Lab with versioned deterministic paper tests and editable app sources (main commit 8e6cde0).

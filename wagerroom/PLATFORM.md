# WagerRoom 0.5.2 · Development

The shell coordinates guest sessions, navigation and wallet access. Platform features and game rules have separate registration paths. No new game ships in this release.

| Change | Where to work | Verification |
| --- | --- | --- |
| Flip the Card | engines/cards.mjs supplies a 52-card deck. platform/flip.mjs handles pre-dealt hidden hands. public/platform/odds.mjs calculates card chances and even-money returns independently on client and server. platform/limits.mjs owns the tier schedule. | Exhaust 44 × 51 deals and test repeat bets, ties, expiry, re-entry and wallet totals. |
| Profile and portrait | platform/profiles.mjs builds read-only summaries from wallet and room records. public/platform/parts.mjs contains append-only style keys and virtual prices. portrait.mjs renders the layers. | Verify ownership, stale revisions, unreported matches, aliases and public data limits. |
| Change the lobby | public/platform/lobby.mjs and lobby.css handle room views. Game shortcuts come from the catalog and public/assets.mjs. Preview images do not create playable entries. | Check private rooms stay out of Explore, filter status, invite entry and keyboard access. |
| Add a non-game feature | Register a module in platform/index.mjs. Give it a unique id, actions and a read function. Optional tick processes due work. Optional holds exposes outstanding stakes. | Run npm test. Add a test for a duplicate submission, reload and late settlement. |
| Change an index | Edit indices in platform/markets.mjs. Register a deterministic quote provider in platform/feed.mjs. Keep previous provider versions available for open positions. | Check two clients agree at a tick and closing after downtime pays once. |
| Change a visualization | public/platform/charts.mjs and markets.mjs render the same history. Only the server settles. | Check five-second line and thirty-second OHLC boundaries. |
| Add a contest | platform/contests.mjs describes first-to-N series or higher/lower measured results. public/platform/competition.mjs renders form and scoreboard. | Check conflicts, stale reports, ties, spectator lock, forfeiture and private access. |
| Add a vote | Edit topics in platform/polls.mjs. engines/rooms.mjs controls shared visibility and expiry. engines/settlement.mjs closes rooms and pays through engines/wallet.mjs. | Check hidden ballots, creator exclusion and refunds below three votes or on ties. |
| Read another game | Add a source reader in public/platform/sources.mjs. Validate and reduce untrusted input to a display summary. | Test invalid data, unknown fields and privacy. No credit or result writes from imported files. |
| Install or pause a future game | See MODULES.md for the separate folder discovery process. | Keep existing versions available until all tickets drain. |

Keep command names distinct from built-in shell and room actions. Handle mutations inside the storage transaction. A retry may execute code again. Avoid network side effects there. Use integer cents. Keep secret inputs out of read responses. Hide disabled modules in the UI and continue processing any outstanding commitments before retiring code.

## Source review

- NOVA_CODE main 7423b3e, assets/game.js. The practice backup contains totalCodesCracked, bestStreak, timedWins and timedBestSolve. The preview discards puzzle contents. These totals cannot prove a competitive attempt.
- Apex Rush development 7672b6f, drag.js and drag-rules.js. A single valid drag record has car, strip, distance, et, reaction and samples of time and distance. The preview graphs a supplied record. It does not capture a video or add an exporter to Apex Rush.
- Next integration requires a Cloudflare record with source, unique event ID, versioned rules, comparable conditions, consent and authoritative outcome. Validate provenance and deduplicate before creating a challenge or paying a ticket. Never resolve a real-world market using simulated data.

## Release boundaries

Current storage uses a shared Netlify development blob. A browser alias cannot establish one human per vote. The UI has no DS Hub login. Public release still needs durable per-player records, moderation and recovery, source verification and device testing. Create a separate production branch only with launch approval. Keep main reserved for Market Lab.

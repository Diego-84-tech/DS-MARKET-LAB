# WagerRoom | Modular development plan

Development priorities • December 21, 2026 • WagerRoom 0.5.1

**Current sequence takes precedence over all numbered scenarios below.** Finish the platform before installing more games. See [platform status and extension points](PLATFORM.md). Next cover wallet recovery and storage, trusted source integration, moderation and disputes, room and club controls, then DS Hub sign-in last. Flip the Card is playable. Remaining gameplay proposals below are parked, including Quick Draw, darts, dice, color and number sequences, casino tables and drag races. Keep proposed games separate until the core is tested and approved.

**Framework first.** Prove a new game can be added, paused, resumed and removed without changing the shell. Let people play against visible targets before considering new wagers.

## 01 | Where we stand

WagerRoom 0.2.0 moved three existing games into a shared module system. A throwaway module validates new game discovery. Speed Math demonstrates optional score sharing and challenges without adding another game.

| Area | Verified today | Work still needed |
| --- | --- | --- |
| Lobby | Catalog-driven featured game, game shortcuts and results | Add owner controls and more placements |
| Games | Race, ten flips and Speed Math. Optional anonymous Top 10 and no-stake score challenges | Further game types, verification and replay import |
| Markets | Two simulated indices, candle and line charts, timed tickets | Pool payouts, early exit and external feeds |
| PVP | Public or private matches, 3 templates, winner confirmation, spectator tickets | Series, times and points are supported. Add evidence and disputes |
| Community | Contribute a secret number or poll to unlock 15 minutes | Reusable results, moderation and inventory |
| Wallet | $1,000 start, activity, betting P&L, daily reward and emergency refill | Reserved funds are visible. Add auditable transactions, transfers and recovery after retries |
| Storage | Browser cookie and shared Netlify Blobs snapshot | Cloudflare game saves, per-player records, export receipts, backups and conflict handling |
| Casino and clubs | Casino directory and 30-day virtual memberships for Flip the Card | Casino games and additional club benefits |
| Accounts | Browser guest, public player card, avatar inventory and editable username | Preserve guest testing. Add DS Hub identity and explicit guest linking last |

**Scope of the controller.** Instant and timed solo games are supported. More complex shared tables, live feeds and remote competition formats will need dedicated capabilities. No arbitrary player code is loaded.

## 02 | How the blocks fit together

One controller coordinates the round. Each game supplies its own rules and presentation, and can share smaller mechanics with other games. Keep this inside the current app initially. Separate services only where they solve a real storage, scheduling or multiplayer need.

| Block | Owns | Example change |
| --- | --- | --- |
| Game catalog | Stable IDs, version, visibility, category, artwork, rules, supported modes and required modules | Feature Quick Draw instead of racing |
| Round controller | Eligibility, lifecycle, deadlines, reconnect, action routing and safe shutdown | Resume a timed round after a refresh |
| Game module | Valid actions, game state, scoring, results and game-specific screens | Add a different type of quiz |
| Shared mechanics | Timers, reaction cues, turns, scoring, shuffling, physics and brackets | Reuse a reaction timer in two themes |
| Presentation | Layout, controls, animations, sound, accessibility and replay display | Replace a lane animation with a 3D replay |
| Market rules | Bet conditions, lock times, odds, fees, eligibility and payout policy | Offer a pool alongside a fixed multiplier |
| Wallet and settlement | Reserve funds, release holds, settle once, log receipts and calculate net profit | Retry a payout safely after a disconnect |
| Results and replays | Verified measurements, permitted summaries, private evidence and eligible market templates | Turn one recorded run into several related predictions |
| Storage and identity | Guest ID, revisions, save slots, event ownership and permitted reads | Move a save from Netlify storage to Cloudflare |
| Operations | Enable, pause, retire, audit, roll back, monitor and moderate | Stop new matches while active ones finish |

**Two kinds of change.** A new theme, reward, category, room duration or preset should be a configuration change once the capability exists. A genuinely different mechanic, such as poker side pots, requires a new tested module. Adding a new module still requires a development build. Existing modules can be switched on or off without a code release once the admin controls exist.

## 03 | What every game supplies

Each new game lives in one folder. Its manifest is a small settings file that tells WagerRoom which code and assets to load. Discover approved manifests during the build and generate the catalog. Only public fields reach the browser. Do not load arbitrary code supplied by players.

| Part | Required contents |
| --- | --- |
| Manifest | Unique game ID, display name, category, game version, supported rules versions, save version, capabilities and asset paths |
| Server rules | Create a round, accept or reject each action, advance on deadlines, compute final facts, restore a compatible saved state |
| Public view | What each player and spectator may see at the current stage. Never expose answer keys, hidden cards or unreleased outcomes |
| Client view | Instructions, input method, active scene, results, cleanup and fallback when art or audio fails |
| Market templates | Which measurements support a question, allowed choices, lock condition, tie rule, evidence requirements and result calculation |
| Replay exporter | Ordered events or samples, time units, permitted metadata, permission status and replay format version |
| Tests | Valid and invalid inputs, fairness boundaries, interruption, duplicate commands, deadline, unavailable assets, upgrade and retirement |

**Controller flow** — discover → offer → reserve virtual stake → lock applicable bets → run → verify → settle → reveal → archive. Practice rounds skip the wallet. Live side markets can open during a match but each must lock before the relevant outcome can be learned.

A game reports facts. A market interprets them. The wallet alone changes balances. For example, a race reports each car’s reaction, elapsed time and finish. Separate rules calculate launch winner, finish winner and margin from that single record. Replaying never pays a second time.

The controller must support instant outcomes, timed input, sequential turns, shared real-time play and external events. Commands carry a unique operation ID, round ID and expected revision. Record the original rules and engine versions with every wager. Retrying must return the original receipt, including after a connection loss. Never reroll an accepted outcome during a storage retry.

## 04 | Visible challenges before new wagers

**Current proof** — In Pop Quiz, choose practice or inspect the Speed Math Top 10. Select any ranked score to challenge a fixed target. The player sees the number, direction and tie rule before starting. The target stays fixed even if the board changes. A tied score does not beat it. Sharing is optional. No public player name or wallet is required.

| Setting | Quick Draw | Drag Strip Start |
| --- | --- | --- |
| Shared mechanic | Reaction | Reaction |
| Scene | Western street | Staging lane |
| Waiting state | Hold steady | Stage lights |
| Unpredictable cue | DRAW appears | Green light |
| Input | First tap, click or accessible key | Same input |
| Result | Reaction in ms, false start, timeout | Same measurements |
| Optional series | Best of five duels | Three starts, best valid time |

**Future Quick Draw** — Show a Top 10 of comparable five-round averages. For example, fifth place has a 270.4 ms average. Select that row and try to average below 270.4 ms with five valid reactions. Require all controls released before each unpredictable cue. An early press invalidates the ranked attempt, so dropping slow rounds cannot improve the average. Practice can restart. Publish rules for interrupted rounds before adding stakes.

A browser timing report alone cannot certify a human reaction. Keep unverified results in practice. Before enabling competitive payouts, test latency and device differences, reject implausible input sequences, enforce one attempt per reservation, and set published tie, interruption and review rules. A player can back their own successful target. Avoid rewarding intentional failure.

**How a performance becomes content** — Default to a challenge, replay, comparison or leaderboard. A stranger’s unseen average is not a useful YES/NO market. If a player sees a replay, ask an observable question about it in an optional five-question quiz with explicit scoring. Never use a revealed answer for a subsequent public prediction. Prediction markets should show relevant history or evidence and lock before the outcome is available. Pure chance belongs in explicitly labeled games.

**Future sequence game** — Use original color and symbol pads with optional numbers, sounds and text. Show a growing pattern. The player repeats it from memory. Require a fresh press and release per step. Compare longest clean sequence, then accuracy. Start with practice. Distinguish memory challenges from rapid commands where each step is shown. Darts needs aim and scoring mechanics. Dice needs independent random draws. None of these games ships in the framework build.

## 05 | A library that grows over time

| Engine or provider | First use | Expansion |
| --- | --- | --- |
| Reaction | Quick Draw | Drag starts, goalkeeper, correct signal among decoys |
| Precision timing | Stop a hidden clock | Brake zone, rotating indicator, bridge landing |
| Accuracy | Bullseye | Moving targets, free throws, target sequences |
| Memory | Total Recall | Pattern repeat, object recall, fictional wishlist |
| Questions | Existing Speed Math | History, automotive, geography, spelling and multiple choice |
| Simulation | Quarter-mile race | Horse racing, fictional dog racing, foot races, penalty kicks and marbles |
| Replay | Apex Rush matched ghosts | Scrap Circuit results, puzzle races and tournaments |
| Turn-based tables | Blackjack | Texas Hold’em, draw poker and baccarat with separate house rules |
| Random draws | 10 Coin Flip | Roulette, dice, keno and other original games |
| Community | Secret number | Drawings, blind comparisons, polls, puzzles and challenge creation |
| Competition templates | First to three | Best of series, time, measurement, closest guess and survivor brackets |
| Moving markets | One fictional index with a line chart | Ranges, price targets, crossings, head-to-head indexes and positions |
| Real data | One verified event source | Weather, real sports, delayed financial quotes and paper investing |
| NPC decisions | Fill a poker seat | Simulated leagues, portfolios, budgets, profiles and performance markets |

Reuse a mechanic only when the rules really fit. Blackjack and poker can share a deck and turn clock while poker handles betting rounds, folded players, side pots and hand rankings separately.

## 06 | Markets, settlement and trust

**Moving markets** — Start with one clearly labeled simulated index, a continuous line chart, a visible target and a fixed deadline. Save timestamped ticks independently of bets. Everyone sees the same price history. Settle against a published tick rule. Later add tradable positions, real quotes, fees, partial sales and a closeout history. A changing odds chart and a simulated underlying price are different measurements. Label both.

| Market | Result authority | If the expected answer is missing |
| --- | --- | --- |
| Engine generated | Server result recorded independently of stake and selection | Recover the stored event. Apply the published technical-failure rule if recovery fails |
| Recorded performance | Validated event or replay | Block incomplete or inconsistent records before offering bets |
| Real weather or sports | Named source, event ID, time zone, units and final status | Delay, check an approved alternate, then void if unavailable. Never invent a result |
| PVP matched | Both competitors confirm | At the disclosed deadline both forfeit. Random simulation settles spectators only. Record probation separately |
| PVP unmatched | No second participant | Release the original hold at invitation expiry |
| Community vote | Eligible independent votes with hidden counts | Enforce a minimum vote count, tie policy and final deadline |

Show the decision rules before acceptance. Treat a service outage differently from player abandonment. Keep verified competition records separate from simulated fallback results. Restrict any market on reporting behavior until manipulation protections can be demonstrated.

The wallet tracks available, held, in-play and settled amounts separately. Use integer cents and explicit rounding. Record fees, transfers with reasons, earnings, rewards and club dues separately from betting profit. Reconcile wallet movements against every ticket. Keep game currencies isolated.

## 07 | Cloudflare and cross-game content

Continue the separate Cloudflare planning track. Define a storage interface now. Keep the existing store working during development. The single shared world record currently couples all players and rooms, so split it before substantial multiplayer expansion.

| Data | Proposed destination and ownership |
| --- | --- |
| Private save | Game-owned, versioned player record. Small structured data in D1 and larger immutable objects in private R2 |
| Shared result | Approved event with ID, source game, competition mode, rules version, timestamp, verification level and consent |
| Replay | Private object with validated timeline, permitted visual assets, retention period and release time |
| WagerRoom record | Room, tickets, immutable terms, settlement receipt and append-only ledger with one authoritative writer |
| Identity | Server-issued guest session now. Explicit DS Hub account linking at launch, with conflict resolution |

Games submit through a Worker with scoped permissions. DS Hub reads authorized summaries. WagerRoom receives only eligible results, never entire private saves. Source games stay playable when sharing is down. Queue uploads and deduplicate by event ID. Copy, compare, test restoration and keep rollback options before switching storage. Separate development data from production.

**First connections** — Apex Rush for comparable ghost traces, Coin Trader for new flip batches, Pick Me for approved anonymous mystery drawings, and NOVA CODE for validated attempt counts. Use Alien Outbreak’s conflict handling as a reference. The separate Cloudflare handoff contains the wider inventory.

Keep publish permission separate from saving. Group related questions by source, prevent contributors from backing known answers, and retire stale content. For community creators, reward verified unique participation after completion and exclude self-activity, abandoned rooms and NPC volume.

## 08 | Build order and completion checks

| Stage | Work | Move on when |
| --- | --- | --- |
| 1. Protect the current game | Save fixtures for balances, pending rooms and quiz sessions. Record baseline UI and replace exact-three assertions with catalog integrity tests | Existing results, deadlines and balances survive upgrade and rollback |
| 2. Controller and catalog | Introduce a common round interface. Migrate coin flips, race, then math one at a time. Drive the UI from module metadata | An unfamiliar test game can run, resume and retire without changing shared code |
| 3. Challenges | Prove visible targets using Speed Math. Then design reaction, sequence, accuracy, and chance modules independently | Each module works in practice with its own inputs, round rules and results before wagering is considered |
| 4. Moving markets | Build one index, chart, target, clock, shared price stream and settlement rule. Add trading after basic settlement is reliable | Two browsers observe identical prices and closing results, even across reconnects |
| 5. Shared saves and replay | In parallel, build the isolated Cloudflare service. Verify migration and the first Apex Rush ghost pairing | A duplicate submission cannot create another payout. A replay reproduces the recorded winner |
| 6. Community and PVP | Add actual scoreboards, measurement tracking, private invites, spectator markets, moderation, disputes and transfers | A three-person test covers agreement, abandonment, timeout, recovery and receipts |
| 7. Casino and NPCs | Blackjack, roulette, then poker. Add labeled seat fillers, histories and simulated finances | Full hands, seat handoffs, pots, all-ins, disconnections and bankrolls reconcile |
| 8. Earn and clubs | Sponsored cards, interactive demos, daily challenges, creator rewards, jobs and businesses. Add wealth plus monthly dues | Repeated claims cannot duplicate rewards and access follows approved eligibility rules |
| 9. Wider markets and social | External providers, paper portfolios, fictional companies, friends, groups, league events and tournaments | Each enabled feature has verified sources, privacy rules, failure behavior and accessible controls |
| 10. Launch preparation | Finish game balancing, recovery, monitoring, device testing and DS Hub sign-in last. Validate guest linking and separate production storage | Owner reviews the release candidate and explicitly authorizes a production branch and launch |

**Release check** — Verify all three migrated games. Install a test-only module, pause starts, finish a pending round, then remove the module. Verify optional posting, withdrawals, frozen targets, guest access and zero wallet effects during practice. No Quick Draw, darts, dice or sequence game is part of this build.

## 09 | Rules for changing things safely

- **Content only.** Update artwork, copy, a quiz pack or featured tile by changing its catalog entry. Validate missing assets and long titles before release.
- **Tuning.** Thresholds, delays, payout tables and eligibility rules apply to new rounds only. Save the exact terms of accepted wagers.
- **New game.** Add one folder, manifest, rules, renderer, optional replay mapping and tests. Reject duplicate IDs and unsupported versions before deployment.
- **Pause.** Stop new entries immediately on the server and hide or label the tile. A direct link must also refuse new starts.
- **Retire.** Drain open rounds. Retain old rules for pending settlements, historical labels, receipts and replay compatibility. Do not delete player history.
- **Recover.** Log each state transition. Restore the last valid revision after a failed update. Make each reward and settlement safe to retry.
- **Admin controls.** Preview a change, compare versions, enable in development, check health, then roll back if needed. Keep privileged controls out of the public guest app.
- **Delivery.** Review substantial screen changes on phone and desktop. Push authorized implementation only to development and verify the hosted commit. Leave Market Lab main alone. Reserve wagerroom-production for separately approved launch.

## 10 | Framework responsibilities

| Current path under wagerroom | Responsibility |
| --- | --- |
| engine.mjs | Coordinate lifecycle and dispatch actions. Remove numeric-answer and active-question assumptions |
| engines/registry.mjs | Generate the game catalog from approved manifests and retain compatible versions |
| engines/rooms.mjs | Shared room state plus independent trackers and settlement policies |
| engines/wallet.mjs | Keep one transaction interface. Isolate the existing Market Lab binary settlement adapter |
| public/app.mjs | Keep the shell and navigation. Delegate game screens, forms and feature tiles |
| public/results.mjs | Replace lanes and flips checks with registered result renderers |
| public/assets.mjs and public/directory.mjs | Keep replaceable art and catalog entries, including clear preview labels |
| store.mjs, server.mjs and functions | Support the same persistence contract across local tests, current hosting and future Cloudflare storage |
| tests/games.test.mjs and tests/swap.test.mjs | Keep regression coverage and add discovery, removal, active version, persistence and replay tests |

This is a proposed development path. No release, live configuration change or data migration is included.

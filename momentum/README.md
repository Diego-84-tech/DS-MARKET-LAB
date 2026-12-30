# Momentum Room v0.4.0

## Archived batch workflow

Standalone fictional replay using WagerRoom's synthetic Momentum feed. No wallet connection. Copy public/ to an empty output directory, then run `node batch.mjs OUTPUT_DIRECTORY` from this directory. An optional third argument after the output path sets the number of successive runs. Serve the output as static files. Keep generated reports outside version control. The repository root hosting configuration still targets WagerRoom.

## 0.1.0

One room of ten named players. Each starts with 10,000 cents. Every five simulated seconds, participants may quote or abstain. Crossed bids match at a midpoint. Opposing trades net existing holdings first. The 15-minute opening index determines the strike. Equal closes split collateral evenly. Stop at one funded player or 200 settlements. The next run resets funds and retains per-strategy counts and aggregate returns. Players who lose or explore try unused rules, then sample or favor historical average profit. No guarantee of improvement.

The batch computes all trades before playback. The browser follows wall time at 100x. No ongoing worker. JSON includes the seed, series, fills, snapshots and next roster. CSV contains final standings. All report data is fictional and visible to anyone with access to the site.

Verified with npm test for reproducibility, ledger reconciliation, early exits and memory transfer. Browser checks at 375 and 1280 pixels covered replay, results, player details, version and downloads.

## 0.2.0

Each player now trades directly at a common synthetic quote calculated from index movement and remaining time. Player-specific random streams isolate decisions. Balances may grow or fall together. The overnight batch uses 16 consecutive 200-market runs with an exact 30-minute playback schedule per run. Follow clock selects the current report automatically. Selecting a run manually shows its results, including future outcomes.

Verified solo versus group equivalence, settlement, reset and strategy transfer, 16 report files and 375/1280 pixel layouts.

## 0.3.0

The main page now follows one shared server clock. Start Test resumes, Stop freezes the full state including automatic resets, and Reset archives the round at the current mark and immediately starts a new one. All players keep per-strategy performance. Continuous 30-minute rounds have no overnight cutoff. Stopped rounds and completed reports have JSON downloads. The former replay is under archive.html.

Netlify Blobs holds the clock, seeds, strategy state and report references. A five-minute scheduled function settles elapsed rounds even without a browser. Reads reconstruct elapsed ticks deterministically. No trades beyond elapsed time are included. Control updates use conditional writes. The first control action requests the private owner code, remembered on that browser. Protect access on shared devices.

For standalone deployment stage this directory with the sibling wagerroom/platform/feed.mjs, run npm ci in the staged directory, and provide ignored deployment.mjs exporting start (milliseconds), seed (integer) and code (private random owner credential). Keep that module outside public. Preserve archived run JSON and runs.json in the staged public folder. Use this directory's Netlify configuration. The root WagerRoom site remains separate.

Verification covered independent fills, settlement, frozen time and rollover beyond 16 rounds. An isolated Netlify preview verified Stop across reloads, resume, reset reports and learning transfer, rejected unauthorized requests and 375 and 1280 pixel layouts.

## 0.4.0

The shared test now runs one 15-minute simulated market per round. The clock defaults to 1×. The owner can switch to 2×, 5× or 10× without changing the positions. The previous engine finishes its current market and saves the report before all ten players begin with identical blank policies and $100. Archived reports stay accessible. No previous strategy assignments carry over.

Every five simulated seconds each player scores holding, buying and selling on either side and selects a fraction up to the entire available balance or position. Zero cash with open positions still allows sales. Flat broke players wait. Orders clear in shuffled order against a logarithmic market maker with depth 100,000 hundredths of a contract. Orders affect contract prices. The underlying Momentum index settles contracts independently. Charts interpolate confirmed ticks. Players observe anonymous pressure and their own positions. Reports identify players for review.

The policy explores independent weight variations each round and adjusts them based on profit compared with that player's running mean. Every reset replenishes cash and retains learning. Improvement is not guaranteed.

Verified eight automated tests and 100 consecutive simulated markets. Tested the four rates and both charts in the isolated preview at 390 and 1280 pixels.

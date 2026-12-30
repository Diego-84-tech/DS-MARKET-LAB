# Momentum Room v0.1.0

Standalone fictional replay using WagerRoom's synthetic Momentum feed. No wallet connection. Copy public/ to an empty output directory, then run `node batch.mjs OUTPUT_DIRECTORY` from this directory. An optional third argument after the output path sets the number of successive runs. Serve the output as static files. Keep generated reports outside version control. The repository root hosting configuration still targets WagerRoom.

## 0.1.0

One room of ten named players. Each starts with 10,000 cents. Every five simulated seconds, participants may quote or abstain. Crossed bids match at a midpoint. Opposing trades net existing holdings first. The 15-minute opening index determines the strike. Equal closes split collateral evenly. Stop at one funded player or 200 settlements. The next run resets funds and retains per-strategy counts and aggregate returns. Players who lose or explore try unused rules, then sample or favor historical average profit. No guarantee of improvement.

The batch computes all trades before playback. The browser follows wall time at 100x. No ongoing worker. JSON includes the seed, series, fills, snapshots and next roster. CSV contains final standings. All report data is fictional and visible to anyone with access to the site.

Verified with npm test for reproducibility, ledger reconciliation, early exits and memory transfer. Browser checks at 375 and 1280 pixels covered replay, results, player details, version and downloads.

## 0.2.0

Each player now trades directly at a common synthetic quote calculated from index movement and remaining time. Player-specific random streams isolate decisions. Balances may grow or fall together. The overnight batch uses 16 consecutive 200-market runs with an exact 30-minute playback schedule per run. Follow clock selects the current report automatically. Selecting a run manually shows its results, including future outcomes.

Verified solo versus group equivalence, settlement, reset and strategy transfer, 16 report files and 375/1280 pixel layouts.

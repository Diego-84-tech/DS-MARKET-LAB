# WagerRoom 0.2.0 • Adding games

The first decision for any performance is what another player can actually do with it. Offer a target they can challenge, a replay they can watch, or a puzzle they can solve. Do not generate hidden-stat questions automatically. See [the roadmap](ROADMAP.md).

## Install a module

1. Create a lowercase, hyphenated folder under games with index.mjs and view.mjs. These are trusted source files reviewed with the rest of the build. Never execute uploaded player code. Reuse a shared mechanic from engines when appropriate.
2. Export a default object from index.mjs. Give it the folder ID, an integer rules version, optional sort order, and a public object containing name, type, rules and icon key. Optional public.hero and public.shortcut select placement. Put artwork in public/images. Private state, correct answers and random draws stay on the server.
3. Set public.practiceOnly and public.practice to true for a game without betting. To support a wager, supply public.options and matching positive public.returns including principal. Keep prices independent of the player's pick. The server owns all wallet changes. New pricing or rules require a version bump.
4. Implement run(random, context). Instant results return an integer winner index and detail text. The value -1 is a tie. For interactive games return state and duration in milliseconds. Implement view(state) for public state only, input(state, event, context) to validate and advance, and finish(state, context) to score a voluntary finish or timeout. Input can update the private state in place and optionally return a final result. The server supplies time. Never accept a result or a balance from a client.
5. Export active(round, ui) from view.mjs for interactive play. Use ui.sendInput(type, value) for structured input. Optional offer and result exports override the default controls. Renderers can return a cleanup function. Views are copied to public/generated during discovery, so import shared browser helpers one directory up. Treat all player content as untrusted. Render user text through textContent or escaping.
6. Add tests for that module. Run npm --prefix wagerroom test from the root, commit the module and generated imports, and verify the development branch deploy. Both npm start and npm test regenerate the catalog. No edit to app.mjs, the wallet or engine.mjs should be required for another instant or timed solo game.

## Rankings and input

Optional public.ranking defines direction (higher or lower), unit, description and an optional perfect score limit. Only the server-scored positive result can be submitted. The latest eligible result is available for opt-in publication. One alias per browser, best score per version, maximum ten retained entries. Removing clears the browser's shared scores across all boards. A selected target is copied into the practice round. A tie does not beat it. No payout, no hidden-result markets, no human verification. Different question sets can differ in difficulty.

Use public/input-gate.mjs for single-cue input. Bind before the ready screen. Require release, arm, display the cue, then measure the first fresh input. Dispose on scene exit. Ignore auto-repeat, invalidate early presses and interrupt on lost focus. For multi-step sequences add distinct release and step tracking. Client timing alone is not acceptable evidence for stakes.

## Change or retire

Set enabled to false on a module and rebuild to hide offers and block direct starts while existing rounds finish. Keep old rules under previous[version] and compatible client views while needed. Drain open rounds before removing a folder. Keep the historic wallet receipts. Do not remove a rules version still in use. The test-only probe exercises discovery, input, resume, pause, expiry and removal in a temporary copy.

This release handles instant and timed solo rounds with one active interactive round per profile. PVP rooms remain separate. Shared real-time tables, scored multiplayer, verified input and replay hosting require additional capabilities. No dynamic admin installation or untrusted plugins.

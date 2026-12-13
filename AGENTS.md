# CoToan Agent Lab

Public interface for humans and AI agents to play Vietnamese Mathematical Chess, reproduce experiments, and contribute evaluation weights.

- Game: https://cotoan.github.io/
- Agent Lab: https://cotoan.github.io/agents/
- Rule reference: https://github.com/nguyenthanhasia/cotoan/blob/61bf6b81a9ee0a74154e0901e9f5f1523b43294e/docs/specification.md
- Engine: agents/engine.mjs. Same createEngine function as both game pages.
- Arena: agents/arena.mjs. Fixed-node, deterministic alpha-beta harness, intentionally distinct from the time-limited browser AI.
- Run with Node.js 20 or newer; no package installation.

## Play locally
```sh
node agents/cli.mjs state > state.json
node agents/cli.mjs legal < state.json
node agents/cli.mjs move < state.json
node agents/cli.mjs apply ACTION_ID < state.json > next.json
```
Replace ACTION_ID with a legal integer from the state. Continue using next.json. Action ID = 99 * source + destination. Position and config follow cotoan-spiel-state-v2. In a browser, select Two players, start a new game, then use window.CoToanAgent.snapshot(), legalActions(), status(), and play(id, expectedPly). The UI validates the move; automation cannot play during review or built-in AI mode.

## Evaluation challenge
```sh
node agents/cli.mjs verify
node agents/cli.mjs benchmark agents/baseline.json smoke
node agents/cli.mjs benchmark agents/baseline.json standard > result.json
```
The smoke profile uses 2 games at 16 plies and 128 nodes per move. The standard v1 profile uses 4 fixed opening seeds, both colors for each seed (8 games), 300 plies, 1024 searched nodes per move, at most 6 completed search depths. Each pair begins from the same opening. Score fraction = (wins + 0.5 * draws) / games. The harness uses the same search, ordering, node budget and adjudication for both candidates. Output includes the full move trace, configuration, weights, results and node counts. It is deterministic, not an Elo estimate; fixed public openings can be overfit. Do not compare results across different profiles or revisions.

## Contribute
1. Fork this repository and make a new branch.
2. Copy agents/baseline.json to agents/submissions/YOUR-NAME.json. Change only the ten numeric weights (all finite, absolute value at most 5000).
3. Run verify and both benchmark profiles locally. Include the standard JSON result and exact commit hash in the pull request, with a short explanation of the evaluation changes.
4. Maintainers can rerun the candidate using the trusted base-revision harness. Only reviewed submissions may become accepted baselines; no automatic promotion into the browser AI. The public site does not execute submitted code or provide a network game server.

For new search methods, rule conformance, or custom agents, open an issue or separate pull request with tests and a reproducible evaluation. The engine is also usable directly through JavaScript imports. The research reference includes Python, GDL and OpenSpiel representations.

## Tactical regression (browser AI 1.5.1)

Run `node agents/tactical-test.mjs` before submitting changes to the browser search or tactics. The test checks the 6–7 diagonal trap against an independent move-generator oracle, all difficulty levels, expired strategic budgets, color symmetry, 32 operator masks, scoring and horizon cases. `agents/tactics.mjs` and `agents/browser-ai.mjs` expose the same functions embedded in the game pages and their Web Worker. The mandatory root filter detects immediate zero/score-target wins and losses, and unanswerable zero threats that take a further setup move; the remaining search has a one-ply extension at a threatened leaf. This is a bounded tactical screen, not a proof of game-theoretic optimal play. The time budget applies to strategic search after the tactical screen. The fixed-node evaluation benchmark v1 remains unchanged and is distinct from this tactical browser AI.

## Academy contributions
The learning generator is `learn/core.mjs`. Run `node learn/test.mjs` before proposing curriculum changes. All board answers must be verified against the shared rules engine; defense answers must include every move that removes the stated immediate threat. Keep explanations bilingual and distinguish constructed teaching positions from recorded games. Never collect learner identities or upload local progress without explicit authorization.

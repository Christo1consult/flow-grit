---
name: game-playtest
description: Run Flow/Grit regression rides, compare builds or presets, review Chrome screenshots, verify gameplay and report reproducible playtest findings. Use for QA or a ride handoff. A request to evaluate a build leaves gameplay unchanged.
---

# Game playtest

Follow `AGENTS.md`. Start at the repo root with `git status --short --branch` and read `docs/PLAYTEST.md` plus the latest relevant numbered playtest. Name the rider question and identify the revision in `src/tracks/track.ts`, defaults in `src/debug/preset.ts` and frozen inputs in `tests/ride.ts`. For rider comments, read `npm run feedback` locally before proposing tuning. Keep personal settings out of Git.

## Choose evidence for the question

**Physics and line choice.** Run `node --import tsx dev/ride-report.ts`. This replays W and A/D on center, high and low with the current preset at the fixed physics step. To isolate a numeric slider, append one key and value, e.g. `centerGain 1.35`. The report repeats A after B and checks that the printed baseline metrics reproduce. It never saves a setup.

- Compare matching lines across runs. Check entry speeds and the signed offset at `BANK_MID` before interpreting exit speed. The steering scripts also differ farther down the trail, so whole-run time cannot rank a single corner.
- Read `peakSlipDeg` as the peak during carving. For flights, `lipM` associates takeoff within one metre of a marked lip. A blank lip can indicate unexpected airtime. Check each expected drop against `tests/trail.test.ts`. `impactMps` measures touchdown along the ground normal.
- A recovery stops that replay and reports the last station before reset. A timeout or recovery returns a nonzero exit. Investigate where the inputs diverged before changing scripts or concluding a variant is unrideable. Preserve any failing reproduction.

**Real browser.** Run `npm run test:browser`. For a line comparison also run `LINE=high npm run test:browser` and `LINE=low npm run test:browser` sequentially. Chrome uses a fresh profile and a temporary log. Keep automated rides away from the rider's preview. Report whether focus changes were native or simulated as printed by the test.

**Visual review.** Use `SNAPSHOTS=1 npm run test:browser` to sample the course. For closely spaced captures, run `LINE=low node --import tsx dev/sightlines.ts 131 136 139 141 143 147` with appropriate metres. Open the new files in `test-results/`. Check rider visibility, terrain cues, HUD overlap, held keys, tuning focus, pause, recovery, finish and retry as relevant. Separate capture runs from frame timing.

## Hand back a ride

For gameplay edits run `npm run typecheck`, `npm test`, `npm run build` and the browser check. The simulated 30/60/120 FPS comparison tests frame independence. Browser input follows the displayed clock and can differ by ticks.

Lead with the most consequential finding and how to reproduce it. Include build, preset, trail, browser, viewport, line, recoveries, relevant metrics, failures and missing checks. For a requested preview give the actual running URL and one rider question tied to a feature. Only a rider can judge feel.

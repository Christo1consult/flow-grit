---
name: threejs-performance
description: Measure Flow/Grit frame pacing and diagnose CPU, WebGL rendering, geometry, foliage, shadow or GPU resource costs in vanilla Three.js. Use for FPS drops, stutter, memory growth or scaling scenery while preserving the same ride.
---

# Three.js performance

Follow `AGENTS.md` and `docs/ARCHITECTURE.md`. Work from the repo root. Identify the installed Three.js version in the lockfile, the renderer in `src/view/view.ts`, and the active course and preset. Keep simulation timing, line choice and visibility constant.

## Establish a repeatable measurement

- Use `npm run test:browser` for the center line. To investigate a specific path, set `LINE=high` or `LINE=low`. Keep browser version, device, viewport, device pixel ratio, headless/headed mode, and line identical. Run one at a time with `SNAPSHOTS` unset. Separate cold startup from a warm ride.
- Record FPS, frame time p95 in ms, frame count, ride time, resets and any dropped simulation time. Compare multiple matched runs for small differences. At 60 Hz the nominal frame interval is 16.67 ms. A capped average can hide stalls. The harness reports frame intervals, which include scheduling and browser work.
- Use `node --import tsx dev/ride-report.ts` to check the ride still matches. Neither fixed-step tests nor `dev/sightlines.ts` measure real rendering speed.

## Localize before optimizing

| Evidence | Probe and next experiment |
|---|---|
| Main-thread spikes | Inspect a browser Performance recording at the same station. Separate `Clock.advance` catch-up, wheel probes, view updates, HUD layout and garbage collection. Check allocations in the measured hot path. |
| Many calls or triangles | Inspect `renderer.info.render` just after `renderer.render` in a local diagnostic. Check shadow passes. `src/view/course.ts` already instances scenery. Compare spatial batches if a large shared bound keeps offscreen trees visible. |
| Frame cost scales with resolution | Isolate pixel ratio from antialiasing and shadow cost. Check actual drawing-buffer dimensions. Compare the same dense scene with one temporary change and look for illegible trail edges. |
| First encounter stalls | Look for shader compilation, texture uploads or geometry construction. Distinguish first load from repeated traversal. |
| Growth on retries | Compare `renderer.info.memory` across repeated restarts after warm-up. Those values count resources, not bytes. Check listeners and shared geometry ownership before adding disposal. |

Use browser traces or GPU timers where available. CPU time around `render` measures submission and possible waits. Avoid claiming it measures GPU execution. Keep per-frame console output and screenshot work out of measured passes. Remove temporary probes you introduced.

Re-run the same route after one change, then the original conditions if possible. Compare frame intervals and visuals at the troublesome feature. Preserve the fixed physics step, ground mesh and camera. For gameplay edits run the repository checks. Report the evidence, measured difference, tradeoff and remaining uncertainty. Leave performance changes experimental until tested on the intended device.

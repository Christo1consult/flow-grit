# Full branches throughout the descent

28 December 2026 · Flow trail 10 · Carve 11 · Chase 01 · Chrome 159 · Apple M5 Pro

[Ride](http://127.0.0.1:5173/) · [Compare branches](http://127.0.0.1:5173/test-results/branches/compare.html) · [Evolution film notes](#film)

**Rider question** — On the approach to the gap at 350 m, do you still see branches suddenly fill in on the fir to the left?

Drag the divider to compare the [previous forest](PLAYTEST_23.md) with this experiment. **In motion** plays both runs from the selected location. Pause and step one frame at a time to inspect the tips. The comparison uses local captures in the ignored `test-results/` directory.

## What changed

Each tree now keeps the full branch geometry it had up close. The 1,369 course trees retain 1,779,824 canopy triangles, 438,743 groups of folded sprays and 117,879 individual needle shoots across the course. Previously the individual shoots ended by 13 m and the groups ended by 66 m. The 10,501 hillside trees retain their smaller branch tiers until the whole tree recedes into fog. The hillside still uses four shared tree shapes. Planting sites, ground cover, riding surface, controls, blur, resolution and camera tuning are unchanged.

An early full-detail pass averaged 34 FPS and the timed ride needed four recoveries. To keep the detail, the renderer skips individual shoots entirely hidden by a trunk and checks each group against each half of the lens. A stationary, unfocused preview also stops redrawing after one second. The main ride retains the same frame loop. The visibility and lighting changes are experimental.

## Live checks

Chrome 159.0.8154.113 ran in a 1440 × 900 window on macOS using Metal. These timings exclude recording. Both full rides and a separate high-resolution repeat finished in 30.47 seconds. Both jump checks cleared the tabletop. All five checks finished without recovery.

| Drawing buffer | Check | Average FPS | Slowest second | 95th percentile | 99th percentile | Longest frame |
|---|---|---:|---:|---:|---:|---:|
| 1440 × 900 | Full | 60.01 | 59 | 17.3 ms | 18.0 ms | 20.5 ms |
| 1440 × 900 | Tabletop pop | 60.03 | 59 | 17.2 ms | 17.6 ms | 17.9 ms |
| 2160 × 1350 | Full | 59.44 | 54 | 18.0 ms | 19.1 ms | 55.6 ms |
| 2160 × 1350 | Repeat | 59.34 | 54 | 18.3 ms | 19.5 ms | 34.0 ms |
| 2160 × 1350 | Tabletop pop | 59.16 | 55 | 18.2 ms | 19.2 ms | 20.2 ms |

The 45 FPS floor held over every rolling second in these checks. Each high-resolution full run had three intervals over 25 ms. Individual frames can still exceed the 22.2 ms budget.

## Motion and clearance

At 17 matched chase views, a frozen scene moved horizontally by one pixel in eight steps. Large brightness reversals in the upper 38% rose from 1.30 to 6.92 per thousand pixels. The largest values were 17.23 at the runout and 14.84 at the gap. Thin needles can shimmer. Limiting bright colors on partially covered blades reduced the effect in the five-view tuning sample.

In two synchronized 1,920-frame recordings, brief brightness peaks in the upper frame fell slightly from 2.78 to 2.72 per thousand pixels. Actual camera motion and changes in shading also influence this measure. Chrome loaded all 17 pairs and verified synchronized half-speed playback and frame stepping.

The tree clearance check covered all 77,800 riding triangles. Minimum vertical clearance was 5.70 m for wood, 4.79 m for canopy surfaces and 3.66 m for the bounds around the shoots. The smallest sampled lower bound between the trees and the camera's line to the rider was 1.25 m across center, high and low runs and pops on both jumps.

The fixed-input report matched the previous run byte for byte. The center, high and low lines finished in 30.473, 30.108 and 31.232 seconds. Type checking, all 158 automated tests, the production build, map fallback and context restoration checks, pointer lock, all three control modes and keyboard play passed. The existing bundle size warning remains.

## Film

The video export at `reels/Flow-Grit-Evolution-Forest.mp4` stays on the production machine.

The 32-second local film replays one continuous center-line ride through five versions of the renderer. The prototype and bike stages use local snapshots of `fa220d1` and `c0b446e`, adapted to the current course. The Sierra, redwood and full forest stages use `gauntlet/r13/accepted`, `redwoods/f` and `branches/e` under `test-results/`. The result is a reconstruction using the same trajectory throughout. A camera beside the berm, a reverse tracking shot, a drivetrain close-up, a side view of the tabletop and a slower orbit at the gap are confined to the film.

The original instrumental score and tire and wind sounds were generated with OpenAI Sound for this film. The mix follows speed, ground contact and landings. Local production scripts and sound assets are under `test-results/branches/film/`. The export was checked for 1,920 frames of 1920 × 1080 H.264 at 60 FPS and stereo AAC at 48 kHz.

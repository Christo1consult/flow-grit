---
name: chase-camera
description: Inspect and tune the Flow/Grit FPV chase view for readable turns and landings, horizon stability, lag, field of view, clipping and reset behavior. Use for camera or sightline issues with the bike and trail held fixed.
---

# Chase camera

Follow `AGENTS.md`. Read the camera sections of `docs/PHYSICS.md` and `docs/DECISIONS.md`. From the repo root, check `src/debug/preset.ts` for the current experiment. When responding to a rider, review `npm run feedback` first. A saved camera and the default camera may differ.

## See what the rider sees

1. Identify the exact corner exit, crest or drop from `src/tracks/track.ts`. Run `node --import tsx dev/ride-report.ts` for each line's actual launch, landing and airtime.
2. Capture the approach, last grounded view, flight and runout. For the 142 m drop, start with `node --import tsx dev/sightlines.ts 131 136 139 141 143 147`. Repeat with `LINE=high` and `LINE=low` prefixed. Pass increasing integer metres. Each run prints ticks and a new directory under `test-results/`. The helper uses the current defaults, a fresh Chrome page and a disposable log.
3. Open the screenshots in order. Record the last sampled frame with an obscured exit and the first with a clear line. Distinguish seeing a DROP sign, the lip, the catch and the turn beyond. Use the tick difference times `DT` to bound time available. Only claim what the samples show. Check the HUD and rider silhouette at both edges of the bank.
4. Observe motion in `HEADED=1 npm run test:browser` when appropriate. The stills use a controlled animation clock and cannot establish comfort, jitter or real FPS. Check 16:9 and 16:10 framing for projection changes.

## Change only the cause

Trace `src/main.ts` → `src/view/rider.ts` → `src/view/view.ts`. Follow the interpolated pose. Separate these effects before adjusting a single experimental parameter.

- A late exit can come from the look target lagging travel direction or the rider covering the sightline. Compare look-ahead at matched speed before widening FOV.
- Bobbing over rollers involves vertical damping and pitch follow. Preserve horizontal response and a readable horizon. Keep camera bank independent of the rider's visual tilt.
- For clipping, inspect the actual boom segment in `Ground.boomLength`. The ground collider covers the ribbon. Check decorative trees and rocks separately. Pull in promptly and ease back out.
- Check horizontal-to-vertical FOV conversion and aspect clamping on resize. At reset and recovery, snap anchor, aim, pitch, roll and boom together. Verify after pause and tab resume.

Keep the camera read-only with respect to simulation. Repeat the same markers and compare rider-relative framing. Confirm unchanged ride metrics and run the gameplay checks for edits. Report which cue became visible, where, and any loss of stability or speed perception.

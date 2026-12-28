---
name: trail-design
description: Design and assess Flow/Grit trail rhythm, berms, rollers, tabletops, drops, shoulders and alternate lines, including blue and black course layout. Use for geometry or spacing changes while holding bike settings fixed.
---

# Trail design

Follow `AGENTS.md`. Read `docs/GAME_DESIGN.md`, `docs/PHYSICS.md` and the latest relevant playtest. Run commands from the repo root. Identify the intended riding decision at a named feature. Keep the short course available as larger trails grow.

## Measure the approach

1. Inspect `src/tracks/track.ts` and `tests/ride.ts` for the active revision. Read `bends`, `rollers`, tabletop profiles, `drops` and `sections` from source. Run `node --import tsx dev/ride-report.ts`. Record entry speed, intended line, seconds between cues and actual touchdown locations. Use distance divided by local speed in m/s for an initial estimate only. Timings from two station crossings are stronger evidence.
2. Separate a late visual cue from a bad transition. Use `node --import tsx dev/sightlines.ts 131 136 139 141 143 147` as an example, replacing metres with the approach, crest and catch in question. Inspect the images. Time from an apex to takeoff alone cannot establish when a rider first sees the landing.
3. Hold the bike and camera fixed. If a trail change needs different inputs, preserve the old run for comparison and label the new script. Never let steering follow the trail automatically.

## Shape one sequence

| Feature | Design and verify |
|---|---|
| Linked berms | In `bends` the heading is absolute on exit. Measure sweep from the previous heading. Estimate local plan radius with station spacing divided by change in yaw in radians. Check curvature between peaks as well as the apex. Cross level through the switch without pinching the track. |
| Bank choice | `row.width` is half the packed width. Sample `row.point(side)` at the outer fifth and inner fifth. Convert rise/run with atan for degrees. Check wheel support on both sides. Compare high and low exits at matched entry speed. |
| Rollers and tables | Leave time to unload before the next compression. Compare coasting and timed pumping. Test a low line over the tabletop, plus an optional release only in its enabled mode. |
| Drops | Test several approach speeds. Keep takeoff terrain-driven. Check the actual launch point, slope at touchdown, impact speed and clear runout on each line. A raised shoulder or accidental flight can look like a clean jump in a finish-only report. |
| Parallel trails | Use the blue route to teach a movement before demanding it on black. Keep both legible at speed. Test gate order, transfers and recovery so cross-course shortcuts cannot count. |

Edit the shared station and ribbon definition. Check `src/view/course.ts`, `src/sim/ground.ts` and `src/race/race.ts` for consumers. Keep decorative geometry separate. Update the revision and affected measurements when changing the playable course.

Run `node --import tsx --test tests/trail.test.ts tests/ride.test.ts` and the full gameplay checks for edits. Report the changed segment in metres, before/after seconds, which lines work, and one riding question. Treat the measured numbers as experiments.

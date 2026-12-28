---
name: bike-handling
description: Diagnose and tune Flow/Grit steering, bank support, grip, braking, pumping and takeoff from rider feedback and matched rides. Use for how the bike responds to inputs or contact. Route changes to trail geometry or camera framing to their own skills.
---

# Bike handling

Start at the repo root. Follow `AGENTS.md` and read `docs/PHYSICS.md`, `docs/CONTROLS.md` and the latest relevant playtest. For rider feedback, run `npm run feedback` before tuning. Compare comments, the last favorite if present, recent changes and the current defaults in `src/debug/preset.ts`. A slider movement alone is an observation. Flag mismatched track revisions or missing settings. Keep private setups in `.playtest/`.

## Find where the delay or force begins

| Rider observation | First comparison |
|---|---|
| Small taps feel slow | Compare ticks to visible lean and heading change on mirrored taps. Separate center gain from lateral tire lag and W's tuck penalty. |
| Fighting the next turn | From equal lean, compare a direct A/D reversal with both keys released. `edgeChange` and `leanReturn` govern different actions. |
| The bank grabs too much or holds too little | Enter tangent at the same speed with zero steer on low, middle and high starts. Compare signed bank acceleration, yaw change and slip. Check flat and opposite crossfall too. |
| Braking sends me wide | Match speed and lean before braking. Inspect combined grip use, slip and traction return. S overrides tuck and drive. |
| Space feels weak | Compare coast, sustained load, timed downslope stroke and mistimed stroke at matched entry speed. Separate the optional hop mode. Record speed out, launch, time in air and normal impact. |

Trace `src/input/keyboard.ts` → `src/sim/run.ts` → `src/sim/bike.ts`. Use wheel contacts from `src/sim/ground.ts` only for terrain forces. Keep one owner of gravity and motion. Check that bank support vanishes at rest and in flight. Rendered rider tilt in `src/view/rider.ts` can differ from commanded lean. Never feed that pose, route headings, gates or lateral offset into steering.

## Compare one change

- Keep diagnosis read-only unless tuning is requested. Before a major handling experiment, checkpoint relevant changes while preserving unrelated work. Keep the previous preset selectable and label the new value experimental.
- Run `node --import tsx dev/ride-report.ts` for the active baseline. Append one numeric key and value, for example `centerGain 1.35`, to run baseline, variant and repeat in memory. Use `src/debug/preset.ts` for current limits. Compare the same line and entry speed. Stop interpreting section results at the first recovery.
- The frozen rides use W and A/D. For braking, Space and hop behavior use `node --import tsx --test tests/bike.test.ts tests/carving.test.ts` and isolate the disputed action on a matching surface. Keep controls six-key and rideable without manual balance or pitch.
- If adopting a parameter, update the panel, bounds, persistence and preset round-trip tests together. Follow the gameplay checks in `AGENTS.md`. Return the observed change, remaining tradeoff and one precise question for the next human ride.

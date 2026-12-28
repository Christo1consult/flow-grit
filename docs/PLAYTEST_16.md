# Steering over banks and rocks · Carve 10

26 December 2026 · v0.3.0 · Flow trail 10 · Chase 01 · Chrome 159 · 1440 × 900 · keyboard

**Rider question** — Can you catch the right-to-left slide through the granite at 307–329 m with one short A press?

Keep **Rear drift ×** at 1. Try a short correction on the bank at 283–290 m, then link the turns over granite. **Tuning → Suspension → Stable contact** compares the new contact behavior with Carve 09 while preserving the rest of your tuning.

## What changed in the recorded ride

The recorded key transitions reproduced the sampled controls. The Carve 09 replay matched the logged telemetry to its recorded precision. The comparisons below start at matching states because changing grip availability changes the path long before the end of a ride.

- **Bank.** The frame pointed uphill in a slide while the bike traveled downhill. The old model used the frame slope to launch the bike eight times. Starting separately just before each launch, Carve 10 stayed grounded on all eight steps. With contact restored, holding the original long left correction from the first event over-rotated the bike into an earlier recovery.
- **Granite.** Starting at the same 307 m entry, the original inputs produced nine hops in Carve 09 and one in Carve 10. The rear could now support the bike when the front dropped over a small edge. The faster response moved the exit from 0.25 m left of center to 1.69 m right.
- **Direction change.** Starting from the 280 m retry with the new contact model, the wheels stayed down through the garden. During the short left correction after a right turn, the bars crossed center after five steps. Heading first turned left after 17 steps, about 0.28 s. Tire response and the bank still carried the bike right during most of the press. Judge this separately from loss of contact.

| Same 307–329 m entry, 60 Hz | Carve 09 | Carve 10 |
|---|---:|---:|
| Steps airborne at input | 57 of 138 | 9 of 131 |
| Steering steps airborne | 23 of 83 | 2 of 78 |
| Shift steps without rear contact | 32 of 79 | 7 of 76 |

## Repeatable checks

The [bank and edge tests](../tests/contact.test.ts) hold a sliding turn across mirrored planes. Airborne steps fell from 44 of 60 to zero in each direction. A slow wheel drop uses the available extension and a real ramp still launches the bike.

The [garden tests](../tests/garden.test.ts) enter at 32.4 km/h with alternating steering taps and two Shift pulls. Both versions stay on dirt. Counts are steps without support at the relevant tire while that control is held.

| Section | Steering, old → new | Rear brake, old → new | Carve 10 fork movement |
|---|---:|---:|---:|
| 175–195 m | 20 → 3 | 9 → 0 | 113 mm |
| 307–329 m | 29 → 8 | 23 → 6 | 71 mm |

The [drift check](../tests/drift.test.ts) retains the same high-line steering with and without two 0.2 s Shift pulls. Peak frame angles were +17.6° and −17.0° without braking, then +21.0° and −20.8° with Shift.

## Full descent

Each [fixed ride](../tests/ride.ts) uses W and timed A/D inputs. The original sequences remain with Carve 09. These retimed lines check course completion, with different inputs from the recorded rider.

| Line | 40–148 m split | Exit speed | Finish |
|---|---:|---:|---:|
| High | 7.350 s | 59.5 km/h | 30.108 s |
| Center | 7.630 s | 51.8 km/h | 30.473 s |
| Low | 7.797 s | 44.8 km/h | 31.232 s |

All three Chrome rides finished at 60 FPS with zero resets. Center positions matched at every physics step at 30, 60 and 120 FPS. All three lines cleared the three drops, tabletop and gap below the 2.5 m/s landing-impact threshold.

Rough lines can still hit hard. The fast line landed on granite at 316.7 m with a normal impact speed of 4.07 m/s. The unchanged rider inputs still came up short at the gap after the 280 m retry. The [retry test](../tests/trail.test.ts) clears it with a shorter right correction over the rocks.

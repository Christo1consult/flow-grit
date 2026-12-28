# Xbox-style controller

28 December 2026 · Flow trail 10 · Carve 11 · Chase 01 · Chrome 159.0.8154.113 · Apple M5 Pro · 1440 × 900

**Rider question** — Can you hold the left stick in to compress through a roller without steering off your line?

Open the [local ride](http://127.0.0.1:5173/), press A and push the right stick forward. Try the first two rollers at 155 and 168 m. See the [control guide](CONTROLS.md#xbox-style-controller) and [experimental forces](PHYSICS.md#xbox-controller-experiment--28-december-2026).

## Checks

`npm run test:controls` supplied a simulated standard gamepad to Chrome. The bike waited for A even with both sticks deflected and the left stick pressed in. Full forward showed Sprint. Squeezing both triggers together showed 25% front and 75% rear pressure and cut power. A simulated focus change required neutral controls on return. Disconnecting during compression cleared the hold and restored keyboard hints. Y returned the bike to the top mid-run and after the finish.

For the full controller ride, the right stick stayed at 85% forward to match W. The left stick replayed the [center turns](../tests/ride.ts) at each physics tick. Chrome displayed **30.47 s**. The real-time keyboard check in `npm run test:browser` also finished in 30.47 s with zero recoveries. It averaged 60.01 FPS with 59 frames in the slowest second. Chrome generated a native tab switch for that check. The separate Space release cleared the tabletop.

At 60 Hz, the simulated left and right sticks at matching steering and normal pedal effort reproduced keyboard positions and times throughout all three runs. The before and after keyboard reports from `node --import tsx dev/ride-report.ts` matched byte for byte.

| Line | Gate time | Recoveries |
|---|---:|---:|
| Center | 30.473 s | 0 |
| High | 30.108 s | 0 |
| Low | 31.232 s | 0 |

On the center line, pressing the left stick in 8 m before each lip and releasing 3 m before takeoff queued one pop. Holding until 1 m past the lip scrubbed both jumps. The tabletop gave 59 airborne ticks on release and 36 on scrub. The gap gave 64 and 60. Each run matched the same Space inputs and cleared the landing without recovery.

The simulation checks cover separate tire grip, sprint effort, crank speed, suspension loading, trigger pressure, shared compression and release. No physical controller was used. Stick drift, comfort while clicking and hardware detection remain unverified.

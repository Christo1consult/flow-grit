# Linked rear slides · Carve 09

26 December 2026 · v0.3.0 · Flow trail 10 · Chase 01 · Chrome 159.0.8154.113 · Apple M5 Pro · 1440 × 900 · keyboard

**Rider question** — Can you carry the rear slide out of the 70 m right and catch it with one left input into the 90 m berm?

Hold W, ride the packed groove with A/D and skip Space for this comparison. Repeat with a 0.2 s tap of Shift around 65 m while steering right. Release Shift before the crossover. If the rear comes around too far, lower **Tuning → Carving → Rear drift ×**. Compare 1, 0 and 1 with the same camera. Zero restores the Carve 08 tire response. **Load Carve 08** also restores the previous preset's other settings.

## Same steering through two turns

All runs entered at 46.89 km/h. The [paired test](../tests/drift.test.ts) changes the multiplier after 40 m and reuses the high line through 148 m. The brake run adds two 12-tick Shift pulls near 65 and 84 m. Angles measure the frame relative to travel. Positive is right. All four rides stayed on the trail.

| Rear drift × | Shift | Right peak | Left peak | 40–148 m | Exit speed |
|---:|---|---:|---:|---:|---:|
| 0 | None | 10.3° | −10.1° | 7.374 s | 58.3 km/h |
| 1 | None | 16.8° | −16.4° | 7.364 s | 59.5 km/h |
| 1 | Two taps | 20.6° | −21.1° | 7.390 s | 59.2 km/h |
| 1.5 | None | 20.4° | −20.0° | 7.366 s | 59.6 km/h |

Each tap cost about 3 km/h during the pull. The rider regained most of the speed by the exit. On flat ground at 14 m/s with berm carry disabled, 36 ticks of full steering put the rear contact 22 cm outside the direction of travel on loose soil and 19 cm on packed dirt. The previous response gave 13 cm. These are simulated measurements. The rider still needs to judge the timing of the catch.

## Full descent

The [fixed rides](../tests/ride.ts) use W and A/D alone. All three started the section at 46.89 km/h. The high route gained 0.17 s on center and 0.44 s on the inside over the linked berms.

| Line | 40–148 m | Exit speed | Fixed finish | Chrome finish | 95th percentile frame |
|---|---:|---:|---:|---:|---:|
| High | 7.364 s | 59.5 km/h | 29.832 s | 29.83 s | 17.5 ms |
| Center | 7.536 s | 55.0 km/h | 30.448 s | 30.44 s | 17.4 ms |
| Low | 7.807 s | 44.7 km/h | 31.621 s | 31.62 s | 17.3 ms |

**Timing tradeoff.** On Carve 09 the old center and low inputs needed recovery near 221 and 216 m. Conversely, setting `rearDrift 0` with the new inputs gave recoveries near 257, 399 and 435 m on center, high and low. Stop comparing at the first recovery. Each preset keeps its own steering sequence for full runs. The original [Carve 08](PLAYTEST_14.md) times still reproduce on its own inputs.

All three Chrome runs averaged 60 FPS with zero resets in fresh profiles and disposable logs. Checks covered both Shift keys, W resuming, S taking priority, manual pause, native tab switching, restart and saved tuning. Separate frame captures showed the active rear brake, wheel and dirt spray on both sides of the crossover. The high ride was repeated after the final spray adjustment. The other two timing samples predate that visual change.

Type checking, 83 tests and the production build passed. Vite retains the large bundle warning. Other GPUs and human ride feel remain untested.

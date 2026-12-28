# Bunny hop at the lip · Carve 11

26 December 2026 · Flow trail 10 · Chase 01 · keyboard

**Rider question** — Can you choose between scrubbing and popping the tabletop at the same entry speed using the green cue?

Hold W. Start compressing with Space near 202 m. Ride through the orange posts with Space held, then repeat and release around 207 m. The green **Release to pop** cue appears in the last 5 m while grounded. **Pop set** confirms an early release. Pressing again before takeoff cancels the request. On the gap, start loading near 343 m and release around 348 m.

## Ground cues

A lime stripe crosses the ramp at 205 m and 346 m. Four pairs of chevrons lead to the existing orange lip marks. The rider accepted the 5 m timing and the current landings. The paint and the release check share the same distance.

In the center chase view at 140°, the stripe and chevrons were visible at 196 m and 339 m. Those frames were 35 and 22 physics steps before the entries, about 0.58 s and 0.37 s respectively. With Space loaded from 8 m out, all three lines had 18–20 grounded steps to release at the tabletop and 14 at the gap. The three fixed rides produced identical reports before and after painting.

Keep **Hop on release** off. **Lip pop · m/s** starts at 0.8. Setting it to zero keeps your other settings and removes the impulse. **Load Carve 10** restores the previous full preset.

## Matched center approaches

Each comparison starts from the same W and steering inputs. Hold Space from 8 m before the lip. The scrub releases after the bike has left the ramp. Clearance measures the bike's height above the start of the landing when it crosses the white posts.

| Jump | Entry speed | Release | Airtime | Clearance | Landing | Normal impact |
|---|---:|---|---:|---:|---:|---:|
| Tabletop | 55.3 km/h | Scrub | 0.60 s | 0.17 m | 218.7 m | 1.22 m/s |
| Tabletop | 55.3 km/h | 5 m before | 0.85 s | 0.36 m | 222.1 m | 1.53 m/s |
| Tabletop | 55.3 km/h | 3 m before | 0.98 s | 0.45 m | 224.3 m | 1.72 m/s |
| Tabletop | 55.3 km/h | 1 m before | 1.00 s | 0.46 m | 224.6 m | 1.74 m/s |
| Gap | 68.5 km/h | Scrub | 1.00 s | 0.62 m | 369.3 m | 1.56 m/s |
| Gap | 68.5 km/h | 5 m before | 1.05 s | 0.72 m | 369.3 m | 1.93 m/s |
| Gap | 68.5 km/h | 3 m before | 1.07 s | 0.77 m | 369.1 m | 2.08 m/s |
| Gap | 68.5 km/h | 1 m before | 1.08 s | 0.82 m | 369.1 m | 2.20 m/s |

With this loading point, earlier releases store less compression. A full stroke takes 0.32 s. Above 61.2 km/h a pop trades some forward speed for height. Higher slider settings can overshoot the landing.

## Regression checks

The [jump tests](../tests/jump.test.ts) exercise both features on all three lines with releases 5, 3 and 1 m before takeoff. All 18 landed on the shaped catch with impact below 2.5 m/s and no recovery. Scrubbing matched Carve 10 exactly. The checks stop at each jump exit because the longer flight changes the timing of subsequent steering.

The [roller check](../tests/bike.test.ts) measured 59.4 km/h with timed compression and 53.3 km/h without it. With no Space inputs, all three fixed rides reproduced the Carve 10 report, including corner speeds, launch points, flights and finish times.

## Browser checks

Chrome 159 on Apple M5 Pro at 1440 × 900. The first real-time center script had seven resets at 57.7 FPS. Its cause was not established. After reducing repeated HUD writes and running Chrome separately, the center, high and low rides finished with zero resets at 60.0, 59.4 and 60.0 FPS respectively. Native tab switching, saved tuning and restart passed.

An additional center approach held Space starting at 202 m and released on the cue at 207 m. Chrome showed **Pop set**, remained airborne past 221 m and landed before the check ended at 227 m. The full gap pop was checked in simulation. The rider still needs to judge the timing at speed.

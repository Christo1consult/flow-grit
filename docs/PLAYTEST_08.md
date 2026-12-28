# Milestone 0.2 · Suspension and controlled slides

24 December 2026 · Flow trail 07 · Carve 05 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · scripted keyboard

**Rider question** — On the left-to-right switch after the 331 m drop, does the rear come back into line at the right moment or does it straighten too soon?

## What changed

Start with 0.81 front grip and 0.48 rear. The comparison preset **Load Carve 04** still uses 0.81 at both ends. The 400 m route, 2.3 m camera, 120° horizontal field of view and six keys stay the same. The fork and rear spring now change wheel spacing and tire loading. Both wheels read the same surface drawn under the rider.

## Controlled tests

| Check | Observation |
|---|---|
| Enter at 14 m/s on level ground, steer for 36 ticks, reverse for 12 | Initial rear slip was 11.78° with countersteer at either 0 or 0.30. After reversal, 3.10° remained at 0 and 0.84° at 0.30. The opposite direction mirrored this result. |
| Brake for 20 ticks from 14 m/s | The fork compressed by over 12 mm beyond sag and the rear extended over 16 mm. Both returned to within 1 mm of sag after release. |
| Center line over the 32 m drop | Both springs extended to within 10 mm of full extension in flight. The wheels touched down at 35.47 m. Travel built over several ticks and settled before the first berm. |
| Pump the backs of the rollers | Reached 200 m at 52.90 km/h, compared with 46.83 coasting, 46.93 holding and 46.82 pumping early. Only timed compression added a direct pump impulse. |
| Countersteer 0.30, 0.25, 0.30 with identical center inputs | Finished in 31.595, 31.431 and 31.595 s. Entry speeds differed by less than 0.01 km/h. The default run repeated exactly on all three lines. |

The [suspension tests](../tests/suspension.test.ts) also cover extreme spring settings, tire contact across mesh seams, drift drag under braking and reset after a landing. The [fixed rides](../tests/ride.ts) use W and A/D alone. The older center inputs no longer hold a clean line with the loose rear. Carve 04 still completes its original center ride in 31.735 s. Elapsed times across different scripts do not isolate a handling change.

## Real-time Chrome

| Line | Time | 131 m offset | 148 m exit | Finish | FPS | Frames | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Center | 31.59 s | Center | 46.5 km/h | 50.6 km/h | 60.0 | 1966 | 17.6 ms |
| High | 31.91 s | +1.8 m | 45.9 km/h | 51.6 km/h | 59.9 | 1980 | 17.6 ms |
| Low | 31.48 s | −1.6 m | 45.6 km/h | 51.2 km/h | 60.0 | 1959 | 17.5 ms |

All three rides entered at 42.3 km/h. Each finished with zero recoveries and no reported dropped simulation time. Chrome generated native focus changes. The separate browser profile and temporary log exercised pause, restart, rebound tuning, preset restoration, local saves and favorite capture. The 30, 60 and 120 FPS simulation replays matched at every tick.

The scripted lines launched only at the four marked drops and landed below the 2.5 m/s impact penalty. The first suspension experiment shortened the opening flight to 0.27 s. Reducing the extension allowance at takeoff restored 0.33 s and kept the wheels on the berms. The final center ride touched down at 35.47, 146.72, 235.75 and 337.71 m.

## Limits and next comparison

The wheelbase and spring model approximate a downhill bike. The rear stays and chain adjust visually to the moving pivots. Surface grain, shoulder debris and tire spray are cosmetic. The trees and distant landscape still use simplified geometry. These visual checks and scripted runs cannot establish whether the drift feels natural.

For the next ride, change only **Countersteer** from 0.30 to 0.25 if the bike straightens too soon. The rear grip and rebound should stay fixed for that comparison.

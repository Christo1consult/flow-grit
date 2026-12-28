# Milestone 0.2 · Steering and fast berms

23 December 2026 · Flow trail 07 · Carve 04 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · scripted keyboard

**Rider question** — At about 50 km/h in the right-hand berm at 366 m, can you ease off D and hold your line without a second tap?

## Matched checks

The [previous preset](PLAYTEST_06.md) remains available. Its original center inputs still finish in 34.35 s. The faster approach needs earlier steering, so the new rides use a separate set of fixed keyboard inputs. Neither ride feeds a target path to the game.

**Pedaling.** With W held and only pedal boost changed from 0 to 4 m/s², the bike crossed the start gate at 27.2 km/h after 70 ticks, compared with 19.7 km/h after 99 ticks. With identical key timing the 40 m approach took 5.02 s from rest versus 6.08 s. The two lines had diverged by then. S canceled the extra drive, which was also zero at 11 m/s.

**Steering.** On a plane with no crossfall, hold speed constant and press A or D for three ticks (50 ms) without W. At 2 m/s the front wheel turned 8.4°, lean reached 2.8° and heading changed by 0.46°. At 50 km/h the wheel turned 0.60° and requested lean reached 9.4°, compared with 16.2° with wheel steering disabled. The first tick gave a small heading response in both directions. From full steering, reversing took six ticks to center and releasing took twelve. On a bank the visible rider tilt also reflects the wall.

**Berms.** Coast for 0.4 s from the tangent at each apex, starting 1.5 m inside, at center and 1.5 m outside. Change only Fast bank gain. The table gives the magnitude of heading change into each turn at 50 km/h. All three lines stayed grounded with zero slip. At 40 km/h the two settings gave identical results.

| Apex | Gain | Low | Center | High | Initial center bank force |
|---|---:|---:|---:|---:|---:|
| 348.5 m left | 0 | 5.2° | 8.0° | 10.1° | 0.54 g left |
| 348.5 m left | 1 | 7.8° | 12.1° | 15.0° | 0.84 g left |
| 366 m right | 0 | 6.0° | 9.0° | 11.2° | 0.58 g right |
| 366 m right | 1 | 8.8° | 13.3° | 16.3° | 0.90 g right |

**Tires and pumping.** Reducing front grip alone widened the line more than the same reduction at the rear. Reducing rear grip rotated the frame relative to travel. Under braking each tire stayed within its own limit. At 200 m a timed pump reached 51.2 km/h versus 46.5 km/h coasting, holding or pumping early.

## Chrome rides

All three runs held W, used A/D and finished without a reset. Each reached 40 m at 42.3 km/h. The original Carve 03 scripts entered at 38.0 km/h. Inputs also differ later in the ride, so elapsed times cannot rank individual lines.

| Line | Time | 131 m offset | 148 m exit | Finish | FPS | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|
| Center | 31.73 s | Center | 46.3 km/h | 51.8 km/h | 60 | 17.5 ms |
| High | 31.89 s | +2.0 m | 45.9 km/h | 52.0 km/h | 60 | 17.5 ms |
| Low | 31.57 s | −2.3 m | 44.8 km/h | 50.7 km/h | 60 | 17.3 ms |

Chrome generated native tab focus changes. Pause, resume, reset, both tire controls, saving, reloading and restoring defaults passed with a disposable log. A separate capture run showed the rider beginning to turn at 16 m and leaning farther by 18 m. The next turn and finish remained visible from the final right-hand bank.

## Repeatability and limits

- The 30, 60 and 120 FPS center replays matched at every physics tick. Changing only tire lag from 0.165 s to 0.180 s and back gave 31.735, 31.503 and 31.735 s. Zero lag with the Carve 04 inputs required recovery near 255 m. The Carve 03 zero-lag comparison still completes.
- The [three fixed rides](../tests/ride.ts) left the ground only at the four lips. Center touchdowns were at 35.5, 146.7, 235.7 and 337.8 m. Peak normal impact across all three rides was 2.25 m/s, below the 2.5 m/s penalty. Shifting the center steering by 50 ms either way kept the bike on dirt through the main berms.
- Other steering timings produced a brief lift near 119 m on an inside line and a 2.8 m/s impact after the last drop. The final scripts demonstrate clean lines with different inputs. These sensitivities remain possible. No terrain edits or landing assistance were added.
- The production build still warns about bundle size. Only a rider can judge the preferred amount of speed assistance.

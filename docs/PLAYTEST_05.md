# Milestone 0.2 · Linked berms on Flow trail 06

23 December 2026 · v0.2.0 · Carve 02 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · scripted keyboard

**Rider question** — Between 40 and 142 m, can you roll directly from one berm into the next without waiting or making a second steering correction?

## Track and setup

The three main berms on Flow trail 05 peaked 34.5 and 36 m apart. Five now peak at 49.5, 69.5, 90, 110 and 131 m. The banking changes direction through level at each switch, with no straight section in between. Two more sequences link turns around the lower rollers. Steering, pumping, camera defaults and the four drops stayed the same.

The S exit reading now follows the fourth turn at 120 m. The line reading is at the final left apex at 131 m. The exit reading is still at 148 m after the drop.

## Browser checks

The three [keyboard rides](../tests/ride.ts) held W and used A/D alone. All entered the linked turns at 37.9 km/h, averaged 60 FPS and finished with zero recoveries. The different inputs during the remainder of each run also affect finish time.

| Line | Time | S exit | Bank offset | Exit at 148 m | Finish | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|
| Center | 33.22 s | 42.6 km/h | Center | 46.6 km/h | 50.2 km/h | 17.3 ms |
| High | 33.58 s | 42.5 km/h | +1.5 m | 45.6 km/h | 50.4 km/h | 17.2 ms |
| Low | 33.14 s | 42.6 km/h | −1.8 m | 46.7 km/h | 50.2 km/h | 18.1 ms |

- Paused while compressing. The timer, speed and compression held through tuning, key release and focus changes. Resume cleared held input and the clock continued. Native tab switching and restart also passed.
- Changed center gain, marked a favorite and reloaded. The setting persisted. Restore defaults cleared the overrides. The temporary log contained setup changes, the favorite and ride events. Incomplete records and writes missing an origin were rejected. The rider log remained separate.
- Replaying the same inputs at 30, 60 and 120 simulated FPS produced identical poses. Every line landed all four drops. Timed pumping reached 48.82 km/h at 200 m compared with 46.00 km/h coasting.

**Next ride** — Keep the steering fixed for the first pass. Judge the spacing between turns. Flag preferred changes with **Mark favorite** and review them with `npm run feedback`.

# Milestone 0.2 · Faster descent, pedaling and visible lean

24 December 2026 · Flow trail 08 · Carve 05 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · keyboard

**Rider question** — Through the first left and right at 49 and 70 m, does the rider look planted while the bike still carves as hard as you expect?

## Full runs

The trail drops 64 m over 400 m, up from 48 m. The berms, lips and camera stay in place. Average speed uses 400 m divided by the gate time. The scripts hold W, steer with A/D and skip braking and pumping. The faster approach required retiming steering. The old scripts and track are in local commit `1db2ae3`.

| Line at 131 m | Previous time | New time | Previous average | New average | New offset |
|---|---:|---:|---:|---:|---:|
| Center | 31.595 s | 27.481 s | 45.58 km/h | 52.40 km/h | −0.10 m |
| High | 31.915 s | 27.633 s | 45.12 km/h | 52.11 km/h | +1.69 m |
| Low | 31.480 s | 27.286 s | 45.74 km/h | 52.77 km/h | −1.87 m |

The mean rose from 45.48 to 52.43 km/h, a gain of 6.95 km/h. A separate check on the new trail with the earlier automatic drive averaged 52.18 km/h across three retimed rides. Most of the increase comes from the terrain. A rider's inputs will change the result.

## Features and controls

- Each line entered the linked berms at 46.27 km/h. The center line took 0.70 s from the 131 m apex to takeoff, down from 0.82 s. High and low took 0.82 and 0.65 s.
- Center touchdowns were at 35.75, 147.81, 236.38 and 338.55 m. All three rides had four flights with impacts below 2.5 m/s. Other approaches can still land hard.
- With W held, no pump gave 55.24 km/h at 200 m. Timed downslope strokes gave 64.87 km/h. Holding Space gave 55.27 km/h and pressing early gave 55.22 km/h.
- W adds power even with equal drag at 14 m/s. S overrides it. The crank levels on release, deep lean, load and flight. **Lean** still reports the full steering request. The visible frame eases toward 38° with more separation between hips, shoulders and bike.

## Verification and limits

Type checking, 47 tests and the production build passed with the existing Vite size warning. The 30, 60 and 120 FPS replays matched at every tick. All three real-time Chrome rides finished without resets at about 60 FPS. The 95th percentile frame intervals were 17.5, 17.4 and 17.2 ms. Chrome generated native focus changes. Pause, tuning, feedback, retry and both finish speeds were checked with isolated storage.

Fixed steering timings are sensitive to tire lag on the lower trail. At 0.18 s the center ride reached the shoulder around 293 m. At 0.155 s the high ride triggered recovery near 396 m. At 0.16 s all three finished. Restoring 0.165 s reproduced the baseline. The scripts never steer the game and cannot judge rider feel.

# Milestone 0.2 · Carving on Flow trail 04

23 December 2026 · v0.2.0 · Carve 01 · scripted keyboard · Apple M5 Pro, macOS arm64 · Chrome 159.0.8154.113 · 1440 × 900

**Question** — Can you carry speed through the S, choose either side of the bank and stay on the dirt through the rollers?

## Trail changes

The rider found the previous 11 m ribbon too wide and open. Flow trail 04 keeps the 400 m distance and 48 m descent. The packed trail is 3.4–3.8 m across on straights, reaching about 5.8 m at the broadest berm. The rough shoulders extend to 4.1 m either side of the trail center. The terrain provides support. Rider input chooses the line.

Eleven bends start with a right sweep, a linked left and right, then a left-hand bank. The lower trail bends through roller groups and between both tabletops. The lip and initial landing of each tabletop share a heading. Trees, boulders, rough edges and small markers replace painted lane lines. Props are visual. The ground mesh governs contact and recovery.

## Chrome rides

Recorded with W held and scripted A/D presses, without Space, braking or recovery. Distinct [keyboard sequences](../tests/ride.ts) ride each line. Speed readings are in km/h. The bank line is distance from center at 129 m, measured high on the right or low on the left. Times are measured from the checkered start gate.

| Line | Run | S entry at 40 m | S exit at 110 m | Bank line | Exit at 148 m | Finish speed | Average FPS | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Center | 33.06 s | 38.2 | 43.9 | Center | 48.9 | 48.2 | 60.0 | 18.1 ms |
| High | 33.13 s | 38.2 | 44.0 | +1.6 m | 48.6 | 48.3 | 60.0 | 17.2 ms |
| Low | 32.64 s | 38.2 | 44.1 | −1.6 m | 49.5 | 48.4 | 60.0 | 18.2 ms |

The high and low runs used different turns throughout. Their finish times do not isolate the advantage of either bank line. Both passed the 60 FPS target on the tested device. The outside wall, downhill exit and the next roller shoulders were visible at the middle of the bank. A close view at 1.5 m crops the rear wheel. Riding feel, personal corrections and comfort remain for the rider to judge.

## Single-variable tests

Same center-line keyboard sequence at 60 simulated FPS. Only tire response changed. The force smoothing and loss of traction under overload are enabled at a positive setting. Zero uses the earlier instantaneous force model.

| Pass | Tire response | Race time | Bank exit speed | Extra corrections |
|---|---:|---:|---:|---:|
| Carve 01 | 0.065 s | 33.061 s | 48.90 km/h | 0 |
| Instant | 0 s | 32.906 s | 48.97 km/h | 0 |
| Carve 01 repeat | 0.065 s | 33.061 s | 48.90 km/h | 0 |

- Identical tick inputs gave 0 m maximum pose separation at 30, 60 and 120 simulated FPS across 2,280 ticks. No time was dropped. All three scripted lines stayed inside the dirt edges.
- Switching directly from full left to right while tucked reached neutral in 12 ticks (0.20 s), versus 27 ticks (0.45 s) in Rhythm 02. The new response remains experimental.
- Matched 12 m/s entries with 0.6 s of right steer turned 0.348 radians on a supportive bank, 0.260 on a flat cross-section and 0.170 on adverse camber. Exit speeds were 43.60, 43.21 and 42.98 km/h. None of those three runs slipped. Separate low-grip and braking tests triggered and recovered from slip.
- With the same steering through four rollers, timed compression reached 200 m at 52.08 km/h versus 48.30 coasting. Constant and mistimed pressure matched coasting.
- Wheel probes checked both edges and both shoulders every 0.5 m. Releasing steering after the main bank required recovery before the finish.

**Decision** — Keep Carve 01 for rider feedback. Compare the same bend with **Load Rhythm 02**, then **Restore defaults**. Decide whether the faster reversal leaves enough time to set up the second turn.

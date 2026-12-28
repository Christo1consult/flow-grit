# Milestone 0.1 · Rhythm 02 playtest

23 December 2026 · Ribbon 02 · Keyboard · Chrome 159.0.8154.113 · 1440 × 900 · Apple M5 Pro, macOS arm64

**Question** — Can the rider feel a higher pace and pump successive rollers without accidentally hopping?

| Fixed input ride | Drag | Time | Finish speed | Extra steering inputs | Render pacing |
|---|---:|---:|---:|---:|---:|
| Rhythm 02 | 0.007 | 32.359 s | 50.12 km/h | 0 | 60 FPS simulated |
| Previous drag | 0.0095 | 35.645 s | 44.05 km/h | 0 | 60 FPS simulated |
| Rhythm 02 repeat | 0.007 | 32.359 s | 50.12 km/h | 0 | 60 FPS simulated |

The same W and four steering presses stayed within the edges without recovery. The 30, 60 and 120 FPS simulations agreed at all 2,280 ticks. The 129 m bank offsets were +1.34 m and −1.30 m when the second D press moved from tick 598 to 636.

A separate test entered the first four rollers at 13.4 m/s. At 200 m, timed compression yielded 54.77 km/h versus 50.18 km/h coasting, holding or pumping early. The timed strokes saved nine ticks (0.15 s). Releasing Space on a steady grade added no jump.

Chrome finished in 32.37 s at 50.2 km/h, 60.0 FPS average, 17.4 ms at the 95th percentile, zero recoveries. Native tab switching, reset, 1.5 m camera selection, defaults, pump and optional hop passed. The 1.5 m view crops the rear tire. The 2.6 m view showed the upcoming rollers over the first crest.

**Decision** — The rider reported improved feel and requested the carving milestone. Keep Rhythm 02 as the comparison. A dedicated hop key is undecided.

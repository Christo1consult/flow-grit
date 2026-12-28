# Milestone 0.2 · Independent handling and visible lean

24 December 2026 · Flow trail 08 · Carve 06 · Chrome 159.0.8154.113 · Apple M5 Pro · 1440 × 900 · keyboard

**Rider question** — Through the first left and right at 49 and 70 m, does the 35° frame angle look natural with 55° handling?

With handling fixed at 55°, changing only the visual limit from 35° to 55° produced identical position, heading and speed at every physics tick on all three lines. The live **Lean** and **Frame** readings reached 55° and 35° in Chrome. The visual cap includes bank support.

| Line | 35° visual | 55° visual | 35° repeat | Chrome resets |
|---|---:|---:|---:|---:|
| Center | 27.290 s | 27.290 s | 27.290 s | 0 |
| High | 27.642 s | 27.642 s | 27.642 s | 0 |
| Low | 27.407 s | 27.407 s | 27.407 s | 0 |

The previous 54° steering scripts triggered recovery near 386, 288 and 299 m when replayed at 55°. The new scripts retime A/D with W held on the same course. The old center ride remains available for Carve 05. Commit `91f60e7` contains all three previous scripts.

Chrome averaged 60 FPS on each run with native tab focus changes. An isolated browser verified the old single-slider save, separate visual adjustment, reload and preset comparison. Type checking, 48 tests and the production build passed. Vite retained the existing bundle-size warning.

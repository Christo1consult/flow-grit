# Milestone 0.2 · Bank support on Flow trail 07

23 December 2026 · Carve 03 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · scripted keyboard

**Rider question** — When you ease off A on the high line of the last left, does the wall carry you toward the drop without another correction?

## Geometry

Flow trail 06 turned 46–53° per main berm with about 16 m apex radii. The new series occupies the same 40–142 m and spreads more heading change across the bank. The outer slope below is measured across the outermost fifth of packed dirt. The inside stays shallower so the rider can choose a flatter line.

| Apex | Direction | Sweep | Radius | Outer slope |
|---:|---|---:|---:|---:|
| 49.5 m | Left | 70.5° | 12.3 m | 47.5° |
| 69.5 m | Right | 80.8° | 11.9 m | 48.8° |
| 90 m | Left | 74.5° | 12.2 m | 47.9° |
| 110 m | Right | 76.2° | 12.0 m | 48.8° |
| 131 m | Left | 75.1° | 13.4 m | 50.0° |

The two lower turn sequences also have steeper walls and larger sweeps. The center of the sloping landing after the 142 m lip moved 0.25 m closer to the lip.

## Isolating the bank

Start at the 131 m apex, tangent to the bend at 12 m/s, with zero lean. Release all inputs for 24 fixed steps (0.4 s). Measure heading change toward the inside. The low and high starts are 1.5 m either side of center.

| Trail | Preset | Low | Center | High |
|---|---|---:|---:|---:|
| 06 | Carve 02 | 5.4° | 7.6° | 8.5° |
| 06 | Carve 03 | 6.0° | 9.7° | 12.6° |
| 07 | Carve 02 | 6.8° | 8.8° | 9.3° |
| 07 | Carve 03 | 8.1° | 13.1° | 16.9° |

Within each trail only **Bank support** changed. All five new berms gave over 3° more turn high than at center. The same center ride with steering shifted 50 ms early or late stayed on packed dirt. At 100 ms either way it used the shoulder but reached 148 m without recovery. Removing steering after the opening drop caused a recovery. The [contact checks](../tests/carving.test.ts) and [trail checks](../tests/trail.test.ts) cover these cases.

## Chrome rides

The [three rides](../tests/ride.ts) held W and steered with A and D. All entered at 38.0 km/h, averaged 60 FPS and finished without a reset. Speeds below are in km/h. Steering varies after the berm, so these times cannot establish a fastest line.

| Line | Time | 120 m | Offset at 131 m | 148 m | Finish | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|
| Center | 34.35 s | 40.6 | Center | 44.1 | 49.2 | 17.3 ms |
| High | 34.89 s | 40.4 | +2.0 m | 43.4 | 48.8 | 17.6 ms |
| Low | 34.21 s | 40.7 | −1.9 m | 45.0 | 48.9 | 17.2 ms |

The center ride took 1.13 s longer than the previous scripted center run. Each line stayed grounded across the five main banks up to the takeoff and landed all four drops on their slopes. Timed pumping reached 47.55 km/h at 200 m versus 44.51 coasting. The 30, 60 and 120 FPS simulation replays matched at every step.

**Next pass** — Leave steering alone and compare **Load Carve 02** with **Restore defaults** on this track. Use **Mark favorite** for the preferred level of bank support.

# Milestone 0.2 · Carve 02 on Flow trail 05

23 December 2026 · v0.2.0 · Chrome 159.0.8154.113 · Apple M5 Pro, macOS arm64 · 1440 × 900 · scripted keyboard

**Rider question** — With a 0.10 s reversal, can you set up the second berm with one short D press without correcting back to the left?

## Course

The first three hard turns have apex radii of 16.3, 15.1 and 16.4 m. The outer fifth of the packed dirt banks at 39°, 41° and 42° there. The dirt still narrows to 3.4–3.8 m between bends. Holding the high line gives a view down to the yellow-striped posts at the next lip. The 2 m, 120° view can put the rear tire behind the key display.

All four drops launched and landed on their shaped slopes with W and steering alone on all three lines. The center ride produced these fixed-step measurements. Additional descent is measured relative to the underlying grade across the face and landing.

| Lip | Additional descent | Air time | Touchdown |
|---:|---:|---:|---:|
| 32 m | 0.8 m | 0.33 s | 34.9 m |
| 142 m | 1.0 m | 0.38 s | 146.5 m |
| 229 m | 1.6 m | 0.48 s | 235.1 m |
| 331 m | 1.4 m | 0.45 s | 336.6 m |

## Chrome runs

The [three keyboard sequences](../tests/ride.ts) hold W, change A/D and finish with zero resets. Each enters the S at 37.9 km/h. Speeds below are in km/h. Line offsets are measured at 129 m. Each run includes different steering beyond the berm, so finish times alone cannot establish the best line.

| Line | Time | S exit | Offset | Bank exit | Finish speed | Mean FPS | Frame time p95 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Center | 33.14 s | 41.9 | Center | 46.6 | 50.4 | 60.0 | 17.3 ms |
| High | 33.51 s | 42.1 | +2.0 m | 45.5 | 50.5 | 60.0 | 17.5 ms |
| Low | 32.90 s | 41.9 | −2.0 m | 47.3 | 50.4 | 60.0 | 17.5 ms |

## Single-variable checks

The same center inputs at 60 simulated FPS produced the following runs. Only **Center gain** changed. The 1.0× run finished on the shoulder. The largest offset on each 1.4× pass was 1.01 m. No corrective input was added.

| Pass | Gain | Time | Bank exit | Line at 129 m |
|---|---:|---:|---:|---:|
| Carve 02 | 1.4× | 33.141 s | 46.60 km/h | +0.08 m |
| Variant | 1.0× | 32.835 s | 47.14 km/h | −0.54 m |
| Repeat | 1.4× | 33.141 s | 46.60 km/h | +0.08 m |

- On a straight grade at 12 m/s, an untucked 100 ms tap produced 15.17° of lean at 1.4× and 12° at 1.0× in either direction. The 42° cap and 0.25 s hands-off return matched.
- Changing **To upright** from 0.20 to 0.10 s cut the time from full lean to neutral from 12 ticks to 6 in a tucked reversal. Changing gain preserved the six-tick crossing.
- Timed pumping through the first four rollers gave 49.12 km/h at 200 m. Coasting, holding from the first upslope and pressing early each gave 46.04 km/h. Starting the hold on the previous drop's landing can add a small amount of speed.
- The center ride at 30, 60 and 120 simulated FPS matched at every tick. Chrome also passed live tuning, restore, steering, braking, tab switching, pump, optional hop, result and restart checks.

**Next ride** — Compare 1.4× and 1.0× center gain with the same camera and reversal time. Rider comfort and correction effort remain open.

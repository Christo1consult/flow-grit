# Redwood grove

27 December 2026 · Desktop Chrome 159 · Apple M5 Pro · Flow trail 10 · Carve 11 · Chase 01

[Ride the trail](http://127.0.0.1:5173/) or [compare the pines and redwoods](http://127.0.0.1:5173/test-results/redwoods/compare.html). The local comparison opens at 209 m. Drag across the frame or select **In motion**. Both clips start just before the selected marker. The 32 s recordings use a controlled clock. The performance measurements below come from separate live runs.

**Rider question** — At the tabletop, do the trunks feel close enough for speed while leaving the landing easy to read?

## What changed

The trees frame the ride more tightly without narrowing the track. The big redwoods have broad roots, [scanned bark](../src/view/soil/CREDITS.md), moss and short broken limbs below the canopy. Smaller trees fill gaps. Branches split, sag and catch light between the trunks. Fern beds give way to grass and brush in drier openings. Watch the sunlit jump at 16.4 s and the return to shade just beyond it.

The first version let low sprays hang into the high line. The next one cleared the banks but the lower branches looked flat from the side. Finer sprays alone made flicker worse. The final trial keeps the small forks, adds width high in the crown and filters the distant tips. It mixes different plants through each bed. The final reviewer preferred this version through the opening, turns and jumps. Some near branches still look thin from the side, and the right bank at 141 m shows repeated fern shapes.

## Visibility and motion

- The course contains 1,338 nearby trees in 34 groups. The local clearance check sampled nine points across the ride every 0.5 m. No wood crossed the samples. The lowest canopy triangle above a sample was 4.53 m up at the left edge at 12.5 m. This check treats leaf cutouts as solid and only measures the sampled positions.
- The 17 matched chase views use the same ticks as [round 13](PLAYTEST_19.md). A sweep in eighth-pixel steps measures the top 38% of each image. Large brightness reversals fell from 2.858 to 2.043 per thousand pixels, a 28.5% drop. Mean excess brightness change rose from 1.935 to 2.258, and edge contrast fell from 3.751 to 3.464. Some fine shimmer and softness remain.
- In the two recorded rides, one-frame brightness peaks in the same upper region fell from 16.074 to 9.373 per thousand pixels (41.7%). The denser canopy also hides more sky. The count includes motion, shadows and compression, so it cannot isolate foliage shimmer.

## Live checks

The fixed-input report matched the earlier one byte for byte. Center finished in 30.473 s, high in 30.108 s and low in 31.232 s with no recoveries. Track, camera settings, controls and physics stayed fixed.

Each live ride used a 1440 × 900 window with 1,894 measured frames. The minimum counts frames in a complete rolling second. A single long frame can exceed the 22.2 ms budget for 45 FPS even when the rolling count stays above 45.

| Drawing buffer | Average FPS | Slowest second | 95th percentile | 99th percentile | Longest frame | Over 25 ms |
|---|---:|---:|---:|---:|---:|---:|
| 1440 × 900 | 60.01 | 59 | 18.1 ms | 18.9 ms | 27.5 ms | 1 |
| 2160 × 1350 | 60.01 | 59 | 18.2 ms | 18.7 ms | 19.6 ms | 0 |

Both separate tabletop pop checks cleared the deck. The standard run stayed under 19 ms. The first high-density pop check averaged 59.85 FPS, with 56 frames in the slowest second and one 76.2 ms interval. A repeat at the same resolution logged 60.01 FPS on the full ride and 60.03 FPS on the pop check. Their longest frames were 20.7 and 19.0 ms respectively. The hitch did not recur and its cause is unknown.

Type checking, 144 automated tests, the production build and desktop controls passed. Vite still warned about the large JavaScript bundle. Chrome restored the WebGL context and ran the single-sample fallback. It also drew a ride with three missing maps, including the bark normal, and with all 13 WebP maps corrupted. The comparison loaded all 17 pairs, played both recordings in sync at half speed and stepped forward a frame while paused.

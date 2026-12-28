# Branch detail

27 December 2026 · Desktop Chrome 159 · Apple M5 Pro · Flow trail 10 · Carve 11 · Chase 01

[Ride the trail](http://127.0.0.1:5173/), [inspect the branches](http://127.0.0.1:5173/test-results/sprigs/needles.html) or [compare the rides](http://127.0.0.1:5173/test-results/sprigs/compare.html). The two comparisons use local captures in the ignored `test-results/` directory. In the close-ups, drag across the sunlit tips at 209 m, then select **Move closer**. Try 5 m for a fir and 180 m for the wood under the needles. In the chase view, select **In motion** to see the same approach at speed.

**Rider question** — As you pass the fir on the left at the 350 m gap, do its branches look solid or do you see the needles flicker?

## What changed

The original low sprays looked flat from the side. The first pass added thin twigs with widely spaced needles. The second filled in the tips but the blades looked broad and brief flashes increased. The third narrowed the needles, varied their curl and retired the smaller shoots earlier. The fourth rounded the sharp bends in the supporting wood and attached each fork to the bend. The reviewer preferred this version at 5, 180 and 209 m. Some close tips still look angular. Farther away, broad textured sprays still show through at certain angles.

The experiment keeps the [previous grove](PLAYTEST_21.md) layout of 1,369 trees, including 112 large trees within 2 m of the packed edges. The trail, rider, bike, chase camera and motion blur are unchanged. All new geometry is procedural. No additional asset downloads are required.

### Where the detail goes

Two shared shapes cover 60,230 shoots along the course. One has 116 individually folded needles in staggered rows and the other has 134 around the stem. The renderer groups the shoots by location and species. It fades them at a distance of at most 8.5 m and skips distant groups. The existing branches continue to cast shadows. This keeps the cost of the new geometry local to the rider.

The clearance check covered 77,800 riding triangles. It treated cutouts as solid and used conservative boxes around the new shoots, including the full path back to their roots. The nearest overlap above the trail was 4.14 m for the boxes, 4.79 m for the foliage surfaces and 5.70 m for wood. At 60 Hz the sampled camera and its sightline to the rider stayed clear on the center, high and low rides and on both jump pops for all three lines. The smallest conservative sightline clearance was 1.54 m.

The fixed-input report matched the previous grove byte for byte. The center, high and low lines finished in 30.473, 30.108 and 31.232 seconds respectively, with no recoveries.

## Motion and detail

The 18 close-ups use two positions at each of nine fixed locations. Their narrow 32° field of view and unblurred branches make the geometry easy to inspect. During a ride the wider camera and peripheral speed blur soften the needles.

The 17 matched chase views use the normal camera. At each view a frozen scene was shifted horizontally in eight one-eighth pixel steps. Large brightness reversals in the upper 38% of the frame increased from 0.50 to 0.70 per thousand pixels, down from 1.43 in the first pass. Edge contrast changed from 2.23 to 2.22. The last version still showed more reversals near the gap. In the two controlled 32-second recordings, brief upper-frame brightness peaks decreased from 3.02 to 2.93 per thousand pixels. These measures include scene content. Neither measures perceived shimmer directly.

## Live checks

Type checking, all 148 automated tests and the production build passed. The build still warns about the main bundle size. Three new tests cover the geometry, tip attachment, shared meshes and distance culling. The production checks covered WebGL restoration, single-sample rendering, three missing maps and 13 corrupt maps. Pointer lock, desktop control modes and keyboard controls passed.

Chrome loaded all 18 close-up pairs and 17 chase pairs. Both recordings played at half speed and stepped forward together. The recordings use a controlled clock. For the performance checks, Chrome ran one live ride at a time with recording and screenshots disabled.

Each full browser test used a 1440 × 900 window, logged 1,894 frames and finished at 30.47 s with no recovery. The slowest second counts frames in a rolling one-second window. A single frame can exceed the 22.2 ms budget for 45 FPS even when this count stays above 45.

| Drawing buffer | Ride | Average FPS | Slowest second | 95th percentile | 99th percentile | Longest frame |
|---|---|---:|---:|---:|---:|---:|
| 1440 × 900 | Full | 60.01 | 59 | 17.6 ms | 18.2 ms | 28.8 ms |
| 1440 × 900 | Tabletop pop | 59.98 | 58 | 17.5 ms | 17.8 ms | 40.4 ms |
| 2160 × 1350 | Full | 60.01 | 59 | 17.6 ms | 18.1 ms | 19.1 ms |
| 2160 × 1350 | Tabletop pop | 60.02 | 59 | 18.1 ms | 18.6 ms | 19.4 ms |
| 1440 × 900 | Full repeat | 60.01 | 58 | 17.2 ms | 17.9 ms | 39.1 ms |
| 1440 × 900 | Pop repeat | 60.04 | 59 | 17.5 ms | 17.7 ms | 18.0 ms |

Both initial standard-resolution checks had one frame over 25 ms. The repeat recorded distance whenever a frame exceeded 22.2 ms. It found one at 83 m on the full ride and none during the separate ride to the tabletop. All three pops cleared the deck.

For a final pair at 1440 × 900, each ride started in a fresh browser profile after 1.8 s at the gate, skipping the earlier tuning and control checks. The previous grove averaged 60.00 FPS, with 59 frames in its slowest second and a 21.3 ms maximum. The new grove averaged 60.02 FPS, with 58 frames in its slowest second and one 31.8 ms frame at 225 m. The hitch at 83 m did not recur. These samples meet the rolling 45 FPS target on this Mac. They do not establish a cause for the occasional long frames or guarantee a per-frame limit.

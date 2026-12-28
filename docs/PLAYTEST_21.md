# Deep grove

27 December 2026 · Desktop Chrome 159 · Apple M5 Pro · Flow trail 10 · Carve 11 · Chase 01

[Ride the trail](http://127.0.0.1:5173/) or [compare the two groves](http://127.0.0.1:5173/test-results/moon/compare.html). The comparison opens at 70 m. Drag across the bend or select **In motion** to watch both rides from the approach. Try 141 m for the drop and 315 m for the gap run-in.

**Rider question** — At 70 m, does the sunlight help you pick out the high line early enough to commit?

## From the rider's point of view

The first layout brought large redwoods right up to the rim but left little direct sun. The second opened pockets of light through several overlapping crowns. It also cleared low tips near both landings. The third gave the lower limbs tapered wood beneath the sprays, shortened shoots pointing into nearby trunks, fitted roots to the steep shoulder and moved trees back beside warning boards. The reviewer preferred the third pass, especially the light on the first linked turns and the clearer ROOTS and GAP boards.

The trail now feels more enclosed. Less of the open valley is visible. A few sunlit tips still look flat edge-on and some root ends look angular when viewed from the side. These are visual experiments. There are no new colliders, and the same 480 m course and recovery shoulders remain rideable.

## Geometry and clearance

For the comparison with [Playtest 20](PLAYTEST_20.md), a large tree has a nominal trunk radius over 52 cm and a height of at least 7 m. The horizontal gap uses the trunk radius at planting time. The mesh clearance check separately includes the actual flared roots, branches and bark.

| Measure | Previous grove | Deep grove |
|---|---:|---:|
| Large trunks within 2 m of either packed edge | 4 | 112 |
| Median gap from either edge to the nearest large trunk, sampled every half metre | 3.80 m | 1.58 m |
| Share of samples with a large trunk within 3 m | 25% | 92% |
| Near trees, including saplings | 1,338 | 1,369 |
| Branch triangles before distance culling | 936,254 | 1,127,130 |

The local check intersected the projected forest triangles with 77,800 riding faces, treating transparent needle cutouts as solid. The lowest overlapping canopy was 4.36 m above the trail at 140 m. The nearest overhead wood was 9.13 m up. Center, high and low rides stayed clear of the camera and its sightline to the rider at 60 Hz. Six additional scripted pops covered both jumps on all three lines.

The fixed-input report matched the previous grove byte for byte. Center finished in 30.473 s, high in 30.108 s and low in 31.232 s without recovery. Ten additional snapshots used the camera values from the latest favorite with the same standard ride inputs. Neither the defaults nor the saved favorite changed.

## Motion

The two 32 s clips use the same controlled clock and inputs. Brief brightness peaks in the upper 38% of the recordings fell from 9.37 to 3.02 per thousand pixels. Across 17 matched chase views, the subpixel sweep showed a drop from 2.04 to 0.50 large reversals per thousand pixels. Upper-frame edge contrast also fell from 3.46 to 2.23. These measures include sky coverage and scene content. They cannot isolate shimmer or establish how fast the turn feels.

## Live checks

Type checking, 145 tests and the production build passed. The build still warns about the main bundle size. WebGL context restoration, single-sample rendering, three missing textures and all 13 corrupted maps passed in production Chrome. The new regression test checks that redwood roots and low boughs leave room at two banks and both landings.

Desktop controls, keyboard priority and pointer lock passed. Chrome loaded all 17 pairs in the comparison, played both clips at half speed and stepped forward in sync.

The two full real-time rides ran separately with captures disabled. Both used a 1440 × 900 window, logged 1,894 frames and finished at 30.47 s without recovery. The minimum is the fewest frames observed in a complete rolling second. The longest individual frame in each final run also stayed below the 22.2 ms budget for 45 FPS. This measures the tested Mac and Chrome configuration.

| Drawing buffer | Average FPS | Slowest second | 95th percentile | 99th percentile | Longest frame |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 | 60.02 | 59 | 17.6 ms | 18.5 ms | 22.1 ms |
| 2160 × 1350 | 60.02 | 59 | 17.9 ms | 18.6 ms | 21.6 ms |

The separate tabletop pop checks both cleared the deck. Each recorded 59 frames in its slowest second. The longest frames were 18.5 and 18.7 ms respectively.

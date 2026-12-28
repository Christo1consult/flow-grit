# Forest detail up the trail

27 December 2026 · Flow trail 10 · Carve 11 · Chase 01 · Chrome 159 · Apple M5 Pro

[Ride](http://127.0.0.1:5173/) · [Trees](http://127.0.0.1:5173/test-results/reach/forest.html) · [Ground cover](http://127.0.0.1:5173/test-results/reach/forest.html#ground) · [Compare at speed](http://127.0.0.1:5173/test-results/reach/compare.html)

Drag across the left side of the 141 m view to see the branches behind the redwood. Compare the lower edge of the ferns at 201 m and the shaded ground above the rocks at 175 m. In the chase view, choose **In motion** to play both rides together. The review pages use local captures in the ignored `test-results/` directory.

**Rider question** — As you approach the drop at 141 m, can you see the trees or ground cover suddenly change detail?

## What changed

The [previous grove](PLAYTEST_22.md) put most of the detail on low branches right beside the trail. The new experiment extends wooden boughs and overlapping sprays higher into the crowns and into the next rows of trees. Hanging forks carry smaller shoots along the stem. All 1,369 trees along the course keep their positions.

The hillside now has 10,501 trees with tapered trunks and branches growing in tiers around them. Previously each tree was two intersecting pictures. Four shared shapes vary in width, height, lean, rotation and exposure to the sun. The broad branches remain as the trees recede into the haze. Smaller branches fade between 43 and 83 m after allowing for tree height.

Rendering the same number of individual blades at every distance would spend much of the frame on needles smaller than a pixel. The experiment uses two scales of detail.

- The near branches carry 117,879 shoots with individual needle geometry, up from 60,230. Shoot size and field of view set the distance over which the blades recede, with an upper limit of 13 m.
- The rest of each crown uses groups of four folded shoots. The renderer projects the same fir and redwood needles from two angles onto a texture at startup. The course contains 438,743 of these groups. The largest reach 66 m. This keeps depth as the viewing angle changes. Some individual sprays still look flat from the side.

The ground cover includes 7,537 ferns in three forms, 2,355 shrubs, 17,579 clumps of grass and 2,746 patches of low wood sorrel. These are totals across the course. Each fern carries 144 folded leaflets along its curved ribs. Small sedges and young ferns grow beside the older ones. Sorrel follows the slope in shaded pockets. Each stem carries three folded leaflets. The broad ground cover extends from the previous 48 m to 68 m. Extra fronds reach 47 m, individual blades 23 m and sorrel 22 m. Shorter plants lose their fine detail earlier.

The new geometry and textures were generated for Flow/Grit and reuse the existing [bark maps](../src/view/soil/CREDITS.md). The course dimensions, physics, rider, bike, controls, blur, chase settings and rendering resolution are unchanged.

## Motion

We compared five passes with the previous grove. Early tips were bright against the wood. The next pass darkened the tips but retained too many thin blades at distance. A size-dependent fade reduced the shimmer in the static test. The final two passes filled out the hanging branches at the last drop and reduced the size and brightness of the sorrel.

The 20 narrow views use a 31° lens to inspect the same trees and ground at ten locations. The 17 chase views use the normal riding camera. At each chase view, a frozen scene moved horizontally in eight steps of one eighth of a pixel. In the upper 38% of the frame, large brightness reversals averaged 0.70 per thousand pixels in the previous grove, 2.78 in the first pass and 1.30 in the final pass. The largest value was 3.16 at 53 m. Edge contrast went from 2.22 to 2.25.

In the 32-second recordings, brief upper-frame brightness peaks decreased from 2.93 to 2.78 per thousand pixels. Camera motion, foliage density and lighting all affect this measure. The two tests suggest that fine edges can still sparkle, especially in the first turns and at the gap. The recordings use a controlled clock and are excluded from live timing.

## Clearance and handling

The clearance check projected the course trees over all 77,800 riding triangles. Treating the cutouts as solid, the nearest overlaps were 5.70 m above the surface for wood, 4.79 m for canopy surfaces and 3.66 m for conservative bounds around the shoots. The camera and its line to the rider were sampled at 60 Hz along the center, high and low rides and both jump pops on each line. The smallest lower bound on sightline clearance was 1.25 m during a gap pop. These checks cover course trees.

The fixed-input report matched the previous run byte for byte. The center, high and low lines finished in 30.473, 30.108 and 31.232 seconds, respectively, with no recoveries.

## Live checks

Chrome ran each live ride separately in a 1440 × 900 window with capture disabled. Each full ride logged 1,894 frames and finished at 30.47 seconds. Each separate pop test logged 1,058 frames and cleared the tabletop. None needed a recovery.

| Drawing buffer | Ride | Average FPS | Slowest second | 95th percentile | 99th percentile | Longest frame |
|---|---|---:|---:|---:|---:|---:|
| 1440 × 900 | Full | 60.01 | 59 | 17.9 ms | 18.6 ms | 20.5 ms |
| 1440 × 900 | Tabletop pop | 60.03 | 59 | 18.4 ms | 18.7 ms | 19.7 ms |
| 2160 × 1350 | Full | 60.01 | 59 | 17.9 ms | 18.6 ms | 22.0 ms |
| 2160 × 1350 | Tabletop pop | 60.03 | 59 | 18.2 ms | 18.5 ms | 18.7 ms |

All four rides stayed above 45 frames in every rolling second. The worst interval was just inside the 22.2 ms frame budget. These samples cover the tested Mac and browser. Earlier passes occasionally had longer frames.

Type checking and all 153 tests passed. The new tests cover folded sprays, distance culling, branch and trunk geometry, leaf attachment and sorrel roots. The production build passed with the existing bundle size warning. The scenery tests verified context restoration, single-sample rendering, three missing maps and 13 corrupt maps. Desktop controls, pointer lock and keys-only play passed. Chrome loaded all 20 detail pairs and 17 chase pairs. The two 1,920-frame recordings played at half speed and advanced a frame together.

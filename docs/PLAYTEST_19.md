# Sierra detail and motion

27 December 2026 · Desktop Chrome 159 · Apple M5 Pro · Flow trail 10 · Carve 11 · Chase 01

**Rider question** — Can you see the fast high line early enough to commit before the first shaded turn?

## Final check

[Compare the starting build and round 13](http://127.0.0.1:5173/test-results/gauntlet/compare.html) at the same instant in the ride. Watch the trees against the sky, then check the gravel at 27.4 s. The [rider and bike close-ups](http://127.0.0.1:5173/test-results/gauntlet/contact.html) show round 12's changes to hand placement, fabric and tire contact.

Across the same nine views and simulation ticks used at the start, large brightness reversals fell from 12.879 to 2.618 per thousand pixels (79.7%). Edge contrast also fell 16.4%, from 4.287 to 3.584. Fine twigs look softer. The controlled test samples the upper part of each frame and includes other scenery. It cannot measure perceived shimmer in motion by itself.

The final sequential Chrome check on the accepted source repeated 60.01 FPS and 1,894 frames in both full rides. Each finished at 30.47 s with zero recoveries. Both separate jump checks cleared the deck.

| Drawing buffer | p95 interval | p99 interval | Intervals over 25 ms |
|---|---:|---:|---:|
| 1440 × 900 | 17.8 ms | 18.8 ms | 1 |
| 2160 × 1350 | 17.9 ms | 18.7 ms | 0 |

The high, center and low reports matched the original files byte for byte. Type checking, all 144 tests, the production build, scenery fallbacks, context restoration and desktop controls passed again. Local results are under `test-results/gauntlet/r13/wrap/`. The existing bundle size warning remains.

## Comparison method

Use the [previous Sierra build](PLAYTEST_18.md) as the starting point. Compare every new round with its immediate predecessor. Keep the 480 m route, 88 m descent, contact mesh, inputs, chase settings and display scale fixed. Run the high, center and low scripts with `node --import tsx dev/ride-report.ts`. Compare the complete output against the starting ride. In isolated Chrome, compare the same frames on the same ticks. Give a fresh judge an unlabeled randomized pair and an NPS Yosemite reference frame before showing the code. Check the moving scene as well as still frames.

For the 60 FPS target, run `npm run test:browser` followed by `RETINA=1 npm run test:browser`, with no other renders or snapshots running. Keep the 1440 × 900 viewport for both. Recheck outliers and compare the long frame intervals, resets and finish time as well as the average. These are frame intervals measured by Chrome and include browser scheduling.

### Foliage stress test

Freeze the same frame at 22, 53, 70, 141, 175, 209, 315, 339 and 449 m. Shift the scene projection horizontally through one render-target pixel in eight equal steps. For each pixel in the upper 38% of the rendered image, add the absolute changes in 8-bit luma, then subtract the absolute difference between the first and last samples. A steady monotone edge produces zero. Count excursions above 32 levels per thousand pixels and average across the nine views. Track the average first-to-last absolute difference as a rough check on lost edge contrast. The view includes sky, bare ground and rocks as well as trees. The numbers describe this controlled test. Actual shimmer during a ride needs a visual check.

## Round 1

The first three blind comparisons favored the new tree shapes and rider finish but preferred the old granite. The first rock experiment made the face too flat in shade. The second version restored the flanks, introduced two sets of filtered joints and let loose soil collect in hollows. Fresh judges preferred it and the more continuous valley forest at 315 m. These are qualitative judgments on selected frames.

The photo comparison also exposed two placement problems. Of 736 decorative fragments, 133 sat over 2 cm high and 30 over 2 cm low relative to the ground query. Planting now samples each underlying triangle at load time. Boot texture coordinates reached into the seat section of the atlas. They now fit within the padded upper. Dust on clothing and paint stays static.

| Nine matched views | Excursions per 1,000 pixels | Mean excess change | Edge contrast |
|---|---:|---:|---:|
| Playtest 18 | 12.879 | 2.866 | 4.287 |
| Filtered needles alone | 9.460 | 2.573 | 4.226 |
| Integrated round 1 | 8.341 | 2.485 | 4.110 |

Large excursions fell by 35.2% with a 4.1% drop in the edge contrast measure. Some thin skyline twigs and motion blur boundaries still sparkle. The lens, rendering resolution, amount of motion blur and camera path are unchanged. All 17 center-line frames matched the original ticks from 1 to 471 m. All three ride reports were byte-identical to Playtest 18.

The [local comparison](http://127.0.0.1:5173/test-results/gauntlet/compare.html) has a movable divider. Select a station and choose **In motion** to start 1.5 seconds before that frame. Pause and step to compare the same sixtieth of a second in both recordings. Both silent clips have 1,920 frames at 1440 × 900. The clip duration includes rollout and the finish. Only the real-time Chrome tests measure frame rate.

### Real-time checks

| Drawing buffer | FPS, runs 1 and 2 | 95th percentile | 99th percentile | Intervals over 25 ms |
|---|---:|---:|---:|---:|
| 1440 × 900 | 60.0 / 60.0 | 17.5 / 17.7 ms | 18.0 / 18.3 ms | 0 / 0 |
| 2160 × 1350 | 60.0 / 60.0 | 17.7 / 17.6 ms | 18.5 / 18.2 ms | 0 / 0 |

All four center rides finished at 30.47 s with 1,894 frames and zero recoveries. The separate pop runs cleared the tabletop. The first high-density check read 0.53 s dropped after taking a screenshot on the results screen. The second pair used reverse order and read stats before that screenshot. Neither repeat showed lost simulation time. The original interval measurements cover the ride through the finish only.

Type checking, 131 automated tests, production build, WebGL restoration, missing and corrupt map fallbacks, and the desktop control checks passed. Vite still warns about the large JavaScript chunk. Physical trackpad feel, Safari and other GPUs remain untested.

## Round 2 · Foliage in motion

Kept four coverage samples per pixel on the tested GPU. The lens checks both color and depth formats at startup and falls back to two samples or a single sample with hard leaf cutouts. The camera, motion blur, output resolution, tree shapes and textures are unchanged from round 1.

The [matched comparison with round 1](http://127.0.0.1:5173/test-results/gauntlet/round-2.html) covers 17 stations and two 1,920-frame silent rides. At 209 m, choose **In motion** and watch the edge of the crown over the pale granite near 16.4 s. A fresh judge given randomized clips and four matched frames narrowly preferred round 2 for stability. The judge saw slightly fewer isolated dark flecks and slightly less fine texture. A separate still comparison at 209 and 339 m was a tie. Both versions showed more regular branch clusters and flatter lighting than the Yosemite footage at 124 and 186 seconds. The jump cues and rock lines remained legible.

| Nine matched views | Excursions per 1,000 pixels | Mean excess change | Edge contrast |
|---|---:|---:|---:|
| Round 1 | 8.341 | 2.485 | 4.110 |
| Round 2 | 5.471 | 2.112 | 3.861 |

Large excursions fell by 34.4% in the controlled sweep, improving at all nine stations. Edge contrast fell by 6.1%. The difference during a moving ride is smaller. In the upper 38% of the decoded 60 FPS clips, count pixels more than 32 luma levels above or below **both** adjacent frames at the same location. The count fell from 18.903 to 18.333 per thousand, down 3.0% overall and lower in all 16 two-second windows. Mean horizontal neighbor contrast fell from 3.312 to 3.192. These video counts include real movement and compression artifacts. Neither measure isolates perceived shimmer.

### Discarded variants

- Curled branches with brighter needle tips increased the sweep count to 10.498 and lost the blind comparison. A separate long-plated bark texture looked smoother and more painted. Brightening selected sunward tips and lifting the dark bark also raised the count.
- Moving valley stands exposed a gray wedge at 315 m. A denser revision with haze still lost to the previous layering. More granite openings in the baked near ridge tied the original. Kept the original map.
- Filtering motion across depth boundaries produced 8.418 and 8.514 excursions per thousand in two trials. Adding filtering to four samples gave 5.503 and softer edges. Kept the existing blur.

### Real-time checks

| Drawing buffer | FPS, first and reverse order | 95th percentile | 99th percentile | Intervals over 25 ms |
|---|---:|---:|---:|---:|
| 1440 × 900 | 60.0 / 60.0 | 17.3 / 18.1 ms | 17.9 / 18.7 ms | 0 / 0 |
| 2160 × 1350 | 60.0 / 60.0 | 18.1 / 18.0 ms | 18.8 / 18.8 ms | 0 / 0 |

The high-density 99th percentile rose by 0.3–0.6 ms from round 1. All four center rides finished at 30.47 s with 1,894 frames. Both resolutions cleared the tabletop in both orders with no recoveries across any ride. All three fixed ride reports matched round 1 byte for byte. All 17 captures matched its ticks.

Type checking, 131 tests, production build, map failures, context restoration, the new simulated single-sample check and all desktop input checks passed. The single-sample test rejects a shader configured for coverage when depth multisampling is unavailable. Actual performance on lower-spec GPUs remains untested. Vite still warns about the large JavaScript bundle.

## Round 3 · Rider, bike and rock contact

In the [side comparison](http://127.0.0.1:5173/test-results/gauntlet/rider.html), drag the divider across the rear wheel at 317 m and step through the nine frames. In round 2 the rear rim disappeared into granite just before touchdown. The wheel now moves through the available suspension travel while the sprung frame follows the original pose. This change is clearest from the side. The [normal chase view](http://127.0.0.1:5173/test-results/gauntlet/round-3.html) shows a smaller difference. The diagnostic cameras ran only in an isolated capture server.

The pedal platforms now pivot with the boots. Previously they stayed level while the boot pitch varied by up to about 12 degrees on the fixed rides. The bike has ramped, dusty tread blocks, slotted rotors, calipers, rocker hardware and a chain routed around the derailleur pulleys. The rider has a flatter matte seat panel, shaped calves and more distinct fabric folds. All geometry and texture changes were generated locally from the project's original models.

### What the comparisons changed

- The first fabric pass distorted the 07 print. The judge preferred the old jersey, so the revision kept the original back drape. A fresh blind comparison favored the revised trousers for how the fabric bends over the thigh.
- Blind side comparisons favored the new tread and drivetrain. A second pass improved roller highlights on the chain. Fine metal, spokes and dark boots still merge at chase distance.
- The first tire correction only applied after confirmed contact. It improved the landing still but a motion judge caught the rear axle jumping between frames 1339 and 1340. With the revision, an unloaded wheel can compress to clear rock. It cannot extend down toward the surface. The renderer blends the two endpoint offsets between physics ticks.
- Another judge compared the final build against round 2 in randomized order. The judge preferred the new contact across frames 1338–1341 and the softer moving tread. The dirt turn at 18.3 s looked tied. The upper body still dips abruptly on the high line. As in earlier rounds, the light through the trees is more uniform than in the Yosemite footage at 186 s.

### Contact check

On the high, center and low scripts, the offline check sampled 13 angles along the bottom arc at the tread center and both shoulders. It measured clearance to the shared ground mesh along the sampled ground normal. A negative value indicates overlap. This approximates the tire envelope, excluding individual tread blocks, and makes no extra ground queries in the game.

| Visual clearance check | Round 2 | Round 3 |
|---|---:|---:|
| Loaded samples more than 10 mm above or below the terrain, out of 10,157 | 229 | 11 |
| Same check at 307–339 m, out of 550 | 42 | 5 |
| Unloaded samples penetrating more than 10 mm, out of 1,253 | 165 | 2 |
| Largest overlap in either state | 115.4 mm | 26.2 mm |

Sharp changes of grade can still fool the contact plane, particularly near 183 m on the high line. Simulation contacts, ground, steering, crank timing, tire rotation, grip, jump trajectories and chase settings are unchanged. All three fixed ride reports matched round 2 byte for byte. The 17 chase captures matched ticks and the upper-frame foliage sweep was unchanged.

### Real-time checks

| Drawing buffer | FPS, first / reverse / repeat | 95th percentile (ms) | 99th percentile (ms) | Intervals over 25 ms |
|---|---:|---:|---:|---:|
| 1440 × 900 | 59.88 / 60.01 / 60.01 | 18.1 / 18.3 / 18.4 | 18.7 / 19.5 / 19.4 | 1 / 0 / 0 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 17.9 / 18.0 / 17.4 | 18.3 / 18.7 / 17.7 | 1 / 0 / 0 |

The first pass had one long interval at each resolution. Neither repeated in two further passes. The 1440 × 900 tail was slower than round 2. All six rides finished in 30.47 s without recovery. All six separate tabletop checks cleared the deck. Type checking, 134 tests, production build, scenery fallbacks, WebGL restoration and desktop control checks passed. The existing bundle size warning remains. Physical trackpad feel and other GPUs were not evaluated.

## Round 4 · Dirt, gravel and stone

Compare the [normal chase at 17 stations and in motion](http://127.0.0.1:5173/test-results/gauntlet/round-4.html) with round 3. The [28 detail pairs](http://127.0.0.1:5173/test-results/gauntlet/terrain.html) use isolated views at the same ticks. Look at the tire tracks at 141 m, the sunlit granite at 175 m and the shaded ledges at 315 m.

### What survived comparison

- Three evenly spaced grooves gave way to two wheel passes that cross and break up as loose gravel covers them. Gravel and patches of needles now share the shoulders. The first forest floor was too green. A second, browner version with moss concentrated in sheltered patches won the blind comparison.
- Cross fractures stop or change direction at a larger split. Fine dirt collects in low joints and at the foot of small fragments. The first combined pass won the close comparison but lost in motion. Its weak ledge shadows and fading high line made the next obstacle harder to read. Two intermediate attempts still lost at chase distance. Restoring contrast on exposed lips, shaded faces and packed banks won both fresh still comparisons against round 3.
- The contact mask missed small stones between samples. Increasing its density and widening the marks together produced dark halos. The final version retains the finer map where supported and reduces opacity when a small footprint must widen to reach neighboring samples. Large stones can still look placed and some grooves stay parallel for too long.

### Motion and repeatability

The projection check used the same 17 stations for each build. In the lower 54% of the picture, large brightness excursions per 1,000 pixels stayed effectively level at 2.158 in both builds. Mean excess change rose from 1.013 to 1.033 and edge contrast from 2.851 to 2.984. In the upper 38%, large excursions went from 5.950 to 5.946. The crops include the unchanged bike, trees and sky. These are measures of frozen frames under small projection shifts.

A fresh judge slightly favored the final revision in randomized matched bursts at 5.8, 14.1 and 22.7 s. The light high line stayed visible through shade, the approach to the gap was clear and the ink-like cracks at 315 m were reduced. The judge preferred the previous gravel and granite at 175 m and saw no obvious popping or flicker in either sample. The real Yosemite floor still has less uniform ground cover and more broken pools of light.

Across the complete 1,920-frame clips, the lower crop showed **more one-frame brightness peaks** above 32 levels, rising from 11.09 to 12.51 per 1,000 pixels. Horizontal edge contrast rose from 2.16 to 2.28. The upper crop went from 18.34 to 18.44 peaks per 1,000. These counts include actual detail passing under the camera and video compression. The controlled projection check did not reproduce the increase in large excursions. Watch fine gravel during fast turns in the next comparison.

### Real-time checks

| Drawing buffer | FPS, first / reverse | 95th percentile (ms) | 99th percentile (ms) | Intervals over 25 ms |
|---|---:|---:|---:|---:|
| 1440 × 900 | 60.01 / 60.01 | 18.3 / 17.5 | 19.0 / 17.8 | 0 / 0 |
| 2160 × 1350 | 60.01 / 60.01 | 17.4 / 17.3 | 17.8 / 17.8 | 0 / 0 |

All four isolated Chrome rides finished in 30.47 s over 1,894 frames without a recovery. All four separate tabletop runs cleared the deck. The center, high and low reports matched the original reports byte for byte. The images, film and timings used the same view source. The 28 detail pairs and both 17-station players passed browser checks.

Type checking, 135 tests, production build, missing and corrupt textures, WebGL restoration, single-sample rendering and all desktop input checks passed. The contact test checks that four neighboring samples see the smallest chip on both 4,096 and 8,192-row strips, with less darkening on the coarse map. In a separate Chrome profile with a simulated 4,096-pixel texture limit, the game allocated the smaller strip and finished at tick 1,894. The larger red-channel strip adds about 4.5 MiB with mipmaps. Vite still warns about the size of the main bundle. No new assets. No measurements on other GPUs or physical trackpad trials.

## Round 5 · Moving branches and tree roots

In the [paired chase views](http://127.0.0.1:5173/test-results/gauntlet/round-5.html), step through 16.25–16.60 s. Watch the branches on the right against the granite. At 22.7 s watch the left treetops and the dark ridge across the valley. In the [20 side views](http://127.0.0.1:5173/test-results/gauntlet/forest.html), compare the right slope at 141 m and 315 m. The side cameras are local diagnostics only.

### Decisions from the comparisons

- The first attempt to fit trunks to steep banks lost the blind comparison. They looked like poles. Nearby mature trees now have curved roots, some branching, that follow the local slope. A second revision varied their reach and buried more of the pointed ends. The finer bark with smaller fissures won a separate comparison. Some close trunks still look grainy.
- A wider needle filter and partial coverage on the distant ridges reduced bright flecks at the skyline. Removing the extra sharpening on distant granite costs some detail. Warmer sunlit crowns and more haze in the low pass softened the dark band below the cliffs. The valley is still more uniformly forested than Yosemite at 124 s.
- Sampling nearby depths along the streak and around each pixel reduced some speckling but left sharp cutouts. Blending the closest and average inverse depth over small tiles produced a smoother edge. Only the motion calculation uses this additional buffer. The original color, contact depth, camera path, shutter settings and output dimensions are unchanged.
- A fresh judge preferred the revision narrowly in randomized motion pairs and clearly in close views. The branches had fewer jagged cutouts, the trunks appeared better anchored and the trail still read clearly. Some peripheral sharpness is lost and a faint outline survives on the lower right at 315 m. The reviewer found no distracting gravel flicker in the sampled bursts. The roots still lack some of the irregular spacing and filtered sunlight seen at 186 s in Yosemite.

### Motion measurements

| Same nine stations, upper 38% | Excursions per 1,000 pixels | Mean excess change | Edge contrast |
|---|---:|---:|---:|
| Round 4 | 5.469 | 2.113 | 3.865 |
| Ridge filtering and partial coverage alone | 5.109 | 2.004 | 3.751 |
| Round 5 | 4.684 | 1.966 | 3.654 |

The nine-station count fell 14.3% with 5.4% less edge contrast. Across all 17 stations, the count improved at each one and fell from 5.946 to 5.120 overall. In the full recorded rides, upper-frame one-frame brightness peaks fell 4.7% from 18.44 to 17.58 per thousand, down in all 16 two-second windows. Upper-frame horizontal contrast fell from 3.195 to 3.068. Lower-frame peaks went from 12.51 to 12.39. Both metrics include real motion and compression. They do not establish perceptual stability on other displays.

### Real-time checks

| Drawing buffer | FPS, first / reverse | 95th percentile (ms) | 99th percentile (ms) | Intervals over 25 ms |
|---|---:|---:|---:|---:|
| 1440 × 900 | 60.01 / 60.01 | 18.1 / 17.9 | 18.8 / 18.3 | 0 / 0 |
| 2160 × 1350 | 60.01 / 60.01 | 17.9 / 18.0 | 18.4 / 18.5 | 0 / 0 |

All four rides finished at 30.47 s over 1,894 frames without recovery. Four separate tabletop trials cleared the deck. The high-density 99th percentile was 0.6–0.7 ms slower than round 4. The three fixed-input reports matched the original byte for byte.

The first resize probe watched the wrong WebGL allocation call. Watching the actual viewport exposed an invalid deletion after context loss and restoration. Disposing the targets alone still allowed the next frame to rebind them before recovery. The lens now waits for restoration and treats the first frame back as a cut. The film predates that guard. All 17 chase images matched byte for byte after the fix. The final production check restored WebGL, rode forward, resized to 1153 × 777, saw the new motion viewport and reported zero WebGL errors.

Type checking, 135 tests, production build, texture fallbacks, single-sample rendering, desktop controls, both synchronized players and the side gallery passed. Vite still warns about the main bundle size. All new textures and geometry are generated locally. Other GPUs and physical trackpad feel remain untested.

### Next checks

Watch the rider's upper body across the high-line landing around ticks 1338–1341. Keep the wheel travel and the original fixed ride. Later check the projection of rock textures across steep hillside corners, conservative root clearance around rejected boulder sites and the remaining foliage halo.

## Round 6 · Rider movement and wheel detail

In the [chase comparison](http://127.0.0.1:5173/test-results/gauntlet/round-6.html), slow down the change of direction around 10.55 s. Does the rider absorb the direction change while still making the new lean easy to read? In the [side comparison](http://127.0.0.1:5173/test-results/gauntlet/landing.html), use **High line in motion** and step through 2.80–2.95 s. The second clip starts at 2 s. The close camera is a diagnostic only.

### What changed

- The original rider took almost the whole impact through the waist on the first frame. The hips now move aft as the bike pitches down. The arms open under load and the helmet settles separately. The hands and shoes stay on the same grips and pedals. The response times are experimental and affect only the rider model.
- Independent helmet and wheel specialists checked one another's work. The preferred helmet has recessed exhausts, a shaped chin intake, a tinted lens and a better defined collar. A less reflective grille tied in stills and stayed in the new shell to limit sparkle. Two experiments with moving waist folds tied and were left out.
- Thin spokes looked stationary at speed. Their width and opacity now account for each wheel's actual rotation. Softening the sidewall lettering and tread highlights also won against the first spoke trial. Spokes no longer cast individual shadows. Some lettering is lost at speed and the tread silhouette can still look sharp.
- A separate code review found a gap between the gold upper fork tubes and the lower legs. The old pieces spanned 634 mm. Their mounting points reached 649 mm apart in the fixed rides. Lengthening the upper tube alone lost a blind comparison. The revised tube with a fitted seal and retaining band won both follow-ups. With four samples per tick across three rides, the upper tube stayed at least 31 mm inside the lower leg. Wheel and fork motion are unchanged.

### Matched motion

The fresh judge favored the revision clearly from the side and narrowly in chase. Through the quick reversal the new lean reads a few frames earlier in the previous version. The new helmet and shoulders stay steadier above the bike. The 22.81–22.95 s chase sample was a tie. In the high-line side view the helmet dropped about 20 pixels instead of 75 in the first frame and continued downward over the next few frames. The reviewer saw less spoke strobing and no new distracting shimmer. Both scenes lack some of the warm indirect light in the Yosemite footage at 186 s.

| High line over the granite, ticks 1339–1340 | Round 5 | Round 6 |
|---|---:|---:|
| Helmet drop relative to the bike origin | 130 mm | 34 mm |
| Hip displacement relative to the bike origin | 65 mm | 20 mm |
| Torso rotation | 8.21° | 2.33° |

These model measurements include pitch and lean and exclude forward travel, vertical movement of the bike origin and yaw. Across all three fixed rides the largest helmet rotation between ticks fell from 9.65° to 4.56°. All 17 station ticks and the upper-frame foliage sweep matched round 5. A temporary off-trail rear camera clipped a bank near tick 634 in both versions. The normal chase view cleared it.

### Real-time checks

Four pairs ran in alternating order with no other captures running. Chrome reported the following center rides in chronological order at each resolution.

| Drawing buffer | FPS | 95th percentile (ms) | 99th percentile (ms) | Over 25 ms |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 59.91 / 60.01 / 60.01 | 17.8 / 17.4 / 17.5 / 17.3 | 18.6 / 17.7 / 17.9 / 17.8 | 0 / 1 / 0 / 0 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 / 60.01 | 17.8 / 17.5 / 17.4 / 17.4 | 18.5 / 17.8 / 17.9 / 17.8 | 0 / 0 / 0 / 0 |

One additional high-density attempt stopped before timing because the tuning text was empty at the grounded check after Space release. The cause is unresolved. The same test passed unchanged on retry. One standard-density run had a long interval and 1,891 frames. The other seven had 1,894. Both final pairs held 60 FPS without a long interval. All eight finished in 30.47 s with zero recoveries and all eight separate pop rides cleared the tabletop.

Type checking, 137 tests, production build, WebGL recovery, fallback maps, desktop controls, 34 close pairs and both 17-station comparison players passed. The three fixed-input ride reports matched the original byte for byte. The Vite bundle warning remains. No new external assets. These results cover desktop Chrome on the M5 Pro. Physical trackpad feel and other GPUs are untested.

### Next checks

Inspect steep granite corners and shoulder transitions in moving shade. Check the ground at the bases of trees and how much reflected light reaches the lower slopes. Keep the track surface, jump markings and bank line legible.

## Round 7 · Roots, forest floor and cut granite

Compare [the full ride with round 6](http://127.0.0.1:5173/test-results/gauntlet/round-7.html) and [40 close pairs](http://127.0.0.1:5173/test-results/gauntlet/roots.html). Look right at 141 m, ahead at 238–245 m and both ways at the gap at 350 m. The extra views use a narrower diagnostic lens. The ride uses the usual Chase 01 camera.

### What changed

- The wood crossing the trail now has worn crowns, split bark, buried sections and smaller forks. Its position still comes from the original four raised roots. The first pass made continuous pale strips. The second introduced partial burial. Filtering by the projected width of the root softened a dotted edge on the diagonal crossing. Each revision won a blind comparison against the preceding one. Some dark seams still look too continuous.
- On the steep cuts, the rock texture blends across three projections. The first version smeared the soil above and below the gap and looked like cut panels. Both the other specialist and the fresh judge preferred the old surface. The second pass keeps soil coverage tied to actual slope, limits projection changes at sharp folds and breaks up the joints. It won the repeat comparison.
- Two wider patches of pine litter lost the forest-floor comparisons. Green patches looked painted and reducing the green left the bank bare. The accepted version uses the broader shadows of nearby trunks and stones to vary the depth of the needle bed. A sparse scatter of twigs tied. Larger broken limbs won and sharing the trunk bark on more irregular branches won again. A further change to spacing and size split the votes. Kept the earlier distribution with stronger contact under the wood. Some tips can still look detached on steep slopes.
- Two experiments with reflected light from sunlit banks tied. A variable shadow filter lost definition under the canopy. All three stayed out. Softer pine texture filtering and less relief on distant loose chips failed to reduce the count of large brightness changes.

### Motion and detail

A fresh reviewer compared randomized silent rides with real Yosemite footage at 186 s. The reviewer narrowly favored round 7. Branches stayed planted at 141 m and around 12.2 s. The roots at 238 m and 18.1–18.5 s read better than the old parallel strips. The reviewer saw no new popping, shimmer or loss of the riding line in the samples. The real forest still has more layers of vegetation and more irregular sunlight.

| Brightness changes per 1,000 pixels | Round 6 | Round 7 |
|---|---:|---:|
| Upper 38%, 17 frozen views | 5.120 | 5.141 |
| Lower 54%, 22 frozen views including six root crossings and approaches | 2.042 | 2.092 |
| Upper 38%, one-frame peaks in the full clips | 17.589 | 17.679 |
| Lower 54%, one-frame peaks in the full clips | 12.411 | 12.751 |

The recorded ride had **2.7% more brief brightness peaks in the lower frame**. The upper count rose 0.5%. The video measure includes moving detail and compression. In the controlled lower sweep, leaving out fallen wood gave 2.066 excursions per thousand, about halfway between the two builds. The detail gain comes with some risk of extra peripheral flicker.

### Real-time checks

First run, reverse order, then direct comparisons with the previous build in consecutive isolated Chrome sessions. All six new rides and both baseline rides finished in 30.47 s with 1,894 frames, no recoveries and no intervals over 25 ms. All eight separate tabletop pop checks cleared the deck.

| Drawing buffer | Round 7 FPS | Round 7 p95 (ms) | Round 7 p99 (ms) | Paired round 6 p95 / p99 (ms) |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.00 | 17.4 / 18.6 / 17.6 | 17.8 / 19.5 / 18.0 | 17.5 / 18.0 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 18.3 / 18.3 / 17.5 | 18.9 / 18.9 / 18.0 | 17.5 / 18.1 |

The first two high-density checks and one standard-density check had higher frame times. In the paired rerun the 95th and 99th percentiles were within 0.1 ms of round 6 at both densities. The full center, high and low ride reports matched the original byte for byte. Type checking, 138 tests, production build, WebGL restoration and map fallbacks, desktop controls, both comparison players and the detail viewer passed. The large bundle warning remains. No new external assets. Hardware trackpad feel and other GPUs are untested.

### Next check

Look at the thin branches against bright granite, especially around 393 m. Check whether the forest can retain its layers and needles while reducing isolated flashes in motion. Keep the roots and the high line readable.

## Round 8 · Canopy and brush

[Check the 393 m turn](http://127.0.0.1:5173/test-results/gauntlet/round-8.html) around 27 s. Watch the right edge, where branches cross bright rock. [Compare the trees and brush up close](http://127.0.0.1:5173/test-results/gauntlet/canopy.html) at 22 and 393 m. The 28 detail pairs use a temporary 73° camera with the rider and blur hidden. The 17 chase pairs and both silent 32 s rides use the unchanged Chase 01 setup.

### What changed

- Long pine boughs sag, twist and turn up at the tips. Light filters through the backs of needle clusters. Each cluster fades when seen edge-on, before its texture can bleed into the next one. Distant trees have two matching views of the same species, lean and lighting. Their overlapping branches leave gaps around the trunk.
- Grass bends in different directions and the low brush has short shoots beneath taller stems. Each blade fades by distance before its patch drops the triangles. A regression test checks those distances for both grass and shrubs.
- At the edges of the frame, four extra samples of the existing motion buffer let the blur follow nearby foliage across gaps. The rider, camera path, field of view, shutter setting, center of the frame, contact depth and drawing buffer are unchanged.

### What lost

Two specialists reviewed each other's first passes. Independent judges compared randomized pairs with real Yosemite footage. Grazing-angle filtering alone cut large upper excursions from 5.141 to 4.196 per thousand. Finer, thinner needles looked better close up but raised that to 5.804. The next, denser set still looked flat and dark from the bike. Opening gaps around shaded trunks and adding curved, backlit tips improved both views. We dropped the first uniformly yellow grass, the strongest motion filter that thinned the crowns and a general increase in valley haze.

The first combined version won a blind motion comparison, but had bright tufts and **6.0% more** brief peaks in the upper part of the recorded ride. Toning down the brightest tips, letting sky light reach distant sprays and filtering their finest texture reduced that count. Two blind still reviews tied this revision with the first version. A fresh motion reviewer chose the revision over round 7 after 11 still pairs and sampled bursts. The moving cutouts at 209 m and the right edge at 393 m were much less visible. The older distant hillside looked fuller at 175 and 315–350 m. Some outlines remain, branch clusters repeat, and the forest floor still looks sparse against Yosemite at 186 s.

| Brightness changes per 1,000 pixels | Round 7 | First combined pass | Round 8 |
|---|---:|---:|---:|
| Upper 38%, 17 frozen views | 5.141 | 3.825 | 3.401 |
| Lower 54%, 22 frozen views | 2.092 | 1.482 | 1.449 |
| Upper 38%, one-frame peaks in the full clips | 17.679 | 18.746 | 17.482 |
| Lower 54%, one-frame peaks in the full clips | 12.751 | 12.877 | 12.830 |

The one-pixel sweep in eighth-pixel steps showed **34% fewer large reversals above and 31% fewer below**. Mean edge differences held at 3.86 above and went from 2.95 to 3.00 below. The video count includes moving detail and compression. It fell 1.1% above and rose 0.6% below. These are separate measures. Neither rules out intermittent flicker.

### Frame pacing and ride checks

Chrome 159 on the M5 Pro, 1440 × 900 viewport. First pass, reverse order, direct pair with round 7, then two high-density rechecks with round 7 between them. All checks ran one at a time. Every timed full ride finished in 30.47 s without a recovery. All 11 separate pop checks cleared the deck.

| Drawing buffer | Round 8 FPS | p95 (ms) | p99 (ms) | Frames over 25 ms |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.01 | 17.5 / 17.6 / 17.5 | 18.0 / 18.0 / 18.1 | 0 / 0 / 0 |
| 2160 × 1350 | 60.01 / 59.91 / 59.88 / 60.01 / 60.01 | 17.5 / 17.6 / 17.6 / 17.4 / 17.6 | 18.0 / 18.2 / 18.3 / 17.9 / 18.0 | 0 / 3 / 1 / 0 / 0 |

Two high-density rides had 1,891 and 1,890 frames. The other six new rides had 1,894. The direct high-density pair had identical p95 and p99 times of 17.6 and 18.3 ms, but only round 8 had a hitch. Logging the location of long frames on the last three checks found none during any full ride. Round 7 had one 39.4 ms frame at 6 m during its separate pop check. Both final round 8 runs held 60 FPS with p95 and p99 within 0.1 ms of the intervening round 7 ride. The stalls remain unexplained.

Type checking, 139 tests, production build, context restoration, single-sample mode, map fallbacks, desktop controls, the two comparison players and the close viewer passed. The fixed center, high and low ride reports matched round 1 byte for byte. The bundle size warning remains. No new external assets. Only this Mac and browser were timed.

### Next check

Return to the rider and bike. Inspect boot contact with the pedals, shoulder folds and helmet edges through the 317 m landing. Check whether the changes read in the normal chase view.

## Round 9 · Rider and equipment

Kept the revised rider and bike. Compare [42 close pairs and the high-line landing at 2.83 s](http://127.0.0.1:5173/test-results/gauntlet/rig.html) and [17 normal chase views and both 32 s rides](http://127.0.0.1:5173/test-results/gauntlet/round-9.html). The extra six angles use a diagnostic lens. Only the normal chase shows the difference at playing size.

### What changed

- The new platforms have cutouts, beveled edges and 14 traction pins each. Only six pin centers touched each boot in the first pass. Widening the outer tread blocks seated all 14. A regression test checks that the tips bite less than 2 mm into the rubber on both feet at three heel angles.
- The first shoulder caps looked detached to both independent reviewers. Kept the old silhouette with softer seams, fabric folds and uneven wear. Rejected a spotted goggle reflection. The revised map picks up warm dirt, trees and granite. The helmet has rounded strap adjusters and clearer vents.
- Bright chain links drew attention from behind. Darker plates, rollers, guard ridges, pivot hardware, saddle rails and a derailleur cage made the bike more convincing in motion. The old chain and platform were easier to see against dark ground around 2.8 s in the side view.

The clothing and bike specialists reviewed each other's first pass. Across 26 randomized still comparisons, the early combined version improved close views but tied twice in the chase. After revising the jersey shading, dust, tire wear and rim highlights, the final version won three comparisons including the 141 and 393 m views. A fresh blind motion judge narrowly preferred round 9. At 11.8, 22.8 and 26.9 s, the change was mostly visible on the rider's back. The number and trail cues stayed clear. Dust is already on the kit at the start. Both versions still lack the irregular patches of sunlight in the Yosemite reference at 186 s.

The upper frame recorded 17.482 → 17.464 single-frame brightness peaks per 1,000 pixels. The lower frame rose 0.3% from 12.830 to 12.866. The upper sweep of 17 stationary views changed from 3.4014 to 3.4007 large reversals per 1,000 pixels. No obvious new shimmer appeared in the sampled sequences. Motion and compression also affect the video count.

### Frame pacing and ride checks

Chrome 159, M5 Pro, 1440 × 900 viewport. Ran both drawing buffers in order, then in reverse, then paired round 8 and round 9 directly at each size. All eight full rides finished in 30.47 s with 1,894 frames, no recoveries and no intervals over 25 ms.

| Drawing buffer | Round 9 FPS | p95 (ms) | p99 (ms) | Paired round 8 FPS / p95 / p99 |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.00 / 60.01 | 17.9 / 18.1 / 18.0 | 18.3 / 18.6 / 18.3 | 60.01 / 18.3 / 19.1 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 18.1 / 17.9 / 17.8 | 18.9 / 18.4 / 18.1 | 60.01 / 17.8 / 18.4 |

All eight separate jump checks cleared the deck. One interval exceeded 25 ms in the first high-density jump check. It did not recur. The fixed center, high and low reports matched round 1 byte for byte at 30.473, 30.108 and 31.232 s. Joint reports matched round 8 exactly. The minimum fork overlap was 31.25 mm.

Type checking, 140 tests, production build, context restoration, missing map and single-sample fallbacks, desktop controls and the comparison players passed. The bundle size warning remains. Only this Mac and browser were timed. No new external assets. Local keys, captures and timings are in `test-results/gauntlet/r09/`.

### Next check

Watch the right bank at 393 m. Can the grass and small rocks look embedded in the dirt while keeping the line into the turn clear?

## Round 10 · Trail wear and shoulders

Keep the revised terrain. Watch the [linked turns at 5.5 s and the lower bank at 27 s](http://127.0.0.1:5173/test-results/gauntlet/round-10.html). In the [42 close comparisons](http://127.0.0.1:5173/test-results/gauntlet/shoulder.html), start on the right at 393 m and look between the branch and the trunk. The close lens is diagnostic. Both 32 s movies and the 17 matched chase views use Chase 01.

### What changed

- Smaller stones now collect around partly buried slabs, with gaps on steep cuts. A startup probe finds the triangle under each stone and orients the base. The first pass shrank too many rocks into slivers. Restoring mass on gentler shelves kept the scale of the bank visible. Some stones still seem deliberately placed.
- Grass spreads into small patches beside stones and mature plants. Dry needles cross the moss. The first version looked too red and green, so the second widened the clumps and let more dirt show through. Yosemite at 186 s still shows more continuous understory and richer patches of sun.
- The riding surface shows partial tread impressions in softer dirt, overlapping scuffs and displaced grit. These marks are fixed in the material. Dark clods looked like stains. Smoothing the boundary further cost the high line some definition. Kept the more distinct edge. It can look scalloped around 27.4–27.7 s.

Two specialists checked each other's first pass. Across 31 blind still comparisons the closer views favored the revised detail more consistently than the normal chase. One reviewer preferred the old rocks at 53 and 393 m for their weight. A separate motion judge narrowly favored round 10. The broken stone rows and tire scuffs made the turns clearer. The tabletop markings at 16 s and routes between the slabs at 22.8 s stayed legible. The old dirt looked quieter. Parallel grooves can look mechanical in the straight sections.

### Shimmer and contact checks

The first denser grass increased large brightness reversals in the lower frame from 1.471 to 2.070 per 1,000 pixels. Isolating the material, stones and grass and marking flashes in red at the tabletop traced most of the increase to the new tufts. Extra solid blades were worse. In the final pass, grass blades fade before the wider sprays, according to their height and distance. Correcting texture color before the fade keeps the tips from brightening as they disappear.

| Brightness changes per 1,000 pixels | Round 9 | Round 10 |
|---|---:|---:|
| Upper 38%, 17 frozen views | 3.401 | 3.389 |
| Lower 54%, 22 frozen views | 1.471 | 1.235 |
| Upper 38%, single-frame peaks in the full rides | 17.464 | 17.175 |
| Lower 54%, single-frame peaks in the full rides | 12.866 | 13.591 |

The lower one-pixel sweep in eighth-pixel steps had **16% fewer large reversals** with mean edge differences up from 2.99 to 3.12. In the videos the upper peak count fell 1.7% and the lower rose 5.6%. The video includes moving texture and compression. The motion judge saw no clear difference in grass flicker in the sampled bursts.

Rays in both directions along the ground normal intersected the stone shell at all 6,643 anchors, up from 2,636 of 2,698 before. The earlier misses were buried centers. The extra fragments stayed outside the riding width. Counting buried vertices, 68 larger stones still cross the outer trail margin by up to 22 cm, down from 93 by up to 23 cm. All are decorative. A new test checks placement against the drawn triangles and rejects samples on the line or beyond the ends.

### Frame pacing and ride checks

Chrome 159, M5 Pro, 1440 × 900 viewport. First pass, a direct pair against round 9 at each size, then the reverse display order. All ran sequentially. All six new full rides finished in 30.47 s with 1,894 frames, no recoveries and no intervals over 25 ms. All eight jump checks cleared the deck.

| Drawing buffer | Round 10 FPS | p95 (ms) | p99 (ms) | Paired round 9 FPS / p95 / p99 |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.01 | 18.0 / 18.1 / 18.0 | 18.4 / 18.7 / 18.5 | 60.00 / 17.8 / 18.3 |
| 2160 × 1350 | 60.01 / 60.01 / 60.00 | 18.0 / 17.8 / 17.9 | 18.6 / 18.6 / 18.3 | 59.88 / 18.0 / 18.7 |

The standard-size pair cost 0.3 ms at p95 and 0.4 ms at p99. At high density the new ride was within 0.2 ms at both percentiles. The older build had one high-density hitch and 1,890 frames. Its other ride had 1,894. No recoveries on either.

Type checking, 141 tests, production build, context restoration, single-sample mode, map fallbacks, desktop controls and the three comparison pages passed. The fixed center, high and low reports matched round 1 byte for byte at 30.473, 30.108 and 31.232 s. The bundle size warning remains. Only this Mac and browser were timed. No new external assets. Local trials, keys, contact checks and timing logs are in `test-results/gauntlet/r10/`.

### Next check

Return to the forest. Can patches of sunlight break through the crowns and catch bark and brush at 22, 141 and 393 m without bringing back flicker or obscuring the high line?

## Round 11 · Sierra pines

Kept the new trees. Watch the right-hand trunks at 6.3–6.7 s in the [matched chase rides](http://127.0.0.1:5173/test-results/gauntlet/round-11.html). The [43 close comparisons](http://127.0.0.1:5173/test-results/gauntlet/sunlight.html) show bark at 70 and 141 m and the pine tips at 209 m without the wide lens or blur. The game still uses Chase 01.

### What survived review

- Trunks vary in color, grain length and twist. Long furrows divide into scales and patches of pale lichen. The first version stretched the grain on the nearest red trunk. Shorter, broken plates helped. Deepening every groove made the wood look less weathered.
- Mature branches bend sideways, with hanging shoots beneath the oldest limbs. The upper shoots stay visible farther down the hill. Warm sunlight catches the bark and the outer needles, and the trunks and crowns soften together with distance. The ground, sun position, exposure and shadow map stay unchanged.
- The two specialists reviewed each other's work. Across 26 randomized still comparisons, the first crown revision split opinion and increased upper flashes by 5.8%. A second looked better close up but raised the count by 8.7% before filtering. Opening up the shadow mask left noisy specks across the berm. Increasing shadow softness alone tied twice. Moving the smaller forks out along the branches made some tips look detached. Discarded those trials.

The final stills won on shaded bark and the linked turns but lost one vote for contrast at the launch and tabletop. A separate blind motion judge narrowly preferred round 11. Trees receded more naturally at 1.2–3.2 and 15.3–16.5 s. The sunlight along one side of the trunks near 6.5 s came closer to the Yosemite reference at 186 s. The old tips and trunks stood out more. The trail, signs and high line stayed clear, including 26.9–27.6 s. Some close sprays still look flat and the real forest has richer, less regular light.

### Motion and clearance

The shader now filters fine sprays more as their projected width shrinks. The **upper sweep showed 15.4% fewer large brightness reversals**, with improvement at all 17 stations. Mean horizontal detail fell 2.7%, from 3.87 to 3.76. The lower sweep improved 2.4% overall, though the 232 m crossing got worse.

| Brightness changes per 1,000 pixels | Round 10 | Round 11 |
|---|---:|---:|
| Upper 38%, 17 frozen views | 3.389 | 2.868 |
| Lower 54%, 22 frozen views | 1.235 | 1.205 |
| Upper 38%, single-frame peaks in the full rides | 17.175 | 16.302 |
| Lower 54%, single-frame peaks in the full rides | 13.591 | 13.856 |

The clips showed 5.1% fewer upper peaks and 1.9% more lower peaks. Motion and video compression affect both. The judge saw no clear difference in flicker in the sampled bursts, including two at 20 fps.

Both versions had 1,369 trees in 35 batches and identical trunk and root vertex positions. Branch triangles increased from 463,160 to 466,350 across the whole course. At nine points across the riding width every half meter, the nearest overhead branch triangle was 6.08 m above the ground, previously 6.04 m. These 8,649 vertical samples include transparent portions of the branches. They do not test every airborne pose.

### Frame pacing and ride checks

Chrome 159, Apple M5 Pro, 1440 × 900 viewport. Each column lists the first run, a direct comparison against round 10, then a repeat in reverse display order. All ran sequentially. Each full ride finished at 30.47 s with 1,894 frames, zero recoveries and no intervals over 25 ms. All eight separate jump checks cleared the deck.

| Drawing buffer | Round 11 FPS | p95 (ms) | p99 (ms) | Paired round 10 FPS / p95 / p99 |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.01 | 18.1 / 18.1 / 18.0 | 18.8 / 18.6 / 18.8 | 60.01 / 18.3 / 18.8 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 18.2 / 18.0 / 18.0 | 18.7 / 18.5 / 18.8 | 60.01 / 18.2 / 19.0 |

Type checking, 141 tests, the production build, restored WebGL context, single-sample rendering, missing and corrupt map fallbacks, desktop controls and all three comparison pages passed. The complete fixed center, high and low reports matched round 1 byte for byte at 30.473, 30.108 and 31.232 s. The bundle size warning remains. Timings cover this Mac and browser only. No new assets. Local overlays, keys, clearance checks, captures and timings are in `test-results/gauntlet/r11/`.

### Next check

Does the rider move through the same light as the bike and terrain, especially across the jersey, gloves and wheels at 2–3 and 6–7 s?

## Round 12 · Hands, tires and trail dust

Compare [the 46 matched close views and high-line clips](http://127.0.0.1:5173/test-results/gauntlet/contact.html) and [the normal chase](http://127.0.0.1:5173/test-results/gauntlet/round-12.html). The equipment changes are most visible up close. The regular chase, camera roll, blur, route, suspension and controls stayed fixed.

The rider and bike specialists reviewed each other's work. Randomized still comparisons against round 11 and the Yosemite reference favored the shaped levers, grip hardware and articulated gloves. The first cassette flashed brightly and a diagonal seam stretched the frame lettering. The revised version dulled the teeth and split the graphic at the change in reading direction. Darkening the entire rider lost detail in shade. Warming the undersides of the fabric worked better. The stitching, folds and glove pads follow the shapes of the clothing.

Replacing the old stains with fresh dust made the kit look too clean at the start. A heavier version obscured the waistband. The next version kept the old wear but left bright colored specks on close inspection. Repeatedly erasing alpha had amplified rounding errors in the cloth colors. A single mask application fixed those specks. The final jersey won the close comparison against round 11. One reviewer liked the heavier discarded spray. The experimental amount of new dust grows with distance on the ground and rises faster during skids.

A fresh judge chose A (round 12) over B (round 11) by a small margin. The darker drivetrain and recessed bar ends were easier to believe at 0.35–0.60 and 1.50–1.70 s in the side view. The normal chase tied on realism, route visibility and shimmer. The judge flagged an apparently floating front wheel near 1.6 s in both side clips. The high-line replay shows both wheels airborne on ticks 839–844 near 180 m. This brief lift belongs to the ride. The daylight still has less variation than Yosemite at 186 s.

### Contact checks

The first glove fit left up to 2.62 mm of daylight or 5.45 mm of overlap as the frame pitched. Both gloves now follow the actual bar rotation. Opposing rays through the drawn brake blade and finger pad measured 0.209–0.214 mm of engagement across 24 combinations of hand, steering and travel. A second regression test covers dust, skids, airtime, pause and reset. The summaries of head and hip motion, rider angles and limb extension matched round 11. Minimum fork overlap was 31.2 mm across 22,820 samples.

The tread spreads near the supporting plane and contact shadows respond to stroke. Tire comparisons on dirt favored the early deformation, while granite and the final close comparison tied. The wheel's cast shadow still uses the rigid silhouette. The rendered rubber never moves a physical contact or the hub.

Large brightness reversals per thousand pixels in the controlled upper sweep were 2.8681 and 2.8686. The lower sweep went from 1.2048 to 1.1926. Single-frame peaks in the full clips rose from 16.3023 to 16.3028 above and 13.8560 to 13.8787 below. These small differences include motion and encoding.

### Timing

Chrome 159 on Apple M5 Pro at a 1440 × 900 viewport. Each row gives the first run, the matched comparison and a reverse-order repeat. Timing ran separately from image capture. Every full run rendered 1,894 frames and finished at 30.47 s with zero recoveries. All eight separate jump checks cleared the deck.

| Drawing buffer | Round 12 FPS | p95 (ms) | p99 (ms) | Paired round 11 FPS / p95 / p99 |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.01 | 18.1 / 18.2 / 18.1 | 18.6 / 18.9 / 18.6 | 60.01 / 18.1 / 18.5 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 18.0 / 18.5 / 18.0 | 18.5 / 19.4 / 18.4 | 60.01 / 17.9 / 18.4 |

At high density the paired p99 increased by 1.0 ms. The repeat returned to 18.4 ms. One frame exceeded 25 ms on the first high-density run and one did so on the older build. Neither repeat had a long frame. These results apply to this Mac and browser.

Type checking, 143 tests, production build, desktop controls, WebGL restore, single-sample and map fallbacks passed. The build still warns about bundle size. The complete center, high and low reports matched round 1 byte for byte at 30.473, 30.108 and 31.232 s. Both comparison pages and the original Sierra comparison passed synchronized playback and stepping checks. No new assets. Local evidence and trial notes are in `test-results/gauntlet/r12/`.

### Next check

At 27.4–27.7 s, do the light and dark patches on the steep berm look like dirt in tree shade, and can you still pick out the fastest high line?

## Round 13 · Dirt and shade

Watch [the matched rides](http://127.0.0.1:5173/test-results/gauntlet/round-13.html) from 26.9 to 27.9 s and step through [the berm and shoulder views](http://127.0.0.1:5173/test-results/gauntlet/berm.html) at 393, 401 and 405 m. The lower berm had two competing patterns. A neutral gray render showed that pines cast the dark shapes across the trail. With shadow reception off, the same scalloped pale edge remained in the material.

The first dirt experiment smoothed the edge too much. The first shadow experiment lost individual branch tips. Both specialists preferred the other's change, while independent still reviewers favored the originals in all four first comparisons. Revisions kept gravel in irregular fans between scuffed arcs and narrowed the shadow filter. The ground now distinguishes the wider shadows of high branches from the sharper shadows of nearby objects. A uniform tent filter improved a close view but tied from the chase.

The first loose chips had broad dark rims. Later experiments tightened the contact marks and reduced coverage in pine litter. A cooler band of crushed stone looked less chalky but made the high line harder to see in shade. The accepted version kept some of its color variation and brought back light on shaded hardpack. It uses one original procedural texture generated at startup. No third-party assets changed.

### Comparison

A fresh blind judge chose A (round 13) for the first turns at 5.5–6.7 s and the lower berm at 26.9–27.9 s. The tread stays readable where the packed dirt meets loose gravel. Both recordings looked stable. The root crossing and granite approach tied. Round 12's brighter high line stood out earlier. Its deeper forest-floor shade at 238 m came closer to Yosemite at 186 s. That footage provides a lighting reference and lacks a comparable bike trail. Two final close comparisons also favored the older version for mineral flakes at 405 m and litter near the roots. The chase comparisons favored round 13.

| Measure | Round 12 | Round 13 |
|---|---:|---:|
| Upper sweep, large reversals per 1,000 pixels across 17 stations | 2.8686 | 2.8578 |
| Lower sweep, large reversals per 1,000 pixels across 22 stations | 1.1926 | 1.1911 |
| Full ride, upper one-frame peaks per 1,000 pixels | 16.3028 | 16.0738 |
| Full ride, lower one-frame peaks per 1,000 pixels | 13.8787 | 13.2794 |
| Lower frame, 26–28 s | 10.8760 | 9.6367 |

The full recordings had 4.3% fewer brief peaks below and 1.4% fewer above. The lower frame showed 11.4% fewer around the berm. These counts include actual movement and video compression. The controlled sweeps changed very little.

Across the upper half of the uphill lane on steep turns, the 95th percentile ratio of longest to shortest texture stretch fell from 1.277 to 1.178. This measures the underlying coordinates before the shader adds grain or perspective. The texture covers slightly more physical area on the outside. Blending back to the old spacing near the shoulder raised that ratio to 1.342 and lost the close comparison. A new test checks transverse ordering on every triangle and the direction of the adjustment at 440 locations. The physical track and rendered vertices stayed fixed.

### Verification

Chrome 159 on Apple M5 Pro, 1440 × 900 viewport. Each row shows the initial run, the direct comparison and a repeat with the display order reversed. Each full ride finished at 30.47 s in 1,894 frames without recovery. All separate jump runs cleared the deck.

| Drawing buffer | Round 13 FPS | p95 (ms) | p99 (ms) | Paired round 12 FPS / p95 / p99 |
|---|---|---|---|---|
| 1440 × 900 | 60.01 / 60.01 / 60.01 | 17.8 / 17.7 / 18.0 | 18.4 / 18.1 / 18.7 | 60.01 / 17.6 / 18.2 |
| 2160 × 1350 | 60.01 / 60.01 / 60.01 | 17.9 / 17.5 / 17.6 | 18.6 / 18.1 / 18.0 | 60.01 / 17.8 / 18.3 |

The first and repeat standard-resolution rides each had one interval above 25 ms. An extra pair reversing build order at that resolution held 60.01 FPS. Round 13 measured 17.2 ms p95, 17.6 ms p99 and one 27.8 ms interval. Round 12 measured 17.4, 17.9 and a maximum of 20.6 ms. No full high-density run had a long frame. Two separate jump checks on round 12 each had one long frame. The similar percentiles and identical frame counts leave occasional hitches worth watching.

Type checking, 144 tests, the production build, restored context, single-sample mode, missing and corrupt maps, controls, both 17-view movie comparisons and 67 extra pairs passed. The existing bundle size warning remains. Center, high and low reports matched round 1 byte for byte at 30.473, 30.108 and 31.232 s. The inputs, physics, lens and resolution stayed fixed. Local evidence is in `test-results/gauntlet/r13/`.

### Next ride

Can you pick out the fast high line before entering the shaded first turn without losing sight of the next exit?

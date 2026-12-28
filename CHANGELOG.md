# Flow/Grit change history

## 2026-12-28 · Xbox-style controller · Flow trail 10 · Carve 11 · Chase 01

- Press A to start and Y to return to the top. Steer and shift weight with the left stick, hold its click to compress and push the right stick forward to pedal or sprint.
- Use LT for the front brake and RT for the rear. The on-screen hints show both pressures. Find the bindings under **Tuning → Controls → Xbox controller**.
- A [simulated controller ride](docs/PLAYTEST_25.md) finished in 30.47 seconds in Chrome. The existing keyboard replays matched the previous build. Hardware feel and controller detection on other browsers still need a rider check.

## 2026-12-28 · Full branches · Flow trail 10 · Carve 11 · Chase 01

- Keep the entire branch mesh, folded needle clusters and individual shoots through each tree's visible range. Skip shoots hidden behind solid trunks and avoid submitting the same cells to both halves of the lens when only one can see them.
- Stop redrawing a stationary, unfocused preview after a second. Keep resolution, controls, trail geometry, ground cover and riding behavior unchanged.
- Chrome averaged 60.01 FPS at 1440 × 900 and 59.44 FPS at 2160 × 1350. The slowest rolling second held 54 frames. Some high-resolution frames exceeded 22.2 ms and fine needles can shimmer near the gap and runout. See [Playtest 24](docs/PLAYTEST_24.md).
- Added a local [32-second evolution film](docs/PLAYTEST_24.md#film) with five visual stages, cinematic camera moves and an original soundtrack.

## 2026-12-27 · Forest detail trial · Flow trail 10 · Carve 11 · Chase 01

- Extend branches and needle clusters up the trail. Replace the crossed hillside trees with tapered trunks and layered crowns. Keep the riding surface, controls, handling and camera fixed.
- Extend ground cover from 48 m to 68 m. Add three fern forms, folded leaflets, denser grass, woody shrubs and low patches of sorrel.
- Both live rides averaged 60.01 FPS in Chrome on the M5 Pro. The slowest second held 59 frames. Fine foliage still has a greater risk of shimmer in the static test, especially at 53 m. The synchronized rides showed slightly fewer brightness peaks. See [Playtest 23](docs/PLAYTEST_23.md).

## 2026-12-27 · Branch detail trial · Flow trail 10 · Carve 11 · Chase 01

- Add curved wooden forks and shoots with individually folded needles to the trees closest to the rider. Fir needles spiral around the twig and redwood needles grow in two staggered rows. Keep the existing trunk layout, course, bike and camera.
- Fade the smallest shoots first as they recede. A fine edge test still shows more shimmer risk around the jumps, while brief brightness peaks decreased slightly in the matched recordings. Some background sprays look flat in close-ups. See [Playtest 22](docs/PLAYTEST_22.md).
- Live rides held the 45 FPS rolling target in Chrome on the M5 Pro. Individual frames reached 40.4 ms during the standard-resolution checks.

## 2026-12-27 · Deep grove trial · Flow trail 10 · Carve 11 · Chase 01

- Bring mature redwoods closer to the packed edges. Leave extra room for warning signs and fit exposed roots to the bank. The trail geometry, handling and chase settings stay fixed.
- Lower and widen crowns, add tapered limbs and curve the needle clusters over a central ridge. Light streams through gaps in the overlapping crowns and across the berms.
- More cover hides parts of the valley. A few bright sprays still look flat from the side. See the [matched views and frame times](docs/PLAYTEST_21.md).

## 2026-12-27 · Redwood grove trial · Flow trail 10 · Carve 11 · Chase 01

- Ride through groves of tall redwoods with flared roots, moss, broken limbs and layered foliage. Ferns and grasses spread onto the shoulders. The track, bike, controls and chase settings stay the same.
- Add shafts of sunlight through the trees and soften the passing branch silhouettes. Large flashes fell in the [matched views](docs/PLAYTEST_20.md). Smaller brightness changes increased. Fern shapes still repeat beside the drop at 141 m.
- Report the slowest rolling second and longest frame in the browser ride. Full rides held 59 frames or better in each measured second. One high-density jump test hit a 76 ms hitch that did not recur on repeat. Test missing bark alongside the terrain and skyline fallbacks.

## 2026-12-27 · Sierra detail · Flow trail 10 · Carve 11 · Chase 01

- Vary pine and fir silhouettes, preserve fine needle coverage and continue the forest down the cut banks. Bright sky can still show flicker through thin branches.
- Reduce flicker on fine foliage with four coverage samples where supported. Some branch detail softens and high-density frame times rise slightly. Retain two-sample and single-sample fallbacks.
- Fit branching roots to the slope, refine bark and soften the dark forest band below the trail. Filtering distant ridges and smoothing motion at branch edges reduced shimmer with a small loss of peripheral sharpness. Fixed stale WebGL handles on resize after context restoration. [Forest comparisons](docs/PLAYTEST_19.md#round-5--moving-branches-and-tree-roots)
- Distinguish granite faces from worn dirt with weathered joints, grit and shallow deposits. Place decorative fragments on the refined triangle under each one. The riding surface and tire forces remain unchanged.
- Break up tire wear with loose gravel, keep the packed high line visible and blend pine litter into the shoulders. Sharpen contact under small stones and restore the shaded ledges. Moving gravel produces more brief brightness changes in the recorded ride. The [round 4 checks](docs/PLAYTEST_19.md#round-4--dirt-gravel-and-stone) cover the tradeoff.
- Added trail dust on the rider and frame and corrected boot texture seams. [Matched captures and frame pacing](docs/PLAYTEST_19.md)
- Let the drawn wheels follow granite through the available suspension travel and pivot the pedals with the boots. Refined the tread, brake discs, chain, linkage and riding clothes. The first timed pass had a hitch at each resolution. Both repeats held 60 FPS.
- Smoothed the rider's response to rocks and quick reversals, fitted a vented helmet and closed a gap in the extended fork. Spokes and lettering soften with wheel rotation. The previous lean was visible slightly sooner. One timed ride had a hitch and both final pairs held 60 FPS. [Rider and bike checks](docs/PLAYTEST_19.md#round-6--rider-movement-and-wheel-detail)
- Added worn wood on raised roots, fallen branches beside the riding line and weathered granite at the gap. The paired rides held 60 FPS at both resolutions. Brief brightness peaks increased in the lower frame. Some branch tips still look detached. [Roots and terrain checks](docs/PLAYTEST_19.md#round-7--roots-forest-floor-and-cut-granite)
- Curved the pine branches, varied the brush and softened the bright outlines that flashed past the edges of the screen. The older distant forest looked fuller in places. Two high-density rides had hitches. Both final repeats held 60 FPS. [Canopy and motion checks](docs/PLAYTEST_19.md#round-8--canopy-and-brush)
- Fitted treaded shoes to pinned pedals and refined the jersey, helmet, drivetrain and suspension hardware. The chain is harder to see in shade. Six full rides held 60 FPS. One separate jump check had a long frame. [Rider and equipment checks](docs/PLAYTEST_19.md#round-9--rider-and-equipment)
- Added broken tread marks, partly buried shoulder stones, low grass and pine litter. The lower frame showed fewer flashes in controlled tests and more brief changes in the recorded ride. Six full rides held 60 FPS. [Trail and shoulder checks](docs/PLAYTEST_19.md#round-10--trail-wear-and-shoulders)
- Added weathered bark, patches of lichen and curved, drooping pine branches. Distant needles shimmer less in the controlled sweep, with some loss of sharpness. All six full rides held 60 FPS. [Forest checks](docs/PLAYTEST_19.md#round-11--sierra-pines)
- Fitted the rider's fingers to the brake levers, refined the drivetrain and let the tread compress under load. Dust builds on the kit as you ride and skid. All six runs held 60 FPS. One high-density run had a long frame. [Rider and bike checks](docs/PLAYTEST_19.md#round-12--hands-tires-and-trail-dust)
- Blended patches of worn dirt into broken gravel on the berms, reduced texture stretching and softened shadows from high branches. The high line is a little less bright. Seven runs held 60 FPS, with three isolated long frames at standard resolution. [Terrain checks](docs/PLAYTEST_19.md#round-13--dirt-and-shade)

## 2026-12-26 · Sierra visual trial · Flow trail 10 · Carve 11 · Chase 01

- Ride through a Sierra pine forest with four layers of granite ridges, sunlit clearings and a forested valley beyond the shoulders. Local CC0 maps add grain to packed dirt, forest litter and rock. [Texture credits](src/view/soil/CREDITS.md)
- Follow weathered boards, painted timber stakes and worn lime jump cues. The braced gap wall follows the original lip and landing profiles.
- Added textured race clothing, a vented helmet, dusty tread, worn frame paint, metal reflections and separate fine dust and flying grit. Tire shadows and spray follow the drawn wheel positions. The camera retains the same path, field of view and blur controls.
- Corrected a split opening frame on the wide lens, contact shading bands on steep turns and a false dirt strip beyond the left shoulder. Missing texture files now degrade individually.
- The course dimensions, handling, timing, controls and jump mechanics are unchanged. The eleven new local WebP files add about 6.1 MB. Distant trees can still look flat, and tiny foliage can shimmer at the edges of the frame. [Comparison and checks](docs/PLAYTEST_18.md)

## 2026-12-26 · Milestone 0.5 desktop trials · Flow trail 10 · Carve 11 · Chase 01

- Choose Position, Gesture, Hybrid or Keys under **Tuning → Controls**. Preview steering, pedal, brakes and compression on the live handlebars. The existing keyboard controls work across all modes.
- On a Mac, click the trail, push one finger up to pedal and steer sideways. Hold the click to pump. Swipe sideways with two fingers for a rear-brake turn. Esc releases control.
- Added separate trackpad and mouse profiles and fractional steering to local ride diagnostics. The bike, terrain and camera presets are unchanged.
- The browser reports motion and scrolling. A physical trackpad's top edge and finger lift are unavailable. Scroll inertia can extend a rear-brake input. Physical Mac gesture feel remains to be tested.

## 2026-12-26 · v0.3.0 · Flow trail 10 · Carve 11 · Chase 01

- A lime stripe and paired chevrons mark the last 5 m before the tabletop and gap lips. The takeoffs, landing surfaces and white landing marks are unchanged.
- Hold Space on the tabletop or gap approach. Release in the final 5 m while the bar is green for a bunny hop. Hold through takeoff to scrub. Roller pumping is unchanged.
- Added **Lip pop · m/s** and **Load Carve 10**. At high speeds a pop trades some forward speed for height. Increasing lift can carry the bike beyond the landing. See [jump checks](docs/PLAYTEST_17.md).

## 2026-12-26 · v0.3.0 · Flow trail 10 · Carve 10 · Chase 01

- Fixed false takeoffs when the rear slides across a steep bank. Active springs now follow small dips over granite, keeping steering and rear braking available more often.
- Kept the loose rear, Shift brake, camera and trail unchanged. Compare with **Tuning → Suspension → Stable contact** off or **Load Carve 09**.
- Sustained corrections can now turn the bike too far. A short reversal on granite can still take time to change heading. Retimed the three automated rides and kept the Carve 09 scripts and finish times as regression checks. See the [contact comparison](docs/PLAYTEST_16.md).

## 2026-12-26 · v0.3.0 · Flow trail 10 · Carve 09 · Chase 01

- Added [local steering diagnostics](README.md#debug-steering-on-a-test-ride). `npm run inputs` shows individual presses and releases, including taps between physics ticks, alongside the applied controls and bike response. Earlier runs have summaries only.
- Fixed the local preview serving private playtest files. The server now blocks browser reads of both logs.
- Added an optional rear brake on either Shift key. S still brakes both wheels. Braking suspends pedaling until release.
- Made grip respond to wheel load, dirt firmness and skid. The rear swings farther and regains grip progressively. The wheel spins independently and throws dirt during a skid.
- Added **Rear drift ×**, a live **Slide** angle and **Load Carve 08**. The camera, course and base grip settings are unchanged.
- The old center and low steering sequences now run off course near the tabletop. Retimed the three test rides and preserved the original replays with Carve 08. All three new rides finished in Chrome without resets. See the [drift checks](docs/PLAYTEST_15.md).

## 2026-12-26 · v0.3.0 · Flow trail 10 · Carve 08 · Chase 01

- Made the marked favorite the default bike and camera setup. **Load Chase 01** recalls the previous settings. Kept the same course, physics model and controls.
- Added **Flat delay** at 0.40 s and limited flat turns to 10° of camera roll. Berms respond faster and can use the full **Bank cap**, initially 25°.
- Strengthened motion blur, raised its slider to 2 and added **Blur area** from 0 to 100%. The selected setup uses 1.5 strength and 61% coverage. At high coverage the rear wheel and signs can blur. See the [camera and ride checks](docs/PLAYTEST_14.md).

## 2026-12-26 · v0.3.0 · Flow trail 10 · Carve 07 · Chase 01

- Moved camera refinement to Milestone 0.3. Kept bike handling, terrain and all three fixed ride times unchanged.
- Added a turn lead, a terrain-aware camera lift, near-plane clearance and gate banners that fade after crossing. Moved **Camera** to the top of Tuning with a camera-only reset.
- Extended horizontal FOV to 180°. Try the experimental 136° view with peripheral motion blur at 0.55. Higher settings curve the edges. **Load Carve 07** restores the original 120° view.
- Raised the **Bank cap** slider maximum from 12° to 30°. The default remains 0°.
- Typecheck, 62 tests, production build and three Chrome rides passed. Vite retains the bundle warning. The rider can still overlap the landing stripe in flight. See the [camera checks](docs/PLAYTEST_13.md).

## 2026-12-24 · v0.2.0 · Flow trail 10 · Carve 07

- Sculpted troughs between the berms. Added a packed high groove, loose inner dirt, **Berm carry ×**, a 40–148 m split and **Load Carve 06**.
- Rebuilt both rock gardens with angular slabs, fractured edges, smaller stones and smoother alternate lines. Cutting straight through the lower garden can cause hard impacts.
- Type checking, 56 tests and the production build passed with the existing size warning. All three Chrome rides finished without resets. See the [wall-to-wall comparison](docs/PLAYTEST_12.md).

## 2026-12-24 · v0.2.0 · Flow trail 09 · Carve 06

- Extended the ride to 480 m and 88 m of descent. Raised the outside of the banked turns, opened views across the valley and added rock, root and granite sections with smoother lines around the obstacles.
- Replaced the repeated tables with one tabletop and one 6 m gap. Added marked edges, shaped landings and a longer restart on the gap approach. A very fast entry can overshoot the soft part of the tabletop landing.
- All three lines finished in Chrome without resets. Type checking, 51 tests and the build passed with the existing bundle warning. See the [trail playtest](docs/PLAYTEST_11.md).

## 2026-12-24 · v0.2.0 · Flow trail 08 · Carve 06

- Split **Handling lean** (55°) and **Visual lean** (35°) under **Tuning → Bike**. Compare the live **Lean** and **Frame** readings. **Load Carve 05** restores the previous handling preset.
- Preserved the old browser save and carried the previous 35° slider setting over to the visual control. Other tuning stays in place.
- Retimed steering for the stronger response. All three Chrome rides finished without resets. Type checking, 48 tests and the build passed with the existing Vite size warning. See the [lean comparison](docs/PLAYTEST_10.md).

## 2026-12-24 · v0.2.0 · Flow trail 08 · Carve 05

- Hold W to pedal and release to coast. S overrides power. The rider levels the pedals in deep turns, while pumping and in flight.
- Increased the 400 m descent from 48 to 64 m and moved the landing slopes on all four drops. Three scripted lines averaged 52.43 km/h, up 6.95 km/h. The finish shows average and finish speed.
- Reduced extreme visual roll and moved the rider's hips outward. Steering, grip, camera and preset values stay unchanged.
- Type checking, 47 tests, production build and all three Chrome rides passed. The lower turns need earlier inputs at speed. A different tire lag can send the same inputs onto the shoulder. Vite still warns about bundle size. See the [playtest](docs/PLAYTEST_09.md).

## 2026-12-24 · v0.2.0 · Flow trail 07 · Carve 05

- Started from the rider's preferred 0.81 front and 0.48 rear grip. Added adjustable countersteering and drift drag. Kept Carve 04 and its center replay.
- Added independent fork and rear travel, braking load transfer and tire contact over triangle seams. Tune spring rate and rebound in **Suspension** and read travel in millimetres.
- Rebuilt the bike, rider and dirt surface. The frame moves on the suspension, the rider follows the pedals and grips, and the rear tire kicks up dirt when sliding. Kept the six keys and course layout.
- Type checks, 43 automated tests, production build and three real-time Chrome rides passed. The rig approximates the linkage, and the wider forest remains stylized. Vite still warns about the bundle size. See the [playtest](docs/PLAYTEST_08.md).

## 2026-12-23 · v0.2.0 · Flow trail 07 · Carve 04

- Promoted the rider's selected settings. Added independent front and rear tire grip, both starting at 0.81. Existing single-grip overrides apply to both tires. Carve 03 stays available.
- Added speed-sensitive front wheel steering and animated the wheel, bars, fork and hands. Increased low-speed pedaling and added bank support above 41 km/h. The trail and six keys are unchanged.
- Type checking, 37 tests, the production build and three Chrome rides passed. The faster approach requires earlier steering and some lines can land hard at the last drop. The large bundle warning remains. See the [handling playtest](docs/PLAYTEST_07.md).

## 2026-12-23 · v0.2.0 · Flow trail 07 · Carve 03

- Increased the five main berms to 70–81° sweeps and roughly 48–50° outer walls. Tightened the lower turns. Moved the second drop's landing 0.25 m nearer.
- Changed how wheel contact turns the bike on a steep bank. The rider leans into that force while coasting. **Bank support** and **Load Carve 02** allow direct comparison. The live panel shows the bank contribution in g. Kept the steering response, pump and camera defaults.
- Type checking, 30 tests, production build and three Chrome lines passed. The [center ride](docs/PLAYTEST_06.md) took 1.13 s longer than on trail 06. The bundle size warning and occasional rear tire overlap with the controls remain.

## 2026-12-23 · v0.2.0 · Flow trail 06 · Carve 02

- Linked five berms with roughly 20 m between peaks. Kept steering, pumping and camera settings unchanged. The line reading moved to 131 m.
- Added **Pause** and **Resume** inside Tuning. Manual pause persists through tab switches. Resume clears held controls.
- Local development now saves slider overrides across reloads and logs settings, marked favorites and rides for review with `npm run feedback`. Earlier sessions had no log. A browser with storage disabled can still log to the running server.
- Type checking, 28 tests, production build and three Chrome lines passed. The Vite bundle warning and occasional rear wheel overlap with the key display remain. See the [playtest](docs/PLAYTEST_05.md).

## 2026-12-23 · v0.2.0 · Flow trail 05 · Carve 02

- Set direct reversals to 0.10 s and added adjustable center gain. The initial lean rate starts at 1.4× and fades to normal before half lean. Pumping stays unchanged. The camera starts at 2 m with 120° horizontal FOV. Load Carve 01 for the prior settings.
- Tightened the linked turns and lower bends, raised the outside berms and added sloping landings at four marked drops. The 400 m trail still descends 48 m.
- Type checking, 26 automated tests, production build and three Chrome lines passed. Vite still warns about bundle size. The key display can overlap the rear wheel at the closer distance. See the [playtest](docs/PLAYTEST_04.md) for the center gain comparison.

## 2026-12-23 · v0.2.0 · Flow trail 04 · Carve 01

- Replaced the open 11 m ribbon with a narrow dirt trail, a steep opening chute, eleven bends, wooded banks, shaped shoulders and turns linking the lower rollers, tabletops and drops. Straights are 3.4–3.8 m wide. The outside walls steepen through the turns.
- Transferring directly between A and D unloads the previous lean more quickly. Tire force builds gradually. Excessive lean and braking can push the bike wide before traction returns. Tuning shows grip, S speeds, line, bank exit and peak slip. Load Rhythm 02 to compare the earlier bike settings on the new trail.
- Kept the faster drag setting, wide camera and pump-only Space default. The original hop remains optional. Scenery has no separate collision response, and the closest view can crop the rear tire.
- Type checking, 23 automated tests, production build and Chrome high and low lines passed. One earlier prototype tab-switch run timed out while waiting for braking. Final runs passed native tab switching, braking and restart. Vite still reports a large bundle. See the [carving playtest](docs/PLAYTEST_03.md). Next rider check is line choice through the tighter S.

## 2026-12-23 · v0.1.0 · Ribbon 02 · Rhythm 02

- Moved the linked bends forward, tightened roller spacing to 13 m and fit nine rollers, two tabletops and two drops into 400 m. More frequent edge markers, lower drag, a 2.6 m camera and 110° horizontal field of view increase the sense of speed.
- Space pumps on the downslope. Optional hop on release and Baseline 01 settings remain available. The 1.5 m camera setting crops the rear wheel.
- Type checking, 15 tests, build and Chrome passed. The bundle size warning remains. See the [playtest](docs/PLAYTEST_02.md). Next focus is carving.

## 2026-12-23 · v0.1.0 · Ribbon 01 · Baseline 01

- Added a timed 400 m keyboard test track with 48 m descent, linked turns, a banked exit, three rollers, a tabletop, a drop, rough ground and runoff.
- Added a 60 Hz self-balancing bike, automatic drive, contact-based bank support, progressive lean, tuck, braking, preload and pop. Restart with R. Crossing the outer shoulder or turning around triggers simple recovery.
- Added the chase camera, live Tuning panel, contact visualization, timing and retry. Fixed lost ride keys after interacting with the tuning panel.
- Type checking, 13 automated tests, production build and Chrome smoke runs passed. See [the playtest sheet](docs/PLAYTEST_01.md) for timings, measured FPS and limitations.
- The build emits a size warning for the game bundle including embedded physics. Steep lips can hide the near landing. The recovery and contact model are experimental. No prior playable release exists for regression comparison.
- Next rider check is the A-to-D transition in the linked turns. Keep the six keys and change only lean rise for the comparison.

## 2026-12-23 · Design baseline 01

Captured the agreed demo scope, experimental inputs, proposed engineering approach and first playtest. No playable release yet.

For each build, record date, version or commit, track revision, preset, player-visible changes, checks run, known issues and the next decision.

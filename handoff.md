# Flow/Grit · Next coding session

**28 December 2026 · Full branches · Flow trail 10 · Carve 11 · Chase 01**

[Ride](http://127.0.0.1:5173/), [compare the branches in motion](http://127.0.0.1:5173/test-results/branches/compare.html) or [read the evolution film notes](docs/PLAYTEST_24.md#film). Keep all generated branch geometry through the visible range of each tree. The rider's floor is 45 FPS. See [Playtest 24](docs/PLAYTEST_24.md) for timings and the film workflow.

The tested view is in `test-results/branches/e`. Compare with `test-results/reach/e`. Check the gap at 350 m and the runout at 471 m for sparkling needles. Next experiment with filtering at those two locations while retaining the full geometry, resolution and lens settings. Watch for individual slow frames on the high-resolution ride.

**27 December 2026 · Forest detail trial · Flow trail 10 · Carve 11 · Chase 01**

[Ride](http://127.0.0.1:5173/), [compare trees](http://127.0.0.1:5173/test-results/reach/forest.html), [compare ground cover](http://127.0.0.1:5173/test-results/reach/forest.html#ground) or [watch both rides](http://127.0.0.1:5173/test-results/reach/compare.html). The rider wants detailed trees and ground cover farther up the trail with a 45 FPS minimum. See [Playtest 23](docs/PLAYTEST_23.md) for the distance limits, motion checks and live results.

The tested view is in `test-results/reach/e`. Compare with `test-results/sprigs/d`. Check the approach to the 141 m drop for visible changes in depth. If bright tips still sparkle, isolate the 53 m turn first. It had the most large reversals in the static sweep. Hold the camera, course, bike and resolution fixed.

**27 December 2026 · Branch detail trial · Flow trail 10 · Carve 11 · Chase 01**

The rider asked for richer 3D branches and needles, particularly on the closest trees, with a 45 FPS minimum. [Ride](http://127.0.0.1:5173/), [compare branches](http://127.0.0.1:5173/test-results/sprigs/needles.html) or [compare motion](http://127.0.0.1:5173/test-results/sprigs/compare.html). See [Playtest 22](docs/PLAYTEST_22.md) for frame times and limitations. The camera, motion blur, bike and course remain fixed.

The chosen snapshot is `test-results/sprigs/d` and its predecessor is `test-results/moon/final`. Check the left fir at the gap. If the needles flicker there, try changing only the distance over which small shoots recede. Compare the 350 m view and the unblurred 209 m tips. Keep recordings separate from live frame timing.

**27 December 2026 · Deep grove trial · Flow trail 10 · Carve 11 · Chase 01**

Start with the [70 m turn in motion](http://127.0.0.1:5173/test-results/moon/compare.html) and [Playtest 21](docs/PLAYTEST_21.md). Check how soon the sunlit high line reads between the close trunks. Keep the course, camera, handling and inputs in place. The rider wants a 45 FPS minimum. Aim for 60 on the target Mac.

The latest visual snapshot, checks and matched captures are in `test-results/moon/`. Use `final` as the baseline and `test-results/redwoods/f` for the previous grove. If the rider likes the spacing, the next small trial is breaking up the remaining pale, flat tips at 209 m. Compare both the side view and the same chase ticks before keeping it.

**27 December 2026 · Redwood grove trial · Flow trail 10 · Carve 11 · Chase 01**

The rider wants the sensation of racing downhill between enormous trees. Try the [new grove](http://127.0.0.1:5173/) and [matched rides](http://127.0.0.1:5173/test-results/redwoods/compare.html). Check the tabletop landing as the trail drops into shade at 16–18 s. Preserve the course, riding, controls, chase settings and resolution. Aim for 60 FPS with 45 as the minimum for this experiment. See [Playtest 20](docs/PLAYTEST_20.md) for measurements and limitations.

Use `test-results/redwoods/f` as the visual baseline and `test-results/redwoods/before` for the previous Sierra pass. Keep captures separate from timing. If the landing reads well, the next small experiment is to break up the repeated fern shapes beside the 141 m drop. Check the right-facing view and the ordinary chase before choosing.

**27 December 2026 · Sierra detail gauntlet · Flow trail 10 · Carve 11 · Chase 01**

The desktop visual comparison finished at round 13. Start with the [matched rides](http://127.0.0.1:5173/test-results/gauntlet/compare.html) and [Playtest 19](docs/PLAYTEST_19.md#final-check). Both drawing buffers averaged 60.01 FPS in the final check. The next useful feedback is how soon the high line becomes visible in the first shaded turn. Keep the same resolution, route, rider mechanics, controls, camera and clock.

Local comparison recipes, timing logs and visual snapshots are under `test-results/gauntlet/`. See `NOTES.md` there for the local tools and the most recent accepted source in each round's `accepted` folder. The Yosemite footage is in `test-results/sierra/reference/`. Round 2 reduced needle flicker at 60 FPS with a small increase in high-density frame times. Use the latest accepted pass as the baseline. Keep the controlled foliage sweep and video captures separate from the real-time checks.

Round 3 improved the [rider and bike](http://127.0.0.1:5173/test-results/gauntlet/rider.html) and reduced tire overlap with granite. The side view is diagnostic only.

Round 4 improved [trail materials](http://127.0.0.1:5173/test-results/gauntlet/terrain.html) and restored the readable berm line and granite ledges after an early pass lost definition. Compare [the chase and both clips](http://127.0.0.1:5173/test-results/gauntlet/round-4.html).

Round 5 improved [roots, bark and valley lighting](http://127.0.0.1:5173/test-results/gauntlet/forest.html). Watch the [moving branches at the tabletop](http://127.0.0.1:5173/test-results/gauntlet/round-5.html). Less sparkle came with slightly softer peripheral detail. Four timed rides held 60 FPS with no recoveries or intervals over 25 ms. Next look at the rider's upper-body dip around the landing at 317 m on the high line. Keep the ground mesh, controls, camera, suspension travel and timing fixed.

Round 6 smoothed the rider's response at 317 m and through steering reversals. Check the [high-line landing at 2.83 s](http://127.0.0.1:5173/test-results/gauntlet/landing.html) and [normal chase at 10.55 s](http://127.0.0.1:5173/test-results/gauntlet/round-6.html). Wheel motion follows the independent axle rotations. The upper fork stays inside the lower at full extension. Both final pairs held 60 FPS. See Playtest 19 for the earlier long frame and one empty stats read before timing. Next check granite projection and how dirt joins steep banks in shade.

Round 7 improved the [forest floor, roots and granite](http://127.0.0.1:5173/test-results/gauntlet/roots.html). Compare the [238 m crossing in motion](http://127.0.0.1:5173/test-results/gauntlet/round-7.html) around 18.2 s. Six timed rides held 60 FPS. Matched frame intervals were within 0.1 ms of round 6. The lower frame showed 2.7% more brief brightness peaks. Next check moving foliage, particularly against bright rock at 393 m.

Round 8 improved the [canopy and brush](http://127.0.0.1:5173/test-results/gauntlet/canopy.html). Watch the right edge of the [393 m turn at 27 s](http://127.0.0.1:5173/test-results/gauntlet/round-8.html). The fine movement sweep showed 34% fewer large brightness reversals in the upper frame. Two high-density runs had hitches and both final repeats held 60 FPS. Next check the rider's boots, shoulders and helmet against the moving bike. Keep the same 317 m landing and normal chase view for comparison.

Round 9 improved [the rider and equipment](http://127.0.0.1:5173/test-results/gauntlet/rig.html). Watch the boots and pedals at 2.83 s. The changes are subtle in the [normal chase at 26.9 s](http://127.0.0.1:5173/test-results/gauntlet/round-9.html). Six full rides held 60 FPS. One separate jump check had a long frame. Next inspect how the green patches and scattered stones on the right bank at 393 m meet the dirt. Preserve the trail profile and the visible riding line.

Round 10 improved [trail wear and shoulders](http://127.0.0.1:5173/test-results/gauntlet/shoulder.html). Look at the right bank at 393 m and [the approach at 27 s](http://127.0.0.1:5173/test-results/gauntlet/round-10.html). Large brightness reversals fell 16% in the lower sweep. The full clips showed 5.6% more brief peaks below. All six new timed rides held 60 FPS. Next compare light through the tree crowns, highlights on bark and grass, and moving foliage against the Yosemite reference at 186 s. Watch for lost contrast on the high line.

Round 11 improved [pine branches and bark](http://127.0.0.1:5173/test-results/gauntlet/sunlight.html). Compare the right trunks in [the turn at 6.5 s](http://127.0.0.1:5173/test-results/gauntlet/round-11.html) and the distant trees on the tabletop approach. The upper sweep showed 15% fewer large brightness reversals and slightly softer detail. All six new full rides held 60 FPS. Next compare rider and bike lighting under the changing canopy, especially where the jersey, hands and wheels cross the shade. Keep all mechanics and camera settings fixed.

Round 12 improved [the rider and bike](http://127.0.0.1:5173/test-results/gauntlet/contact.html). Step through the 317 m landing at 2.83 s. The hands now stay on the levers and dust builds on the kit. The difference is subtle in the [usual chase](http://127.0.0.1:5173/test-results/gauntlet/round-12.html). All six full rides held 60 FPS. One high-density run had a long frame. Next inspect the pale dirt and dark patches on the steep bank at 27.4–27.7 s. Keep the high line legible.

Round 13 improved [dirt and shade](http://127.0.0.1:5173/test-results/gauntlet/berm.html). Compare [the lower turn at 27.4 s](http://127.0.0.1:5173/test-results/gauntlet/round-13.html). The tire grooves stay visible and the bright upper edge blends into gravel. Round 12's high line stood out a little sooner. All seven full rides held 60 FPS. Three standard-resolution rides each had one interval above 25 ms. Next ride the first linked turns into shade and check how soon you can pick out the high line.

**26 December 2026 · Sierra visual trial · Flow trail 10 · Carve 11 · Chase 01**

The owner paused desktop control refinement to bring the Sierra environment forward. Keep the existing 480 m course, 88 m descent, handling, camera and keyboard plus Mac trackpad options. See [Playtest 18](docs/PLAYTEST_18.md) for the visual comparison, rendering checks and open issues. Ride the granite at 307–329 m into the gap at 351 m in one pass and judge how early the shaded route and landing read. Leave mobile work for later.

**26 December 2026 · Milestone 0.5 desktop pointer trials · Flow trail 10 · Carve 11 · Chase 01**

The owner wants Mac trackpad and keyboard controls. Leave phone work for later. Keep keyboard available across all three modes. The checkpoint before these trials is `664da06`. Use **Tuning → Controls** or click the active mode. Practice over the handlebars. Click the trail and push one finger up to pedal, slide sideways to steer, hold the click to pump and use two fingers sideways to steer with rear brake. Esc releases the pointer. See [controls](docs/CONTROLS.md).

The owner likes the current roller pump, jump scrub and 5 m pop window. Leave the landings alone for now. The stripe and paired lime chevrons mark the release window on both jump faces. Keep the loose rear, camera and course fixed. See [Playtest 17](docs/PLAYTEST_17.md). [Carve 10](docs/PLAYTEST_16.md) is preserved under **Load Carve 10** and at local checkpoint `67c445c`. The 0.2 reference below is historical.

**Current ride** — Approach the 210 m tabletop with W. Hold Space from about 202 m through takeoff to scrub. Repeat and release at 207 m when the bar is green to pop. Try the same move at the 351 m gap. The 5 m release window starts at 205 m and 346 m respectively. Leave **Hop on release** off.

**Next ride** — Try Hybrid on the Mac first. Push up to pedal, then use a two-finger right swipe into the 70 m berm and a left swipe into the 90 m berm. Does the rear brake let go in time to pedal between the turns? Check **Natural scrolling** if the direction feels reversed. Use `npm run test:controls` for isolated browser regression checks. No mapping has been chosen.

## Milestone 0.2 reference

**26 December 2026 · `main` at `c0b446e` · Milestone 0.2 · Flow trail 10 · Carve 07**

Stay on the short carving course until the rider is happy with it. The high line now wins on the clock. The open question is whether a person can find and hold it through consecutive turns while keeping the rear tire loose and controllable.

## Start here

1. Read [AGENTS.md](AGENTS.md), [README](README.md), [decisions](docs/DECISIONS.md) and [Sprint 01](docs/SPRINT_01.md). The sprint describes the original 0.1 build. Use [Playtest 12](docs/PLAYTEST_12.md) for the current course and [physics](docs/PHYSICS.md) for the handling model.
2. Run `git status --short` and `npm run feedback` before tuning. The last marked favorite was on **Flow trail 08** and the latest logged rides were on **09**. Check for newer feedback. Keep the log private and leave the rider's saved overrides intact. Use a fresh Chrome profile to compare stock settings.
3. Run `npm ci` if dependencies are missing, then `npm run dev`. Open the printed loopback URL in Chrome. The previous preview used `http://127.0.0.1:5173/`. Check the active port each session.

**Controls** — Hold W to pedal, release to coast, use A/D to steer, S to brake, Space to pump and R to restart. S overrides W. Hop on release is off by default. Tuning includes Pause and Mark favorite.

## First ride to judge

**Can you release D at the 70 m right turn and cross the trough into the 90 m left with one clean A input, without a second correction?**

Ride the five linked berms high, then take the inside at a similar entry speed. Hold W and skip pumping for this comparison. Pause just past 148 m and read the **Berms 40–148 m** split, offset at 131 m, exit speed and peak slip before pressing R. Judge the entire split. The high route travels about 9 m farther.

| Fixed inputs | 40–148 m | Exit speed | Full run |
|---|---:|---:|---:|
| High | 7.499 s | 59.3 km/h | 31.055 s |
| Center | 7.778 s | 55.1 km/h | 32.011 s |
| Inside / low | 8.006 s | 43.7 km/h | 32.736 s |

All entered at 46.24 km/h. [Ride tests](tests/ride.test.ts) require high to beat center by over 0.10 s and low by over 0.35 s. The high replay tolerates a 50 ms steering shift. At 100 ms it can reach the shoulder. If it feels too precise, isolate the troublesome crossover before changing global grip.

## Preserve the feel

- [Experimental Carve 07](src/debug/preset.ts) keeps 55° handling lean, 35° visible lean, 0.10 s reversal, 0.81 front grip and 0.48 rear grip. Chase distance is 2.3 m, horizontal FOV 120° and camera roll zero. Prioritize speed, progressive steering and controlled drift.
- **Berm carry ×** is the only change from Carve 06. Set it from 1 to 0 for comparison on the same terrain. It affects loaded bank support, automatic compression and loose dirt drag. The same high inputs can cause recovery with carry off.
- Keep the fixed 60 Hz simulation and shared [track surface](src/tracks/track.ts). [Bike forces](src/sim/bike.ts) come from wheel contact. Never steer toward a target line, gate or trail center. Keep [visual lean](src/view/rider.ts) independent.
- On the 480 m course with 88 m of descent, check that the smoother paths through the rocks read right-to-left at 175–195 m and left-to-right at 307–329 m. The lower granite can hit hard. Keep the tabletop at 210 m and 6 m gap at 351 m rideable without Space. A missed gap resets to 280 m. See [jump checks](docs/PLAYTEST_11.md).

## Verify and hand back

Use multiple agents for improvements. Split terrain, bike contact and independent replay checks, then verify the integrated ride. Checkpoint scoped changes before major handling experiments. Change one variable at a time and preserve the prior preset.

```sh
node --import tsx dev/ride-report.ts
npm run typecheck
npm test
npm run build
npm run test:browser
LINE=high npm run test:browser
LINE=low npm run test:browser
```

The ride report uses fixed W and A/D inputs and stops a line at recovery. It reports full times and speeds. Use the tuning panel for the berm split. Keep automated runs out of `.playtest/`.

**Verified 26 December** — Typecheck and all 56 tests passed. The three fixed rides reproduced the full times above without recovery. The last recorded build and Chrome 159 checks on 24 December passed at about 60 FPS. Vite warned about bundle size. Rider feel remains open.

**Workspace** — The [project skills](.agents/skills/), `dev/ride-report.ts` and `dev/sightlines.ts` are included in the repository. Stage files individually. Use only the owner's personal GitHub account `Christo1consult` for [Flow/Grit](https://github.com/Christo1consult/flow-grit) and never push without authorization.

For playable changes, update [CHANGELOG](CHANGELOG.md) and the playtest notes. Record direction changes in the decision log. Report the actual preview URL, preset, browser, checks and one rider question. See the [current roadmap](docs/ROADMAP.md).

# Decision record · 28 December 2026

## Confirmed by the owner

| ID | Decision | Consequence |
|---|---|---|
| D01 | Flow/Grit, slightly amplified arcade downhill | Preserve believable wheels, suspension and momentum. Forgive small mistakes. |
| D02 | Terrain-assisted carving with progressive lean and momentum | Bank angle and entry speed matter. Players still choose the line. |
| D03 | Hold W to pedal, release to coast. Keyboard weight shifts remain automatic. | The original six keys suffice. Shift adds an optional rear brake. S brakes both wheels and takes priority. |
| D04 | Two parallel blue and black trails, separate timed runs | One race mode. Each trail takes about two minutes. Unrestricted freeride comes later. |
| D05 | Flow score alongside time | Subtle meter, occasional callouts. Time remains the race result. |
| D06 | Moderate crash forgiveness | Brief ragdoll and automatic recovery for major impacts. |
| D07 | Moderate air stabilization | Timing and takeoff speed determine the landing. |
| D08 | FPV drone chase camera only | Preserve a readable horizon and sightline to exits. |
| D09 | Compare Position, Gesture and Hybrid in Tuning. Keep keyboard available in every mode. | On a Mac trackpad, one finger steers and pushes forward to pedal. Hold a click to pump. Two fingers steer with the rear brake. Desktop only for this milestone. |
| D10 | Sierra Nevada setting | Bring the forest, granite, light and valley into the short course now. Paid sound remains deferred. |
| D11 | Faster runs, exploration and riding pleasure | Reward alternate lines within each course. No progression grind required. |
| D12 | Aim for near-photorealistic visuals with arcade handling | Keep speed and controlled rear slides readable. Start with the rig, rider movement and dirt under the tires. |
| D13 | Xbox-style controls. Left stick steers and shifts weight. Hold its click to compress. Push the right stick forward to pedal and fully forward to sprint. | Split braking across the triggers. A starts at the top and Y restarts. Keep automatic balance and the desktop controls. |

## Working proposals

**28 December 2026 · Controller trial.** The owner requested controller support now. D13 supersedes the earlier deferral and extends D03 with optional weight transfer on the left stick. Try LT for the front brake and RT for the rear. Y resets to the ready position. Stick and trigger dead zones, sprint effort and rider movement are [experiments](CONTROLS.md#xbox-style-controller).

**28 December 2026 · Full branches.** The rider wants detailed branches throughout the approach. Retire the separate distance limits for branch tiers, folded sprays and individual needles. Keep the whole-tree horizon and the 45 FPS floor on the target Mac. Test visibility against trunks and both halves of the wide lens to save rendering time. Filtering, visibility optimizations and the response of an idle preview remain experimental. Preserve the course, ground cover, handling, resolution and riding camera. See [Playtest 24](PLAYTEST_24.md).

**27 December 2026 · Forest detail.** The rider wants the same rich 3D detail on trees up ahead and on ground cover. Extend depth across the visible forest and retain the 45 FPS minimum on the Mac. Preserve the trail, controls, bike, camera, blur and rendering resolution. Try shared 3D crowns, filtered needle clusters and multiple layers of ground cover. The distance at which each layer fades remains experimental. See [Playtest 23](PLAYTEST_23.md).

**27 December 2026 · Branch detail.** Spend the available rendering time on the branches and needles passing closest to the rider. Keep the 45 FPS minimum on the target Mac. Preserve the grove layout, resolution and riding settings. The number of shoots, blade width and distance at which the detail fades remain experiments. Check both real-time frame intervals and the view from the bike. See [Playtest 22](PLAYTEST_22.md).

**27 December 2026 · Deep grove.** Bring mature trunks nearer the trail, thicken the canopy and give the low boughs more depth. Let sunlight stream through gaps in the crowns. Preserve the trail dimensions, riding, clock and chase settings. Keep a 45 FPS minimum on the target Mac and aim for 60. Placement, light intensity and spray shapes remain experiments. See [Playtest 21](PLAYTEST_21.md).

**27 December 2026 · Redwood grove.** The rider wants more lifelike trees and foliage and the sensation of racing through a towering forest. Try a redwood canopy, layered ferns and pools of light on the existing Sierra trail. Keep its geometry, handling, desktop controls, resolution and camera fixed. Aim for 60 FPS, with a rider-approved floor of 45 FPS for this visual experiment. This supersedes the strict 60 FPS target below. See [Playtest 20](PLAYTEST_20.md).

**27 December 2026 · Sierra detail and frame pacing.** Continue visual improvements to the forest, trail, rider and bike under the owner's 60 FPS target. Preserve the same resolution, route, collision surface, handling and camera. Compare each candidate with the best accepted Sierra pass at matched ticks and check motion separately. The materials, lighting and foliage coverage remain experimental. See [Playtest 19](PLAYTEST_19.md).

**26 December 2026 · Sierra visual trial.** The owner asked for photographic realism across the full view before refining desktop controls. This supersedes the scenery deferral in D10. Keep Flow trail 10, the recovery shoulders, race timing, Carve 11, Chase 01 and the accepted desktop inputs intact. Compare independent renders against Yosemite footage at fixed points and judge moving visibility on the same ride. The afternoon light, vegetation density and haze are experiments. See [Playtest 18](PLAYTEST_18.md).

**26 December 2026 · Milestone 0.5 pointer trials.** Start with Hybrid and natural scrolling as experiments. Test the same bike, camera and trail with each [control scheme](CONTROLS.md). An upward slide holds pedal in Hybrid, a return stroke coasts and a two-finger carve temporarily interrupts power. Browser input provides relative movement, so the starting point defines neutral. Store controls separately from handling favorites. No winning scheme has been chosen.

**26 December 2026 · Ground cues for the jump window.** The owner likes the 5 m timing and wants to keep the landings as they are for now. Paint the start of each release window on the dirt and lead the rider to the orange takeoff with paired lime chevrons. The paint and Space input use one distance. Next on the roadmap is [Milestone 0.5](ROADMAP.md), comparing mouse and trackpad controls with the keyboard.

**26 December 2026 · Carve 11 jump timing.** The owner likes the current roller pump and jump scrub and wants a bunny hop within 5 m of a jump lip. Keep Space as the single compression control. A grounded release in the final 5 m of the tabletop or gap requests one pop at takeoff. Holding through the lip still scrubs. Preserve Carve 10 and the separate legacy hop mode. The default strength and high-speed tradeoff are experimental. See [playtest 17](PLAYTEST_17.md).

**26 December 2026 · Carve 10 contact experiment.** The owner wants reliable steering over banks and rocks while retaining the loose rear. Use the direction of travel to resolve grade during a slide. Give the suspension time to extend over short dips. Keep real takeoffs, Carve 09 tire forces, Shift and Chase 01. Compare with **Stable contact** off on the same trail. Leave steering response alone until the rider evaluates the crossover on granite. See [playtest 16](PLAYTEST_16.md).

**26 December 2026 · Local steering diagnostics.** The owner encountered a steering issue and the previous ride summaries could not identify individual inputs. Record accepted game control presses and releases on local test runs alongside the effective simulation inputs. Keep the logs private, exclude text entry, separate automated runs and omit recording in production. Keep the handling and key bindings unchanged while collecting evidence.

**26 December 2026 · Carve 09 before terrain.** The owner wants a looser rear end that swings from one berm into the next like a linked car drift. Try progressive wheel lock and grip recovery on loose and packed dirt. Keep the front steerable under Shift. Both brakes cut power. This adds an optional control under D03 and moves the handling ride ahead of Milestone 0.4. Keep Flow trail 10, Chase 01 and the previous Carve 08 preset for comparison. **Rear drift ×** at 1 is experimental. See the [paired rides](PLAYTEST_15.md).

**26 December 2026 · Milestone 0.3 accepted for now.** The owner is satisfied with the chase camera. Keep Carve 08 and Chase 01 as the reference for the [Milestone 0.4 terrain comparison](ROADMAP.md). The camera settings remain adjustable.

**26 December 2026 · Carve 08 and terrain-dependent roll.** The owner chose the latest marked Flow trail 10 favorite as the new bike and camera defaults. This supersedes the initial Carve 07 freeze and Chase 01 starting values. Preserve both prior setups. Delay camera roll on flat turns and limit it to 10° or the rider’s lower cap. Respond faster on berms and allow the full selected cap there. Increase motion blur and control its reach separately from strength. The latest marked setup pairs the 140° lens and 25° bank cap with 0.40 s of delay, 1.5 blur strength and 61% coverage. These values are experimental. See the [ride comparison](PLAYTEST_14.md).

**26 December 2026 · Milestone 0.3 camera.** The owner is happy with 0.2 for now and moved chase refinement ahead of terrain. This supersedes the previous 0.3 and 0.4 order. Keep Flow trail 10 and Carve 07 fixed. Under D08 the owner wants a moderately dynamic FPV drone view, clear terrain ahead, motion blur for speed and a wider horizontal lens with a 180° upper limit. Try Chase 01 at 136° with peripheral blur at 0.55 and zero roll. These values are experimental. Keep the previous 120° setup available for comparison. See the [camera ride](PLAYTEST_13.md).

**24 December 2026 · Flow trail 10 and Carve 07.** Make linking high walls faster than cutting inside, with the rhythm of bobsled turns. Connect both sides with a shallow trough. Use the material and normal under the tires to support a loaded carve and slow tight cuts through loose dirt. Measure the whole 40–148 m section. Replace the broad stone humps with two gardens where the rider can pick a smooth path or skip across individual blocks. Stay in Milestone 0.2. See the [comparison](PLAYTEST_12.md).

**24 December 2026 · Flow trail 09.** Stay in Milestone 0.2 to tune the short ride. The owner wants high banks, a greater sense of descent and varied technical sections around a single tabletop and gap. Try 480 m with 88 m of descent, alternating forest and exposed hillside, with roughly 30 seconds gate to gate. Keep a forgiving tabletop before the gap and allow a full run-up on a retry. See the [course experiment](PLAYTEST_11.md).

**24 December 2026 · Carve 06 on Flow trail 08.** The owner wants the turn response of a 55° lean with a 35° maximum visible angle. Split the previous slider into independent handling and visual controls. Apply the visual cap after bank balance so even a steep berm respects the limit. This supersedes the Carve 05 lean settings only. Keep Carve 05 selectable for comparison.

**24 December 2026 · Flow trail 08 with Carve 05.** The owner likes the handling and wants about 7 km/h more average speed, less exaggerated lean and active pedaling on W. Increase the descent from 48 to 64 m over the same 400 m and move the four catches down the trail. This supersedes the initial 30–45 s target. Keep W's low posture, let the rider level the cranks automatically and replace the previous automatic drive under D03. Soften extreme lean in the rendered frame and rider only. Keep the previous preset values, steering, grip, suspension and camera. See the [experiment](PLAYTEST_09.md).

**24 December 2026 · Carve 05 on Flow trail 07.** The owner liked the controlled rear drift on a fast clean run. Test the marked 0.81 front and 0.48 rear grip split with independent suspension, a small steering correction into the slide and less speed loss from a loose rear. Keep Carve 04 for comparison. This supersedes the equal-grip starting point and brings rider and bike detail forward from later art work. Keep the same course, six inputs and chase settings.

**23 December 2026 · Carve 04 on Flow trail 07.** The owner chose the latest marked favorite as the new defaults and requested progressive steering, separate tire grip, a faster start and more help from fast banks. Supersede the Carve 03 defaults and keep that preset selectable. Use the same starting grip on both tires. Experiment with stronger low-speed pedaling on the existing trail, front wheel angle at low speed and extra bank support near 50 km/h. Contact forces remain the only source of terrain assistance under D02. Keep the six keys, pump mechanics and camera motion unchanged.

**23 December 2026 · Flow trail 07 and Carve 03.** The rider wanted more change of direction and support from each berm while keeping the improved steering. Keep five back-to-back banks in the same 102 m. Increase their sweep, shorten their radii and raise the outside walls. Compare a load-bearing wheel reaction with the previous bank calculation using a single slider. Keep D02 and the Carve 02 handling settings for comparison. Use actual wheel contacts to influence the turn and the rendered lean. Steering, pump and camera settings remain unchanged.

**23 December 2026 · Flow trail 06 and tuning feedback.** The rider preferred the steering but found the berms too far apart. Keep Carve 02. Replace Flow trail 05's three main berms with five closely linked banks. Maintain the four drops and use the same camera and pumping model. Add manual pause inside Tuning. Save local playtest changes and mark favorites for review with rider comments. Keep individual settings out of Git. A preference becomes a new default only after review.

**23 December 2026 · Carve 02 and Flow trail 05.** The rider preferred a 0.10 s reversal, 2 m chase distance and 120° horizontal field of view, and found small corrections sluggish. These replace the Carve 01 defaults for testing. Try 1.4× lean rate at center and fade to the usual rate as lean builds. Keep pumping and camera motion unchanged. Tighten the S and lower turns, raise the outside walls and shape four drops with sloping landings. Keep the prior bike settings available on the same course.

**23 December 2026 · Carving and trail width.** The owner preferred the closer, wider-angle view and faster pace of Rhythm 02, then found the test course too wide and open. Keep the controls and camera. Flow trail 04 replaces the broad ribbon of SPRINT_01 for the active test. Use a narrow dirt trail with room for line choice on raised outside banks. Link the lower features with turns rather than a long straight. The 400 m length, 48 m descent and 30–45 s target remain. D02 still applies. Track position is used for gates, recovery and diagnostics only.

**23 December 2026 · Rhythm 02 experiment.** The owner found the first ride slow, features too far apart and the camera too distant, and preferred the wide field of view. Ribbon 02 keeps 400 m with closer features. Test a lower, closer, wider chase view and lower drag. Space now pumps without an automatic hop. This supersedes the original Space release behavior in the 0.1 sprint checklist for the default preset only. Keep the earlier hop behavior in Tuning for comparison while the owner considers a separate input or removing bunny hops. D03 and D08 still apply.

Use one playful downhill bike and a short test track first. Use R for a full restart during testing. For timed demo runs, let the clock continue through automatic recovery and break the flow chain. Validate these choices with the owner before treating them as permanent.

## Open choices

Park and trail names, final handling values, camera parameters, flow weights, checkpoint spacing, additional bikes and the balance between handcrafted and generated terrain remain open. A larger connected park with generated surroundings is a candidate. No backend, asset purchase or hosting commitment has been made.

When revising a decision, record the date, the ride or observation that motivated it, and which previous entry it supersedes.

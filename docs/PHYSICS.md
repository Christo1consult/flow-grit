# Bike and camera tuning

## Xbox controller experiment · 28 December 2026

**Weight transfer.** Moving the left stick forward shifts load to the fork. Pulling back loads the rear shock. Full travel from center takes about 0.16 s and moves the rider's hips 10 cm. The shift adds up to 20% of one axle's normal share of the load to one spring and takes the same amount off the other. The springs redistribute tire grip as they settle. Rigid presets apply the shift directly to the tires. Automatic balance and airborne pitch control stay active.

**Brakes.** LT and RT request independent fractions of the front and rear brake force. Each tire spends its own grip on braking and cornering. Either trigger cuts pedal power and pump gain. Full RT matches Shift, and both triggers fully squeezed match S.

**Pedaling.** Forward right-stick travel increases drive and crank speed. Normal effort matches W. Full forward requests 1.25 times normal effort, with the same tuck limit. A pump, a deep carve or losing rear contact still interrupts pedaling. These values are experimental. See [matched simulation checks](../tests/gamepad-bike.test.ts).

## Carve 11 jump experiment · 26 December 2026

The two jumps marked by orange posts share a 5 m release window. A grounded Space release in that window stores the current compression before it unwinds. The rider starts to extend immediately. Applying the whole impulse at an early release could put the wheels back on the rising ramp. Instead, apply it once at separation or when the front reaches the lip on a slow roll. Pressing again, leaving the window, canceling input or replacing the bike clears the pending release.

**Lip pop · m/s** scales stored compression, with an experimental maximum lift of 0.8 m/s at the default setting. Above 17 m/s a pop spends up to twice the added vertical speed in forward speed, leaving at least 17 m/s on those faster entries. This keeps fast gap approaches from overshooting the shaped landing. Flight continues under gravity. No landing position or target adjusts the arc.

Setting lift to zero restores Carve 10. Pump gain, holding through takeoff, drops, dirt grip and the original **Hop on release** experiment keep their previous behavior. See [playtest 17](PLAYTEST_17.md).

## Carve 10 contact experiment · 26 December 2026

**Stable contact** is the only preset change from Carve 09. The steering curve, tire forces, rear rotation and Shift brake retain their settings. The following thresholds are experimental.

- Wheel heights measure slope along the frame. During a slide the frame can point uphill while travel is downhill. Rotate the measured grade into the travel direction using cross slope at the loaded tires. As the two normal speeds differ by 0.75–2.25 m/s, fade back to the wheel heights to reduce kicks from a single tilted stone. Active springs limit terrain-induced upward acceleration to 24 m/s² before any manual hop.
- The existing gap and separation-speed test starts suspension extension. While the mean gap stays within 6 mm plus 75% of the smaller available travel, carry the vertical velocity forward under gravity. Apply tire forces only at touching wheels. The chassis settles when the ground catches it. If reach runs out, flight continues on the same arc.
- At a clean lip the front can separate above 1.5 m/s while the rear stays within 0.42 m/s of the ground in the normal direction. Release immediately if gravity would drop the frame less than one static rear sag over the time to travel a wheelbase. At lower speeds let the springs follow the edge first. Manual hops bypass this delay.

No steering force uses trail position. See [playtest 16](PLAYTEST_16.md) for the bank, garden and landing checks.

## Carve 09 experiment · 26 December 2026

The only new preset value is **Rear drift ×**, initially 1 on a 0–1.5 scale. It blends the following dirt and slide response into Carve 08. At zero, the previous tire forces and recovery return and Shift remains available. The starting grip coefficients stay at 1.26 front and 0.40 rear.

- Each tire samples firmness at its own contact. At normal load and a multiplier of 1, packed dirt raises grip by up to 6% and loose dirt lowers it by up to 17%. As suspension load rises, total grip increases more slowly. Each tire splits its grip between braking and turning.
- Shift spends only the rear tire's grip. S spends both. Rear lock builds as brake demand rises from 75% to 110% of available grip. The rear wheel slows independently and spins up more gradually on release. Both brakes cut pedal drive, automatic compression boost and forward pump gain. They also restore full slide drag.
- Sideways speed is estimated from speed and the angle between the frame and travel. At 0.35–3.5 m/s of sideways motion, blend toward sliding friction. Wheel lock can initiate the same loss of grip. At full skid, the rear tire loses another 10% of grip on packed dirt or 22% on loose soil.
- Unmet rear cornering demand rotates the frame and both wheel probes relative to travel. The rotation lasts longer as steering unwinds. Opposite steering catches it faster. Ground contact and tire forces determine the turn. The camera continues to follow the direction of travel.

**Slide** reports that signed angle. **Peak slip** records its largest magnitude from 40 to 148 m. Dirt spray uses the rear contact normal, skid strength and firmness. A lifted tire emits no new particles. Wheel lock and soil shear are approximations for play. There is no persistent rut deformation. See [playtest 15](PLAYTEST_15.md).

## Carve 08 and Chase 01 experiment · 26 December 2026

The selected setup pairs 55° handling with a 30° visual limit, 1.26 front grip and 0.40 rear grip. It uses 0.125 s tire lag, zero automatic countersteer, 0.2 drift drag, 1.5 fast bank gain, 5 m/s² pedal boost and 2.5 m/s pump. The force model and Flow trail 10 are unchanged. The earlier Carve 07 presets retain their settings.

Camera roll uses steering lean independently of the rendered frame tilt. Project the normals at touching wheels onto the bike’s right axis and average them. A longitudinal descent alone contributes zero. Between 0.06 and 0.40 absolute cross-slope component, ease the delay from 0.40 s to zero and the roll response rate from 4 to 12 per second. The wait starts on a new turn or reversal. Once roll starts it continues until the turn ends, even if the bank flattens.

Limit flat turns to the lower of 10° and **Bank cap**. A sustained slope unlocks more roll up to the selected cap, initially 25°. Filter the slope contribution so individual rocks have little effect. Ease roll in flight and enforce the ground limit on contact. The camera never changes tire forces or steering.

**Motion blur** now ranges from 0 to 2. The new default is 1.5. At equal strength, the shutter is 1.45 times as long as before. Blend 13 samples along each pixel’s apparent motion. **Blur area** sets the fraction of the horizontal midline outside the sharp center. The feathered mask reaches farther in at the corners. At the experimental 61% default, the central 39% of the midline stays sharp. See [playtest 14](PLAYTEST_14.md).

## Chase 01 framing · 26 December 2026

The camera reads the interpolated rider pose. Two damped samples of travel yaw let the eye follow the bike while aiming a little farther into a sustained turn. The lead fades at walking speed and is limited to 0.22 radians relative to the boom. The bike, frame slip, wheel forces and race clock never read the camera.

At riding speed the eye rises 0.68 m above the previous base height. A downward probe 6–11 m along travel reads the shared ground mesh. As the ground falls away, the camera eases up by at most another 0.6 m. Pitch follows a filtered slope, with a framing limit for the rear tire. A 0.18 m radius sweep pulls the eye in immediately at a bank and lets it return gradually. Restart and recovery clear camera history. Gate banners fade as the rider passes underneath.

The current horizontal FOV starts at 140°. Up to 120° the lens uses ordinary perspective. Above that, two perspective views share one eye and a Panini projection maps them onto the screen. At 180° the sides reach 90° left and right. Strong curvature near the edges is expected. A depth pass reconstructs camera motion between frames and blurs the periphery with a short simulated shutter. The center, HUD, paused frames and cuts stay sharp. See [playtest 13](PLAYTEST_13.md).

## Carve 07 and Flow trail 10 experiment · 24 December 2026

**Berm carry ×** starts at 1. Each tire samples the same world-space field used to draw firm upper dirt and loose lower dirt. With active suspension, one loaded tire can supply both the normal and material while the other is clear of the surface. The steering request must agree with the lateral bank reaction to load the wall. Its support limit rises from 1.12 g to 1.72 g at full pressure. The normal supplies the direction. The simulation has no desired path or next-turn target.

An automatic rider compression adds up to 5 m/s² under lateral load on packed ground. The effect fades from 50.4 to 58 km/h and stops with braking or loss of ground contact. Cutting through loose loam can cost up to 5.5 m/s² during a hard turn, fading to zero below 38.9 km/h. These are arcade tuning values. The slider scales both effects and the extra support. Zero gives the previous handling on the same shape. The manual Space pump, tire grip and 55° handling / 35° visual limits remain independent.

At each linked crossover the center goes level across the trail while both sides rise. The gardens at 175–195 and 307–329 m use six subdivisions per direction within each ribbon cell. The wheel probes and the visible surface share the resulting triangles. Each of 32 embedded blocks has three smaller fractured pieces. Only the scattered gravel is decorative. See [measured splits and limitations](PLAYTEST_12.md).

## Flow trail 09 experiment · 24 December 2026

The course loses 88 m over 480 m. The base grade steepens across 220–236 m. The outside of the linked berms curls upward beyond 45% of the half-width. The inner line keeps its earlier profile. Rocks and slabs rise up to 20 cm and roots up to 68 mm in the shared wheel and render mesh.

The tabletop has a 5 m deck. A 6 m gully separates the gap takeoff from a landing lip 1.02 m lower. Both landings curve into the descent. A bike that drops below the far edge by more than 5 cm before crossing it recovers upstream. A retry on the approach or in the gap starts at 280 m with the clock and gate order preserved. See [jump and line checks](PLAYTEST_11.md).

## Carve 06 experiment · 24 December 2026

**Handling lean** sets the maximum steering request. The default is 55°. The existing steering, grip, suspension, pedal and camera calculations use the simulation as before.

**Visual lean** limits frame roll independently. Combine the interpolated lean with filtered bank support in the renderer. Keep the initial response unchanged through 17.5° of frame roll at the default setting. A cubic curve then eases into 35° when the combined request reaches 55°. Stronger bank support cannot tip the frame beyond the visual limit. The rider counterbalances relative to this frame angle. The panel reports the steering request as **Lean** and rendered roll as **Frame**. See the [controlled comparison](PLAYTEST_10.md).

## Flow trail 08 experiment · 24 December 2026

**Pedaling.** W now requests rear-wheel drive. With rear contact, keep the launch boost and blend into 2 W/kg between 7 and 10.5 m/s. At speed the cranks turn at up to about 95 rpm and the rider gives up 16% of the aerodynamic saving from a full tuck while pedaling. Release W to coast and return to the upright steering rate. Brake, pump, loss of rear contact and 30° of commanded lean each interrupt power and level the pedals. Hold W through the interruption to resume.

**Visible lean.** Combine the steering request and filtered bank force as before. Keep small angles through 19° and smoothly reduce additional frame roll toward a 38° limit. Shift the hips toward the outside and progressively counter-rotate the shoulders and helmet. This mapping runs in the view after pose interpolation. The steering calculation, tire forces, camera and **Lean** readout retain the full simulation values.

**Grade.** The ribbon descends 64 m over 400 m. The four drop depths stay the same. Each catch starts farther down the trail. The [playtest](PLAYTEST_09.md) uses course distance divided by elapsed gate time for average speed.

## Carve 05 experiment · 24 December 2026

**Contact.** A wheel samples the same mesh as the rendered trail. Use the height under the tire and blend its normal with samples 90 mm ahead and behind, double-weighting the middle. Ignore missing neighbors and height jumps of 90 mm or more. The front samples along wheel heading and the rear along chassis heading. A lifted tire has zero traction. If only one tire touches, its normal supplies the bank reaction.

**Suspension.** The fork and rear each have 200 mm of wheel travel, with nominal sag of 42 and 54 mm. Integrate each spring and damper in three substeps per physics tick. Compression rises with contact speed, a fresh landing impulse, bank load and rider compression. Braking loads the fork and unloads the rear. Extra resistance builds beyond 125 mm. Rebound damping governs extension. Travel changes axle spacing, redistributes grip and allows the wheels to follow small changes of grade. The bike still uses a two-probe chassis with terrain-driven flight. Spring motion cannot supply a second jump.

**Steering.** The preferred 0.81 front and 0.48 rear split lets the frame rotate farther into a turn. Countersteer points the bars back toward travel by 30% of the slip angle, capped at 4°. When the wheel opposes a slide, the front tire responds sooner and the chassis settles faster. Rider lean follows the requested turn. Drift drag scales the rear's excess scrub over the front by 0.36 while coasting. Braking restores full scrub. These values are experimental and do not depend on trail position.

**Model.** The wheel contacts determine axle pitch on dirt. Differential travel pitches the frame. The fork, coil shock, rear stays, chain, cranks, hands, feet, elbows and knees follow the moving assembly. The rider shifts back under braking and absorbs a landing. Arm and leg endpoints use two-segment inverse kinematics. Stay and chain lengths are approximated visually. Rear tire spray is visual only. See [measured rides](PLAYTEST_08.md).

## Carve 04 experiment · 23 December 2026

**Rollout.** Add 4 m/s² to automatic drive through 5 m/s and fade it smoothly to zero at 10.5 m/s. This helps a slow restart anywhere on dirt. Braking cancels the drive. The ramp, gate and trail geometry stay unchanged.

**Wheel steering.** Ramp the signed steering command u toward the input. Keep the 0.20 s rise and return, 1.25× center gain, tuck penalty and 0.10 s reversal. At walking speed turn the bars up to 28°. At riding speed request a lean of 54° × u × (0.4 + 0.6 × |u|) and solve for the wheel angle needed at that speed. Blend smoothly between the two responses as full steering approaches the lean cap. Use the wheelbase of 1.24 m to calculate lateral demand as speed² × tan(wheel angle) / wheelbase. Balance lean follows atan(demand / g). A stationary wheel can turn without leaning or rotating the bike. The rider, fork, bars and wheel animate from the simulation. The pose never controls steering.

**Tires.** Both grip coefficients start at 0.81. Give each tire its own braking and lateral budget, force buildup and slip recovery. Fade tire lag from zero at 2 m/s to the selected 0.165 s at 7 m/s. The front provides 60% of the steering response and the rear 40%. Rear saturation also rotates the frame relative to travel. The two brake contributions have equal weight. For wheel steering, estimate extra normal load from bank support and 40% of the preceding tire acceleration projected onto the contact normal. Bound that adjustment between −0.35 g and +1 g. This is an arcade approximation of tire loading.

**Fast banks.** Start with the Carve 03 blend at **Bank support** 0.60. Multiply the signed ground contribution by 1 + **Fast bank gain** × **Bank support** × smoothstep(speed, 11.4, 14.4), with speed in m/s. At gain 1, this adds up to 60% before the 1.12 g cap. Preserve the low-speed fade, zero support in flight and the direction of the actual cross-slope. Flat ground contributes zero. No station, gate or desired path enters the calculation.

**Comparisons.** Set **Fast bank gain** or **Pedal boost** to zero separately. Disable **Wheel steering** to restore direct lean, constant tire response time and the old normal load. **Load Carve 03** restores all earlier values. See [matched rides](PLAYTEST_07.md).

## Carve 03 experiment · 23 December 2026

**Bank support** controls the lateral contribution of the averaged wheel normal. At 0, Carve 02 projects gravity onto the ground. On a pure side slope this contributes g × sin(θ) × cos(θ) and peaks at 45°. At 1, Carve 03 models a wall supporting the rider's weight. The horizontal force per unit mass is g times the normal's component to the bike's right divided by its upward component. This gives g × tan(θ) on a pure side slope. Cap this contribution at 1.12 g in either direction to bound steep shoulder reactions. Intermediate settings interpolate between the two estimates. Forward gravity and the tire friction budget are unchanged.

The usual speed gate fades the contribution out at a standstill. In flight it is zero. The **Bank** diagnostic reports the signed contribution after the speed gate. A damped version of this acceleration tilts the rendered rider into the bend while coasting. The display angle feeds neither steering nor chase camera roll. There is no route input to the calculation.

## Carve 02 experiment · 23 December 2026

An opposite key now unloads a full lean in 0.10 s. **Center gain** multiplies the lean rate from upright by 1.4 and fades smoothly to 1 at 45% of maximum lean. The multiplier applies only when leaning into the requested turn. Releasing A and D still takes 0.25 s from full lean. The tuck penalty, 42° cap, tire response and pump stroke remain unchanged. Set gain to 1 to isolate the reversal change. **Load Carve 01** restores the earlier handling and camera.

The camera defaults to 2 m and 120° horizontal FOV. The existing chase motion and horizon remain in use.

Each marked drop puts 55% of its additional descent into a two-metre face and the rest into a sloping landing. The terrain mesh sets takeoff and touchdown through the usual wheel contacts. The bike receives no special impulse at a drop.

## Carve 01 experiment · 23 December 2026

An opposite key takes up to 0.20 s to unload the current edge. From upright, the usual 0.35 s rise and tuck penalty apply. Releasing both keys retains the 0.25 s return. Zero on **To upright** restores the old reversal behavior.

Lateral force builds over a 0.065 s time constant. Braking and turning share the tire friction limit. Overload temporarily reduces lateral capacity and offsets the chassis heading from the direction of travel. Wheel probes turn with the chassis and the camera follows travel. Zero on **Tire lag** restores the previous instantaneous response. The contact normal changes from a shallow inside line to a steeper outer bank. Its gravity projection supplies support once. No curve heading or preferred line feeds the steering model.

## Rhythm 02 experiment · 23 December 2026

The default 0.1 preset uses drag 0.007, a 2.6 m boom, height 0.85 m above the anchor and 110° horizontal field of view. At short distances the anchor follows horizontal movement more closely while retaining vertical damping.

Space compresses over 0.32 s and unloads over 0.18 s. Only fresh grounded compression on a downslope steeper than 0.15 radians contributes speed, scaled by slope up to 1.3 m/s per full stroke. Braking cancels that gain. Releasing Space adds no vertical impulse. Terrain takeoff still uses the existing velocity and contact model. The original release impulse described below remains available in the Baseline 01 comparison.

## The first handling model

Use a self-balancing bike with front and rear ground probes. The rider responds automatically to braking, slope, loading and impact. Start with a stable chassis and animate wheels, fork, hips and elbows from contact state. Keep both wheel contact points visible in debug view.

1. Sample ground normal, compression and contact velocity at both wheels. Project gravity onto the ground tangent. Apply rear-wheel drive while pedaling. Avoid driving against a held brake.
2. Reduce drag in a tuck. Test slightly slower lean response while tucked. Releasing W before a switchback should be worthwhile.
3. Move current lean toward requested lean at a bounded rate. Releasing a key returns gradually to upright. A reversal passes through neutral. Limit low-speed yaw so the bike cannot pivot in place.
4. On flat ground, use lateral acceleration near gravity times the tangent of lean as a starting approximation. At the same lean, doubling speed roughly quadruples turn radius. Bound the turn by available grip. Blend toward a low-speed steering model near walking pace.
5. On a bank, use the contact normal and gravity projected onto the surface to calculate support. Avoid counting the bank twice. Limit combined braking and turn demand. Let a fast rider slide wide and regain traction progressively. Never read course direction to choose steering.
6. Compress into a downslope to gain useful speed. Limit charge, allow one release per load and require fresh ground contact before another hop. Holding through the lip should produce a lower arc than releasing at the lip. Repeated pumping on flat ground must not generate unbounded speed.
7. In flight carry launch velocity and gravity. Moderate pitch damping can prepare the wheels for touchdown. Never move the bike onto a landing target. Evaluate impact against the landing normal. A small case costs speed. A major collision triggers a brief ragdoll, then recovery at a safe checkpoint.

## FPV drone chase

Follow a damped rider anchor with a separate look target ahead of velocity. Blend in forward direction at low speed. Keep the rider low enough in frame to see the next landing. Smooth bank independently of lean. In the air, let the camera follow a gentle arc. Shorten the camera boom immediately for obstructions and ease it back out. Snap both camera and rider on reset.

| Experimental setting | Initial value | What to watch |
|---|---:|---|
| Lean rise / return | 0.35 / 0.25 s to full travel | Late recovery between S turns |
| Maximum lean | 42° | Turns that feel twitchy |
| Camera distance | 4.5 m | Rider obscuring a landing |
| Height above rider | 1.5 m | Poor sightlines over crests |
| Look ahead | 0.5 s | Camera cutting across switchbacks |
| Bank cap | 8° | Horizon discomfort |
| Horizontal field of view | 90–100° | Stretching as speed rises |

Convert horizontal field of view to vertical when required by the renderer. Tune with speed widening and bank disabled first. Add each back separately. Give the rider a zero-bank comparison.

## Diagnostic rides

Repeat a bend at matched entry speed and steering on flat, banked and off-camber surfaces. Compare lateral slip and exit speed. Ride the berm high and low without steering assistance pulling toward a fixed line. Compare a coast, held preload and timed release at identical takeoff speed. Record airtime and touchdown location before changing gravity.

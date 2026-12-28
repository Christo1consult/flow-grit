# Controls and pointer trials

## Xbox-style controller

Focus the game and press **A** to start rolling. The clock starts at the gate. **Y** returns to the ready position during a ride or after the finish. Stick movement, a held click and trigger pressure cannot start a run on their own. Keyboard and pointer starts still work.

| Control | Rider action |
|---|---|
| Left stick ↔ | Steer progressively. Release to straighten. |
| Left stick ↕ | Push forward to weight the front or pull back to weight the rear. Center for automatic balance. |
| Left stick click | Hold to compress. Release in the last 5 m before a marked jump lip to pop. Hold through the lip to scrub. |
| Right stick ↑ | Increase pedal effort, then sprint at full forward travel. Center or pull back to coast. |
| LT | Apply the front brake. |
| RT | Apply the rear brake. Squeeze harder to break traction. |

The on-screen hints show direction, pedal or sprint, compression and both brake pressures. A or D on the keyboard overrides stick steering, including A+D for straight ahead. Moving the left stick sideways overrides pointer steering. Either trigger cuts drive and pump gain. A shared pump releases when the last click or Space is up. Disconnecting while compressed discards the controller hold without sending a release. After a pause or focus change, return the controls to neutral before riding again.

**Experiment, 28 December 2026.** Each stick axis ignores the first 12% of travel. The right stick reaches W effort at 80% forward and requests 125% at 90% or more. Each trigger ignores the first 4% and scales the remaining travel to full pressure. The first connected pad with the browser's standard mapping supplies input. The keyboard and pointer remain available if gamepad access is unavailable. See [bike response](PHYSICS.md#xbox-controller-experiment--28-december-2026).

## Keyboard baseline

| Key | Rider intent | Release |
|---|---|---|
| A / D | Steer left / right and build lean | Center the wheel and stand up progressively |
| W | Pedal in a low stance | Coast and sit up |
| S | Brake both wheels | Continue rear braking if Shift is held |
| Either Shift | Brake the rear wheel only | Let the tire spin up and regain grip |
| Space | Compress to pump or hold through a jump to scrub | Release on green to pop a jump. Elsewhere, unweight for the next stroke |
| R | Restart the test run | No repeat while held |

Hold W to pedal from a stop and keep applying power at speed. The rider automatically levels the cranks under braking, in a deep carve, during a pump and in the air. Holding W resumes pedaling once clear. A+D centers the steering. Both brakes cut pedal power. S takes priority over Shift. On focus loss, pause and clear held keys and pending pop. Do not fire a hop when focus returns. Prevent Space scrolling only during active play.

**Carve 11 experiment, 26 December 2026.** Load Space before the final 5 m of the tabletop or gap. Release while the compression bar reads **Release to pop**. **Pop set** confirms the release until the bike lifts. Pressing Space again before launch cancels the pending pop. Holding through takeoff scrubs. The window opens at 205 m and 346 m and closes as the wheels leave the ramp. Releasing on rollers, drops or in the air adds no lift. Keep **Hop on release** off for this mode.

**Carve 09 experiment, 26 December 2026.** Shift is optional and does not start a ride on its own. A short tap while turning lets the rear slide out while the front keeps steering. Try 0.2 s on the entry to the 70 m right. Release Shift and steer into the next turn to catch the slide. Holding Shift longer scrubs more speed. The HUD highlights the active brake.

**Tuning → Pause** freezes the current ride, including any active compression. Adjust settings or mark a favorite during the pause. Closing the panel or switching tabs preserves the pause. **Resume** clears stale keys and pending compression. Press riding keys again to continue.

**Carve 04 experiment, 23 December 2026.** At walking speed A and D turn the bars while the bike stays nearly upright. A short tap at speed makes a fine correction. Holding the key builds a carve. A direct reversal takes 0.10 s to unwind full steering. Releasing both keys takes 0.20 s. The automatic pedal boost tapers out at 37.8 km/h and S cancels it immediately.

**Rhythm 02 experiment, 23 December 2026.** Press near the crest and release in the trough. A fresh compression stroke can add forward speed. Holding through successive rollers stays low. The old charge-and-hop action is isolated behind **Tuning → Hop on release** for comparison. A separate hop key remains an open question.

## Desktop trials

Open **Tuning → Controls** or click the current mode beside Tuning. Use the illustrated bars to test the pointer without sending anything to the bike. The preview works during a manual pause. **Keys** disables pointer input. Every mode accepts all riding keys.

Click the trail and release to engage the pointer. The white tick marks neutral steering. The lime dot shows the applied direction and amount. **Esc** frees the pointer. When the browser denies pointer lock, leaving the canvas also ends control. Pause, focus loss, restart and finish discard held pointer actions.

### Mac trackpad

Slide one finger left or right to steer. Push it toward the top to pedal. Press and hold the trackpad to compress for as long as you hold the click. Release in the green zone to pop. Hold through the lip to scrub.

| Trial | Steering | One finger forward | One finger back |
|---|---|---|---|
| A · Position | Hold the turn by staying off center | Pedal while forward of neutral | Coast at center, brake past center |
| B · Gesture | Flick to steer, then let the turn fade | Pedal for one second per stroke | Brake briefly |
| C · Hybrid | Sweep into turns with gradual recentering | Keep pedaling while steering | Return to coasting |

Slide **two fingers sideways** to steer and skid the rear. The last deliberate horizontal scroll holds the rear brake for eight physics ticks, about 0.13 s. Reversing changes direction. Moving two fingers down brakes both wheels. Moving them up briefly pedals. Diagonal strokes use the dominant axis. A held pedal request resumes when the brake clears.

The game uses [pointer movement](https://www.w3.org/TR/pointerevents3/#the-pointerevent-interface) for one finger and [wheel events](https://developer.mozilla.org/en-US/docs/Web/API/Element/wheel_event) for two. A browser cannot measure the finger's distance to the physical top edge. In Hybrid, slide back to coast even if you lifted your finger. Try **Natural scrolling** if two-finger turns go the wrong way. Scroll inertia and system gestures vary by device.

### Mouse

Use the same horizontal steering. In Position and Gesture, moving forward pedals and pulling back brakes. Gesture also recognizes a quick down-up pump. A sustained pull stays a brake. Hybrid leaves speed to W and S. In every mode with pointer control, left click holds compression and right click brakes both wheels.

### Combining inputs and tuning

A or D overrides pointer steering while held. A+D centers it. S and right click have priority over rear braking. Either brake cuts pedal power. If Space and click overlap, compression releases when both are up.

Under **Fine-tune controls**, adjust sensitivity, smoothing, dead zone, recenter rate and vertical inversion where applicable. **Pump window** sets the mouse gesture timing. **Reset this device** resets only the selected profile. Browser storage keeps these experiments separate from bike and camera favorites.

## Comparison method

Run keyboard as a reference. Give each candidate one practice lap and three measured laps. Use A/B/C on one device and C/B/A on the other, then rotate order on a repeat session. Record device, median clean time, missed turns, accidental actions, hand repositioning and comfort. Use ten consecutive turns as the endurance check. Prefer the scheme that keeps riders in rhythm, even if another produces one faster lap.

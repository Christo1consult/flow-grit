# Flow/Grit
**Desktop browser downhill racing · Milestone 0.5 · Xbox controller · 28 December 2026**

A good run feels like one continuous movement. Pedal down the straight, ease off before the berm, link the next turn, pump the rollers and stay low over the tabletop to beat your time.

## Start here

Ride **Flow trail 10**, a 480 m descent that loses 88 m in about 30 seconds. Five linked berms lead into rollers, a rock garden, one tabletop, crossing roots, switchbacks and a second garden of granite ledges. Clear a 6 m gap before the lower turns and final drop. **Carve 11** adds a timed bunny hop to the tabletop and gap. The **Chase 01** camera looks into turns, rolls with the berms and lifts as the trail falls away. See the [jump checks](docs/PLAYTEST_17.md), [contact checks](docs/PLAYTEST_16.md) and [drift comparison](docs/PLAYTEST_15.md).

From the project root run `npm ci` and then `npm run dev`. Open the printed loopback URL in a desktop WebGL 2 browser. Tested with Node 26.13.0, npm 11.20.0 and Google Chrome 159 on macOS arm64. The game runs locally without credentials or services.

The [full branch trial](docs/PLAYTEST_24.md) keeps each tree's detailed branches and needles visible as you approach. Watch the fir beside the gap at 350 m. The 5 m lime release zones still mark both jumps. Compare the earlier [forest and ground cover](docs/PLAYTEST_23.md), [branch detail](docs/PLAYTEST_22.md), [deep grove](docs/PLAYTEST_21.md), [redwood grove](docs/PLAYTEST_20.md), [Sierra trial](docs/PLAYTEST_18.md) and [motion checks](docs/PLAYTEST_19.md).

The [Flow/Grit Evolution film notes](docs/PLAYTEST_24.md#film) describe how one 32-second descent was filmed across five stages of the game. The video export stays local.

### Xbox-style controller

Connect the controller, focus the game and press **A** to start. The on-screen hints switch automatically when the browser detects a standard gamepad. The bindings are also in **Tuning → Controls → Xbox controller**. All pointer modes and **Keys** support the controller.

| Control | Action |
|---|---|
| Left stick | Steer left or right. Push forward to load the front wheel or pull back to load the rear. |
| Left stick click | Hold to compress. Release on green to pop, or stay compressed through takeoff to scrub. |
| Right stick | Push forward to pedal, all the way to sprint. Center to coast. |
| LT / RT | Squeeze the front / rear brake independently. Either brake cuts power. |
| Y | Return to the top and clear the clock. Press A to ride again. |

After a pause or tab switch, center both sticks and release the buttons and triggers. See [controller behavior and experimental values](docs/CONTROLS.md#xbox-style-controller) and [ride checks](docs/PLAYTEST_25.md).

### Mac trackpad

Click the trail once, release, then push one finger toward the top of the trackpad to pedal. The experimental **Hybrid** default holds power until you slide back to coast. Move sideways to steer. Hold the click to pump, then release on green to pop. Slide two fingers sideways to steer with the rear brake on. Press **Esc** to free the pointer.

Click the current mode beside **Tuning** or open **Tuning → Controls**. Try the gestures over the handlebars without moving the bike. Select **Position** for sustained turns, **Gesture** for quick flicks or **Hybrid** for gradual recentering. If two-finger turns go the wrong way, match **Fine-tune controls → Natural scrolling** to macOS. Mouse and trackpad settings save separately. See [controls](docs/CONTROLS.md) for details.

### Keyboard

The keyboard works in every mode. Choose **Keys** to disable pointer input.

| Key | Action |
|---|---|
| W | Hold to pedal. Release to coast and sit up for faster turn-in. |
| A / D | Steer left / right. Tap to correct the line, hold to carve. Both together unwind steering. |
| S | Brake with both wheels. Takes priority over W and Shift. |
| Shift | Brake the rear wheel only. Tap either Shift key in a turn to kick the rear out. |
| Space | Pump rollers by pressing at the crest and releasing in the trough. Hold through a jump to scrub, or release on green to pop. |
| R | Restart from the ready position. The tuning settings stay in effect. |

The rider balances automatically and levels the pedals when pumping, carving hard or airborne. Keep W down to resume pedaling as soon as the bike is ready. The timer starts at the checkered gate. The finish shows average speed over 480 m and speed at the line. Riding beyond the shoulders or turning around returns you to the trail with the timer running. Leaving the tab pauses the game and clears held controls. Press keys again on return.

From 40 to 142 m the trail goes left, right, left, right, left with roughly 20 m between berm peaks. Turn into the lighter groove on the high side. Release A or D through the trough and load the opposite wall. The dark inside dirt scrubs speed. Open **Tuning** to compare the **Berms 40–148 m** split, speed at 40 and 120 m, line at 131 m, exit speed at 148 m and peak slip. R clears the readings.

Try linking the 70 m right to the 90 m left with W held. On the next ride, tap **Shift** for about 0.2 s at 65 m with D down. Release the brake before steering left. Both brakes interrupt pedaling. Keep W held to resume automatically. In **Tuning → Carving**, **Rear drift ×** starts at 1. Try 1.5 for a longer swing or 0 for the previous tire response with your other settings intact. **Slide** shows the angle between the bike and its direction of travel.

**Tuning → Carving → Berm carry ×** controls the extra support and automatic compression on firm banks and the cost of cornering on loose dirt. Start with 1. Set it to 0 to compare the old behavior while keeping your other settings. Try the smoother right-to-left route through the first rocks at 175–195 m and left-to-right at 307–329 m.

Look for **DROP** signs at 32, 142 and 450 m. Orange posts mark jump takeoffs and white posts mark the start of each landing. The tabletop at 210 m has a solid deck. For the gap at 351 m, straighten up after the granite and aim for at least 55 km/h on the approach. Hold W through both jumps. No Space input is needed. A missed gap returns you to 280 m with the clock running.

To bunny hop, hold **Space** on the ramp. The lime stripe starts the last 5 m at 205 m on the tabletop and 346 m on the gap. Release over the paired chevrons while the compression bar says **Release to pop**, before the wheels lift at the orange posts. Try loading at 202 m and releasing at 207 m on the tabletop. Keep holding through takeoff to scrub. **Tuning → Lip pop · m/s** adjusts lift. Set it to 0 to disable the hop. The separate **Hop on release** option restores the original preload and hop behavior.

In **Tuning → Carving**, **Bank support** sets the base response to the bank. **Fast bank gain** adds support above 41 km/h. Set it to 0 to compare the same bank without the extra support. **Bank** shows the signed contribution from the ground in g. **Steer** shows the front wheel angle and **Lean** shows the lean requested by steering. **Frame** reports the angle drawn on screen. In **Tuning → Bike**, **Handling lean** sets the steering limit (55°). **Visual lean** caps the bike and rider animation (30°), including the contribution from the berm. Adjusting the visual cap leaves steering, tire forces and the camera alone.

**To upright** sets the time to unwind a full turn on a direct reversal. **Center gain** controls how quickly a turn starts. Higher **Tire lag** makes both tires build turning force more slowly. **Front tire grip** starts at 1.26 and **Rear tire grip** at 0.40. Lower rear grip for earlier slides. Raise **Countersteer** to catch those slides sooner. Lower **Drift drag** to carry more speed when the rear slides more than the front. Braking restores full drag from slip.

**Tuning → Suspension → Stable contact** starts on. It follows your direction of travel across a bank and lets the wheels extend over small dips with **Active springs** on. Try short steering corrections at 283–290 m and 307–329 m. Toggle **Stable contact** off to compare the previous response while keeping your other adjustments.

Watch **Travel F / R** in millimetres. With **Active springs** on, diving into a turn on the brakes loads the fork and leaves less rear grip. Raise **Spring rate** for less sag at both ends. Raise **Rebound damping** to slow extension, or lower it if the bike stays compressed between rollers. In **Bike**, set **Pedal boost** to 0 to compare the rollout or turn off **Wheel steering** to try the older lean model.

**Load Carve 10** restores the prior pump and scrub setup. **Load Carve 09** restores the original loose rear setup. **Load Carve 08** restores the earlier tire response. **Load Carve 06** turns **Berm carry ×** off. **Load Carve 05** restores 54° handling with a 38° visual cap. Earlier presets remain available. **Restore defaults** returns to Carve 11 with Chase 01 and clears saved overrides. A single grip setting saved in an older browser session carries over to both tires.

In **Wheel contacts**, cyan dots indicate contact and pink dots show the ground below a lifted wheel.

## Try the FPV chase camera

Open **Tuning → Camera**. Ride through the 131 m left turn and look past the DROP sign, then watch for the white landing stripe as you approach the 351 m gap.

- **Horiz. FOV** spans 75–180° and starts at 140°. Above 120°, the lens compresses the edges to keep the rider readable. Below 120°, Chase 01 backs away to leave more room for the trail.
- **Bank cap** sets the maximum camera roll on a berm. It starts at 25° and ranges from 0° to 30°. Flat turns stop at 10° or your lower setting. Set it to 0° for a level horizon.
- **Flat delay** waits 0.40 s before the camera rolls on a flat turn. Try 0–0.40 s. On a bank, the delay shortens and roll responds faster. The delay only affects camera roll.
- **Motion blur** controls streak length from 0 to 2 and starts at 1.5. **Blur area** controls how far the effect reaches in from the edges. At 61%, the middle 39% of the width stays clear at screen center. Raise it toward 100% for more coverage. Zero on either control turns blur off.
- **Chase 01** controls camera movement independently of FOV and blur. **Look ahead** changes how far the view leads a turn. Start with 0.65 s, a 1.9 m base distance and 0.55 m height.
- **Reset camera** keeps bike adjustments. **Load Chase 01** recalls the earlier Carve 07 settings with a 136° lens and a level horizon. **Load Carve 07** loads the complete Milestone 0.2 preset with the 120° view and no blur.

## Pause and playtest feedback

Use **Tuning → Pause** to freeze the bike and clock while adjusting settings. Returning from another tab keeps the ride paused. Click **Resume**, then press any riding keys you want to hold again.

On the local development server, changes survive reloads in the same browser. **Saved locally** confirms a record reached the project. **Mark favorite** flags an exact setup so it can be reviewed even after more changes. It leaves the defaults alone.

Run `npm run feedback` to see the latest favorite and 12 recent events. The Git-ignored `.playtest/feedback.jsonl` stores each setup, changes from defaults, track, timestamp, ride ID, distance, time, speed and reset count at tuning changes, favorites, starts, restarts and finishes.

### Debug steering on a test ride

Local development rides log W, A, S, D, either Shift, Space and R automatically. They also record changes to applied steering, weight, pedal effort, brake pressure and compression. The log excludes device identifiers, cursor coordinates and gestures in the practice area. **Tuning** shows **Ride controls logged locally**. Ride until the issue appears, then restart or pause to save the last batch immediately.

- Run `npm run inputs` for the latest recorded controls. Use `npm run inputs -- <rideId>` with an ID from `npm run feedback` to inspect another ride.
- **↓** and **↑** show individual presses and releases. **→** shows the controls the simulation received on the next 60 Hz tick. A tap marked **between ticks** can leave steering unchanged. **center (A+D)** means both directions were held.
- Compare time since the first control, race time, distance, speed, front wheel angle, lean and slide. A **recovery** marks the last trail position before the reset. The next sample shows the new position.

The separate `.playtest/inputs.jsonl` stays local and outside Git. Only game controls accepted during a ride are recorded. Text entry, key repeats and unrelated keys are excluded. Pausing or losing focus clears held controls. Browser tests use disposable logs. Production keeps control preferences in browser storage. Bike tuning lasts for the session and recording is off.

## Checks

| Command | Checks |
|---|---|
| `npm run typecheck` | TypeScript for game and tests |
| `npm test` | Fixed-step rides, input, ground contacts, race rules, tree clearance, needle and leaf geometry, hillside detail and 30/60/120 FPS comparison |
| `npm run build` | Vite production bundle in `dist/` |
| `npm run test:browser` | Playwright starts a separate loopback server and uses installed Chrome for a real-time ride, focus, tuning, result, reset and console checks |
| `RETINA=1 npm run test:browser` | Repeat at device scale 2 with a 2160 × 1350 drawing buffer in a 1440 × 900 window. Both runs report average FPS, fewest frames in a rolling second, 95th percentile, 99th percentile, longest interval and intervals over 25 ms. |
| `npm run test:controls` | Isolated Chrome checks for desktop controls and a full simulated gamepad ride, including analog input, focus loss, disconnect and restart |
| `npm run test:scenery` | Build and ride the production scene in Chrome with WebGL context restoration, simulated single-sample rendering, three missing maps and a full set of corrupt maps |

Use `HEADED=1 npm run test:browser` to watch Chrome. Set `LINE=high` or `LINE=low` to try each bank line and `SNAPSHOTS=1` for track captures in ignored `test-results/`. For performance comparisons run one browser at a time with snapshots off. Browser runs use keyboard events timed from the displayed clock. The tick-accurate reference is in [tests/ride.ts](tests/ride.ts).

## Flow/Grit skills

Use these [repo skills](.agents/skills/) in Codex from this project. Each works from the current track and experimental preset.

| Skill | Example request |
|---|---|
| [$bike-handling](.agents/skills/bike-handling/SKILL.md) | Why do short steering taps feel slow when tucked? |
| [$trail-design](.agents/skills/trail-design/SKILL.md) | Check how much time each line leaves between the last berm and the drop. |
| [$game-playtest](.agents/skills/game-playtest/SKILL.md) | Run all three lines and report the first place a rider could get stuck. |
| [$chase-camera](.agents/skills/chase-camera/SKILL.md) | Check whether the catch is visible before takeoff on the low line. |
| [$threejs-performance](.agents/skills/threejs-performance/SKILL.md) | Compare frame pacing before and after adding trees. |

Run the same diagnostics directly from the project root.

- `node --import tsx dev/ride-report.ts` shows three fixed-input rides, corner speeds, slip and flights. Append one numeric setting and value, such as `centerGain 1.35`, for a baseline, variant and baseline repeat in memory. A recovery or timeout stops that line and gives a nonzero exit. The scripts hold W and use A/D.
- `LINE=low node --import tsx dev/sightlines.ts 131 136 139 141 143 147` captures the first frame at each whole-metre marker in a new `test-results/` directory. Choose `center` (default), `high` or `low`. Chrome uses a fresh profile, a disposable log and controlled frame timing. Use `npm run test:browser` for real-time FPS.
- `node --import tsx dev/sightlines.ts 1 22 70 141 175 196 209 238 315 350 471` checks lighting, rock lines, jump markings and the finish from the default chase view.
- `node --import tsx src/view/sierra/bake.ts` rebuilds the four mountain maps from the ridge shapes and sun direction in `src/view/sierra/relief.ts`. It requires `cwebp` on your PATH. The maps ship with the game, so playing and building need no bake.

## Project map

| Question | Read |
|---|---|
| What makes a run fun? | [Game design](docs/GAME_DESIGN.md) |
| Which choices are settled? | [Decision record](docs/DECISIONS.md) |
| How does each input work? | [Controls and comparison protocol](docs/CONTROLS.md) |
| How should the bike behave? | [Physics and camera](docs/PHYSICS.md) |
| How do we build it? | [Architecture](docs/ARCHITECTURE.md) |
| What ships first? | [First sprint](docs/SPRINT_01.md) |
| How do we evaluate a change? | [Playtest sheet](docs/PLAYTEST.md) |
| What comes later? | [Roadmap](docs/ROADMAP.md) |
| What has shipped? | [Change history](CHANGELOG.md) |

Use **Flow/Grit** on screen and **flow-grit** for directories and package names. The 480 m test track is a development tool. The demo targets two separate runs of roughly two minutes each.

## Repository and credits

The public repository is [Christo1consult/flow-grit](https://github.com/Christo1consult/flow-grit). Only the owner's personal account `Christo1consult` may be used for GitHub. Verify account, repository ownership, visibility and authorization before any push.

The geometry, markings and UI artwork are original to this project, authored in `src/view`, `src/tracks`, `src/ui` and `index.html`. Codex created the Sierra ridge generator and its four WebP maps, tree and brush artwork, rider kit, bike finishes, signs and dust for Flow/Grit. No separate license has been granted for original project artwork.

Seven ground and granite maps and two bark maps come from Poly Haven under CC0 1.0. See [sources, authors and license](src/view/soil/CREDITS.md). National Park Service footage was used only for visual reference. It is excluded from the game.

For Carve 05, Codex authored the bike and rider in [downhill.ts](src/view/downhill.ts) and [athlete.ts](src/view/athlete.ts), and the procedural dirt, shoulder details, lighting and tire spray in [soil.ts](src/view/soil.ts), [course.ts](src/view/course.ts), [view.ts](src/view/view.ts) and [dust.ts](src/view/dust.ts). These are original Flow/Grit assets under the same project terms.

For Flow trail 09, Codex created the rock and root relief, jump faces, signs and valley silhouettes in the track and view source under the same project terms.

For Flow trail 10, Codex created the sculpted crossovers, worn bank surfaces, fractured granite and loose fragments in the track and view source under the same project terms.

For the pointer trials, Codex drew the [handlebars](src/ui/bars.svg) and [control icons](src/ui/controls.ts) specifically for Flow/Grit under the same project terms.

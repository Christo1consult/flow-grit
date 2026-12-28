# Proposed technical architecture

Use TypeScript, Vite, Three.js, Rapier 3D and lil-gui. Keep gameplay local and browser-based. Use a lockfile and document the runtime actually tested. No services or credentials are needed to ride.

| Area | Responsibility |
|---|---|
| src/input | Turn device events into normalized steer, pedal, brake, load and single-use release/reset events |
| src/sim | Fixed-step clock, contact queries, bike state and rider assists |
| src/tracks | Generate a visible surface, collision triangles, landmarks, gates and safe recovery poses from one description |
| src/view | Render interpolated poses, rider articulation and chase camera |
| src/race | State transitions, gate order, timing, clean-feature events and flow |
| src/ui | HUD, results, retry, input selector and isolated pointer practice area |
| src/debug | Presets, live sliders, contact display and telemetry |
| dev | Loopback playtest logging and local feedback reader |
| tests | Scripted rides, input transitions, race rules and browser checks |

## Update contract

Use meters, seconds and radians internally. Display speed in km/h. Initialize physics before enabling play. Start with a fixed 1/60 second step. Sample continuous inputs per step and consume edge events exactly once. Run bounded catch-up after slow frames, interpolate poses for rendering, and pause on backgrounding. Flag lost simulation time during a measured test.

Rapier may supply queries and collision response. Give a single system ownership of chassis movement and gravity. A custom controller must not integrate the same force twice. The camera reads poses and cannot modify them.

Use monotonic elapsed time for racing, excluding explicit pauses. Detect crossings with the segment from previous to current position so a fast bike cannot skip thin gates. Require forward traversal and the correct route. Store separate best time and best flow per course revision. Keep experimental tuning runs apart from standard records. Fall back to session-only results if storage is unavailable.

## Sierra rendering

`trailSoil` starts with the full Rapier ribbon, including the recovery shoulders and refined rock gardens. Only the renderer appends distant slopes. Trees and outcrops sample the same slope strips. The regression checks in `tests/scenery.test.ts` compare every original position and triangle index and check both joins.

The texture coordinate across the bank accounts for the longer outside arc. The renderer estimates curvature from the change in heading over three metres. The original offset and distance along the trail still locate the ruts, embedded rocks and the contact map. The loose chips use one generated 512 × 512 texture. Its red and green channels hold the facet slope, blue holds contact darkening and alpha holds coverage. Mipmaps filter these together.

The ground samples the existing sun shadow map at the surface and about 2.5 m toward the sun. It uses a wider sample pattern for the more distant occluders. The split assumes the current 95 m light volume. The shader adds a little skylight to shaded ground and warm reflected light on steep banks. All other receivers keep Three's standard filter.

The renderer loads local WebP maps alongside ground creation. A missing ground map uses a neutral texel, and a missing mountain layer drops out. The browser console identifies each failed file. The four ridges use world-space parallax and a shared sun direction. Rebuild their textures after changing the light direction or relief. See the [bake command](../README.md#flowgrit-skills) in the project diagnostics.

The rider, contact shadows and spray use the interpolated pose. Contact debug dots still mark physics probes. The lens uses the scene depth for local shading and motion blur with the existing Chase 01 settings. The course, materials and effects own their own repeatable random streams. No visual effect supplies input to the physics step.

For each wheel the view projects the contact normal onto the steered wheel plane. It uses the center tread or outer shoulder to estimate how far to move the drawn axle within the remaining suspension stroke. An unloaded wheel can only compress to clear terrain. The view solves both endpoints of the fixed step before interpolating the offsets, so a change of contact state cannot switch the full correction on halfway through the frame. The frame, camera and physical contacts remain independent of these offsets. Pedal platforms rotate about their spindles with the boot soles.

The rider and the equipment test both use `placeBoot` to position each boot relative to its pedal. The test casts rays through the vertices of the pin tips into the tread on each side at three heel angles. The slight overlap represents the pins biting into rubber. These details have no collision shapes. The reflection map for the equipment is generated once at startup.

The cockpit supplies grip positions and bar orientation to `placeGlove`. Both index fingers follow the brake blades through steering and frame pitch. The rubber shader flattens blocks near the supporting plane using the drawn wheel position and suspension stroke. It leaves the rim alone and disables deformation off the ground. Contact shadows change with stroke. Neither effect moves a hub or changes grip.

The kit keeps a base layer of stains. Its texture stores a second spray pattern in alpha, applied once at startup to preserve colour precision. A scalar grows with estimated rear travel on the ground and grows faster under skid. It holds in the air or during pause and clears on a new bike. No terrain queries or texture uploads are needed during a ride.

Each wheel's spoke coverage and rubber filtering share the change in that wheel's angle across one physics tick. A locked rear tire remains sharp while the front can still spin. The rider model smooths pitch, saddle height, loading, lean and gaze independently before solving the limb joints against the bars and pedals. These filters use render time, hold on pause and reset on cuts. They never feed the bike or camera.

During course assembly, garden chips use the existing ground query to find the height and normal of each refined face. This adds no colliders or per-frame queries. Distant pines and their ground shading share a woodland density field outside the shoulders.

Shoulder stones tilt with the triangle below them. The grade and a patch of seeded noise determine how far each one sinks into the dirt. After the original placements, `shoulderProbe` samples neighboring fragments and low grass between station rows, rejecting the riding line and both course ends. The grass shader fades individual blades earlier than the wider sprays using viewing distance in plant heights. Atlas color is corrected before the distance fade.

The trail material uses the existing firmness, bank and stone relief attributes to place tire wear, gravel, granite fractures and loose soil. An ambient occlusion strip follows the same cross-track and distance coordinates as the trail. Its height is capped at 8,192 rows and the GPU texture limit. Each chip covers at least one sample radius and loses opacity in proportion to the area added by widening it. The shader uses a coarse mip to gather pine litter around trunks and stones. The cut faces use three blended projections in world metres. The slope of the triangle determines where the rock stops.

At load time `fallen-wood.ts` indexes the rendered triangles by trail station. Branches follow those triangles outside the riding line and share the trunks' bark maps. Nearby fragments use one indexed draw range per view and fade into the ground before the range advances. The four raised roots on the trail are a separate part of the shared riding mesh. The shader uses their cross section to place split bark and worn wood.

Near the riding surface, mature trees have curved roots fitted to a slope sampled at planting time. The roots share the trunk buffers and shorten near potential outcrops. Their shape uses the existing seeded trunk ridges so later trees and stones keep their positions. Distant foliage and its ground use distance from the eye for haze.

The forest reserves positions just outside the shoulder for mature redwoods and gives the warning signs extra room. Smaller trees and boulders then fit between the trunks. The generator checks the nearest packed edge and highest bank within reach before extending roots or low limbs. It samples the ground once during construction to seat exposed roots on steep banks. The trunk, exposed roots, broken limbs and fallen wood share a [scanned bark diffuse and normal pair](../src/view/soil/CREDITS.md). Grain scale, twist and moss vary by trunk. A separate pass plants patches of ferns and grass after the original shoulder placements.

To make openings through multiple layers of canopy, the generator finds paths between trunks along the direction of sunlight. It shortens branches entering these openings and trims the ones pointing into neighboring redwoods. Nearby branches carry a tapered wooden stem, a raised ridge of needles and several independently angled side shoots. All of this happens before the first frame. Each group shares one wood mesh and one foliage mesh.

`forest.ts` samples each low fork's tip against points above the trail. A long branch can qualify even when its trunk sits farther back. The bark rings and fork attachments follow the same bend. `close-needles.ts` grows shoots along the wood using separate random sequences for the two scales of detail. `needle-spray.ts` builds two indexed meshes with folded blades, one with paired ranks and one with spirals. Both scales stay attached to the parent stand through its full visible range.

At startup, `needle-tuft.ts` projects those two meshes onto a texture at two angles each. Four folded shoots with independent orientations carry the filtered needles on the larger branches. Each spatial group shares a mesh. The shoots receive shadows and the larger branches cast them. The needle shaders keep texture samples within the current tile at shallow angles. Individual blades use centroid interpolation to limit bright speckles on partially covered pixels.

Long branches sag before their tips turn up. Side shoots grow from different points along the bend. The full branch mesh stays intact. For the individual needles, `trunk-occlusion.ts` projects rectangles inside nearby trunks. A single rectangle must hide the entire sphere around a shoot to omit it. Visible shoots are packed into an instance buffer from immutable transforms and colors, so a reveal restores the same needles in the same order.

`hillside.ts` instances four forms of fir and redwood. Each has a tapered trunk and tiers of branches around it. A sweep along the sunlight direction records how far up each trunk its neighbors cast shade. All tiers disappear together with the trunk in the fog. The range accounts for tree height.

`forest-cell.ts` tests static bounds against each half of the wide lens. Layer 0 draws cells crossing the seam in both views. Layers 1 and 2 draw cells visible in just one half. A single camera uses layer 0. Only instances that do not cast shadows use this optimization. An unfocused preview at rest stops drawing after one second. Focus, movement, a camera reset, a resize or context restoration resumes rendering.

`course.ts` plants sedges and young ferns around established colonies and samples the shoulder under each patch of sorrel. `verge-plants.ts` builds the three fern forms, shrubs, grass and folded sorrel leaves. Each layer fades from its planted point. `verge.ts` uses the minimum distance to the patch to shorten its draw range after the nearest blades have faded. The shadow pass uses the supporting fronds and stems.

At setup the lens picks four or two MSAA samples supported by both its color and depth buffers. The tree, brush, valley and ridge materials use alpha to coverage to preserve partial coverage at silhouettes. Three applies its own cutoff to foliage shadow maps. If neither count is available, the lens disables alpha to coverage before shader compilation so the single-sample pass uses hard cutouts. The canvas size and projection stay the same.

The lens gathers a motion hint from the nearest and average inverse depth for each 4 × 4 tile. The remaining three channels hold sunlight sampled along the viewing ray in three 8 m sections between 2 and 26 m. The gather pass uses the sun's existing shadow map and runs even at rest. Each camera half projects the light direction into its own view. The full-resolution pass filters along that direction and compares light across it to pick out thin beams in shade. It stops the light at the first surface and averages the lit distance along the same shutter path as the passing branches.

For motion blur the shader checks two points in each direction along the projected movement of a near object. This lets a branch streak across gaps in its silhouette. Only the motion vector uses the nearer of the estimate and the original depth. The scene and contact pass keep full resolution. On WebGL context loss the lens releases both render targets and stops binding them until restoration.

## Local tuning feedback

The desktop controller reads pointer displacement, clicks and trackpad scroll. Motion filters advance on physics ticks. The practice area owns a separate controller and clock. Mouse and trackpad profiles live under `flow-grit.controls.v1` in browser storage, independent of playtest settings.

`src/input/gamepad.ts` polls the first standard gamepad on each active physics tick. It merges the controller with keyboard and pointer input before the simulation step. Only the adapter reads device axes and buttons. The simulation receives an optional start edge, signed weight shift, pedal effort and separate brake pressures alongside the desktop controls. Local traces record these effective values without controller identifiers.

The development client stores overrides in browser storage. The same slider bounds validate restored settings and incoming log entries. The loopback preview accepts same-origin JSON with fixed log paths. The 4 KiB summary endpoint stores settings and ride measurements for start, restart, finish, tuning and favorite events in `.playtest/feedback.jsonl`. Browser tests supply a temporary directory. Production omits the logging client and server.

The keyboard adapter reports accepted game control changes before the next physics step. During local rides, `src/debug/input-trace.ts` pairs these with the effective input on the following step, including the end of a one-tick Space release. Changes to applied pointer controls also produce samples, including steering from −1 to 1. No pointer coordinates are collected. Each sample stays in effect until the next one. Press and release ticks count completed steps. Sample ticks identify the step that consumed the input. Elapsed milliseconds start at the first retained control and include pauses. Race time follows the gate clock.

The client posts batches of up to 32 records to `/__playtest/inputs` within 250 ms and flushes on pause, focus loss, restart, finish or page exit. The server validates the game key list, event shapes and numeric fields within a 16 KiB limit. The separate `.playtest/inputs.jsonl` uses the summary ride ID and per-ride sequence numbers for ordering. A failed write reports **Input log incomplete** in Tuning. Recording never blocks a physics step.

## Project commands

| Command | Required outcome |
|---|---|
| `npm run dev` | Local preview with visible URL |
| `npm run feedback` | Latest local favorite and 12 recent records |
| `npm run inputs` | Latest local ride controls and corresponding steering response |
| `npm run typecheck` | TypeScript validation |
| `npm test` | Noninteractive simulation and race tests |
| `npm run build` | Production bundle |
| `npm run test:browser` | Load, ride, reset, check console and verify finish |

Use a lightweight test runner and browser automation compatible with the environment. Capture track revision, tuning preset, input script and frame pacing for regressions. Keep developer controls outside the gameplay key map.

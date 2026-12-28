# Sierra light and trail visibility

26 December 2026 · Desktop · Flow trail 10 · Carve 11 · Chase 01

**Rider question** — Coming out of the granite steps at speed, can you pick out the far landing before reaching the lime stripe at 346 m?

Keep the usual handling and camera settings. Try the shaded high bank at 53 m, the two ways through the granite at 175 m and the approach from 315 m to the gap. The first lime stripe still marks the last 5 m of each jump face. No new route or control choice is required.

## What changed

The afternoon sun, sky and reflections share a direction with shadows baked into the distant granite. Four ridges move in parallax. The forest uses flared trunks, individual sprays of needles and lighter geometry at distance. The valley starts outside the recovery shoulders. Tree spacing and outcrop sizes account for each other.

The surface blends [CC0 scans](../src/view/soil/CREDITS.md) with slope, compression lines and the existing rock and root relief. Raised terrain casts shadows. Signs and both jump cues follow the same stations as before. The rider and bike keep their joint motion and gain textured fabric, guards, painted metal and tread. Dirt fragments follow the slide direction. The renderer interpolates their launch point and the tire shadows with the frame.

## Comparison method

We adapted the independent comparison loop in the [original Claude of Duty brief](https://github.com/mshumer/Claude-of-Duty/blob/main/prompt.md) and [Gauntlet description](https://somethingbig.ai/gauntlet-loop). The visual references came from the National Park Service’s [Yosemite footage](https://www.nps.gov/media/video/view.htm?id=A45A7B7C-295C-4718-B5FA-FE30882C291F). The 62, 124, 186 and 248 second views helped judge granite fractures, distant forests, light under the trees and haze. The video stays outside the game.

Eight specialists worked on the horizon, trees, ground, roadside vegetation and stone, signs, rider, bike and spray. The lead integrated lighting, terrain outside the shoulders and rendering. Reviewers saw unlabeled A/B pairs at the same physics tick with randomized candidate order. They recorded a visual verdict before inspecting the implementation. Each saw two locations and a real reference. Builders also checked one another’s renders.

All five first-round reviewers preferred the new scenery. Their realism scores were 6–7 out of 10, with 10 reserved for footage. All five identified the pale boulders lining the course. We grouped them into outcrops, varied burial, left longer openings and checked clearance against trunks. Three fresh judges preferred that revision to the first integrated pass. They found overly dark ground, a gray valley edge and a flat-looking gap wall. These prompted a softer sky fill, shared valley haze and timber bracing.

Subsequent checks removed repeated bands of contact shading at 110 m and reduced stretched shadows on the steepest banks. In the last comparison two of three reviewers preferred stronger definition on the granite ledges, while all three wanted some softening at the boundary with the dirt. The final material keeps face contrast and adds loose soil around the lower edges. The ratings are qualitative model judgments about specific intermediate frames. A rider still needs to assess visibility in motion.

The rider review also flagged the straight cliff edge at the tabletop. The first planting test made the edge look like a hedge. Smaller groups of scrub now break up the rim beyond the shoulder, with openings to see the valley. On the gap approach at 339 m the orange posts, release zone and white landing stripe remain visible together.

## Reproduce

From the project root, run `node --import tsx dev/ride-report.ts` for the fixed rides. Use the following capture for matching views.

```sh
LINE=center node --import tsx dev/sightlines.ts 1 22 53 70 110 141 175 196 209 238 282 315 339 350 393 449 471
```

Use `npm run test:browser` for wall-clock performance, `npm run test:controls` for the desktop inputs and `npm run test:scenery` for production asset and WebGL recovery checks. The replay, captures and browser checks use isolated state. The silent review clip uses one render per fixed step. Its frame rate measures the encoding timeline only.

## Ride invariants

The complete fixed-input reports were byte-identical before and after the visual changes, including speed, slip, flight and recovery data.

| Line | Time | Speed at 148 m | Recoveries |
|---|---:|---:|---:|
| High | 30.108 s | 59.48 km/h | 0 |
| Center | 30.473 s | 51.82 km/h | 0 |
| Low | 31.232 s | 44.82 km/h | 0 |

The rendering test compares all 58,195 rideable and recoverable vertices and all 113,288 triangles directly against the collision ribbon. It also checks the shoulder joins, signed lane values, finite attributes and contact interpolation. Separate deliberate changes to a vertex, an index and the left lane sign were detected.

## Desktop measurements

All 17 center captures landed on the same ticks as the originals. High and low captures reached the runout at 471 m. Both the ordinary and high-density runs used a 1440 × 900 Chrome 159 window on an M5 Pro. The renderer caps the display scale at 1.5. The table shows individual wall-clock runs. The last column gives the 95th percentile of frame times.

| Sample | Drawing buffer | Average FPS | Frame time |
|---|---:|---:|---:|
| Original | 1440 × 900 | 60.0 | 17.5 ms |
| Sierra | 1440 × 900 | 60.0 | 18.1 ms |
| Sierra, high density | 2160 × 1350 | 60.0 | 18.3 ms |

The scripted center ride finished in 30.47 s with zero recoveries at both resolutions. The separate tabletop pop queued and cleared the deck. The tests covered up to 180° horizontal field of view, tab switching, pointer lock, all three control schemes and keyboard-only riding. The production scene recovered from deliberate WebGL context loss with all 11 maps loaded.

## Limits

The forest still uses textured planes for distant crowns. Some silhouettes look repeated in stills, and fine needles can flicker against bright sky under peripheral blur. High-density rendering and the 11 WebP files make this heavier than the original. A missing map gives a flatter material or a missing ridge. Production Chrome startup was checked with one ground map missing, a missing ridge, corrupt image data and all maps unavailable. Each case reached the trail.

The light, density and color balance remain experimental. This trial covers desktop Chrome on Apple silicon. Safari, other GPUs, and physical trackpad feel remain unverified.

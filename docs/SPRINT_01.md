# Milestone 0.1 · The test track

**Goal** — Ride a repeatable 30–45 second descent and decide whether the second turn of an S feels natural. This is the first build, separate from the two-minute demo races.

## Build order

1. Inspect the folder. Initialize local Git if appropriate. Scaffold a vanilla TypeScript app without overwriting existing files. Add the dependencies and commands in [architecture](ARCHITECTURE.md). Keep local secrets and generated output out of Git.
2. Build a single wide, continuous ribbon of terrain with readable edges and forgiving runout. Color-code each section. Draw a simple two-wheel bike and articulated rider silhouette. Show wheel contact points on demand.
3. Implement the six keys, gravity, automatic drive, basic grip, progressive steering, bank support and a first grounded preload/release. Use simple recovery for now. Keep a dedicated restart that clears all transient state.
4. Add a damped chase view, elapsed time, speed, finish result and visible retry instruction. Start timing at the start gate. Freeze the result once. Expose lean, drag, grip, braking, pop and camera settings through a collapsible developer panel with restore defaults.
5. Run the checks below. Record the actual ride time and problems. Leave the playable preview available locally.

## Suggested layout

Start with 400 m and about 48 m of descent. At 40 km/h average the run takes 36 seconds. Adjust after riding. Distances measure progress along the trail.

| Chainage | Feature | Question |
|---|---|---|
| 0–60 m | Straight into a gentle sweep | Can I feel the tuck? |
| 60–145 m | Linked left and right turns | Can I switch edges without fighting the bike? |
| 145–205 m | Banked exit | Does terrain support both high and low lines? |
| 205–265 m | Three rollers | Can I find a rhythm? |
| 265–325 m | Rollable tabletop | Can I coast it, then pop it? |
| 325–370 m | Small drop and rough strip | Can I see the landing and recover? |
| 370–400 m | Clear finish and extra runoff beyond gate | Can I retry immediately? |

## Acceptance checklist

- [ ] Fresh load shows a rideable bike and the path ahead. No uncaught errors.
- [ ] A and D carve progressively. Releasing either unwinds lean. Two different lines through the berm are possible.
- [ ] At equal entry speed, W improves straight-line speed and S slows the bike. Automatic pedaling cannot override braking.
- [ ] Space charges on ground and releases once. A second airborne release gives no additional impulse.
- [ ] A rider can finish without pressing Space. A well-timed release changes the arc.
- [ ] R works midair, mid-turn and after finish. It clears timer, velocity, held charge, stale key events and camera lag.
- [ ] Switching tabs while holding a key causes no runaway input. Finish fires once per run.
- [ ] Replay identical tick inputs at 30, 60 and 120 render frames per second. Compare final poses at the same tick and investigate divergence above 0.1 m.
- [ ] Run type checks, tests, production build and a browser smoke test. Record device and measured FPS against the 60 FPS target.
- [ ] Hand off the URL, working controls, known limitations and a completed [playtest sheet](PLAYTEST.md) for checks actually performed.

Leave flow scoring, full crash animation, pointer trials, finished scenery, audio and both full courses for later milestones.

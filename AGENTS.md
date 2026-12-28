# Working on Flow/Grit

Read README.md, docs/DECISIONS.md and the current sprint brief before editing. Read the relevant subsystem document before changing its behavior. The owner's latest direction takes precedence. Update the decision record when direction changes. Keep tentative tuning values labeled as experiments.

## Ground rules

- Use multiple agents for improvements. Give each a distinct task and verify the integrated ride together.
- Preserve the six-key layout. The entire demo must be rideable without manual balance, gear selection or pitch control.
- Terrain can help a turn through contact forces. Never use the racing line, next gate or trail center to pull the bike around a corner.
- Keep the race clock and flow independent. Never buy speed with points.
- Keep input adapters separate from simulation. Use fixed physics steps, metric units and one shared track definition for riding and drawing.
- Keep a repeatable short track available as the mountain grows. Change one handling variable at a time and preserve the previous preset.
- Inspect existing files and Git status before edits. Preserve unrelated work. If using Git, checkpoint project changes before major handling experiments. Never publish, purchase assets or push to a remote without authorization.
- Use original geometry and clearly licensed assets. Record asset source, author and license on introduction.
- Run type checks, automated tests, production build and browser smoke checks for gameplay changes. Report failures and anything untested. Automated checks cannot establish whether carving feels good.
- Update README with actual commands once implemented. Record playable changes and known regressions in CHANGELOG.md. Keep the next task small enough to ride and judge in one session.

## Current handoff

For rider feedback, run `npm run feedback` before tuning. Compare the recent settings and marked favorite with the rider's comments. Treat slider experiments as observations. Keep `.playtest/` local and exclude automated runs from the rider log.

Start with docs/SPRINT_01.md. Leave a running local preview when requested. Report the actual URL, preset, tested browser and one precise question for the rider.

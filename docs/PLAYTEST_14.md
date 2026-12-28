# Milestone 0.3 · Flat turns and berms

26 December 2026 · Flow trail 10 · Carve 08 · Chase 01 · Chrome 159.0.8154.113 · Apple M5 Pro · keyboard

**Rider question** — Does the horizon stay steady when you tap D at the start gate and roll soon enough into the first left berm?

Hold W and use A/D. Start at 140° FOV and 25° **Bank cap**. Compare **Flat delay** at 0.40 s, 0 s, then 0.40 s. Keep the bike settings fixed. For blur, leave strength at 1.5 and compare **Blur area** at 61%, 0% and 61%. **Reset camera** restores these settings without changing the bike.

## What changed

The rider chose the marked favorite as the new defaults. All 35 settings match the latest favorite, including the new flat delay and blur coverage controls. These values remain experimental. **Load Chase 01** recalls the previous Carve 07 bike and 136° camera settings. The stronger blur renderer applies to both setups.

With W held, a 0.10 s D tap at the start gate produced 16° of bike lean. Peak camera roll measured 0.00°, 0.77° and 0.00° when the flat delay changed from 0.40 s to zero and back. All three rides reached the same position at tick 100. The opening sweep starts banking at 6 m, so corrections farther along it can roll the camera sooner.

The camera waits for sustained lean on flat ground. A lateral slope under the wheels shortens the wait and speeds up the response. The 10° flat ceiling respects a lower slider value. On the three 60 Hz reference rides, the maximum measured roll on flat ground was 10° and each ride reached at least 24.9° on a bank. The initial cap implementation snapped back by up to 8.9° in one frame on the granite steps. Filtering the additional roll allowed by a sustained slope and easing in flight brought the largest single-frame change on these rides below 2.7°.

## Sightlines and blur

In the 140° low-line frames, the bank still hid much of the runout at 131 m. At 136 m the trail beyond the DROP sign was visible. These samples were 21 ticks apart, or 0.35 s. The 141 m sample showed the approach and turn beyond the drop on all three lines. The [geometry checks](../tests/sightlines.test.ts) separately test visibility of the 147 m catch at 120° before launch.

Matched 1280 × 720 center frames at 70, 141, 209 and 350 m show streaks in the nearby dirt and trees. The central sample around the rider matched the blur-off comparison in all four green-channel checks at 61% coverage. At strength 1.75 and 90% area the effect reached the rear tire and softened the DROP sign. The white landing marks at the tabletop and gap remained visible at the default setting. The HUD stays sharp.

## Ride checks

The changed grip and tire lag required new fixed W and A/D inputs. [The replay file](../tests/ride.ts) keeps the previous three scripts alongside the new ones. All new rides enter the linked turns at 46.91 km/h. Compare the 40–148 m split to judge the banks. The input sequences also differ later in the ride.

| Line | Split | Exit speed | Fixed finish | Chrome finish | 95th percentile frame |
|---|---:|---:|---:|---:|---:|
| High | 7.399 s | 59.5 km/h | 29.913 s | 29.91 s | 17.5 ms |
| Center | 7.587 s | 56.7 km/h | 30.003 s | 30.00 s | 18.1 ms |
| Low | 7.792 s | 44.9 km/h | 31.580 s | 31.57 s | 17.5 ms |

All three real-time Chrome rides averaged 60.0 FPS at 1440 × 900 with zero resets. Each ran in a fresh profile with a disposable log. Native tab switching, pause, slider persistence, camera reset and full preset restore passed.

Changing tire lag by even 0.005 s can send the same center inputs off the dirt after the first rock garden. The Carve 08 lag comparison starts from identical entry conditions at 40 m and ends at 148 m. The full default rides still test all three drops, both jumps and the finish. The 30, 60 and 120 FPS simulations matched at every physics tick.

Type checking, 70 tests and the production build passed. The production 180° view rolled out and restarted in Chrome. Vite still warns about the large bundle. Rider comfort and performance on other GPUs remain open.

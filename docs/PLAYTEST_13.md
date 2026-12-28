# Milestone 0.3 · FPV chase camera

26 December 2026 · Flow trail 10 · Carve 07 · Chase 01 · Chrome 159.0.8154.113 · Apple M5 Pro · keyboard

**Rider question** — As you come off the last left berm at 131 m, can you see where to land the 142 m drop before you pass the DROP sign?

Start at 136° horizontal FOV, blur 0.55, zero bank and a 2.3 m base distance. Hold W, steer with A/D and skip pumping. Change only FOV to try 180°. Use **Tuning → Camera → Reset camera** to keep any custom bike adjustments. To isolate blur, compare 0 with 0.55 at the same FOV. **Load Carve 07** restores the whole previous preset, including the old 120° camera.

## What came into view

At 209 m, the white landing stripe across the tabletop was visible above the helmet. At 350 m, the white edge of the far side of the gap was also clear above the helmet. In the previous view the rider covered the middle of both. In flight the rider can still overlap the stripe as the bike crosses it.

For a geometric check, the [sightline tests](../tests/sightlines.test.ts) cast from the eye to a point 5 cm above the center of the dirt at each catch. They use the actual bike and rider meshes, the riding surface and the first frame at each HUD distance. With a 120° lens at 16:9 the old view blocked the four points on all three lines. Chase 01 cleared all twelve sampled rays and kept the bottom of the tire in frame across the sampled features.

| HUD distance | Feature | Catch sampled | Center ride tick |
|---|---|---|---|
| 141 m | Banked exit drop | 147 m | 727 |
| 209 m | Tabletop | 218 m | 995 |
| 350 m | Gap | 361 m | 1531 |
| 449 m | Last drop | 457 m | 1881 |

These are specific samples. The test does not guarantee visibility at every instant or with every slider combination. The eye uses a swept sphere against the trail. Scenery outside the ribbon remains decorative. The gate banners fade as the bike passes through to keep them clear of the higher camera.

## Ride checks

All three real-time rides used 1440 × 900, a fresh Chrome profile and a disposable feedback log. The old center run measured 60.0 FPS and 17.5 ms at the 95th percentile. The bike and course stayed fixed. Each tick-accurate finish matched Milestone 0.2.

| Line | Fixed finish | Chrome finish | Resets | Mean FPS | 95th percentile frame |
|---|---:|---:|---:|---:|---:|
| Center | 32.011 s | 32.01 s | 0 | 60.0 | 17.4 ms |
| High | 31.055 s | 31.05 s | 0 | 60.0 | 17.3 ms |
| Low | 32.736 s | 32.73 s | 0 | 60.0 | 17.5 ms |

Inspected matched 1280 × 720 captures at 70, 141, 209 and 350 m with blur off and at 0.55. Nearby dirt and trees streaked while the rider and center of the trail stayed sharp. The 180° lens shows more of the banks and bends the edges more strongly. The 75° lens pulls back to retain a view ahead. The production build rolled out and restarted at 180°.

Typecheck, 62 tests, production build, native tab switching, pause, camera-only reset, preset comparisons and restart passed. Vite still warns about the large bundle. Performance on other GPUs and the rider's comfort at speed remain open.

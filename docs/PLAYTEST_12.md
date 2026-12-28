# Milestone 0.2 · Wall-to-wall turns and rock gardens

24 December 2026 · Flow trail 10 · Carve 07 · Chrome 159.0.8154.113 · 1440 × 900 · keyboard

The fastest of the three fixed rides took **7.50 s** from 40 to 148 m. It covered about 115 m through the bends, roughly 9 m more than the inside ride. All three entered at 46.24 km/h with W held and used A/D without pumping. On Flow trail 09 the high ride took 8.07 s and the low ride took 7.80 s. Commit `212372d` preserves that course and its inputs. The new runs use different steering times.

| Line | 40–148 m | Offset at 131 m | Exit at 148 m | Finish | Chrome resets |
|---|---:|---:|---:|---:|---:|
| High | 7.499 s | +1.91 m | 59.3 km/h | 31.055 s | 0 |
| Center | 7.778 s | +0.35 m | 55.1 km/h | 32.011 s | 0 |
| Low | 8.006 s | −1.58 m | 43.7 km/h | 32.736 s | 0 |

At the last four apexes the fast ride crossed from 1.51 m left to 1.52 m right, 1.03 m left and 1.91 m right. Support fell below 0.15 g at each crossover. Moving the steering 50 ms earlier or later kept that ride on packed dirt through the split. A 100 ms shift stayed on the ribbon but could reach the shoulder. The center script is less forgiving. Turning off carry while keeping the high inputs led to recovery before the split ended.

**Rock gardens.** The upper line choice shifts right to left across the rock clusters. In the lower garden it shifts left to right. The largest exposures reach 21 cm. The low replay hit the granite with a normal impact of 3.15 m/s after a brief flight. The three rides each landed once on the tabletop and once beyond the gap. A slow missed gap was recoverable from rest at 280 m with W and short right taps.

**Checks.** Inspected Chrome captures at the crossovers, high walls and both gardens. Native tab switches, pause, tuning persistence, the previous preset, split display, finish and reset passed. Chrome averaged 60 FPS across the runs with 95th percentile frame times of 17.5–18.2 ms. The 30, 60 and 120 FPS simulation comparisons agreed. Type checking, 56 tests and the build passed. Vite still warns about bundle size.

**Rider question** — Can you release the first right turn at 70 m and cross the trough into the next left at 90 m without needing a second steering correction?

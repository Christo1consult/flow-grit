# Flow/Grit · Milestone 0.1 playtest

23 December 2026 · v0.1.0 · Ribbon 01 · Baseline 01 · keyboard · macOS 27.2.1 arm64 · Apple M5 Pro · Chrome 159.0.8154.113 · 1440 × 900

**Rider question** — Can you switch from A to D in the second half of the S without a last-second correction?

## Repeatable comparison

These are scripted simulation runs. Only lean rise changed. [The input recording](../tests/ride.ts) holds W from rollout and uses D, A, D, A from ticks 352, 567, 801 and 1030 respectively, with no braking or hop. Exit speed is measured at the finish gate. Offsets are signed meters across the bank at 172 m. Human judgments remain open.

| Run | Lean rise | Race time | Exit speed | Bank offset | Additional steering inputs | Simulated frame pacing |
|---|---:|---:|---:|---:|---:|---:|
| Baseline | 0.35 s | 34.844 s | 45.06 km/h | +2.21 m | 0 | 60 FPS |
| Variant | 0.40 s | 34.774 s | 45.10 km/h | +1.71 m | 0 | 60 FPS |
| Baseline repeat | 0.35 s | 34.844 s | 45.06 km/h | +2.21 m | 0 | 60 FPS |

The first and last runs matched. At 30, 60 and 120 simulated render FPS the same inputs produced a maximum position difference of 0 m at every one of 2,220 physics ticks. Lean and yaw matched and the clock dropped no time. Shifting only the second D press to tick 860 put the bike at −1.43 m on the bank. Both lines stayed inside the painted edges and finished without recovery.

## Browser rides

Playwright used a local Chrome profile. The browser script holds W and schedules steering from the displayed clock, so actual input ticks can vary. Measured FPS includes the rollout. The target is 60 FPS.

| Run | Race time | Finish speed | Average FPS | 95th percentile frame | Recoveries |
|---|---:|---:|---:|---:|---:|
| Headless Chrome | 34.85 s | 45.0 km/h | 60.0 | 17.4 ms | 0 |
| Visible Chrome with mid-ride screenshots | 38.29 s | 42.6 km/h | 119.7 | 9.2 ms | 0 |
| Visible Chrome repeat without mid-ride captures | 34.85 s | 45.0 km/h | 120.0 | 9.2 ms | 0 |

The slower screenshot run was within the target window. Its exact input ticks were not recorded, so the cause remains unconfirmed. The clean repeat agreed with the headless run. Use the fixed-tick comparison above for physics regressions.

- The ready view showed a bike, gate and track. A framing adjustment cleared the rear wheel from the W prompt. The right-hand exit was visible at 118 m. From the 328 m approach the trail beyond the drop was visible, but the lip concealed part of the immediate landing.
- The production bundle and local development server both loaded, rolled across the gate and reset at 1280 × 720. The progress display initially overlapped the start banner at that size. The revised ready view leaves both clear.
- Live tuning, contact toggle, restore defaults and keyboard operation after panel interaction passed. An earlier issue with the panel consuming ride keys was fixed and retested.
- Restart worked in a turn, in flight and after finish. The timer stayed at zero until the gate and the result stayed frozen after crossing. Switching tabs with W and Space held paused timing and cleared inputs. Playwright normally forces focus, so the test disables focus emulation for this check and reports when it must simulate blur instead.
- No uncaught errors or console errors were observed on the passing browser runs. Separate automated tests covered braking priority, no pivot at rest, tuck versus coast, tire grip, charge, a tabletop pop, no second impulse in air, gate order and recovery.
- No human rider has rated steering corrections, landing visibility at speed, comfort or how recoverable a missed line feels. Other browsers and hardware remain untested.

**Decision** — Keep the experimental Baseline 01. Have a rider repeat the linked turns at 0.35 s, then 0.40 s, then restore defaults. Judge the second turn before changing anything else.

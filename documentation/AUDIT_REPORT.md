# Technical audit report

Syed Saqib Fluid Mechanics Lab — audit of the twelve experiments.

This report lists what was checked, what was found, what was corrected, and what remains unverified. Every experimental value from the laboratory report is kept as printed in a locked "original" data set. Nothing was replaced by a calculated value. Where the report disagrees with its own equations, both values are shown side by side in the experiment.

## How the audit was done

1. Each experiment's equations were re-derived and the report data was recalculated from the raw readings (volume, time, head, angle and so on).
2. Each lab's physics code was run headless against the report values and against hand calculations (see `TESTING_REPORT.md`).
3. Every HTML and JavaScript file was syntax-checked, scanned for duplicate element ids and for ids the code uses but the page does not contain, and loaded in a real browser engine to catch console errors and sideways scrolling on a phone-width screen.
4. Each lab's "Data notes" panel (text below) records every disagreement found between the report and its own equations.

**Limit of the audit:** the 3D drawings and the Chart.js graphs were not rendered during testing (see the testing report). Their geometry and data were checked in code, not by eye.

## Summary

| Exp | Title | Script syntax | Duplicate ids | Console errors | Phone width |
|---|---|---|---|---|---|
| 01 | Hydraulic Bench — Flow Measurement | ok | none | 0 | 390 px |
| 02 | Bernoulli\u2019s Theorem | ok | none | 0 | 390 px |
| 03 | Two Small Orifices — Coefficient of Discharge | ok | none | 0 | 390 px |
| 04 | Coefficient of Velocity and Contraction of Small Orifice | ok | none | 0 | 390 px |
| 05 | Constant and Varying Head Orifice | ok | none | 0 | 390 px |
| 06 | Impact of Jet on Vanes | ok | none | 0 | 390 px |
| 07 | Metacentric Height — Floating Body | ok | none | 0 | 390 px |
| 08 | Reynolds Number — Flow Regimes | ok | none | 0 | 390 px |
| 09 | Pipe Friction — Head Loss | ok | none | 0 | 390 px |
| 10 | Minor Losses in Pipe Fittings | ok | none | 0 | 390 px |
| 11 | Forced Vortex | ok | none | 0 | 390 px |
| 12 | Free Vortex | ok | none | 0 | 390 px |

The ids `p_g`, `p_cd` and `p_Cc` that a static scan reports as missing in experiments 03, 04, 11 and 12 are created by the editable-parameters table at start-up, so they are not defects.

## Experiment 01 — Hydraulic Bench — Flow Measurement

**Equations checked:** Q = V / t;  Q = A·V;  A = πD²/4

**Errors found in the software and corrections made:**

- Report Q of trials 3 and 4 is V/t cut off rather than rounded (see data notes).
- Editable-parameters table was wider than its box on phones (fixed).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Trials 3 and 4: reported Q differs from V/t by about 7×10⁻⁶ m³/s.

**Data notes shown to the student in the lab (generated from the live page):**

> Reported flow rate differs from V / t. Trial 3: reported 0.00044 m³/s, calculated 0.000447 m³/s (difference 7.23×10⁻⁶ m³/s); Trial 4: reported 0.00046 m³/s, calculated 0.000467 m³/s (difference 6.85×10⁻⁶ m³/s). The tolerance for rounding is ±5.0×10⁻⁶ m³/s. Each reported value is lower than the calculated value, which is consistent with the digits having been truncated instead of rounded in the report. The original readings are kept unchanged.
> Report average flow rate: 0.00043127 m³/s. Mean of V / t: 0.00043127 m³/s — they agree, so the report average was calculated from the unrounded V / t. Mean of the five reported Q values: 0.00042800 m³/s (lower by 3.27×10⁻⁶ m³/s).

## Experiment 02 — Bernoulli\u2019s Theorem

**Equations checked:** A = πD²/4;  V = Q/A;  dynamic head V²/2g;  H = p/ρg + V²/2g + z;  Re = VD/ν;  Darcy–Weisbach head loss

**Errors found in the software and corrections made:**

- Pressure-tube levels read about 42 mm too high against their scale (water column started at the top of the tap instead of the axis). Fixed in the rebuild.
- Test section was drawn with straight lines between taps; the tap diameters lie on 14° cones. Fixed.
- Extra CSS sat outside the style block: stray text, a 900 px canvas and sideways scroll on phones. Fixed.

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Tap 6 static head is 67–117 mm below tap 1 at the same velocity; total head varies by up to 44 mm between taps in runs 2 and 3; the Pitot position is not stated in the report.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes on the report readings
> Flow rate. The report collects V = 0.001 m³ in 9.44, 8.94, 8.72, 7.52, 7.21 s, which gives Q = V / t = 1.0593, 1.1186, 1.1468, 1.3298, 1.3870 ×10⁻⁴ m³/s. The flow rates printed in the report (1.05, 1.11, 1.14, 1.32, 1.38 ×10⁻⁴) are 0.88, 0.77, 0.59, 0.74, 0.50 % lower: they are the values cut to three figures, not rounded. The velocity columns were calculated from these printed values (the recalculation with them reproduces every reported velocity within 0.05 %), so with the exact V / t the velocities are 0.5 to 0.9 % higher than printed. Both are shown side by side in the table.
> Areas, dynamic and total heads. The areas π D² / 4 reproduce the printed areas (490.9, 151.7, 109.4, 89.90, 78.50 and 490.9 mm²). The dynamic heads agree with v² / 2g to within 0.50 mm and the total heads are static head plus dynamic head to within 0.00 mm.
> Sixth tap. Tap 6 has the same diameter as tap 1 and so the same velocity and dynamic head (e.g. 0.2138 m/s and 0.00233 m in run 1), but its static head is lower: 67, 100, 109, 115, 117 mm lower than tap 1 in runs 1 to 5. This is the head lost between the two taps, 67, 100, 109, 115, 117 mm of total head (26, 35, 38, 39, 39 % of the inlet total head). The values are kept as printed. The loss is more than the loss of a sudden expansion would give: it is 1.04, 1.39, 1.44, 1.13, 1.05 times (v₅ − v₆)² / 2g, so part of the lost head is probably in the manometer readings of the last tap or in the diffuser’s flow separation.
> Total head is not constant. Between taps 1 and 5 the total head varies by 10, 41, 44, 30, 21 mm in runs 1 to 5. In runs 2 and 3 it falls by about 40 mm along the converging part, which is a large loss for a short smooth contraction. In run 5 it rises above the inlet value by up to 9 mm, which an energy-conserving flow cannot do; a rise of this size is a reading error of the manometers (±1 to 2 mm in each static head) and of the flow rate. The conclusion of the report (“the total head remains constant”) holds for run 1 to within 10 mm and does not hold as stated for the other runs.
> Pitot probe. One total-head reading is printed for each run, beside tap 4: 0.252, 0.275, 0.285, 0.295, 0.295 m. The report does not state where the probe was. It differs from the total head at tap 4 by -7.5, +11.3, +23.1, +8.0, -10.0 mm. Runs 4 and 5 have the same Pitot reading and the same static head at tap 1 (0.295 m) although their flow rates differ by about 4 %; the manometer scale limit is not stated.
> Taper angle. The tap diameters from tap 2 to tap 4 lie on a straight cone of 14.1° included angle, and the diverging part from the throat (tap 5, 10 mm) to tap 6 (25 mm) has 14.2°, so the 14° of the report is the included angle of both cones. The 3D model and the flow field use these cones (with the 25 mm bore up to about x = 15 mm and the 10 mm throat from about x = 76 mm to the tap 5) instead of straight lines between the taps.
> Not stated in the report. The temperature of the water, the position of the Pitot probe and the readings of the 10 mm total-head traverse are not given; the temperature is assumed to be 20 °C and the probe is placed beside tap 4. The report states the volume collected as 0.001 m³ in every run, so the flow rate differs from run to run only through the time.

## Experiment 03 — Two Small Orifices — Coefficient of Discharge

**Equations checked:** A = πd²/4;  Q_th = A√(2gh);  Q_act = V/t;  Cd = Q_act / Q_th

**Errors found in the software and corrections made:**

- Q_th was shown with six decimals (0.000016), which hides the precision of the data. Now shown in scientific form.
- Editable-parameters table overflowed on phones (fixed).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Mean Cd (0.709 and 0.682) is above the usual 0.60–0.65 for sharp-edged orifices; head reference and volume resolution need confirmation.

**Data notes shown to the student in the lab (generated from the live page):**

> The reported discharge agrees with V / t for all 10 readings (difference below 5×10⁻¹⁰ m³/s).
> Mean C_d: 3 mm = 0.709, 6 mm = 0.682. Values around 0.60 to 0.65 are commonly quoted for sharp-edged circular orifices, so these results are higher than that range. For review: the head reference (it must be measured to the orifice axis), the small volumes collected, the volume reading resolution, and the edge condition of the plates.
> Area ratio 6 mm / 3 mm = 4.00; ratio of mean Q_act = 3.78 (the ratio is lower than the area ratio only because the mean heads and C_d differ).

## Experiment 04 — Coefficient of Velocity and Contraction of Small Orifice

**Equations checked:** V_th = √(2gh);  x = V·t, y = ½gt², so Cv = x / (2√(y·h));  Cc = (dc/d)²;  Cd = Cc·Cv

**Errors found in the software and corrections made:**

- Earlier version used the vena contracta values as the orifice diameter and the wrong diameter as the jet diameter. Rebuilt with d = 12 mm and dc = 11.4 / 11.5 / 11.6 mm from the report.
- Cc, Cv and Cd were not computed with their own formulas. Now Cc = (dc/d)², Cv = x/(2√(yh)), Cd = Cc·Cv.
- Three tables overflowed on phones (fixed).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Head, x and y readings are not in the report and stay blank. The reported Cc (about 0.92) is high for a sharp-edged orifice; reported Cc of reading 2 (0.908) differs from (dc/d)² = 0.918.

**Data notes shown to the student in the lab (generated from the live page):**

> Check of the report table. The report gives an orifice diameter of 12 mm and vena contracta diameters of 11.4, 11.5, 11.6 mm. The area ratio Cc = (dc/d)² is 0.9025, 0.9184, 0.9344 and the report gives 0.902, 0.908, 0.934. Rows 2 differs by more than rounding (row 2: computed 0.9184, reported 0.908). The reported values are kept as recorded.
> Magnitude of Cc. A sharp-edged orifice normally has Cc between 0.61 and 0.65. The values near 0.92 indicate that the jet diameter was read close to the orifice plane, or that the orifice edge is rounded. The bench uses the report values.
> Trajectory readings. The head, the x and y coordinates and the collected volumes and times are not recorded in the report. Cv and Cd are calculated only from complete readings entered or recorded in this laboratory.

## Experiment 05 — Constant and Varying Head Orifice

**Equations checked:** Constant head: Cd = Q / (A√(2gh));  falling head: Cd = 2·A_tank·(√h₁ − √h₂) / (a·√(2g)·t)

**Errors found in the software and corrections made:**

- 3D window showed only one side on a phone (fixed with a fit-to-view camera in all labs).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- 6 mm reading 2 gives Cd = 1.108 with the recorded head, which is impossible; head or volume was probably recorded wrongly (a head near 0.334 m would give 0.940). Varying-head runs have no final head or volume.

**Data notes shown to the student in the lab (generated from the live page):**

> Varying-head readings without a final head. 5 of 5 rows have no final head h₂, so their Cd is left blank. The varying-head Cd needs h₁, h₂ and t.
> Cd above 1 in the constant-head table. row 7 (6 mm, h = 0.24 m, Cd = 1.108). A coefficient of discharge cannot exceed 1, so the volume, head or time of this reading was probably recorded incorrectly. The reading is kept as entered.

## Experiment 06 — Impact of Jet on Vanes

**Equations checked:** F = ρQ(V_in − V_out cos β) (momentum);  F_exp = m·g·L_w / L_j;  Q = V/t;  jet velocity V = Q/A

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Angle convention (120° in F = ρQV(1 + cos θ) gives a factor of 0.5); trial 5 force (0.020 N) does not follow from its v²; reported slopes are twice ρA(1 + cos 120°); the mass column does not agree with the force column.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Flow rate. The reported value is lower than V/t by more than rounding (row 4: reported 2.10×10⁻⁴ m³/s, V/t = 2.191×10⁻⁴ m³/s), as if it had been truncated. The reported value is kept; the calculated columns use V/t.
> Reported force. row 5: reported F = 0.02 N, but ρA·v²(1 + cos θ) with the reported v² = 40.9 m²/s² gives 1.028 N. The value is kept as reported.
> Theoretical slope. In rows 4, 5 the reported slope (0.0502) differs from ρA(1 + cos θ) = 0.0251. The value 0.0502 equals ρA, which belongs to θ = 90° (flat plate).
> Applied mass. With the mass column read in kilograms, m g Lw/Lj is 4.81 to 24.1 N, while the momentum equation gives 0.05 to 1.06 N (23 to 93 times larger). The reported force column follows the momentum equation, not m g. The mass values equal 9.81 × 0.05, 0.10, 0.15, 0.20 and 0.25, so they may be weights in newtons of 50 to 250 g masses; this cannot be confirmed from the report. The values are kept as reported.
> Experimental slope. The reported experimental slope is 0.487. A least-squares line through the tabulated data gives 0.0484 for the mass against v² and -0.0036 for the reported force against v²; the value 0.487 cannot be reproduced from the table.

## Experiment 07 — Metacentric Height — Floating Body

**Equations checked:** GM = P·x / (W·tan θ) as used in the report;  BM = I/V;  theoretical GM = BM − BG

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Average GM of 0.065 m does not match the mean of the five GM values (0.0787 m); the G height of 0.115 m gives a theoretical GM about 2.2 times smaller than the experiment.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Average. The report gives an average experimental GM of about 0.065 m. The mean of the five readings is 0.0787 m (calculated) and 0.0788 m (reported values). The reported average is kept; it does not follow from the table.
> Small heel angles. At θ = 1.5° a reading error of ±0.5° and ±1 mm in x gives GM = 0.1025 ± 0.0349 m (34 %). The first readings are therefore much less certain than the last ones; the readings are not corrected.
> Theory and experiment. The mean experimental GM (0.0787 m) is 2.2 times the theoretical value (0.0359 m). The two are shown separately and not forced to agree. The theory would give the experimental value if the centre of gravity were at y = 0.072 m instead of 0.115 m; the other possible causes are listed in the technical report.
> Notation. The report prints the expression for GM as “P×W cot θ”. The table is reproduced only by GM = P x / (W tan θ), with P = 0.306 kg the shifted mass and W = 1.71 kg the mass of the floating body; the masses are used as a ratio, so no conversion to newtons is needed. The distance d = 0.075 m equals the largest shift and does not enter the calculation.
> Theoretical value. The report gives GM = 0.0358 m. With di = 0.024 m the expression gives 0.0359 m, and with the draft 0.0244 m that follows from W = 1.71 kg it gives 0.0337 m. The reported value is kept.

## Experiment 08 — Reynolds Number — Flow Regimes

**Equations checked:** Q = V/t;  A = πD²/4;  V = Q/A;  Re = ρVD/μ;  guideline limits 2300 and 4000

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Water temperature is not recorded; the report has no transitional reading; the 0.1 m hydraulic-diameter entry conflicts with the 0.01 m pipe.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Pipe diameter. The first row of the report lists a hydraulic diameter of 0.1 m, while the technical data give the test pipe diameter as 0.01 m and the area as 7.854×10⁻⁵ m², which belongs to D = 0.01 m. The reported velocities and Re values are consistent with D = 0.01 m only (with D = 0.1 m the first reading would give Re = 8523, a turbulent flow, against the remark “laminar”). The value of 0.1 m is kept in the table as reported and all calculations use D = 0.01 m.
> Collection time. The time of 10 s is printed once, in the first row. Q = V / t of every row of the report corresponds to t = 10 s, so that time is used for all four rows (marked † in the table).
> Water properties. The temperature of the water is not recorded. The reported Re values are reproduced exactly from the reported velocities with ν = 1.002×10⁻⁶ m²/s (ρ = 1000 kg/m³, μ = 1.002×10⁻³ Pa·s, about 20 °C); this value is used for the report rows. Tabulated water at 20 °C has ν = 1.0034×10⁻⁶ m²/s, which is 0.14 % higher.
> Rounding. The reported velocities are rounded (0.0854 against V / t / A = 0.0853 m/s in row 1 and 0.692 against 0.6914 m/s in row 4). The calculated Re therefore differs from the reported one by at most 0.11 %; the reported values are not changed.
> Range of the readings. The report has one laminar reading (Re ≈ 850) and three turbulent readings (Re ≈ 4700 to 6900); none lies in the transitional range 2300 to 4000. The virtual bench can be set to that range for observation.

## Experiment 09 — Pipe Friction — Head Loss

**Equations checked:** h_f = f (L/D) V²/2g;  f = 64/Re (laminar);  Re = VD/ν;  V = Q/A

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- The reported friction factors are not computed from the measured head losses (rows 3–5 equal 64/Re; rows 1–2 equal Blasius); rows 1–2 are called turbulent although Re is below 2300.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Velocity and flow rate against D = 3 mm. With A = π D² / 4 = 7.0686×10⁻⁶ m² and Q = V / t, the velocities are 0.7253, 0.6843, 0.5764, 0.4951, 0.4598 m/s. The reported velocities (0.7266, 0.6856, 0.5765, 0.4958, 0.4603) are higher by 0.18, 0.19, 0.01, 0.13, 0.11 %; the reported flow rates agree with V / t to three figures (row 3: V / t = 4.0746×10⁻⁶ against 4.07×10⁻⁶, truncated). The Reynolds numbers of the report follow from the reported velocities with ν = 1.002×10⁻⁶ m²/s; the recalculated ones are lower by up to 0.19 %.
> Friction factor. The friction factors printed in the report are not the values given by the measured head losses. They equal the theoretical values: 64 / Re for rows 3 to 5 (0.0371, 0.0431, 0.0464 against 0.0371, 0.0431, 0.0464) and the Blasius turbulent formula 0.316 / Re0.25 for rows 1 and 2 (0.0463, 0.0469 against 0.0463, 0.0469). The friction factors calculated from the measured head losses by f = 2 g D hf / ( L v² ) are 0.0324, 0.0264, 0.0283, 0.0302, 0.0306. Both sets are shown in the table, side by side.
> Flow regime. Rows 1 and 2 are marked turbulent in the report, but their Reynolds numbers (2175.45 and 2052.69) are below the guideline limit of 2300, so by the guideline they are laminar (close to the transitional range). The remarks are kept as reported.
> Head loss against the laminar law. For laminar flow the Hagen-Poiseuille law gives hf = 0.132, 0.124, 0.105, 0.090, 0.083 m. The measured losses (0.145, 0.105, 0.080, 0.063, 0.055 m) are 10 %, -15 %, -24 %, -30 %, -34 % relative to it; the readings fall more slowly with the flow than the law, so the difference grows at low flow. Possible causes are the manometer zero and resolution, the actual length between the taps, air in the tubes and the inlet length.
> Exponent of the velocity. The slope of ln hf against ln v for the five readings is 1.94; it is 1 for fully developed laminar flow and about 1.75 to 2 for turbulent flow.
> Number of readings. The procedure asks for at least eight flow rates, the first with a head loss of about 30 mm; the report has five flow rates and its smallest head loss is 55 mm.

## Experiment 10 — Minor Losses in Pipe Fittings

**Equations checked:** K = Δh / (v²/2g);  v = Q/A;  A = πD²/4

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- Sudden-enlargement K values above 1 cannot be explained by a sudden enlargement; second-pipe diameter is not given. See the lab's data notes.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Area, velocity and loss factor. The reported area 3.02×10⁻⁴ m² differs from π D² / 4 = 3.0172×10⁻⁴ m² for D = 0.0196 m by 0.09 %. The reported velocities follow the area from the diameter (V / t over π D² / 4 gives 0.3492, 0.4565, 0.5533, 0.6138, 0.7533 m/s against 0.3492, 0.456, 0.553, 0.613, 0.752; the largest difference is 0.17 % at reading 5). The head loss Δh = h₁ − h₂ agrees with the reported Δh in 30 of 30 entries, and K = Δh / ( v² / 2g ) recalculated from V, t, h₁ and h₂ agrees with the reported K within 0.005.
> Sudden enlargement and sudden contraction. The report calculates K for every fitting as Δh / ( v² / 2g ) with the velocity head of the 19.6 mm pipe. For a change of section the piezometer difference also contains the change of velocity head between the two pipes, which cannot be separated without the second diameter (not given in the report). With an assumed second diameter of 26 mm the formulas give K = 0.186 (enlargement, referred to the velocity head of the 19.6 mm pipe) and K = 0.202 (contraction, Cc = 0.690). The reported enlargement values (mean 1.10) are several times larger and, from reading 3 on (1.09, 1.25, 1.31), above 1, which is the largest value a sudden enlargement can give (discharge into a large volume). The pressure normally rises behind an enlargement, whereas the report has h₁ greater than h₂. The reported contraction values (mean 0.49) lie inside the quoted range 0.3 – 0.5.
> Reading resolution. Δh is read to 1 mm. The uncertainty of K is therefore ± 0.001 / ( v² / 2g ): ±0.16, ±0.09, ±0.06, ±0.05, ±0.03 for readings 1 to 5. For the long bend (Δh = 0.002 to 0.004 m) and the elbow bend (0.005 to 0.017 m) this is of the size of K itself, so the fall of the long-bend K from 0.32 to 0.07 and the scatter of the elbow K (0.80, 0.57, 0.45, 0.36, 0.59) are not significant.
> Pipe friction between the taps. The report does not subtract the friction of the straight pipe between the two pressure taps. For an assumed spacing of 0.2 m the Blasius friction factor ( 0.316 / Re0.25 ) gives 2.2, 3.5, 4.9, 5.9, 8.5 mm for readings 1 to 5, the same order as the whole Δh of the long bend (2 to 4 mm) and of the elbow bend. The loss factors of the bends are therefore upper values.
> Comparison with the literature values of the report. Mean K of the five readings: Mitre bend 2.38 (inside 1.5 – 10); Elbow bend 0.55 (below 0.8 – 0.9 by 31 %); Short bend 1.97 (above 1.2 – 1.5 by 31 %); Long bend 0.20 (below 0.2 – 0.4 by 2 %); Sudden enlargement 1.10 (formula (1 − A₁/A₂)²); Sudden contraction 0.49 (inside 0.3 – 0.5).
> Dependence on the flow. K is not constant for any fitting; the mitre bend rises from 1.93 to 2.71 and then falls to 2.32, the short bend from 1.45 to 2.24 and then 2.01. Changes smaller than the uncertainty above should not be interpreted. The Reynolds numbers of the report (about 6800 to 14700 with ν = 1.002×10⁻⁶ m²/s) are in the turbulent range, where K depends only weakly on Re.
> Report text. The apparatus list of the report names the F1-18 pipe friction apparatus and the area is labelled L; the data used here are those of the fittings test with D = 19.6 mm. The conclusion mentions gate valves, which were not tested.

## Experiment 11 — Forced Vortex

**Equations checked:** Free surface z = ω²r²/2g (paraboloid);  angular speed from the needle profile

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- See the lab's data notes (needle readings and the reported angular speed).

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Angular speed. The report prints ω = 1.167 rad/s for N = 70 revolutions in t = 60 s. That number is N / t = 70 / 60 = 1.167 revolutions per second. The angular speed is ω = 2π N / t = 7.330 rad/s (70.0 rev/min), 2π times larger. All calculations here use ω = 2π N / t.
> Reported theoretical heights. The printed ω² r² / 2g values (0.0425, 0.0285, 0.0172, 0.0088, 0.0032 m) follow from ω = 8.31 rad/s (79.4 rev/min) at every needle (8.30, 8.31, 8.30, 8.31, 8.35 rad/s), not from the counted speed. With ω = 7.330 rad/s the heights are 0.0331, 0.0222, 0.0134, 0.0068, 0.0025 m; the reported values are 28 %, 28 %, 28 %, 29 %, 30 % higher. Both sets are shown side by side and neither is changed.
> Measured profile. The measured heights above the centre hd = hc − hm (hc = 0.161 m is the reading of the centre needle) agree with the reported theoretical column within 3.8 mm and reproduce the reported hd column exactly. A least-squares parabola h = k r² through them gives k = 3.567 m⁻¹, that is ω = 8.37 rad/s (79.9 rev/min), 14 % above the counted speed. The slope of ln hd against ln r is 2.48 (2 for an exact paraboloid); the three inner needles (hd = 2 to 15 mm) are limited by the 1 mm reading resolution.
> The column ht. The report adds the measured and the theoretical height (ht = hd + h). This sum has no physical meaning and is not used in any calculation; it is shown for completeness.
> Uncertainty. A reading resolution of 1 mm in hm and in hc gives ± 1.4 mm in hd, which is ± 3 % at needle 1 and ± 28 to 70 % at needles 4 and 5 (hd = 5 and 2 mm). Counting the revolutions to ± 1 gives ± 1.4 % in ω and ± 2.9 % in h; a stopwatch error of 0.2 s adds ± 0.3 % in ω.
> Apparatus dimensions. The report does not give the tank diameter, the water depth or the height of the needle bar. The virtual bench uses assumed values (tank diameter 250 mm, depth 100 mm, wall 220 mm, needle bar set so that the centre needle reads 0.161 m at 70 rev/min); they are listed in the parameter table as assumed and can be changed.

## Experiment 12 — Free Vortex

**Equations checked:** v·r ≈ constant (free vortex);  Pitot velocity v = √(2g·h)

**Errors found in the software and corrections made:**

- No software defect was found in this lab beyond the layout changes applied to all labs (workspace layout, phone fit-to-view).

**Readings and values that remain unverified or questionable (kept as printed in the original data set):**

- k = v·r differs by 43 % over r = 11–20 mm; the reported 0.063 m²/s is about 15 times the mean of the tabulated values; needle 6 has no depth.

**Data notes shown to the student in the lab (generated from the live page):**

> Data notes
> Pitot height and velocity. The column “Height (mm)” reproduces the reported velocity as v = √( 2 g h ) in all three points (differences 0.05, 0.14, 0.10 mm/s). The heights are therefore the Pitot heads v² / 2g of the probe, not surface heights, and the velocities were obtained from them. The radius is the diameter divided by two (0.02025, 0.01250, 0.01125 m, as reported) and k = v r reproduces the reported k within 3.5e-6 m²/s.
> The vortex strength is not constant. k = v r is 0.00531, 0.00350, 0.00386 m²/s for r = 0.02025, 0.01250, 0.01125 m: the mean is 0.00422 m²/s and the values differ from it by +26 %, -17 %, -9 % (43 % between the smallest and the largest). The three points lie within r = 11 to 20 mm, a ratio of only 1.8 in radius, and probably inside the viscous core of the vortex, where v r is smaller than the strength C of the outer flow (finite-core model); the 1 / r law cannot be tested with these points.
> Reported average 0.063 m²/s. The mean of the three k values is 0.00422 m²/s, 14.9 times smaller than the 0.063 m²/s of the conclusion, and no simple combination of the table (for example the sum of the three k, 0.01267, or v × d) gives that value. The needle depths of needles 2 and 3 give C = 0.0624 m²/s and those of needles 1 to 3 about 0.07 m²/s by the same relation (see below), so the figure may come from the needle data. The two quantities are shown separately and neither is changed.
> Needle depths. The depth of the surface below the needle bar increases towards the axis (0.127, 0.142, 0.158, 0.171, 0.175 m for r = 0.11 to 0.03 m), as in a free vortex. For a free vortex the depth is linear in 1 / r² (depth = d∞ + C² / 2g r²); a straight-line fit to the five needles gives C = 0.0267 m²/s, and each pair of neighbouring needles gives C = 0.0849, 0.0624, 0.0361, 0.0105 m²/s (outer to inner). The strength falls steadily with the radius: the profile flattens towards the axis (needles 4 and 5 read nearly the same depth) instead of becoming steeper, so these depths do not follow the free-vortex law; they are shown as reported.
> Needle 6. The needle on the axis has no depth in the report; at the axis the surface is the lowest point of the vortex (air core), so the cell stays blank.
> Conclusion of the report. The report states that v = k / r is followed closely with k reasonably constant. The Pitot table gives a variation of 43 % in k and covers a small range of radius, so this statement is not supported by the readings as tabulated.
> Apparatus dimensions. The report does not give the diameter of the tank and of the perforated cylinder, the depth of the water, the height of the needle bar or the diameter of the central outlet (the procedure names orifices of 8, 16 and 24 mm). The virtual bench uses assumed values (tank 300 mm, perforated cylinder 260 mm, outlet 16 mm, needle bar 0.30 m above the floor); they are listed in the parameter table and can be changed.

## Readings that need the original apparatus or the instructor

- Experiment 04: head, x and y readings (not in the report).
- Experiment 05: final head and volume of the varying-head runs.
- Experiment 08: water temperature.
- Experiment 10: diameter of the second pipe for the sudden enlargement and contraction.
- Experiment 07: how the centre-of-gravity height of 0.115 m was measured.
- Experiment 06: how the 120° vane angle was measured.

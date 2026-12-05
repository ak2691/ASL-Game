# Recognition: letters and spell shapes

Working notes on which letters are hard to recognize, why, and what keeps them working.
**Read this before retraining the model or changing recognition code.**

## How recognition works (short)

1. **MediaPipe** finds both hands: 21 points each per frame (`apps/web/src/trackers.ts`).
2. **Cleanup** (`smoothing.ts`): One Euro smoothing, and a bad-frame guard that keeps blurred fast moves out of
   drawn strokes (Dec 4: it no longer freezes the drawing hand itself, which made fast open/close stutter).
3. **Letter model** (our own, `ml/train_letters.py` → `apps/web/public/models/letters.json`): 24 static letters + **"none"** (see below). Points are put in **true pixel proportions** first (`trueShape()`, see below), then measured from the wrist and scaled by palm size, plus 14 finger distances.
4. **Rules on top** (`rules.ts`): the F gate (index touching the thumb) and K/P, G/Q direction.
5. The game only charges on F, I, L, E, W, A, U and C (H is a drawing, not a sign). J and Z aren't used: the
   motion model went with the typing game (Nov 26 2026); its lessons are kept below.

## Problem letters

| Letters | Problem | What keeps it working |
|---|---|---|
| **K / P** | Same handshape; P points down. The model mixes them up, especially for a diagonal P. | Finger direction decides (`directionLetter` in `rules.ts`). P samples come only from ASLNow; the Siruyy P points level, so it's excluded. |
| **G / Q** | Same handshape; Q points down. | Same direction rule as K/P, using the index finger. |
| **U / V / R** | Differ only by fingers together, spread or crossed. | Fingertip-distance features in the model. |
| **A / S / T / M / N / E** | Differ by thumb position, and the thumb is often hidden. | Thumb-to-knuckle distance features. Guide tip: angle the palm about 45° so the camera sees the thumb (T, M, N). |
| **T** | With the palm facing the camera, the thumb is hidden, so MediaPipe guesses it and reads A/S/M. | Angle tip in the guide. Not fully fixable with one camera. |

## Data (as of Nov 18, 2026)

| Dataset | Samples | Signers | License | Notes |
|---|---|---|---|---|
| ASLNow (`sid220/asl-now-fingerspelling`) | 1,874 | several | MIT | Hand points. Only source of P before ASL-HG. |
| Siruyy (`Siruyy/asl-static-landmarks-v1`) | 4,580 | 1 | CC BY 4.0 | Hand points. P excluded (points level, conflicts with K). |
| ASL-HG (Pranto et al. 2026, mirror `juanjodurillo/asl-hg`) | 23,947 | 10 | CC BY 4.0 | Photos → points via `extract_aslhg.py` (30% border needed). Labels spot-checked: B and U are textbook. P/Q point down like ASLNow. Signer id in file name. |

- **Mendeley downloads are very slow** (~2–3 MB/min). Use the Hugging Face mirror instead.
- **Unseen-signer test:** ASL-HG signers P3 and P8 are held out (`HOLDOUT_SIGNERS`). Accuracy on them: old model **68%** → scikit-learn + ASL-HG **93%** → PyTorch GPU **96%**.
- **Weakest letters on unseen signers** (GPU model): **G 79% (read as H)**, **N 80%**, **M 81%**, **T 86%**, **V 91%**. Look for more data or rules for these next.
- **Training runs on the GPU** (PyTorch, RTX 4060): ~3.5 min total vs ~35 min with scikit-learn. Needs `torch==2.5.1` from the cu124 index; numpy stays 1.26 (MediaPipe needs it). Import `mediapipe` before `pyarrow` on Windows.
- **Train until it stops improving.** 60 epochs was too few (still improving), which showed as drops on the older datasets (R 96% → 87%). Now 200 max with early stopping (~115–150 used).
- **Per-letter regressions are compared against `ml/data/holdout-report.json`** (the last run's unseen-signer results), not the shipped model, because the shipped model was trained on the held-out signers too.
- Backups: `ml/data/letters-before-aslhg.json` (before ASL-HG), `ml/data/letters-sklearn-aslhg.json` (scikit-learn + ASL-HG).

## "None" class for static letters (shipped Nov 21, 2026)

Without it the model always picked a letter: an open 5 read as C (laptop) or H (phone), relaxed hands as F/G. `ml/synth_none.py` → `data/none/none.npz` + `preview/none.png`: open 5 (spread B, thumb out), random per-finger curls between B and a fist, halfway blends of two letters (same signer), and those with motion jitter. Holdout signers only in the test set. Results on holdout signers: **real letters 97.0% (before 96.1%)**, letters read as none ~1%, **none read as a letter 5.7%, open 5 2.6%**. Backup: `ml/data/letters-pre-none.json`.
- **Lessons:** (1) "none" samples must be filtered away from real letters: `synth_none.py` drops any that sit closer to the nearest real letter than 75% of new-signer letters do (open 5 exempt). With a lax filter, holdout fell to 86%. (2) Too many "none" rows (17k) crowded out look-alike letters (S/M/N/R dropped 20–40 points) even though few letters went to none. Now capped at 4,000 (`NONE_MAX`) and the first layer is 256 wide (`LETTER_HIDDEN`). (3) **P lost 13% to "none"** at plain argmax, so "none" wins only at ≥ 0.9 (`noneMin` in `letters.json`); otherwise the best letter is reported, and its lower probability usually stays under the charge/commit thresholds.
- App: `classify()` returns letter `''` for a sure "none" (`recognition.ts`), so it never matches a target, charges nothing, and isn't counted as a wrong letter. Still weak: G→H, M→N, T→M (unchanged). Not yet tested live.

## True pixel proportions (shipped Nov 21, 2026)

**Problem:** MediaPipe's x/y are fractions of the frame's width/height (z on the width's scale), so the same hand changed shape with the camera: an upright phone stretched it ~3x vs a laptop (F→G, open palm→H, pointing needed a forced-flat middle finger). The datasets had the same flaw per photo: ASL-HG photos are tight hand crops (w/h 0.69–1.25 after the border), so each hand was squashed toward its own crop box.
**Now:** everything is in true proportions, x and z times width / height. App: `trueShape()` in `recognition.ts` (letter model, rules, pen-up, pointing). Training: `to_true()` in `train_letters.py`. ASL-HG is exact (`extract_aslhg.py` now saves `sizes`); ASLNow / Siruyy camera shape estimated by `estimate_aspect.py` (best match to ASL-HG per letter): **Siruyy 1.49, ASLNow 1.10** (`data/aspect-estimates.json`; per-sample estimates spread too widely = pose noise, not used).
- **Lesson: photo-crop holdout tests flattered the old coordinates.** Crop-squashing acted as free shape normalization in train AND test, so the old model scored 96% on photos but only **~89% on a simulated laptop camera and ~80% upright phone** (`LIVE_EVAL=1`: holdout hands re-stretched as each camera reports them). Plain true proportions scored lower on photos (91–96%); **adding proportion jitter in augmentation (`STRETCH_AUG=0.2`, x times e^±0.2) fixed it: 94.5–97.8% on 3 signer pairs, identical on every camera.** Judge coordinate changes with `LIVE_EVAL`, not the photo score.
- Shipped model (holdout P3/P8): **95.6% live on laptop and phone** (old: 84.5% / 72.3% on the same signers). Better: T 100, N 96, V 100, M 86. **Watch R: 49% on P3/P8 (99% before; on P1/P6 it went 51→96%)**, likely R→U. None→letter 5.7%, letter→none 0.4%. App TS math matches Python 300/300 on both camera shapes.
- **Synthetic open 5 had no real thumb:** rotating B's thumb left it across the palm (tip 0.29 palms from the middle knuckle; real outstretched ~1.1). `open5()` now borrows the same signer's L thumb (85%). Strict-5 pen-up fires on 86% of those (the rest are deliberate lazy 5s); no dataset has real 5s, so live testing is the real check.
- Experiment switches in `train_letters.py`: `TRUE_PROPS=0`, `HOLDOUT=P1,P6`, `LETTER_SOURCES`, `SKIP_FINAL=1`, `LIVE_EVAL=1`, `NONE_FILE`. Backups: `data/aslhg/points-pre-pixels.npz`, `data/letters-pre-pixels.json`, `data/none/none-pre-pixels.npz`, `data/holdout-report-pre-pixels.json`.

## Palm-out H (tried and dropped, Nov 21, 2026)

Heal started with H (palm toward you), so you had to turn the palm back to draw. We trained H to also accept palm-out (on-screen it is H upside down: dataset H rotated 130-190 degrees matched the user's clips; a 3D half turn flipped depth and read as P). Clips read 92-95% as H, but **ASL signers see palm-out H as wrong and close to P, so it was dropped.** Don't add non-standard sign variants as game allowances. Heal then tried B, but B needs the thumb pressed far in to beat the open 5 and mostly read as none, so **Heal stays on standard H** (user, Nov 21, 2026): the small wrist turn makes healing a bit slower, which suits a game that should be mostly attacks. (Later: Angelic got its own letter, A, and Heal became a star
drawing, so H is now only the heavy drawing.)

## Lessons from the J/Z motion model (removed Nov 26 2026)

The typing game recognized J and Z with a small trained motion model (removed with it; the scripts and
`motion.json` are in git history). What it taught, for any future motion sign:
- **Train models, don't hand-write motion rules** (hand-written J/Z thresholds took ~2 tries per letter).
- **Design for bad cameras:** 15-20 fps, dim light, busy or white walls. Train on exactly what the live app
  produces (same gap fill); a clip whose key part is lost is "none", not a guess.
- **Live webcam depth (z) doesn't match the photo datasets:** a classifier told real from synthetic Js 99%
  apart from z alone, and dropping z took real J from 0-1/28 to 25/28. Test "real vs synthetic" per feature
  group first, instead of guessing generator changes.
- **Any handshape a sign uses must also appear in "none" clips,** or the shape alone becomes the cue (an open
  hand erased letters because open hands only appeared in wiggle clips).
- **Real-clip results swing between training runs;** a 5-model ensemble steadied them.
- **Real clips are for testing, not training,** until there are clips from many people (one signer biases it).
- **One model decides on its own** (no per-letter models, no target letter): score it in free mode.

## Rules for retraining (lessons learned)

- **Check every letter, not just overall accuracy.** Overall accuracy went *up* while tilted P got worse (86% → 67%) after messy-hand training. The training script prints per-letter changes against the previous model; review any letter that drops.
- **Re-run the look-alike checks after retraining:** K/P, G/Q, U/V/R, A/S/T/M/N.
- **Watch class imbalance.** When P had 72 samples and K had 314, the model leaned toward K whenever it was unsure.
- **Check new datasets for the same letter signed differently** (for example, Siruyy's level-pointing P). Compare finger direction per letter across datasets before mixing them.
- **Augmentation can weaken a key cue.** "Nudge" and "collapse" messy-finger copies blurred the direction clue K/P relies on. That's why direction is now a rule instead of being left to the model.
- **The cross-dataset score (train on one, test on another) is the honest "new player" number,** around 70%. The combined held-out score (~98%) is optimistic.

## Tracking (MediaPipe) notes

- **Most dropouts come from motion blur in dim light,** not the model. Good front lighting fixes most of it.
- **Re-finding a lost hand needs a visible palm,** so rotations lose the hand. Low "still a hand?" thresholds (0.15) keep tracking through them.
- **Hidden fingers are guesses.** No camera setting fixes that; the game has to tolerate it (bad-frame guard, messy-hand training, angle tips).
- **New tracker (MediaPipe Tasks) tested slightly better** than the old MediaPipe Hands library.
- **Palm angled ~45° toward the camera tracks fingers best** (user testing): fewer fingers hide behind each other than with the palm flat-on. Worth suggesting in onboarding generally, not just for T/M/N.
- **Lighting matters more than anything else:** the same laptop camera tracks well in morning light and poorly at night.

## Spell shape network (built Nov 20, 2026)
Replaces the $1 recognizer for spell drawings. `ml/synth_shapes.py` (synthetic strokes + near-misses) → `ml/train_shapes.py` → `public/models/shapes.json`, run by `apps/web/src/shapes.ts`. `ml/eval_shapes.py` lists which near-miss kinds get through and re-reads the real strokes in `ml/data/strokes/` (from `?debug` → Download strokes). A line is caught by a rule first. Signatures need 90%, others 70%.

Inputs: 32 resampled points + 16×16 drawing grid + turning, closure gap, width/height, sharp-corner count, and **tip counts** (times the stroke turns back up/down by > 12% of its size). Python and TS features must match exactly (checked to 0 difference).

Rules for the synthetic data (lessons learned):
- **Counts are exact, drawing style is loose (user rule, Nov 23, 2026).** A shape's defining features (spikes, petals, points, humps) must be the exact count: one too many or too few is rejected. What may be loose is how it's drawn: wobbly lines, rounded tips, uneven sizes, a small tilt, either stroke order. When the network can't count reliably, add a counting rule (like Meteor's `spikeCount`).
- **Vary proportions: wide and narrow, tall and short**, as long as the shape's defining properties still hold. Real flames were tall with deep skinny peaks; big battlements are drawn wider. Missing a proportion = real drawings rejected or near-misses accepted.
- Match real point counts (~50–170 camera points per stroke).
- Orientation matters: small tilts only (±12°); flipped/sideways versions are near-misses where that changes the shape (M ≠ W).
- Strict signatures need near-misses for each way to be wrong: wrong counts (3/5 flame peaks, 2/4 humps), rounded instead of sharp, unfinished (cut at 50–85%), and **almost done (last or first 1–2 strokes missing, cut at a corner)**.
- Don't make near-misses that still look correct: no "missing last stroke" for the cage (one edge is drawn twice) or the flame (a missing shoulder still looks done). Doing it made good flames fail.
- Workflow: look at real strokes, find what the synthetic data lacks, add exactly that, retrain, re-check real strokes.
- **Heavy = H (Nov 22, 2026), replacing W.** One stroke: a leg, back to the middle (retrace drawn slightly off), across, the other leg; 4 stroke orders. W and M are now near-misses, as are an H with half a second leg and a one-leg H. Synthetic only: check with real H strokes. The minimum stroke length dropped from 1.2 to 0.8 palms (path length), because a tiny W passed while a line had to be big.
- **Thin H (Nov 28):** synthetic H width widened to 0.3–1.1 of the height (was 0.55), since thin real H's were rejected. Accept H 99.7%, H half-leg leak 11% (rule catches it), M→h 0.7%. Old model: `ml/data/shapes-v27-before-thinH.json`.

## Shape rules (on top of the shape network)
- **Make a drawing harder by adding parts, not by judging it strictly** (strict curves aren't fun to draw). Old models named below are in git history (`apps/web/public/models/`).
- **Storm (cloud), Nov 25:** four bumps now (was three); retrained (`shapes-v26-before-storm4.json` is the old model). Synthetic Storms: 4 uneven bumps, bolts of any line lengths; near-misses 3/5 (and 2) bumps. The network can't count bumps (3/5-bump leak ~30%), so it only picks the shape (cloud is its best non-"none" guess) and `stormShape` judges: `cloudBumps` exactly 4 (a top counts if it rises 20% of the cloud's height above the dips around it, so wobbles on a bump don't add one) and `boltCorners` exactly 2 (3 lines, on a smoothed, RDP-simplified stroke, below the cloud's bottom = lowest still-wide level). Lengths never matter. Passing Storms score 0.9. Tests: 4 bumps 10/10 (uneven, shaky, odd bolts, wobbly tops), 3/5 bumps and 2/4-line bolts 0/10, other shapes 0, scribbles 0/300. Not yet checked with real recorded Storms.
- Meteor: exactly 4 spikes (`spikeCount` in `shapes.ts`), and since Nov 23 the 90% signature bar too (was 70%; players drew the old no-bowl Meteor). ~84% of clean synthetic flames clear 90%: watch for good Meteors failing.
- Frozen Prison (Nov 23): `bad_cage` near-misses (warped corners, one corner caved in) added to none. Mangled cages accepted 46% -> 14%, good cages 100% -> 98%. Old model: `shapes-v24-before-badcage.json`.
- Combos (Nov 23): `bad_combo` near-misses (all features, but a big uneven warp or one part shoved off) added to none, 12% of none. User wants combos to take skill. Badly drawn combos accepted: puff 40->16%, tomb 57->30%, yinyang 60->23%, cloud 77->27%, plasma 61->37%, volcano 85->45%, iceberg 83->55%, thermo 91->47%, sun 92->75%. Good ones 96-100% (sun 96). Mildly sloppy ones (warp 0.05) 89-97%. Side effects: H half-leg leak 5->16%, 2 real strokes (0, 43) now read as scythe. Old model: `shapes-v25-before-badcombo.json`.
- Doom (scythe), Nov 22 2026: four straight lines used to pass. `bladeCurve` must find a smooth run (between sharp corners, at least 15% of the stroke) turning 90°+ (`DOOM_CURVE`). Synthetic: curved blades 110–145°, straight/rounded-corner versions 15–76°. Not yet checked on real strokes.
- Doom, Nov 27 2026: triangle blades passed (smoothing turned a corner into "curve"), and good curves sometimes failed on the left point's length. Now the network only says a drawing is closest to a scythe (top non-none class, prob 0.3+), and two rules judge it: `bladeCurve` counts at most `CURVE_STEP` 6° per step of 64 (one smoothing pass), so corners barely count; it needs 65° (`DOOM_CURVE`). `scytheParts` checks handle up, blade out right, back to the handle, grip right again, at any lengths (mirrored too). Synthetic check (scratch harness, shaky hand): curved scythes 95-100% (left point tiny to long), triangle blades 0-1%, cane/stopped-early/no-grip 0%. Not yet checked on real strokes.
- Doom, Nov 27 2026 (later, real strokes `strokes-2026-11-27T08-41-45.json`): round balloon / P-loop blades passed (they curve, but have no point). Added a pointed-tip rule: the sharpest 3-step turn near the blade's far end must reach 105° (`TIP_SHARP`; real pointed tips 111-143°, balloons 74-100°). `DOOM_CURVE` 65 -> 74 (real triangles reached 66-69°, real curves 77°+). On that file: all 9 good scythes pass, all 23 triangles and 5 balloons fail. Synthetic: curved 94-100% (flatter lazy curve 83%), triangles 0%.
- Doom, Nov 27 2026 (third pass, `strokes-2026-11-27T08-49-05.json`): user flagged 11, 12, 33 as too sloppy (rounded, U-shaped blade ends). Tip sharpness now over 2 steps of 64, at least 95° (`TIP_SHARP`): the 17 accepted good scythes across both files are 96-134°, every rejected rounded end 89° or less. Also `TIP_ARRIVE` 20°: the outer edge must come down into the tip (good ones 25-75°); it rejects nothing in these files yet (a backstop for flat caps). Synthetic: curved 88-100%, triangles 0%.
- Combos (Nov 23, 2026): 24-class model adds iceberg, puff, thermo, plasma, sun, tomb; volcano gained a base line, yinyang its two dots; trefoil is now a near-miss (Plasma without the ball). Synthetic only: check with real strokes. A real Lightning scribble (rejected before) now reads as thermo (harmless: wrong charge fizzles). Old model: `shapes-v19-before-combos.json`. `eval_shapes.py <model>` compares models.
- Sunfire: exactly 8 points (`sunTips`, ml/sun_points.py: sharp turns the loop's way). Messy synthetic suns: 8 pass 95%, 7 pass 5%, 9 pass 2%.
- Plasma: exactly 3 petals (`plasmaPetals`, ml/petals.py: trips out from the middle that turn back before the ball). Circle-first or petals-first. Messy synthetic: 3 pass 96%, 2 never, 4 pass 7%. Both 70% network threshold (not the strict 90%).

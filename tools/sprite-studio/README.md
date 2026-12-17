# PocketDJ Sprite Studio v4: interchangeable heads, playback, sleeve and mixer integrity

Open [the standalone studio](../../public/PocketDJ_Sprite_Studio.html) in a browser. It works offline and does not alter the current pixel room or contact Spotify. The ten presets are P01–P10, made by re-targeting the existing approved A44, A47, A48, A10, A4 and A14 sleeve/hand layers around the canonical A8 table.

## Interchangeable heads

The library contains all twelve approved rigged head sources from the original Head Bob Lab: A44, A47, A48, A10, A4, A14, A36, A37, A38, I10, I11 and I12. The original source PNGs and four authored nod/tilt keys are embedded unchanged. The head-registration.json file records small, hand-calibrated integer translations that register each head against the common collar. The shared torso trims obsolete A44-cutout slivers above the collar and fills only the transparent central neck socket using existing hoodie pixels. Every rest head is still the exact source art, translated into place.

Choose **Head artwork** independently of either arm or use **Next** to cycle through the library. **Check all** evaluates the current pose with every head at every key, against the union of the four rendered arm positions. The export includes compatibility results for each head and gates the selected head across independent arm keys. The ten presets have intentionally chosen expressions suited to their gestures, including down-left/down-right focused heads and smiling/relaxed heads.

The shared head-library ZIP directory contains twelve original unmodified PNGs, twelve 4-cell native-nod strips at zero torso shift, and head-rigs.json with the original keys, registration, and common attachment pivot. A selected pose-specific head strip already includes its own torso shift and nod strength. Other heads can be independently attached by drawing the normalized strip with the pose's torso shift or resampling the original source with the exported head calibration.

## Playback

The v3 preview rebuilt geometry and repeated full alpha checks during animation. V4 caches the four rendered key combinations and their integrity results; cheap canvas composites update the preview. A timer-based BPM clock starts with an immediate key change and does not rely on requestAnimationFrame. Pause cancels the timer; changing the head, scratch/mixer toggles, pose geometry or BPM updates playback without stale frames.

## Arm reconstruction

The original sleeve source art was cut tightly at the torso overlap. Moving a clipped sleeve out to a wide elbow exposed its missing underside. V3 rectifies the existing source fabric into complete cross-sections, wraps it around a continuously bent shoulder/elbow/wrist mesh, and blends the shoulder cap into the original torso. It keeps the original cuff and hand pixels, with only tiny detached source specks removed. The renderer is nearest-neighbor pixel sampling, not a 3D render or replacement head.

## Authoring

1. Select a pose, click **+ New pose**, and give the copy a name.
2. Select a head variant independently of the arms. Select screen-left or screen-right arm and its source art. Set the target and drag its fingertip and elbow (or enter coordinates). The calibrated source wrist follows fingertip and angle; the full-width sleeve follows both joints.
3. Choose a gesture. A platter supports Scratch or Hold; a knob supports Turn knob or Hold; a mixer fader supports Ride fader or Hold; a cue/button supports Tap button or Hold. Table brace and free hand support Hold. Choose mixer travel independently of scratch travel.
4. Adjust upper-body shift and stance width. The body and head translate together; a separate 0–6 px nod control scales the original calibrated four-key head translations and rotations. Setting nod to zero locks the chosen head.
5. Turn on Guides, inspect all four action keys, and check sleeve and head status. Scratch rotates the fingertip along the calibrated record ellipse and supplies the corresponding record angle. Knob turns twist the wrist near the control, button taps lift/press/recover, and fader rides move along the mixer. Mixer and scratch playback can be toggled independently. The art-based mixer anchor zones are calibrated to the visible control rows, not a claim about a specific real-world mixer model. Two hands on the same record (P09) must use the same scratch key in the live animation controller.
6. Turn guides off and visually inspect the silhouettes. **Export pose kit** checks each arm and the selected head at every key, records compatibility of all twelve heads against the union of arm keys, and rejects an invalid export. **Save project** stores edits, source PNG replacements and all pose copies, even if a pose needs more work. V2 saved projects load with inferred mixer gestures; old upper-row mixer contacts are mapped to EQ without moving the fingertip. V2/V3 projects without a head field retain their original A44 head.

## Integrity acceptance criteria

- Actual rendered sleeve pixels fill both sides of each section through the upper arm and forearm, with at least 90% sampled interior coverage and 78% of the expected half-width on both sides.
- The shoulder has real overlapping torso pixels; the wrist and hand are part of the same connected silhouette, with no meaningful detached arm fragments.
- Source fabric and original hand must be present. No imaginary replacement hand is generated for invalid source imports.
- The joint reach, projected segment length and bend must stay within the documented tolerances in rig.js. The control contact must stay inside the calibrated platter or mixer region.
- The arm test runs for every preset across all four keys, three scratch excursions (0°, 12°, 24°), and normal/max mixer travel (100%, 150%). Real clipped arms from the original P06/P09 exports are regression fixtures. Deliberately cut underside, wrist, and shoulder examples must also fail.
- Head integrity checks the actual rendered alpha area and connected source silhouette, a filled central collar socket, measurable head-to-torso overlap, and upper-head clearance from both arms. Every head/pose pairing is tested at all four nod keys, nominal and maximum nod excursion, against the union of the extreme arm keys.

Automated coverage and connection checks cannot guarantee an aesthetically believable pose. Visual review at native and room sizes remains part of approval.

## Files

- public/PocketDJ_Sprite_Studio.html: standalone browser app, includes the original source pixels, ten repaired presets and all twelve head rigs.
- public/sprite-studio/PocketDJ-Ten-Pose-Kit.zip: produced through the studio's own **Export all** action.
- public/sprite-studio/PocketDJ-Ten-Base-Poses.aseprite: ten tagged base frames, each with editable legs, torso and arms plus locked table and selected face layers. Table cels link to the original.
- public/sprite-studio/Ten-Pose-Preview.jpg: current default poses with selected heads.
- public/sprite-studio/Head-Library-Preview.jpg: all twelve heads on the same body.
- public/sprite-studio/Arm-Integrity-Before-After.jpg: v3 historical P06/P09 sleeve comparison.
- public/sprite-studio/Mixer-Gestures.gif: action-key preview using exported layers.
- public/sprite-studio/validation.json: browser validation results.

Each ZIP pose has a transparent base PNG, preview including the canonical table, legs and torso PNG, left/right/head strips with four independent 582×652 cells, and a calibration JSON file. The root contains shared canonical table, project metadata, README and head-library. Composition order is legs → table/record graphics → torso → left arm → right arm → head. The pocketdj-pose-strip.v3 schema preserves separate strips and adds selected head rig, shared library compatibility, gesture actions, exact control values, and per-key integrity results. Existing room runtime expects legacy affine scratch-rig JSON, so the new strip format still needs a runtime adapter and transition authoring before shipping these poses in the live animation rotation.

## Rebuild and validation

The embedded assets.json is a checked-in snapshot of the approved pixel source layers. Regenerate only after running the existing scripts/build_head_bob_assets.py and scripts/build_scratch_rig_assets.py and optionally passing the directory that holds those generated sources to prepare.py (requires Python Pillow and NumPy). The source does not need to be regenerated to build the studio.

    node tools/sprite-studio/build.cjs
    CHROMIUM_PATH=/path/to/chromium node tools/sprite-studio/validate.cjs /tmp/pose-validation
    python tools/sprite-studio/aseprite.py /tmp/pose-validation/PocketDJ-Ten-Pose-Kit.zip /tmp/pose-validation/PocketDJ-Ten-Base-Poses.aseprite

The validator renders all 4×4×4 independent frame combinations per pose (640), runs 480 actual arm-integrity checks, verifies all 120 head/body pairings across 960 actual head-integrity checks, rejects four historical clipped-arm fixtures, three deliberately damaged arms and three damaged heads, verifies invalid kit export is blocked, confirms independent scratch, mixer and nod animations, and checks drag/edit, head switching, project save/load, all-pose export, and mobile viewport overflow. A mobile-touch browser regression disables requestAnimationFrame, presses Play, verifies changes in actual rendered artwork with the table and guides disabled, switches heads while playing, and verifies Pause freezes the preview.

Finger shapes remain the approved drawings and are not individually articulated. No live room, main-branch assets, playback or transition behavior is modified.

The branch's Sprite Studio integrity GitHub Actions workflow runs the same validator on sprite-tool changes and pull requests touching these files. It installs Playwright in an isolated temporary directory without altering PocketDJ's runtime dependencies.

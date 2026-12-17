# PocketDJ Sprite Studio v3: complete sleeves and mixer performance

Open [the standalone studio](../../public/PocketDJ_Sprite_Studio.html) in a browser. It works offline and does not alter the current pixel room or contact Spotify. The ten presets are P01–P10, made by re-targeting the existing approved A44, A47, A48, A10, A4 and A14 sleeve/hand layers around the exact A44 head and canonical A8 table.

## Arm reconstruction

The original sleeve source art was cut tightly at the torso overlap. Moving a clipped sleeve out to a wide elbow exposed its missing underside. V3 rectifies the existing source fabric into complete cross-sections, wraps it around a continuously bent shoulder/elbow/wrist mesh, and blends the shoulder cap into the original torso. It keeps the original cuff and hand pixels, with only tiny detached source specks removed. The renderer is nearest-neighbor pixel sampling, not a 3D render or replacement head.

## Authoring

1. Select a pose, click **+ New pose**, and give the copy a name.
2. Select the screen-left or screen-right arm and its source art. Set the target and drag its fingertip and elbow (or enter coordinates). The calibrated source wrist follows the fingertip and angle; the full-width sleeve follows both joints.
3. Choose a gesture. A platter supports Scratch or Hold; a knob supports Turn knob or Hold; a mixer fader supports Ride fader or Hold; a cue/button supports Tap button or Hold. Table brace and free hand support Hold. Choose mixer travel independently of scratch travel.
4. Adjust upper-body shift and stance width. The body and head translate together; a separate four-key nod offsets the head by 0–6 px.
5. Turn on Guides, inspect all four action keys, and check the sleeve status for both arms. Scratch rotates the fingertip along the calibrated record ellipse and supplies the corresponding record angle. Knob turns twist the wrist near the control, button taps lift/press/recover, and fader rides move along the mixer. Mixer and scratch playback can be toggled independently. The art-based mixer anchor zones are calibrated to the visible control rows, not a claim about a specific real-world mixer model. Two hands on the same record (P09) must use the same scratch key in the live animation controller.
6. Turn guides off and visually inspect the silhouettes. **Export pose kit** checks each arm at every key and rejects an invalid export. **Save project** stores edits, source PNG replacements and all pose copies, even if a pose needs more work. V2 saved projects load with inferred mixer gestures; old upper-row mixer contacts are mapped to EQ without moving the fingertip.

## Integrity acceptance criteria

- Actual rendered sleeve pixels fill both sides of each section through the upper arm and forearm, with at least 90% sampled interior coverage and 78% of the expected half-width on both sides.
- The shoulder has real overlapping torso pixels; the wrist and hand are part of the same connected silhouette, with no meaningful detached arm fragments.
- Source fabric and original hand must be present. No imaginary replacement hand is generated for invalid source imports.
- The joint reach, projected segment length and bend must stay within the documented tolerances in `rig.js`. The control contact must stay inside the calibrated platter or mixer region.
- The test runs for every preset across all four keys, three scratch excursions (0°, 12°, 24°), and normal/max mixer travel (100%, 150%). Real clipped arms from the original P06/P09 exports are regression fixtures. Deliberately cut underside, wrist, and shoulder examples must also fail.

Automated coverage and connection checks cannot guarantee an aesthetically believable pose. Visual review at native and room sizes remains part of approval.

## Files

- `public/PocketDJ_Sprite_Studio.html`: standalone browser app, includes the original source pixels and ten repaired presets.
- `public/sprite-studio/PocketDJ-Ten-Pose-Kit.zip`: produced through the studio's own **Export all** action.
- `public/sprite-studio/PocketDJ-Ten-Base-Poses.aseprite`: ten tagged base frames, each with editable legs, torso and arms plus locked table and face layers. Table cels link to the original.
- `public/sprite-studio/Ten-Pose-Preview.jpg`: contact sheet.
- `public/sprite-studio/Arm-Integrity-Before-After.jpg`: P06/P09 comparison.
- `public/sprite-studio/Mixer-Gestures.gif`: action-key preview using exported layers.
- `public/sprite-studio/validation.json`: browser validation results.

Each ZIP pose has a transparent base PNG, preview including the canonical table, legs and torso PNG, left/right/head strips with four independent 582×652 cells, and a calibration JSON file. The root contains shared canonical table, project metadata and README. Composition order is legs → table/record graphics → torso → left arm → right arm → head. The `pocketdj-pose-strip.v2` schema preserves separate strips and adds gesture actions, exact control values, and per-key integrity results. Existing room runtime expects legacy affine scratch-rig JSON, so the new strip format still needs a runtime adapter and transition authoring before shipping these poses in the live animation rotation.

## Rebuild and validation

The embedded `assets.json` is a checked-in snapshot of the approved pixel source layers. Regenerate only after running the existing `scripts/build_scratch_rig_assets.py` and optionally passing the directory that holds those generated sources to `prepare.py` (requires Python Pillow and NumPy). The source does not need to be regenerated to build the studio.

```sh
node tools/sprite-studio/build.cjs
# With Playwright and Chromium available:
CHROMIUM_PATH=/path/to/chromium node tools/sprite-studio/validate.cjs /tmp/pose-validation
python tools/sprite-studio/aseprite.py /tmp/pose-validation/PocketDJ-Ten-Pose-Kit.zip /tmp/pose-validation/PocketDJ-Ten-Base-Poses.aseprite
```

The validator renders all 4×4×4 independent frame combinations per pose (640), runs 480 actual arm-integrity checks, rejects the four historical clipped-arm fixtures and three deliberately damaged arms, verifies invalid kit export is blocked, confirms the independent scratch, mixer and nod animations, and checks drag/edit, project save/load, all-pose export, and mobile viewport overflow. Finger shapes remain the approved drawings and are not individually articulated. No live room, main-branch assets, playback or transition behavior is modified.

The branch's `Sprite Studio integrity` GitHub Actions workflow runs the same validator on sprite-tool changes and pull requests touching these files. It installs Playwright in an isolated temporary directory without altering PocketDJ's runtime dependencies.

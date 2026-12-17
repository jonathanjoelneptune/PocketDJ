# PocketDJ Sprite Studio v2

Open [the standalone studio](../../public/PocketDJ_Sprite_Studio.html) in a browser. It works offline and does not alter the current pixel room or contact Spotify. The ten presets are P01–P10, made by re-targeting the existing approved A44, A47, A48, A10, A4 and A14 sleeve/hand layers around the exact A44 head and canonical A8 table. They are new compositions, not ten new AI-drawn characters.

## Authoring

1. Select a pose, click **+ New pose**, and give the copy a name.
2. Select the screen-left or screen-right arm and its source art. Set the target and drag its fingertip and elbow (or enter coordinates). The calibrated source wrist follows the fingertip and angle; nearest-neighbor strip skinning retargets the sleeve. The original face, palette and equipment coordinates stay fixed.
3. Adjust upper-body shift and stance width. The body and head translate together; a separate four-key nod offsets the head by 0–6 px.
4. Turn on Guides and inspect the four scratch frames. Scratch travel is an angular excursion along the existing calibrated record ellipse, with the same signed angle supplied for the record. Non-platter contacts remain fixed. Hands sharing a platter (P09) must use the same scratch key so they do not fight the same record.
5. Turn guides off, inspect at normal size and use **Export pose kit**. **Save project** stores edits, source PNG replacements and all pose copies. **Export all** exports every pose. Import new full-size source sleeve PNGs using the selected source's existing calibrated landmarks.

## Files

- `public/PocketDJ_Sprite_Studio.html`: standalone browser app, includes the actual original source pixels and the ten presets.
- `public/sprite-studio/PocketDJ-Ten-Pose-Kit.zip`: produced through the studio's own Export all action.
- `public/sprite-studio/PocketDJ-Ten-Base-Poses.aseprite`: ten tagged base frames, each with editable legs, torso and arms plus locked table and face layers. Table cels link to the original.
- `public/sprite-studio/Ten-Pose-Preview.jpg`: contact sheet.
- `public/sprite-studio/validation.json`: browser validation results.

Each ZIP pose has a transparent base PNG, preview including the canonical table, legs and torso PNG, left/right/head strips with four independent 582×652 cells, and a calibration JSON file. The root contains shared canonical table, project metadata and README. Composition order is legs → table/record graphics → torso → left arm → right arm → head. Existing runtime expects legacy affine scratch-rig JSON, so the new `pocketdj-pose-strip.v1` schema needs a small adapter and transition authoring before shipping these poses in the live animation rotation.

## Rebuild and validation

The embedded `assets.json` is a checked-in snapshot of the approved pixel source layers. Regenerate only after running the existing `scripts/build_scratch_rig_assets.py` and optionally passing the directory that holds those generated sources to `prepare.py` (requires Python Pillow and NumPy). The source does not need to be regenerated to build the studio.

```sh
node tools/sprite-studio/build.cjs
# With Playwright and Chromium available:
CHROMIUM_PATH=/path/to/chromium node tools/sprite-studio/validate.cjs /tmp/pose-validation
python tools/sprite-studio/aseprite.py /tmp/pose-validation/PocketDJ-Ten-Pose-Kit.zip /tmp/pose-validation/PocketDJ-Ten-Base-Poses.aseprite
```

The validator renders all 4×4×4 independent frame combinations per pose, checks platter reach at all four keys, confirms ten distinct base sprite hashes and moving scratch/head layers, checks drag/edit, project save/load and all-pose export, and verifies a mobile viewport has no horizontal page overflow. The artwork is a first authoring pass: extreme cross-body poses (P09/P10) may benefit from hand-drawn sleeve cleanup. Finger shapes are reused from the approved drawings, not articulated individually. No live room, main-branch assets, playback or transition behavior is modified.

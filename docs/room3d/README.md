# PocketDJ in 3D

This experiment lives on `pocketdj-3d`. The pixel room remains on `main`.

[Download the self-contained preview](https://raw.githubusercontent.com/jonathanjoelneptune/PocketDJ/pocketdj-3d/docs/room3d/PocketDJ-3D.html) and open the saved file in a WebGL 2 browser. If GitHub shows source code, use **Download raw file**. Four silent sample tracks exercise track changes and album colors without any network requests. Try landscape orientation on a phone.

![Front camera in the listening room](PocketDJ-3D.jpg)

## A one-minute tour

1. Choose **Room** to advance to the **Booth** camera. Press Next and watch the sleeve leave the queue, the DJ present it, and the disc slide onto the alternate turntable.
2. Select **Decks** to see the moving hands, tonearms, signal meters and printed vinyl. Pause for the phone pose.
3. Visit **Left wall** to find the previous cover in the collection. The right wall and window follow. Use the home button to reset.
4. Click the bulb to cycle through Auto, Concert, Disco, Lasers, Haze and Off. **CC** switches the lyrics and **Snow** switches the seasonal lights and outdoor flakes in the portable file.
5. Seek to about 88% of the progress bar, then let the track play through the last five seconds. The queued record can arrive early, with no second reveal when playback confirms it.

![DJ NES presenting the incoming album](DJ-NES.jpg)

| Control | Action |
| --- | --- |
| Drag, pinch or scroll | Orbit or zoom |
| Double-click or R | Reset the camera |
| C or Shift+C | Next or previous camera |
| L | Change party lighting |
| H | Hide or restore controls |
| Space or arrow keys | Pause, resume or change tracks in the portable player |

## Run the full application

Use Node 22.18+ and npm in a checkout of this branch.

```sh
npm ci
npm run build
npm run test:animation
npm run test:3d
npx vite --host 127.0.0.1
```

Open the root URL printed by Vite. Add `?scene=pixel` for the original room or `?view=booth` for a closer view. If WebGL 2 or the character asset fails, the application retains the pixel renderer. The mobile browser and the desktop embed use the same scene code.

The site uses the existing Spotify login or desktop bridge. Without browser tokens it starts the silent demo. The desktop embed waits for its host. The site strips query and hash from its OAuth redirect. Live browser sign-in requires that exact redirect URL in the Spotify app configuration. No credentials, authorized redirects or production deployment settings changed for this branch.

## Components and scope

| Component | 3D implementation |
| --- | --- |
| Room | Modeled walls, timber shelves, bins, individual spines, floorboards, rug, lamps and acoustic panels |
| Record collection | 56 mapped sleeves, including the cropped edge slots. Session art uses the existing image loader. Offline art comes from the original illustrated jackets. Played covers fill the central bays first, in memory for the current page. |
| DJ NES | The [Blender source](../../art/room3d/README.md) supplies the character, headphones, booth, two record pivots, 39 deforming bones and face controls. Eight clips blend scratching, gestures, idle phone, presentation and mixing. |
| Playback | Existing beat clock, quiet head-nod intervals, alternate decks, queue validation, Next Up crate, Now Playing stand and music-reactive speaker cones |
| Signs | Scrolling marquee, artist/album rotation, track slides, recessed ceiling lyrics, optional vinyl clock, tempo and lyric indicators |
| Window | Layered buildings, windows, twinkles, a separate sky, mullions and snowfall outside. The site follows the December through January 3 schedule. |
| Lighting | Album palette, wall bars, moving pools of light, warm lamps, festive bulbs, dust, coordinated disco reflections, concert beams, lasers and haze |

The scene uses new 3D motion clips and a modeled skyline. Some pixel pose variants, sprite calibration tools, and 2D screen effects have no direct 3D equivalent. The full site retains the existing controls around the WebGL canvas. The standalone review file contains only the room and demo controls. Its artwork and lyrics are illustrative. It does not play audio.

The production build, animation tests, transition tests and Chromium review use local or sample data. Confirm live album delivery, authorization, track queue timing and lyric availability on an authorized Spotify origin before considering a merge.

Run `npm run preview:3d` to recreate the portable HTML. If FFmpeg is installed, the packager compresses the original cover-print texture as JPEG. Without it, the same source PNG is embedded at full size.


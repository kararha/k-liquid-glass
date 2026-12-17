# K Liquid Glass

An open-source WebGL2 library for liquid glass in web interfaces and motion graphics. Build interactive lenses, layered surfaces and frame-by-frame animations.

**Alpha** · [دليل الاستخدام بالعربي](GUIDE.ar.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [MIT license](LICENSE)

The renderer bends an image, video frame or canvas that you supply. Use the same material with pointer input on the web or drive it from a frame number in a motion project. The recorder demo shows how a nested lens can bend the background while the timer stays sharp.

The API may change during development. Try the source locally with the commands below. Feedback and small, focused contributions are welcome.

## Run locally

Use a recent Node.js version with npm. The library and demo have no runtime dependencies. From the project root, run the tests and build the offline examples with one command.

```sh
npm run check
```

Open `dist/Studio.html` for the two-layer test. Try **Recorder**, **Lens** and **Panel**. Switch to **Grid** to judge distortion, then compare a photograph or the synthetic velvet texture. Drag the edge or tap to expand. Use **Motion** to play the 240-frame test. Drag the time control to inspect a pose. **Get code** captures that pose with the current material. Apply the snippet to your own canvases and supply a loaded backdrop. The snippet excludes the demo artwork, interaction logic and animation timeline.

The recorder uses a simulated level. It requests no permissions and creates no audio files. The live surface takes numeric input from the caller.

Open `dist/Lab.html` for the earlier single-layer exploration. The demo is a self-contained offline file. In **Web**, switch shapes, move the pointer, and drag near an edge. In **Motion**, play or scrub the four-second study. Choose **Blueprint** to inspect how lines bend. **Open image** uses a local file in memory. Reload to return to the original artwork.

## Add a surface

```js
import {createGlass, sampleFrame} from './src/index.js';

const canvas = document.querySelector('canvas');
const image = document.querySelector('img');
await image.decode();
canvas.width = image.naturalWidth;
canvas.height = image.naturalHeight;

const lens = createGlass(canvas);
lens.setSource(image);
lens.draw({width: 0.6, height: 0.28, round: 1, depth: 0.7, frost: 0.12});

const keys = [
  {time: 0, width: 0.20, pulse: 0},
  {time: 0.26, width: 0.64, pulse: 0.56},
  {time: 0.55, width: 0.60, pulse: 0.12}
];
function drawFrame(frame, fps) {
  lens.draw({...sampleFrame(frame, fps, keys), height: 0.28, round: 1});
}
drawFrame(15, 60);
// Call lens.dispose() on unmount.
```

The canvas covers the scene. Use a decoded image, video frame or 2D canvas as the source. Its pixels stretch to the output size. Match the aspect ratio or draw a crop to a canvas first. Call setSource again after new video pixels are ready. Use same-origin sources or configure cross-origin image access where needed. There is no automatic capture of arbitrary page content.

## Layered glass

For a nested button, call drawLayers once with the base followed by the inner lens. Each pass samples the previous one. The initial texture remains unchanged, so seeking does not accumulate distortion.

```js
// canvas has a 4 by 3 aspect ratio
lens.drawLayers([
  {width: .72, height: .30, round: 1, depth: .81, convexity: .8, frost: .26},
  {x: .7475, y: .50, width: .15, height: .20, darken: .73, shine: .95}
]);
```

Two intermediate GPU buffers are reused as needed. Each additional layer adds a full-screen pass and a mipmap refresh. Use a single draw for an isolated panel and measure the cost on the target device. Do not sample the screen or capture a microphone just to preview a design.

## Drive the recorder from a frame

Use two canvases overlaid in the same 4 by 3 container. Place the ink canvas on top, with pointer events disabled. Match the aspect ratio of the drawing buffers and supply a loaded image or canvas. Use accessible DOM controls if the surface is interactive.

```js
import {createRecorderSurface, recorderPose} from './src/recorder.js';
import {sampleFrame} from './src/motion.js';

const view = createRecorderSurface(glassCanvas, inkCanvas);
view.setSource(source);
const keys = [
  {time: 0, open: 0, level: 0},
  {time: .28, open: 1.08, level: .8},
  {time: .52, open: 1, level: .36}
];
function draw(frame, fps) {
  const {open, level} = sampleFrame(frame, fps, keys);
  const pose = recorderPose(open, frame / fps, level);
  pose.shell = {depth: .78, glowSpread: .88};
  pose.lens = {darken: .82};
  view.draw(pose);
}
draw(24, 60);
// view.dispose() on unmount.
```

`recorderPose` uses 720 by 540 logical units. For a custom layout, pass the reference width and height as the third and fourth arguments to createRecorderSurface. Set x, y, w, h in that space. Optional pull is [x, y, horizontal force, vertical force]. Set nested or ink to false to isolate a layer. An app can supply a level from 0 to 1. This module only renders a control.

## Controls

Positions use a top-left origin. Shape sizes are fractions of the viewport. Angles are in radians. Skew, pinch and pull are signed. Colour and optical controls are normalized to 0–1.

| Fields | Meaning |
| --- | --- |
| x, y, width, height | Centre and size relative to the output. For a circle use equal pixel dimensions. |
| round | Fraction of the maximum corner radius. |
| depth, frost, dispersion, zoom | Edge displacement, softness, channel separation and magnification. |
| shine, lightX, lightY | Rim intensity and light position. |
| pullX, pullY | Local deformation around the light position, from −1 to 1. |
| pulse, glowSpread, spill | Glow intensity, spread across the lens and spill outside. |
| lightMix, lightAngle, glint | Blend from pointer lighting to a fixed angle in radians and adjust the small highlight. |
| convexity, bevel, darken, opacity | Edge profile, bevel width, dark tint and opacity of the entire effect. |
| angle, skew, pinch | Rotation in radians, horizontal shear and centre constriction. |

## Implementation

- `src/optics.js` calculates a rounded shape with a signed distance field. Local displacement modifies the outline. Its gradient drives offset texture samples, a soft shadow, rim light, colour separation and a lower glow.
- `src/motion.js` exposes an interactive spring and a pure frame sampler. Supply complete numeric keyframes with increasing times in seconds. The rendered result is seekable with a fixed source and settings. Cross-device pixel identity is untested.
- `src/index.js` owns the WebGL2 context. Draw labels and interactive controls above the canvas to keep text sharp and accessible. The demo falls back to a translucent CSS shape when WebGL2 is missing. Only the WebGL path computes refraction.
- `demo/` contains the procedural scenery and the two input modes. No external UI library or borrowed artwork is bundled.

## Verification and boundaries

Run `npm test` for numeric controls, springs, clock formatting, layering geometry and frame sampling. Open `dist/Check.html` and `dist/StudioCheck.html` in a browser with WebGL2. The title reports the browser test result. The second suite compares canvas pixels after a seek, glyph visibility, layer toggles, source replacement, and three-pass rendering.

The CSS fallback approximates a translucent shape. It cannot bend the scene. The WebGL shader is an artistic approximation. It does not trace light through 3D geometry. Transparent DOM compositing, packaged React or Remotion adapters, video export and real recording are outside this prototype. Use your hosting toolkit to synchronize a video backdrop before each frame. Performance and colour consistency across mobile hardware still need testing.

# K Liquid Glass

An independent material study for interactive sites and frame-driven motion design. The first experiment covers a single refractive surface over a supplied background. An orb, a capsule and a panel share the same renderer.

## Run locally

Use a recent Node.js version with ES modules and the built-in test runner. No dependency installation is needed.

```sh
npm test
npm run demo
```

Open `dist/Lab.html` in a browser. The demo is a self-contained offline file. In **Web**, switch shapes, move the pointer, and drag near an edge. In **Motion**, play or scrub the four-second study. Choose **Blueprint** to inspect how lines bend. **Open image** uses a local file in memory. Reload to return to the original artwork.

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

## Controls

Positions use a top-left origin. Values are normalized to 0–1 except signed pull values.

| Fields | Meaning |
| --- | --- |
| x, y, width, height | Centre and size relative to the output. For a circle use equal pixel dimensions. |
| round | Fraction of the maximum corner radius. |
| depth, frost, dispersion, zoom | Edge displacement, softness, channel separation and magnification. |
| shine, lightX, lightY | Rim intensity and light position. |
| pullX, pullY | Local deformation around the light position, from −1 to 1. |
| pulse | Intensity of a coloured inner glow. Supply your own normalized envelope. |

## Implementation

- `src/optics.js` calculates a rounded shape with a signed distance field. Local displacement modifies the outline. Its gradient drives offset texture samples, a soft shadow, rim light, colour separation and a lower glow.
- `src/motion.js` exposes an interactive spring and a pure frame sampler. Supply complete numeric keyframes with increasing times in seconds. The rendered result is seekable with a fixed source and settings. Cross-device pixel identity is untested.
- `src/index.js` owns the WebGL2 context. Draw labels and interactive controls above the canvas to keep text sharp and accessible. The demo falls back to a translucent CSS shape when WebGL2 is missing. Only the WebGL path computes refraction.
- `demo/` contains the procedural scenery and the two input modes. No external UI library or borrowed artwork is bundled.

## Next milestones

1. Test two stacked lenses with independent shading and a sharp icon layer. Add spring-driven press, merge, split and settling. Verify against a moving grid and a high-contrast image.
2. Build adapters for native web controls and React. Keep keyboard input, focus states, RTL layout, reduced motion and accessibility outside the shader.
3. Build a Remotion adapter that passes frame, fps and the decoded backdrop into the same renderer. Allow optional GSAP timelines to drive parameters by explicit seek. Verify seeking, 30/60 fps parity, portrait and landscape exports, and transparent overlays when a separate backdrop is available.
4. Measure live performance on desktop and mobile, test browser fallbacks, then decide on the component catalogue and publication terms.

The first release is a local prototype. It contains no microphone capture, recording application, video encoder, React wrapper or packaged Remotion integration.

For a browser smoke test open `dist/Check.html` with WebGL2 enabled. The document title reports the result of the shape, pointer, backdrop, and same-frame pixel checks.

# K Liquid Glass

An open-source glass component library and offline design studio for websites and motion graphics. Pick an effect, change its labels and material, then copy the configured source or an AI prompt.

**0.7 alpha** · [دليل الاستخدام بالعربي](GUIDE.ar.md) · [Contributing](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [MIT license](LICENSE)

The renderer bends an image, video frame or canvas that you supply. Use the same material with pointer input on the web or drive it from a frame number in a motion project. The recorder demo shows how a nested lens can bend the background while the timer stays sharp.

The API may change during development. Try the source locally with the commands below. Feedback and small, focused contributions are welcome.

## Run locally

Use a recent Node.js version with npm. The library and demo have no runtime dependencies. From the project root, run the tests and build the offline examples with one command.

```sh
npm run check
```

Open **`dist/Studio.html`** to browse the library. You can move this single file anywhere and open it offline. The source pages under `demo/` use the generated scripts in `dist/` and must stay in their original folders. Run `npm run demo` after changing the source to refresh both entry points.

## Library

The gallery has 34 entries. The 32 interactive exports include Glass Recorder and 31 controls and effects. The two material studies export individual poses.

| Category | Available in Studio |
| --- | --- |
| Components | Glass Toggle, Navbar, Button, Toast, Recorder, Slider, Search, Select, Checkbox, Dialog, Accordion, Card, Input, Tooltip, Progress and Pagination |
| Text Animations | Crystal Reveal, Prism Type, Word Shift, Glass Sweep, Liquid Morph, Glass Text and Light Scan |
| Transitions | Glass Iris, Liquid Wipe and Prism Fold |
| Scroll Animations | Depth Stack, Focus Scroll and Glass Rail |
| Animations | Glass Orbit, Liquid Ripple and Glass Loader |
| Materials | Optical Lens and Glass Panel |

Select a card or search by name. You can open an entry directly with a fragment such as `dist/Studio.html#toggle` or `dist/Studio.html#recorder`. Edit the controls in **Customize**. **Code** offers a complete file, its usage and a download. **Copy for AI** includes the source, configuration and integration steps for the selected format. Studio never sends your prompt anywhere.

### Add a website control

Select **Glass Toggle → Code → React** and download `GlassToggle.jsx`. The selected configuration is embedded, including your two labels. Use the component in a project with React and JSX support.

```jsx
import GlassToggle from './GlassToggle.jsx';

export default function ModePicker() {
  return (
    <GlassToggle
      offLabel="Sleep"
      onLabel="Work"
      onChange={working => console.log(working)}
    />
  );
}
```

For plain JavaScript, select **JavaScript** and download `toggle.js`. Import it in an ES module served over HTTP.

```js
import mount from './toggle.js';

const toggle = mount(document.querySelector('#mode'), {
  value: true,
  onChange: working => console.log(working)
});
toggle.update({ speed: 1.2 });
// Call toggle.dispose() when removing the control.
```

Use **HTML** to open a standalone example with a sample background. React and JavaScript use your own page as the backdrop. Set the CSS custom property `--glass-unit` on a parent to change the base size from 16px. The Light, Dark and Iris backgrounds are preview tools. Choose dark text on light backgrounds and check contrast against the final page.

You can also import `createGlassUI` and `glassCatalog` directly from [src/controls.js](src/controls.js). For example, `createGlassUI(host, 'navbar', { items: 'Inbox, Draft', hrefs: '/inbox, /drafts' })` mounts a navigation bar. Supply up to six comma-separated links. Studio previews selections locally. Exported links support HTTP(S), root and dot-relative paths, and fragments.

| Event | Value |
| --- | --- |
| `onChange` | Boolean for Toggle, Checkbox and Accordion. Zero-based index for Navbar and Select. One-based page for Pagination. String for Search and Input. Percentage for Slider. |
| `onAction` | Button or Card label, submitted Search or Input text, dialog decision, toast dismissal or ripple. |
| DOM events | `glass-change` and `glass-action` bubble to the host. Read `event.detail`. |

The controls own their DOM in a shadow root. Use callbacks for forms and application state. A typed input value remains local to Glass Input. The Search preview updates the exported initial query, so review it before sharing. The JavaScript handle supports `update`, `replay` and `dispose`. The React ref offers `replay()` and, on notifications, tooltips and dialogs, `show()` and `dismiss()`. Set a toast timeout in milliseconds, or use zero for manual dismissal. Text effects respect reduced motion. Crystal Reveal preserves connected Arabic words.

Web controls use CSS backdrop blur, moving highlights and a rounded SVG displacement map where the browser supports it. The fallback keeps the CSS material. The WebGL2 renderer below works on supplied textures for the recorder and the material studies. The Studio monogram stays outside component exports.

### Control the lens and timeline

The toggle uses a damped spring and carries velocity into a reversal. The WebGL2 lens samples a procedural switch track. The icons and labels remain in the DOM. Disable **WebGL lens** (`gpu: false`) for CSS with SVG displacement where supported. The fallback also activates when WebGL2 is unavailable. The switch reports the day mix through `onProgress` for a synchronised background.

Choose **Text Animations**, **Transitions** or **Scroll Animations**. Drag **Progress** to hold a pose and press **Replay** to resume from the start. The JavaScript handle and React ref accept `seek(progress)` with a fraction from 0 to 1. The recorder has a separate frame-based API. Duration and stagger use milliseconds. Word Shift and Liquid Morph use duration per phrase and accept both `,` and `،`. Crystal Reveal keeps connected Arabic words together. Choose Reverse to change the order or sweep direction. The system reduced-motion preference stops autoplay.

### Use live scenes

Open **Transitions** or **Scroll Animations** and copy the configured file. In JavaScript or on a React ref, `setContent(name, element)` moves an existing DOM element into a named slot. Pass `null` to restore its sample. A transition has `from` and `to` slots. Scroll cards use `slide-0`, `slide-1` and so on, up to six, based on the items list.

```js
import mount from './liquid-wipe.js';

const wipe = mount(document.querySelector('#stage'), { loop: false });
wipe.setContent('from', document.querySelector('#intro'));
wipe.setContent('to', document.querySelector('#outro'));
wipe.seek(0.5);
wipe.replay();
// Call wipe.dispose() when removing the scene.
```

A scroll example follows its own scroll area. A mouse wheel, swipe or keyboard input interrupts a guided replay. To drive the effect from an external scroll container or animation timeline, pass its normalized progress to `seek`. Easing and duration affect the guided replay. Native scrolling follows the reader directly.

## Take Glass Recorder into another project

Choose a material and a background. Drag the edge, tap the glass or press Space. Use **Motion** to play the four-second sequence or scrub to a starting frame. The counter shows seconds and frames at 60 fps. **Advanced optics**, **Layers** and **Motion** contain additional controls. Autoplay applies on export and respects reduced motion.

| Goal | In Studio | In the destination |
| --- | --- | --- |
| React | **Code → React → Download** or **Copy component source** | Save `GlassRecorder.jsx` and render `<GlassRecorder />` in a React project with JSX support. |
| JavaScript | **Code → JavaScript** | Save `glass-recorder.js` next to an ES module. Use the example below. Serve the app over HTTP. |
| Standalone | **Code → HTML → Download** | Open `recorder.html` directly in a browser. |
| Coding assistant | **Copy for AI → Copy prompt** | Paste the instructions, usage and complete component into your assistant. Choose the format in **Code** first. The default is React. |
| Change settings | **Copy configured code** | Replace the usage example after saving the component. The usage imports the source file. |

The full file contains the renderer, selected defaults, timeline, interaction and procedural backgrounds. Existing React apps need no extra libraries. **Copy install command** only installs React and React DOM if missing. The clipboard has a manual selection fallback. Local photographs require explicit opt-in. Including a photograph embeds a cropped PNG in the source and prompt. Check the clipboard contents before sharing. Large images can exceed an assistant's input limit.

```jsx
import GlassRecorder from './GlassRecorder.jsx';

export default function Preview() {
  return <GlassRecorder />;
}
```

```js
import mountRecorder from './glass-recorder.js';

const player = mountRecorder(document.querySelector('#host'));
player.pause();
player.seek(134);
player.update({ frost: 0.33, speed: 1.5 });
player.play();
// On removal, call player.dispose().
```

**Motion projects** can pass a React `frame` prop from 0 through 239 to override autoplay. A React ref exposes `play()`, `pause()`, `seek(frame)` and `toggle()`. The framework-free player in [src/player.js](src/player.js) exposes these methods plus `update()` and `dispose()`. It mounts in a dedicated element with a 3:2 visible area. Set `startFrame`, `autoPlay`, `loop` or `speed` to control playback. A drag or simulated live input is temporary. Use **Code → Single frame** to capture a particular pose with the low-level library. **Materials → Optical Lens** and **Glass Panel** are single-frame studies.


The recorder uses a simulated level. It requests no permissions and creates no audio files. The live surface takes numeric input from the caller.

### Inspect the optics

Choose **Crystal**, **Glass Recorder** and **Grid**. Turn off **Simulated glow** and **Icons & type**. At frame 134, move **Thickness** between 0 and 0.78. Watch the straight lines fold into the bevel. **Index of refraction** changes the bend angle, and **Reflection** brings the scene colour back into the rim. Switch to **Velvet** and compare **Motion response** at 0 and 1 while dragging or scrubbing frames 108–165.

Toggle **Studio reflections** to compare a generated lighting panorama with reflections from the scene alone. **Caustics** controls the light concentrated by the curved ends. **Adaptive light** adjusts the highlights against the local backdrop and helps preserve white labels on the recorder. Drag the top edge and release it, or jump to frame 154 and toggle **Release ripple** to inspect the wave. Studio skips release waves when reduced motion is enabled.

The recorder starts with the Iris backdrop. Choose Velvet to compare against the earlier default.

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

## Independent reflections and release motion

Both renderers accept an optional equirectangular image, canvas or decoded video frame for reflections. A 2:1 aspect ratio is recommended. The centre of the map faces the camera, and its horizontal edges wrap. The generated studio map works offline.

```js
import {createGlass, studioEnvironment} from './src/index.js';

const surface = createGlass(glassCanvas);
surface.setSource(backdrop);
surface.setEnvironment(studioEnvironment());
// Reuse the uploaded lighting while changing the backdrop or pose.
function drawAt(timeSeconds, releaseSeconds, x, y) {
  surface.draw({
    thickness: .7, reflection: .82, envMix: .8, envAngle: .24,
    caustics: .72, adaptive: .74, inkContrast: 0,
    wave: .92, waveAge: timeSeconds - releaseSeconds, waveX: x, waveY: y
  });
}
drawAt(1.18, 1, .31, .42);
// surface.setEnvironment(null) returns to scene reflections.
// surface.dispose() releases the lighting and scene textures.
```

Pass the release point as fractions of the viewport. The wave travels in screen space for one second. A negative age samples the resting pose, as does an age of one or greater. Supply the same release event and time on a seek. The renderer stores no simulation history. In a worker, supply a canvas to `studioEnvironment(new OffscreenCanvas(512, 256))`.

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
  const prev = sampleFrame(Math.max(0, frame - 1), fps, keys);
  const next = sampleFrame(frame + 1, fps, keys);
  const dt = (frame === 0 ? 1 : 2) / fps;
  pose.velocityX = Math.tanh((next.open - prev.open) / dt / 5);
  pose.response = .78;
  pose.shell = {depth: .78, thickness: .72, ior: 1.5, reflection: .76, glowSpread: .88};
  pose.lens = {darken: .82};
  view.draw(pose);
}
draw(24, 60);
// view.dispose() on unmount.
```

`recorderPose` uses 720 by 540 logical units. For a custom layout, pass the reference width and height as the third and fourth arguments to createRecorderSurface. Set x, y, w, h in that space. Optional pull is [x, y, horizontal force, vertical force]. Set nested or ink to false to isolate a layer. An app can supply a level from 0 to 1. This module only renders a control.

## Controls

Positions use a top-left origin. Shape sizes are fractions of the viewport. Angles are in radians. Skew, pinch, velocity and pull are signed. Optical gains use 0–1.

| Fields | Meaning |
| --- | --- |
| x, y, width, height | Centre and size relative to the output. For a circle use equal pixel dimensions. |
| round | Fraction of the maximum corner radius. |
| depth, frost, dispersion, zoom | Edge displacement, softness, channel separation and magnification. |
| thickness | Relative optical path length. Affects displacement, contact shadow and spacing between highlights. Zero removes the transmitted displacement. Zoom and surface lighting still apply. |
| ior | Index of refraction from 1 to 2.4, default 1.5. At 1 the ray travels straight through the cap. |
| reflection | Amount of the surrounding scene reflected in the surface, separate from the key light. |
| envMix, envAngle | Blend from scene reflections to the lighting map, and rotate it horizontally in radians. Without a map the renderer uses scene reflections. |
| caustics | Brighten regions where neighbouring refracted rays converge across the bevel. |
| adaptive, inkContrast | Adjust local exposure. The second control darkens bright regions for overlaid white text when adaptation is enabled. It defaults to zero on plain surfaces and one on the recorder shell. |
| wave, waveAge, waveX, waveY | Strength, seconds since release and normalized screen origin. Motion response scales the effect. Pass these fields on the recorder pose to drive both layers. |
| velocityX, velocityY | Signed motion inputs from −1 to 1. Positive values point right and down. Use the spring's velocity or sample the neighbouring poses, then scale to your desired speed. |
| response | Strength of optical changes due to motion and strain. Zero keeps the geometric pull and removes the additional optical reaction. |
| shine, lightX, lightY | Rim intensity and light position. |
| pullX, pullY | Local deformation around the light position, from −1 to 1. |
| pulse, glowSpread, spill | Glow intensity, spread across the lens and spill outside. |
| lightMix, lightAngle, glint | Blend from pointer lighting to a fixed angle in radians and adjust the small highlight. |
| convexity, bevel, darken, opacity | Edge profile, bevel width, dark tint and opacity of the entire effect. |
| angle, skew, pinch | Rotation in radians, horizontal shear and centre constriction. |

## Implementation

- `src/optics.js` uses the gradient of a deformed distance field and a superellipse profile to calculate a surface normal. It refracts the view ray and uses a Fresnel weight for reflections. The caustic approximation compares neighbouring rays along the bevel. The release response is a damped travelling wave. These approximations do not simulate full light transport or fluid flow.
- `src/environment.js` draws an optional panorama of studio light cards and dark flags. Each layer can blend this texture with its own scene reflection. Changing the environment leaves the transmitted backdrop intact.
- `src/motion.js` exposes an interactive spring and a pure frame sampler. Supply complete numeric keyframes with increasing times in seconds. The rendered result is seekable with a fixed source and settings. Cross-device pixel identity is untested.
- `src/index.js` owns the WebGL2 context. Draw labels and interactive controls above the canvas to keep text sharp and accessible. The demo falls back to a translucent CSS shape when WebGL2 is missing. In the recorder, the WebGL path computes refraction.
- `demo/` contains the Studio controls, component export templates and Lab. Procedural scenery lives in `src/`. No external UI library or borrowed artwork is bundled.

## Verification and boundaries

Run `npm test` for numeric controls, springs, clock formatting, layering geometry and frame sampling. After building the demo, open `dist/Check.html` and `dist/StudioCheck.html` in a browser with WebGL2. The title reports the browser test result. The second suite checks optical controls, motion response, glyph visibility, layer toggles, seeking a moving canvas, and three-pass rendering.

To verify all 31 web controls and effects, install Chrome and run the optional browser tests. The test bundles are created in a temporary folder. The React path extracts the component file from the prompt and compiles it locally. These checks do not send content to an AI service.

```sh
npm install --no-save --package-lock=false playwright esbuild react react-dom
npm run test:library
npm run test:effects
```

For the separate recorder cross-project browser test, install Chrome and make Playwright available to Node, for example with `npm install --no-save --package-lock=false playwright`. Run `npm run test:transfer`. This creates temporary projects, installs the test dependencies with npm, builds both React apps and compares their actual glass and text buffers with Studio in headless Chrome. The prompt test reads the component from its fenced code block without sending it to an external service. The suite also exercises the JavaScript and offline HTML routes. It prints the temporary directory so you can inspect the results.

The CSS fallback approximates a translucent shape. It cannot bend the scene. The WebGL shader is an artistic approximation. It does not trace light through 3D geometry. Transparent DOM compositing, Remotion packages, video export and real recording are outside this prototype. Use your hosting toolkit to synchronize a video backdrop before each frame. Performance and colour consistency across mobile hardware still need testing.

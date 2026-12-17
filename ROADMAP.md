# K Liquid Glass roadmap

The 0.7 alpha includes an offline gallery, 32 portable exports, two optical studies and a WebGL2 frame sampler. The items below describe proposed work. Priorities can change as we test the library in real projects.

## Next · Measure the renderer

- [ ] Benchmark one, two and three glass layers at the same resolution. Record browser, GPU, device pixel ratio, median frame time and the slowest five percent of frames.
- [x] Check moving backgrounds with a generated canvas. StudioCheck verifies the pixels after a backward seek in a two-layer scene.
- [ ] Test touch dragging, resize and the CSS fallback on a phone. Record where the fallback differs from the shader.

## Optics

- [x] Blend an independent lighting panorama with reflections from the scene. Cover upload, rotation, removal and pose export in StudioCheck.
- [x] Support a seekable release wave and compare the pixels before release, during motion and after settling.
- [x] Test white recorder labels against synthetic light and dark stripes with adaptive lighting enabled and disabled.
- [ ] Evaluate travelling waves at small radii and oblique angles, including the timing of a second release before the first settles.
- [ ] Check moving high-contrast patterns at multiple render scales for shimmer along the curved lip.
- [ ] Compare the inner lens on bright, dark and patterned backdrops, including the spill from a bright local light.

## Web integration

- [x] Test the Studio clipboard payloads for the 31 web controls in React, JavaScript and offline HTML.
- [ ] Check each control on physical iOS and Android devices, including SVG displacement fallback and VoiceOver.

- [x] Add a small framework-free example that layers focusable HTML controls over glass.
- [x] Build a React adapter that updates existing resources and releases them on unmount. Verify a mount, resize and unmount cycle.
- [ ] Check keyboard navigation, right-to-left layouts, reduced motion and high-contrast labels.

## Motion integration

- [ ] Connect the frame sampler to a Remotion example. Use the same scene at 30 and 60 fps, and compare poses at matching timestamps.
- [ ] Test a keyed camera move with a synchronized backdrop. Confirm a direct seek reproduces a frame reached through playback.
- [ ] Document the workflow for exporting a pose from Studio and driving it from another timeline.

## Before a stable release

- [ ] Document supported browsers and measured performance.
- [ ] Review the public API, provide migration notes and verify the exported modules from a clean checkout.

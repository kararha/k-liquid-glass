# K Liquid Glass roadmap

The current alpha includes a WebGL2 material, stacked lenses, a frame sampler and an offline studio. The items below describe proposed work. Priorities can change as we test the library in real projects.

## Next · Measure the renderer

- [ ] Benchmark one, two and three glass layers at the same resolution. Record browser, GPU, device pixel ratio, median frame time and the slowest five percent of frames.
- [ ] Check moving backgrounds with a generated canvas. Seek backward and confirm that the previous frame leaves no residue.
- [ ] Test touch dragging, resize and the CSS fallback on a phone. Record where the fallback differs from the shader.

## Web integration

- [ ] Add a small framework-free example that layers focusable HTML controls over glass.
- [ ] Build a React adapter that updates existing resources and releases them on unmount. Verify a mount, resize and unmount cycle.
- [ ] Check keyboard navigation, right-to-left layouts, reduced motion and high-contrast labels.

## Motion integration

- [ ] Connect the frame sampler to a Remotion example. Use the same scene at 30 and 60 fps, and compare poses at matching timestamps.
- [ ] Test a keyed camera move with a synchronized backdrop. Confirm a direct seek reproduces a frame reached through playback.
- [ ] Document the workflow for exporting a pose from Studio and driving it from another timeline.

## Before a stable release

- [ ] Document supported browsers and measured performance.
- [ ] Review the public API, provide migration notes and verify the exported modules from a clean checkout.

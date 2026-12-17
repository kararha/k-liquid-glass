# Contributing to K Liquid Glass

New to the project? Start with the [roadmap](ROADMAP.md) or report a reproducible issue from the demo. An Arabic or English description is welcome.

## Run the project

Use Node.js and npm. From your checkout, run `npm run check`. This runs the Node tests and generates the standalone HTML files under `dist/`. No dependency installation is needed.

Open `dist/Studio.html` and choose **Grid**. Select **Recorder**, drag an edge and toggle **Inner lens**. Switch to **Motion** and compare the same frame before and after a change. Rebuild with `npm run demo` whenever you edit the source.

## Choose where to work

| Area | Source | What to check |
| --- | --- | --- |
| Optical model and parameters | `src/optics.js`, `src/material.js` | Grid distortion, colour fringing and readable labels |
| WebGL resources | `src/index.js` | Resize, source replacement and multiple layers |
| Time and input | `src/motion.js` | Seeking and matching poses at different frame rates |
| Recorder example | `src/recorder.js`, `demo/recorder/` | Keep the timer and icons independent of the glass |

The offline builder combines modules in dependency order. If you add a module, include it in the relevant file list in `demo/build.js` and verify the generated pages.

## Verify a change

- Run `npm run check`. Add a focused regression test when you fix a bug.
- For rendering changes, open `dist/Check.html` and `dist/StudioCheck.html` in a WebGL2 browser. Each page reports its result in the tab title. The Node command builds these pages. You run the browser checks separately.
- For motion changes, try a direct seek and a replay. For an optics change, compare the same preset and frame on both Grid and Velvet.

## Report an issue or propose a change

Include the browser, device, backdrop, preset, frame number if relevant, and a short sequence of steps. Explain what you expected and what happened. The **Get code** button captures a pose for sharing. Use a built-in backdrop to keep personal imagery out of reports.

Keep each pull request focused. Describe the change, how you tested it and any limitations. Commit source and tests. Keep generated builds, personal recordings, private files and credentials out of Git.

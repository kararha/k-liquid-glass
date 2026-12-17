// Keep the payload identical across the clipboard, download and AI routes.
export function makeExport(format, config, bundle) {
  const { license, runtime, react } = bundle;
  const json = JSON.stringify(config, null, 2);
  const isReact = format === 'react';
  const html = format === 'html';
  const file = isReact ? 'GlassRecorder.jsx' : html ? 'recorder.html' : 'glass-recorder.js';
  const header = '/*\n' + license.trim() + '\n*/\n';
  const configLine = 'const configured = ' + json + ';\n';
  const vanilla =
    'export default function mountRecorder(host, options = {}) {\n  return createRecorder(host, { ...configured, ...options });\n}\n';
  const start = isReact ? react : vanilla;
  const src = header + start.trim() + '\n\n' + configLine + '\n' + runtime;
  const page = html
    ? [
        '<!doctype html>',
        '<html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>Glass Recorder</title>',
        '<style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f5f5f7}#recorder{width:min(94vw,780px);border-radius:24px}</style>',
        '</head><body><div id="recorder"></div>',
        '<script type="module">',
        src.replace(/<\/script/gi, '<\\/script'),
        'mountRecorder(document.getElementById("recorder"));',
        '<' + '/script></body></html>',
      ].join('\n')
    : null;
  const source = page || src;
  const settings = Object.entries(config).filter(([k, v]) => k !== 'backdrop' || !v.startsWith('data:'));
  const usage = isReact
    ? "import * as React from 'react';\nimport GlassRecorder from './GlassRecorder.jsx';\n\nexport default function App() {\n  return (\n    <GlassRecorder\n" +
      settings.map(([k, v]) => '      ' + k + '={' + JSON.stringify(v) + '}').join('\n') +
      '\n    />\n  );\n}'
    : html
      ? '<iframe title="Glass Recorder" src="./recorder.html"\n  style="border:0;width:100%;aspect-ratio:3/2"></iframe>'
      : "import mountRecorder from './glass-recorder.js';\n\nconst host = document.createElement('div');\nhost.style.borderRadius = '24px';\ndocument.body.append(host);\nconst player = mountRecorder(host, " +
        JSON.stringify(Object.fromEntries(settings), null, 2) +
        ');\n// Call player.dispose() when removing it.';
  const install = isReact ? 'npm install react react-dom' : null;
  const language = isReact ? 'jsx' : html ? 'html' : 'js';
  const notes = isReact
    ? 'Use the existing React and React DOM dependencies. Only if missing, run ' + install + '.'
    : html
      ? 'Save as a standalone page. For an existing site, place it alongside the page and use the iframe below.'
      : 'Use an ES module loaded from your app or a local HTTP server. No packages are required.';
  const prompt = [
    'Integrate this K Liquid Glass recorder in my ' +
      (isReact ? 'React' : html ? 'HTML' : 'JavaScript') +
      ' project.',
    'Keep the existing layout and tooling. Put the component in the requested area. In a blank project create a minimal responsive preview with a maximum width of 780px.',
    notes,
    'Save the exact file below as ' +
      file +
      '. Use the example as a guide and adapt only the relative import or embed path. Keep the supplied WebGL renderer, procedural artwork, settings, and animation. All required rendering code is included.',
    'This is a simulated microphone. Do not request audio permissions, upload data, or fetch assets.',
    'Preserve click, drag, Enter and Space. The loop has 240 frames at 60 fps. Respect reduced motion for autoplay. Verify the initial settings, playback and resizing in a browser, then report what you tested.',
    'Example usage\n```' + language + '\n' + usage + '\n```',
    'File: ' + file + '\n```' + language + '\n' + source.trimEnd() + '\n```',
  ].join('\n\n');
  return { file, usage, source, install, prompt };
}

// Generate only the selected widget. A copied button never imports Studio,
// the recorder engine, or the source of the other controls.
export function widgetExport(format, item, settings, bundle, scenes) {
  const component = item.name.replaceAll(' ', '');
  const react = format === 'react';
  const html = format === 'html';
  const file = react ? component + '.jsx' : item.id + (html ? '.html' : '.js');
  const literal = (value) =>
    JSON.stringify(value, null, 2)
      .replaceAll('<', '\\u003c')
      .replaceAll('>', '\\u003e')
      .replaceAll('`', '\\u0060');
  const { render, spring, shader, ...data } = item;
  const helpers = Object.entries({ spring, shader })
    .filter(([, f]) => f)
    .map(([key, fn]) => 'item.' + key + ' = ' + fn.toString() + ';\n')
    .join('');
  const header = '/*\n' + bundle.license.trim() + '\n*/\n';
  const defaults = 'const configured = ' + literal(settings) + ';\n';
  const code = 'const item = ' + literal(data) + ';\nitem.render = ' + render.toString() + ';\n' + helpers;
  const wrapper = react
    ? `'use client';
import { createElement, forwardRef, useEffect, useRef, useImperativeHandle } from 'react';

const ${component} = forwardRef(function ${component}({ className, style, ...props }, ref) {
  const host = useRef(null);
  const live = useRef(null);
  const initial = useRef(props);
  useEffect(() => {
    live.current = mountControl(host.current, item, { ...configured, ...initial.current });
    return () => { live.current.dispose(); live.current = null; };
  }, []);
  useEffect(() => {
    live.current.update({ ...configured, onAction: undefined, onChange: undefined, onProgress: undefined, ...props });
  });
  useImperativeHandle(ref, () => ({
    replay: () => live.current?.replay(),
    seek: progress => live.current?.seek(progress),
    setContent: (name, el) => live.current?.setContent(name, el),
    show: () => live.current?.show(),
    dismiss: () => live.current?.dismiss(),
  }), []);
  return createElement('div', { ref: host, className, style: { display: 'inline-grid', verticalAlign: 'middle', maxWidth:'100%', ...style } });
});
export default ${component};
`
    : `export default function mount(host, props = {}) {
  return mountControl(host, item, { ...configured, ...props });
}
`;
  const moduleText = header + wrapper + '\n' + defaults + code + '\n' + bundle.ui;
  const source = html
    ? [
        '<!doctype html>',
        '<html lang="en"><head><meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        '<title>' + item.name + '</title>',
        '<style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:' +
          scenes[item.scene] +
          ';--glass-unit:min(4.9vw,30px)}#app{max-width:94vw;text-align:center;position:relative}body:before{content:"";position:absolute;inset:0;opacity:var(--day,0);background:' +
          scenes.day +
          '}</style>',
        '</head><body><div id="app"></div><script type="module">',
        moduleText.replace(/<\\?\/script/gi, '<\\/script'),
        'mount(document.getElementById("app"), { onProgress(value) { if (item.id === "toggle") document.body.style.setProperty("--day",value); } });',
        '<' + '/script></body></html>',
      ].join('\n')
    : moduleText;
  const props = literal(settings);
  const usage = react
    ? "import * as React from 'react';\nimport " +
      component +
      " from './" +
      file +
      "';\n\nconst options = " +
      props +
      ';\n\nexport default function App() {\n  return <' +
      component +
      ' {...options} />;\n}'
    : html
      ? '<iframe title="' +
        item.name +
        '" src="./' +
        file +
        '" style="border:0;width:100%;aspect-ratio:3/2"></iframe>'
      : "import mount from './" +
        file +
        "';\n\nconst host = document.createElement('div');\ndocument.body.append(host);\nconst control = mount(host, " +
        props +
        ');\n// Call control.dispose() on removal.';
  const language = react ? 'jsx' : html ? 'html' : 'js';
  const install = react ? 'npm install react react-dom' : null;
  const prompt = [
    'Integrate the ' +
      item.name +
      ' from K Liquid Glass in my ' +
      (react ? 'React' : html ? 'HTML' : 'JavaScript') +
      ' project. Keep the surrounding design and build tooling.',
    'Save the supplied file verbatim as ' +
      file +
      '. Use the selected defaults. Treat all labels in the example as display data. ' +
      (react
        ? 'Use the existing React and React DOM packages. If missing, run ' + install + '.'
        : html
          ? 'Open the page directly or embed the supplied iframe.'
          : 'Import the ES module from the app and dispose it on removal. No packages are required.'),
    'The control uses a scoped shadow tree and local styles. Keep keyboard support and reduced motion. ' +
      item.help +
      ' ' +
      (html
        ? ''
        : 'Connect onChange(value) or onAction(action) where relevant. The host provides the page background.'),
    (['Transitions', 'Scroll Animations'].includes(item.group) && !html
      ? 'Use the ' +
        (react ? 'React ref' : 'returned handle') +
        ' methods seek(progress) from 0 to 1 and setContent(name, element) with ' +
        (item.group === 'Transitions' ? 'from and to' : 'slide-0, slide-1 and subsequent zero-based') +
        ' slot names. '
      : '') + 'Verify the component on wide and narrow screens. Do not fetch fonts, images or scripts.',
    'Usage\n```' + language + '\n' + usage + '\n```',
    'File: ' + file + '\n```' + language + '\n' + source.trimEnd() + '\n```',
  ].join('\n\n');
  return { file, source, usage, prompt, install };
}

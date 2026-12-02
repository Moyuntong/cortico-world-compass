import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const dist = new URL('../../dist/', import.meta.url);
await mkdir(dist, { recursive: true });
const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('./style.css', import.meta.url), 'utf8');
const markup = html.match(/<body>([\s\S]*?)<\/body>/)?.[1];
if (!markup) throw new Error('找不到指南针网页内容');
const panelStyle = css.replace(':root {', ':host {') + `
  :host { display:block; }
  .compass-surface { overflow:auto; height:clamp(380px, 78vh, 1100px); border-radius:14px; }
  .hero { margin-top:16px; padding-block:20px; }
  .bar { min-height:56px; }
`;
await Promise.all([
  build({ entryPoints: [fileURLToPath(new URL('../webui/index.ts', import.meta.url))],
    outfile: fileURLToPath(new URL('compass-panel.js', dist)), bundle: true, format: 'esm',
    platform: 'browser', target: 'es2022',
    define: { COMPASS_MARKUP: JSON.stringify(markup), COMPASS_STYLE: JSON.stringify(panelStyle) } }),
  build({ entryPoints: [fileURLToPath(new URL('./standalone.ts', import.meta.url))],
    outfile: fileURLToPath(new URL('client.js', dist)), bundle: true, format: 'esm', platform: 'browser', target: 'es2022' }),
  copyFile(new URL('./index.html', import.meta.url), new URL('index.html', dist)),
  copyFile(new URL('./style.css', import.meta.url), new URL('style.css', dist)),
  copyFile(new URL('../../data/discussions.json', import.meta.url), new URL('discussions.json', dist)),
  copyFile(new URL('../../data/release-history.json', import.meta.url), new URL('release-history.json', dist)),
  copyFile(new URL('../../data/enhanced-catalog.json', import.meta.url), new URL('enhanced-catalog.json', dist)),
]);

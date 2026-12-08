import fs from 'node:fs/promises';
import path from 'node:path';

const src = new URL('./src/', import.meta.url);
const destination = new URL('./dist/server/', import.meta.url);
async function read(name) {
  return fs.readFile(new URL(name, src), 'utf8');
}
const [html, css, script, drafts, rawCatalog, worker, ledger, history] = await Promise.all(
  ['index.html', 'style.css', 'app.mjs', 'drafts.mjs', 'data.json', 'worker.mjs', 'ledger.mjs', 'history.mjs'].map(read)
);
const catalog = JSON.parse(rawCatalog);
const draftLogic = drafts.replace(/^export /gm, '');
const browser = draftLogic + '\n' + history.replace(/^export /gm, '') + '\n' + script
  .replace(/^import .*?;\s*/gm, '').replace('/* APP_DATA */ null', JSON.stringify(catalog));
const assets = { html, css, app: browser, catalog };
const exports = Object.entries(assets).map(([name, value]) => 'const ' + name + ' = ' + JSON.stringify(value) + ';').join('\n');
await fs.mkdir(destination, { recursive: true });
await fs.writeFile(new URL('index.js', destination), [exports, draftLogic, ledger, worker.replace(/^import .*?;\s*/gm, '')].join('\n'));
const manifest = new URL('./.openai/hosting.json', import.meta.url);
try {
  const contents = await fs.readFile(manifest);
  await fs.mkdir(new URL('./dist/.openai/', import.meta.url), { recursive: true });
  await fs.writeFile(new URL('./dist/.openai/hosting.json', import.meta.url), contents);
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await fs.mkdir(new URL('./dist/browser/', import.meta.url), { recursive: true });
for (const [name, value] of Object.entries({ 'index.html': html.replaceAll('="/style.css"', '="./style.css"').replaceAll('="/app.js"', '="./app.js"'), 'style.css': css, 'app.js': browser })) {
  await fs.writeFile(new URL(path.basename(name), new URL('./dist/browser/', import.meta.url)), value);
}

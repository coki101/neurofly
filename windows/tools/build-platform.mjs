// Public website build: a small landing at / and the unchanged original web
// studio built once under /app/. The Android-only build-web.mjs stays intact.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadBrainData, availableFlyModels } from '../src/data.js';
import { PROTOCOLS } from '../src/experiments.js';

const WIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = path.resolve(WIN, '..');
const OUT = path.resolve(process.argv[2] ?? path.join(REPO, 'mobile', 'www'));
const APP = path.join(OUT, 'app');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
execFileSync(process.execPath, [path.join(WIN, 'tools', 'build-web.mjs'), APP], { stdio: 'inherit' });

// Both /app (rewrite) and /app/ (directory index) resolve relative references
// to the same module, data, licence and anatomy trees. No runtime duplication.
const appFile = path.join(APP, 'index.html');
let studio = fs.readFileSync(appFile, 'utf8');
if (!studio.includes('<head>') || !studio.includes('<div class="wordmark" role="img" aria-label="NeuroFly"></div>')) {
  throw new Error('Original app shell changed; review the web-only navigation adapter');
}
studio = studio
  .replace('<head>', '<head>\n<base href="/app/">')
  .replace('</head>', '<link rel="stylesheet" href="/landing/app-return.css">\n</head>')
  .replace('<div class="wordmark" role="img" aria-label="NeuroFly"></div>', '<a class="wordmark landing-home" href="/" aria-label="NeuroFly — return to landing" title="Return to NeuroFly"></a>')
  .replace('<div class="boot-bar"><span id="bootBar"></span></div>', '<div class="boot-bar"><span id="bootBar"></span></div>\n  <a class="boot-home" href="/">← NeuroFly home</a>');
fs.writeFileSync(appFile, studio);

// Metrics are derived at build time from the actual default mixed fly bundle,
// not hardcoded marketing data or loaded in a visitor's browser.
const mixed = loadBrainData(undefined, { model: 'mixed' });
if (!mixed || mixed.provenance.flyModel !== 'mixed') throw new Error('No mixed default model for landing metrics');
const values = {
  NEURONS: mixed.circuit.neurons.length,
  CONNECTIONS: mixed.circuit.edges.length,
  MODELS: availableFlyModels().length,
  PROTOCOLS: PROTOCOLS.length,
};
const number = new Intl.NumberFormat('en-US');
const replacements = { ...values, NEURONS_DISPLAY: number.format(values.NEURONS), CONNECTIONS_DISPLAY: number.format(values.CONNECTIONS) };
let landing = fs.readFileSync(path.join(WIN, 'landing', 'index.html'), 'utf8');
for (const [k,v] of Object.entries(replacements)) landing = landing.replaceAll('{{' + k + '}}', String(v));
if (/\{\{[A-Z_]+\}\}/.test(landing)) throw new Error('Unresolved landing build placeholder');
fs.writeFileSync(path.join(OUT, 'index.html'), landing);
fs.mkdirSync(path.join(OUT, 'landing'), { recursive: true });
for (const name of ['site.css','site.mjs','site-config.mjs','app-return.css']) {
  fs.copyFileSync(path.join(WIN, 'landing', name), path.join(OUT, 'landing', name));
}
fs.cpSync(path.join(WIN, 'assets', 'neurofly'), path.join(OUT, 'assets', 'neurofly'), { recursive: true });
fs.copyFileSync(path.join(WIN, 'assets','neurofly','branding','favicon.ico'), path.join(OUT, 'favicon.ico'));
fs.writeFileSync(path.join(OUT, 'landing', 'metrics.json'), JSON.stringify({
  model: 'mixed', brainSource: mixed.provenance.specimens.brain.name,
  scope: 'Modeled FlyWire FAFB v783 brain subgraph, not all neurons of Drosophila',
  brainNeurons: values.NEURONS, synapticConnections: values.CONNECTIONS,
  flyModels: values.MODELS, experimentProtocols: values.PROTOCOLS,
}, null, 2));
console.log('platform build: landing / + original simulator /app; metrics', values);

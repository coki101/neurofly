// Integration checks for the public site build, independent of Chromium.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { confirmedLaunch, isSolanaAddress, officialProfile } from '../landing/site-config.mjs';
import { loadBrainData, availableFlyModels } from '../src/data.js';
import { PROTOCOLS } from '../src/experiments.js';
import { testWebLoader } from './web-loader-test.mjs';

const WIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'neurofly-platform-'));
const read = f => fs.readFileSync(path.join(out, f), 'utf8');
let server;
try {
  execFileSync(process.execPath, [path.join(WIN, 'tools/build-platform.mjs'), out], { stdio: 'inherit' });
  assert.deepEqual(confirmedLaunch(), { ca: null, buyUrl: null, ticker: null, officialX: null });
  assert.equal(isSolanaAddress('not-a-contract'),false);
  assert.equal(isSolanaAddress('1'.repeat(32)),false);
  assert.equal(officialProfile('https://x.com.evil.example/neurofly'),null);
  // A synthetic public-key-shaped unit-test value, never placed into the
  // public configuration or linked in the page.
  const testCA = '1'.repeat(31) + '2';
  assert.equal(isSolanaAddress(testCA),true);
  assert.equal(confirmedLaunch({contractAddress:'invalid',ticker:'TEST',buyUrl:'https://pump.fun/coin/'+testCA}).buyUrl,null);
  assert.equal(confirmedLaunch({contractAddress:testCA,ticker:'TEST',buyUrl:'https://pump.fun/coin/other'}).buyUrl,null);
  assert.equal(confirmedLaunch({contractAddress:testCA,ticker:'TEST',buyUrl:'https://pump.fun/coin/'+testCA}).ca,testCA);
  assert.equal(confirmedLaunch({contractAddress:testCA,ticker:'TEST',buyUrl:'https://pump.fun/coin/'+testCA}).ticker,'$TEST');

  const html = read('index.html');
  assert.match(html, /CA: NOT ANNOUNCED/);
  assert.match(html, /class="copy-ca icon-button" type="button" disabled/);
  assert.match(html, /class="buy-in" disabled/);
  assert.doesNotMatch(html, /web-bootstrap|sim-worker|connectomes\/manifest|node_modules\/three/);
  assert.equal([...html.matchAll(/id="(technology|habitat|laboratory|research|economy|roadmap)"/g)].length,6);
  assert.match(html, /href="\/app"/);
  assert.match(html, /og:image/);
  const links = [...html.matchAll(/(?:href|src)="(\/[^"]+)"/g)].map(m=>m[1]);
  const srcsets = [...html.matchAll(/srcset="([^"]+)"/g)].flatMap(m=>m[1].split(',').map(s=>s.trim().split(/\s+/)[0]));
  const css = read('landing/site.css');
  const cssURLs = [...css.matchAll(/url\(['"]?(\/[^)'"]+)['"]?\)/g)].map(m=>m[1]);
  for (const url of new Set([...links,...srcsets,...cssURLs])) {
    const p = url.split('#')[0];
    const f = path.join(out, p === '/' ? 'index.html' : p === '/app' ? 'app/index.html' : p);
    assert.ok(fs.statSync(f).isFile(), url);
  }
  const metrics = JSON.parse(read('landing/metrics.json'));
  const mixed = loadBrainData(undefined, {model:'mixed'});
  assert.equal(metrics.brainNeurons, mixed.circuit.neurons.length);
  assert.equal(metrics.synapticConnections, mixed.circuit.edges.length);
  assert.equal(metrics.flyModels,availableFlyModels().length);
  assert.equal(metrics.experimentProtocols,PROTOCOLS.length);
  assert.match(html, new RegExp('data-count="'+metrics.brainNeurons+'"'));

  const app = read('app/index.html');
  assert.match(app, /<base href="\/app\/">/);
  assert.match(app, /renderer\/platform\/web-bootstrap.js/);
  assert.match(app, /href="\/" aria-label="NeuroFly — return to landing"/);
  assert.match(app, /Content-Security-Policy/);
  assert.match(read('app/licenses/LICENSE.txt'), /Required Notice: Copyright 2026 NeuroCause/);
  assert.ok(!fs.existsSync(path.join(out,'data')),'data not duplicated into root');
  assert.ok(!fs.existsSync(path.join(out,'renderer')),'studio modules not duplicated');

  // Run the original HTTP/worker test against the nested build. Its three
  // model bytes must match the standalone app, and retry still works.
  await testWebLoader(path.join(out,'app'));
  server = spawn(process.execPath,[path.join(WIN,'tools/serve-web.mjs'),'8791',out],{stdio:['ignore','pipe','inherit']});
  await new Promise((resolve,reject) => {
    const timer=setTimeout(()=>reject(new Error('Local server startup timeout')),5000);
    server.stdout.once('data',()=>{clearTimeout(timer);resolve();});
    server.once('error',reject);server.once('exit',c=>{clearTimeout(timer);reject(new Error('Server exited '+c));});
  });
  const base='http://127.0.0.1:8791';
  const root=await fetch(base+'/');assert.equal(root.status,200);assert.match(await root.text(),/The next/);
  for (const route of ['/app','/app/','/app/index.html','/app?debug=1']) {
    const r=await fetch(base+route);assert.equal(r.status,200,route);assert.match(await r.text(),/web-bootstrap/);
  }
  for(const [url,type] of [
    ['/landing/site.mjs','text/javascript'], ['/assets/neurofly/hero/desktop-1280.avif','image/avif'],
    ['/assets/neurofly/hero/mobile-720.webp','image/webp'], ['/app/data/manifest.json','application/json'],
    ['/app/renderer/platform/web-bootstrap.js','text/javascript'], ['/app/licenses/LICENSE.txt','text/plain']]) {
    const r=await fetch(base+url,{method:'HEAD'});assert.equal(r.status,200,url);assert.match(r.headers.get('content-type'),new RegExp(type));
  }
  assert.equal((await fetch(base+'/missing')).status,404);
  console.log('PASS landing platform: 6 navigation sections, literal asset references, build-derived metrics, safe token config, studio routes, MIME, original 3-model worker loader and licence files.');
} finally {
  server?.kill();
  fs.rmSync(out,{recursive:true,force:true});
}

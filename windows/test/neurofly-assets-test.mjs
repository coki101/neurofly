// Isolated landing-kit integrity checks. No simulator imports or new dependencies.
// Run: node windows/test/neurofly-assets-test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { mountNeuroVisuals } from '../assets/neurofly/components/visuals.mjs';

const root = fileURLToPath(new URL('../assets/neurofly/', import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets-manifest.json'), 'utf8'));
const entries = new Map(manifest.assets.map(a => [a.path, a]));
assert.equal(entries.size, manifest.assetCount);
assert.equal(manifest.sources.length, 14);
let bytes=0;
for (const asset of manifest.assets) {
  const full=path.resolve(root, asset.path);
  assert(full.startsWith(root)); // prevent manifest traversal
  const buffer=fs.readFileSync(full);
  assert.equal(buffer.length, asset.bytes, asset.path);
  assert.equal(createHash('sha256').update(buffer).digest('hex'), asset.sha256, asset.path);
  bytes+=buffer.length;
  if (asset.format==='svg') {
    const svg=buffer.toString('utf8');
    assert.match(svg, /<svg[\s>]/);
    assert.doesNotMatch(svg, /<script\b|\bon\w+\s*=|(?:href|src)\s*=\s*["']https?:/i);
  }
  if (['png','webp','avif','jpg','svg'].includes(asset.format)) {
    assert(asset.width>0 && asset.height>0, asset.path);
  }
}
assert.equal(bytes,manifest.totalBytes);
for(const n of [16,32,48,192,512]){
  for(const ext of ['png','webp']){
    const a=entries.get(`branding/nf-${n}.${ext}`);
    assert(a && a.width===n && a.height===n && a.alpha);
  }
}
for(const format of ['webp','avif']){
  for(const [stem,widths] of [
    ['hero/desktop',[3840,1920,1280]],['hero/mobile',[2160,1080,720]],
    ['habitat/terrarium',[3840,1536,768]],['laboratory/connectome',[3840,1536,768]],
    ['research/station',[3840,1536,768]],['economy/contribution-network',[3840,1536,768]],
    ['hero/fly-layer',[1440,720]],['hero/brain-layer',[1600,800]],
  ])for(const width of widths)assert(entries.has(`${stem}-${width}.${format}`));
}
// Test the parallax helper's lifecycle using explicit DOM/media test doubles.
const handlers=new Map(), properties=new Map(), mediaListeners=new Set();
const reduced={matches:false,addEventListener:(_,fn)=>mediaListeners.add(fn),removeEventListener:(_,fn)=>mediaListeners.delete(fn)};
const fine={matches:true,addEventListener:(_,fn)=>mediaListeners.add(fn),removeEventListener:(_,fn)=>mediaListeners.delete(fn)};
let scheduled;
globalThis.matchMedia=q=>q.includes('reduced')?reduced:fine;
globalThis.requestAnimationFrame=fn=>{scheduled=fn;return 1;};
globalThis.cancelAnimationFrame=()=>{scheduled=undefined;};
const scene={
  style:{setProperty:(key,value)=>properties.set(key,value)},
  addEventListener:(type,fn)=>handlers.set(type,fn),
  removeEventListener:(type,fn)=>{if(handlers.get(type)===fn)handlers.delete(type);},
  getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
};
const unmount=mountNeuroVisuals(scene);
handlers.get('pointermove')({clientX:100,clientY:0});
assert(scheduled); scheduled();
assert.equal(properties.get('--nf-x'),'1'); assert.equal(properties.get('--nf-y'),'-1');
handlers.get('pointerleave')();
assert.equal(properties.get('--nf-x'),'0');
reduced.matches=true;
scheduled=undefined;
handlers.get('pointermove')({clientX:100,clientY:100});assert.equal(scheduled,undefined);
unmount(); assert.equal(handlers.size,0); assert.equal(mediaListeners.size,0);
console.log(`PASS landing-kit: ${entries.size} files, ${bytes} bytes, 14 original image sources, formats, integrity and parallax lifecycle`);

// Run the actual browser data worker in an isolated Node worker against a
// local HTTP server serving the build's real inputs. No model data is mocked.
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadBrainData } from '../src/data.js';

export async function testWebLoader(out) {
  const data = path.join(out, 'data');
  const manifest = JSON.parse(fs.readFileSync(path.join(data, 'manifest.json'), 'utf8')).files;
  let truncated = false, retried = 0, concurrent = 0, peak = 0;
  const server = createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname.slice(1));
    if (rel !== 'manifest.json' && !Object.hasOwn(manifest, rel)) { res.writeHead(404).end(); return; }
    const bytes = fs.readFileSync(path.join(data, rel));
    if (rel === 'circuit.json' && !truncated) {
      truncated = true;
      res.writeHead(200).end(bytes.subarray(0, 100));
      return;
    }
    if (rel === 'circuit.json') retried++;
    concurrent++; peak = Math.max(peak, concurrent);
    // Latency exposes overlap: the production loader must use parallel reads.
    setTimeout(() => { res.writeHead(200, { 'content-type': 'application/json' }).end(bytes); concurrent--; }, 30);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const workerUrl = pathToFileURL(path.join(out, 'renderer/platform/web-data-worker.js')).href;
    const origin = `http://127.0.0.1:${server.address().port}/`;
    for (const model of ['mixed','male','female']) {
      // Adapt WorkerGlobalScope only; actual fetch, model assembly and hash
      // implementation remain untouched in the imported production worker.
      const wrapper = `import { parentPort } from 'node:worker_threads';
        globalThis.self = globalThis;
        self.postMessage = (data) => parentPort.postMessage(data);
        const nativeFetch = globalThis.fetch;
        globalThis.fetch = (url, opts) => nativeFetch(new URL(url.href.split('/data/').pop(), ${JSON.stringify(origin)}), opts);
        await import(${JSON.stringify(workerUrl)});
        parentPort.on('message', data => self.onmessage({data}));`;
      const worker = new Worker(new URL(`data:text/javascript,${encodeURIComponent(wrapper)}`), { type: 'module' });
      try {
        const events = [];
        const result = await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Web loader test timed out')), 30000);
          worker.on('error', (err) => { clearTimeout(timer); reject(err); });
          worker.on('message', ({ progress, result, error }) => {
            if (progress) { events.push(progress); return; }
            clearTimeout(timer);
            if (error) reject(new Error(error)); else resolve(result);
          });
          worker.postMessage({id: 1, method: 'load', args: [model]});
        });
        assert.equal(result.model, model);
        assert.deepEqual(result.available, ['mixed','male','female']);
        const hash = (s) => createHash('sha256').update(s).digest('hex');
        assert.equal(hash(result.text), hash(JSON.stringify(loadBrainData(undefined, {model}))), `${model}: exactly the same data as desktop`);
        const downloads = events.filter((event) => event.phase === 'download');
        assert.equal(downloads[0].loaded, 0);
        assert.equal(downloads.at(-1).loaded, downloads.at(-1).total);
        assert.ok(downloads.every((e, i) => i === 0 || e.loaded >= downloads[i-1].loaded));
        assert.equal(events.at(-1).phase, 'assemble');
        if (model === 'mixed') {
          assert.ok(events.some((e) => e.phase === 'retry' && e.file === 'circuit.json'));
          assert.equal(retried, 1);
        }
        console.log(`  ${model}: HTTP worker loaded, verified and returned the identical desktop data`);
      } finally { await worker.terminate(); }
    }
    assert.ok(peak >= 2 && peak <= 4, `parallel downloads peak=${peak}`);
    console.log(`PASS web loader: all 3 real models; truncated download retried; peak ${peak} parallel downloads`);
  } finally { await new Promise((resolve) => server.close(resolve)); }
}

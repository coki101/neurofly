// Load the measured connectome off the UI thread, with bounded parallel
// downloads, explicit network errors and progress. Scientific assembly and
// provenance use the same data-core and SHA-256 implementation as Electron.
import { FLY_MODELS, assembleBrainData, availableModels } from '../../src/data-core.js';
import { sha256Hex } from '../../src/sha256.js';

const DATA = new URL('../../data/', import.meta.url);
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
const FILE_TIMEOUT = 45000;
const PARALLEL = 4;

// A server or interrupted connection must not keep the worker waiting forever.
// A single fresh retry also recovers a transient stale or truncated CDN file.
async function readBytes(rel, expected, onRetry) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FILE_TIMEOUT);
    try {
      const response = await fetch(new URL(rel, DATA), {
        signal: controller.signal, cache: attempt ? 'reload' : 'default',
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (expected !== undefined && bytes.byteLength !== expected) {
        throw new Error(`incomplete file (${bytes.byteLength}/${expected} bytes)`);
      }
      return bytes;
    } catch (error) {
      last = error?.name === 'AbortError' ? new Error('download timed out') : error;
      if (!attempt) { onRetry?.(rel); await new Promise((resolve) => setTimeout(resolve, 350)); }
    } finally { clearTimeout(timer); }
  }
  throw new Error(`${rel}: ${last?.message ?? last}`);
}

// No network request is performed from the synchronous scientific IO layer.
// All the original model and shared inputs are read and hashed first.
async function load(model, progress) {
  progress({ phase: 'manifest', loaded: 0, total: 0 });
  const retry = (file) => progress({ phase: 'retry', file });
  const manifest = JSON.parse(decoder.decode(await readBytes('manifest.json', undefined, retry)));
  const files = manifest.files;
  if (!files || typeof files !== 'object' || Array.isArray(files)) throw new Error('Invalid connectome manifest');
  const exists = (rel) => Object.hasOwn(files, rel);
  const available = availableModels({ exists });
  if (!available.length) throw new Error('No connectome model is available');
  model = available.includes(model) ? model : available[0];
  const dir = FLY_MODELS[model]?.dir ?? '';
  const rels = Object.keys(files).filter((rel) => !rel.includes('/') || (dir && rel.startsWith(`${dir}/`)));
  for (const rel of rels) {
    if (!/^(?:[a-zA-Z0-9_-]+\/)?[a-zA-Z0-9_-]+\.json$/.test(rel) || !Number.isSafeInteger(files[rel]) || files[rel] <= 0) {
      throw new Error(`Invalid connectome manifest entry: ${rel}`);
    }
  }
  const total = rels.reduce((sum, rel) => sum + files[rel], 0);
  let loaded = 0, next = 0;
  const texts = new Map(), digests = new Map();
  const subtle = globalThis.crypto?.subtle;
  progress({ phase: 'download', loaded, total });
  await Promise.all(Array.from({ length: Math.min(PARALLEL, rels.length) }, async () => {
    for (let index = next++; index < rels.length; index = next++) {
      const rel = rels[index];
      const bytes = await readBytes(rel, files[rel], retry);
      const text = decoder.decode(bytes);
      texts.set(rel, text);
      if (subtle) digests.set(text, hex(await subtle.digest('SHA-256', bytes)));
      loaded += bytes.byteLength;
      progress({ phase: 'download', loaded, total });
    }
  }));
  progress({ phase: 'assemble', loaded, total });
  const bundle = assembleBrainData({
    exists,
    read: (rel) => {
      if (!texts.has(rel)) throw new Error(`Missing model input: ${rel}`);
      return texts.get(rel);
    },
    sha256: (text) => digests.get(text) ?? sha256Hex(text),
  }, { model, where: 'the app' });
  if (!bundle) throw new Error('The fly data could not be read');
  return { text: JSON.stringify(bundle), available, model };
}

self.onmessage = async ({ data: { id, method, args } }) => {
  try {
    if (method !== 'load') throw new Error('Unknown data operation');
    const result = await load(args[0], (progress) => self.postMessage({ id, progress }));
    self.postMessage({ id, result });
  } catch (error) {
    self.postMessage({ id, error: error?.message ?? String(error) });
  }
};

// Builds the bodies of the player and the people beforehand, a file for each quality: public/world/bodies-*.bin.
// Part of `npm run bake`. The numbers are packed like those in the .bin files of the map; src/world/load.ts reads them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { createServer } from 'vite';
import { pack } from './pack.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const server = await createServer({ root, server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { packBodies } = await server.ssrLoadModule(path.join(root, '../look/src/body-store.ts'));
const Views = { 0: { 2: Uint16Array, 4: Uint32Array }, 1: { 4: Float32Array } };
for (const quality of ['high', 'medium', 'low']) {
  const { list, data, sections } = packBodies(quality);
  for (const [at, n, size, stride, scale] of sections) data.set(pack(new Views[scale ? 1 : 0][size](data.buffer, at, n), stride, scale), at);
  const text = Buffer.from(JSON.stringify({ list, sections })), head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]), size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  const zipped = gzipSync(Buffer.concat([size, head, data]), { level: 9 });
  fs.writeFileSync(path.join(root, `public/world/bodies-${quality}.bin`), zipped);
  console.log(`bodies-${quality}.bin ${list.length} lichamen, ${(zipped.length / 1e6).toFixed(2)} MB`);
}
await server.close();

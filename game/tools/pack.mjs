// Makes the numbers in the .bin files of the map easier to gzip. src/world/load.ts undoes this in place, so every section keeps its
// offset and length. Each value becomes the step from the same component of the previous vertex (or the previous
// index), with the sign folded into the lowest bit, and the bytes are then grouped by significance.
export function pack(arr, stride, scale) {
  const n = arr.length, size = arr.BYTES_PER_ELEMENT, shift = 32 - size * 8;
  const values = scale ? Int32Array.from(arr, (v) => Math.round(v * scale)) : arr;
  const out = Buffer.alloc(n * size);
  for (let i = 0; i < n; i++) {
    const step = ((values[i] - (i >= stride ? values[i - stride] : 0)) << shift) >> shift;
    const folded = (step << 1) ^ (step >> 31);
    for (let b = 0; b < size; b++) out[b * n + i] = (folded >>> (b * 8)) & 255;
  }
  return out;
}

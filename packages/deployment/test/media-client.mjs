import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';

/** A picture that is one, in a size. */
export function png(width = 2, height = 2, more = 0) {
  const crcs = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const chunk = (name, data) => {
    const body = Buffer.concat([Buffer.from(name), data]);
    const end = Buffer.alloc(8);
    end.writeUInt32BE(data.length, 0);
    let crc = 0xFFFFFFFF;
    for (const byte of body) crc = crcs[(crc ^ byte) & 255] ^ (crc >>> 8);
    end.writeUInt32BE((crc ^ 0xFFFFFFFF) >>> 0, 4);
    return Buffer.concat([end.subarray(0, 4), body, end.subarray(4)]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 2, 0, 0, 0], 8);
  const rows = deflateSync(Buffer.alloc(Math.min(height, 64) * (1 + Math.min(width, 64) * 3)));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), ...(more ? [chunk('teXt', Buffer.alloc(more, 65))] : []), chunk('IDAT', rows), chunk('IEND', Buffer.alloc(0))]);
}

/** Asks the library of a website as the Studio on it does. */
export function mediaOf(address, who = 'owner') {
  const headers = { 'x-wex-media': '1', cookie: `who=${who}` };
  const answer = async (response) => { const text = await response.text(); assert.match(text, /^\{/, text); return { status: response.status, ...JSON.parse(text) }; };
  const media = {
    get: async (path, query = {}) => answer(await fetch(`${address}/?${new URLSearchParams({ 'wex-media': path, ...query })}`, { headers })),
    post: async (path, body, more = {}) => answer(await fetch(`${address}/?${new URLSearchParams({ 'wex-media': path })}`, { method: 'POST', headers: { ...headers, ...more }, body: body instanceof Uint8Array ? body : JSON.stringify(body ?? {}) })),
    async start(name, bytes, folder = null) { return media.post('uploads', { name, size: bytes.length, folder }); },
    /** The whole way in, or the answer that stopped it. */
    async add(name, bytes, folder = null) {
      const start = await media.start(name, bytes, folder);
      if (start.status !== 200) return start;
      const { id, part } = start.upload;
      for (let at = 0; at < bytes.length; at += part) {
        const said = await media.post(`uploads/${id}/part/${at}`, bytes.subarray(at, at + part));
        if (said.status !== 200) return said;
      }
      return media.post(`uploads/${id}/finish`);
    },
  };
  return media;
}

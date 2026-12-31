import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const name = 'dsh-plugin-wallpaper';
export const inject = ['webServer'];

const BASE = '/dsh-plugin-wallpaper';
const MAX_BYTES = 20 * 1024 * 1024;
const DEFAULT_OPACITY = 30;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const EXT_MIME = Object.freeze({
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
});

class WallpaperError extends Error {
  constructor(code, status) {
    super(code);
    this.name = 'WallpaperError';
    this.code = code;
    this.status = status;
  }
}

function detectImage(buffer) {
  if (buffer.length >= PNG_SIGNATURE.length && buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('latin1', 0, 4) === 'RIFF' &&
    buffer.toString('latin1', 8, 12) === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

function normalizeOpacity(value) {
  return Number.isInteger(value) && value >= 0 && value <= 100 ? value : null;
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(payload);
}

async function readBody(req, limit) {
  const declared = Number(req.headers['content-length']);
  if (Number.isFinite(declared) && declared > limit) {
    req.resume();
    throw new WallpaperError('too-large', 413);
  }

  const chunks = [];
  let total = 0;
  let exceeded = false;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) {
      exceeded = true;
      chunks.length = 0;
      continue;
    }
    if (!exceeded) chunks.push(chunk);
  }
  if (exceeded) throw new WallpaperError('too-large', 413);
  return Buffer.concat(chunks, total);
}

function publicState(state) {
  return {
    image: state.image === null
      ? null
      : {
          url: `${BASE}/api/image?v=${encodeURIComponent(state.image.rev)}`,
          mime: state.image.mime,
          size: state.image.size,
        },
    opacity: state.opacity,
  };
}

export function apply(ctx) {
  const dataDir = join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'data', 'dsh-plugin-wallpaper');
  const stateFile = join(dataDir, 'state.json');

  let queue = Promise.resolve();
  function enqueue(task) {
    const result = queue.then(task, task);
    queue = result.then(() => undefined, () => undefined);
    return result;
  }

  async function readState() {
    let parsed;
    try {
      parsed = JSON.parse(await readFile(stateFile, 'utf8'));
    } catch (error) {
      if (error?.code === 'ENOENT' || error instanceof SyntaxError) {
        return { version: 1, opacity: DEFAULT_OPACITY, image: null };
      }
      throw error;
    }

    const opacity = normalizeOpacity(parsed?.opacity) ?? DEFAULT_OPACITY;
    let image = null;
    const candidate = parsed?.image;
    if (candidate !== null && typeof candidate === 'object' && typeof candidate.ext === 'string' && Object.hasOwn(EXT_MIME, candidate.ext)) {
      const ext = candidate.ext;
      const file = join(dataDir, `wallpaper.${ext}`);
      try {
        const info = await stat(file);
        if (info.isFile() && info.size > 0) {
          const rev = typeof candidate.rev === 'string' && candidate.rev.length > 0 ? candidate.rev : String(info.mtimeMs);
          image = { ext, mime: EXT_MIME[ext], size: info.size, rev };
        }
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error;
      }
    }
    return { version: 1, opacity, image };
  }

  async function writeState(state) {
    await mkdir(dataDir, { recursive: true });
    const temp = join(dataDir, `.state-${randomUUID()}.tmp`);
    const payload = JSON.stringify({
      version: 1,
      opacity: state.opacity,
      image: state.image === null
        ? null
        : {
            ext: state.image.ext,
            mime: state.image.mime,
            size: state.image.size,
            rev: state.image.rev,
          },
    }, null, 2);
    try {
      await writeFile(temp, payload, 'utf8');
      await rename(temp, stateFile);
    } catch (error) {
      await unlink(temp).catch(() => {});
      throw error;
    }
  }

  async function cleanupImageFiles(keepExt = null) {
    for (const ext of Object.keys(EXT_MIME)) {
      if (ext === keepExt) continue;
      try {
        await unlink(join(dataDir, `wallpaper.${ext}`));
      } catch (error) {
        if (error?.code !== 'ENOENT') console.warn('[dsh-plugin-wallpaper] cleanup failed:', error);
      }
    }
  }

  async function readImage() {
    const state = await readState();
    if (state.image === null) return null;
    try {
      const data = await readFile(join(dataDir, `wallpaper.${state.image.ext}`));
      return { data, mime: state.image.mime, rev: state.image.rev };
    } catch (error) {
      if (error?.code === 'ENOENT') return null;
      throw error;
    }
  }

  function fail(res, error) {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (error instanceof WallpaperError) {
      sendJson(res, error.status, { code: error.code });
      return;
    }
    console.error('[dsh-plugin-wallpaper]', error);
    sendJson(res, 500, { code: 'internal-error' });
  }

  function isOwner(peer) {
    return peer?.principal?.kind === 'owner';
  }

  function forbidden(res) {
    sendJson(res, 403, { code: 'forbidden' });
  }

  function methodNotAllowed(res, allow) {
    res.setHeader('Allow', allow);
    sendJson(res, 405, { code: 'method-not-allowed' });
  }

  async function handleState(req, res) {
    if (req.method !== 'GET') {
      methodNotAllowed(res, 'GET');
      return;
    }
    try {
      sendJson(res, 200, publicState(await readState()));
    } catch (error) {
      fail(res, error);
    }
  }

  async function handleImage(req, res, peer) {
    if (req.method === 'GET' || req.method === 'HEAD') {
      try {
        const image = await readImage();
        if (image === null) {
          sendJson(res, 404, { code: 'not-found' });
          return;
        }
        const etag = `"${image.rev.replace(/"/g, '')}"`;
        const headers = {
          'Content-Type': image.mime,
          'Content-Length': image.data.length,
          'Cache-Control': 'private, max-age=31536000, immutable',
          ETag: etag,
          'X-Content-Type-Options': 'nosniff',
        };
        if (req.headers['if-none-match'] === etag) {
          res.writeHead(304, { ETag: etag, 'Cache-Control': headers['Cache-Control'] });
          res.end();
          return;
        }
        res.writeHead(200, headers);
        if (req.method === 'HEAD') res.end();
        else res.end(image.data);
      } catch (error) {
        fail(res, error);
      }
      return;
    }

    if (req.method === 'POST') {
      if (!isOwner(peer)) {
        forbidden(res);
        return;
      }
      try {
        const data = await readBody(req, MAX_BYTES);
        const type = detectImage(data);
        if (type === null) throw new WallpaperError('unsupported-format', 415);
        const next = await enqueue(async () => {
          const current = await readState();
          await mkdir(dataDir, { recursive: true });
          const target = join(dataDir, `wallpaper.${type.ext}`);
          const temp = join(dataDir, `.wallpaper-${randomUUID()}.tmp`);
          try {
            await writeFile(temp, data);
            await rename(temp, target);
            const state = {
              version: 1,
              opacity: current.opacity,
              image: { ext: type.ext, mime: type.mime, size: data.length, rev: randomUUID() },
            };
            await writeState(state);
            await cleanupImageFiles(type.ext);
            return state;
          } catch (error) {
            await unlink(temp).catch(() => {});
            throw error;
          }
        });
        sendJson(res, 200, publicState(next));
      } catch (error) {
        fail(res, error);
      }
      return;
    }

    if (req.method === 'DELETE') {
      if (!isOwner(peer)) {
        forbidden(res);
        return;
      }
      try {
        const next = await enqueue(async () => {
          const current = await readState();
          const state = { version: 1, opacity: current.opacity, image: null };
          await writeState(state);
          await cleanupImageFiles(null);
          return state;
        });
        sendJson(res, 200, publicState(next));
      } catch (error) {
        fail(res, error);
      }
      return;
    }

    methodNotAllowed(res, 'GET, HEAD, POST, DELETE');
  }

  async function handleOpacity(req, res, peer) {
    if (req.method !== 'PATCH') {
      methodNotAllowed(res, 'PATCH');
      return;
    }
    if (!isOwner(peer)) {
      forbidden(res);
      return;
    }
    try {
      const body = JSON.parse((await readBody(req, 2048)).toString('utf8'));
      const opacity = normalizeOpacity(body?.opacity);
      if (opacity === null) throw new WallpaperError('invalid-opacity', 400);
      const next = await enqueue(async () => {
        const current = await readState();
        const state = { version: 1, opacity, image: current.image };
        await writeState(state);
        return state;
      });
      sendJson(res, 200, publicState(next));
    } catch (error) {
      if (error instanceof SyntaxError) fail(res, new WallpaperError('invalid-opacity', 400));
      else fail(res, error);
    }
  }

  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: `${BASE}/api/state`, auth: 'required', handler: handleState }),
    'dsh-plugin-wallpaper: state route',
  );
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: `${BASE}/api/image`, auth: 'required', handler: handleImage }),
    'dsh-plugin-wallpaper: image route',
  );
  ctx.effect(
    () => ctx.webServer.register({ kind: 'exact', path: `${BASE}/api/opacity`, auth: 'required', handler: handleOpacity }),
    'dsh-plugin-wallpaper: opacity route',
  );
}

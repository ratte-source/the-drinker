const fs = require('node:fs/promises');
const path = require('node:path');

const SIZE_SUFFIX = '/large'; // 500 × 500, about 25 KB each.
const TIMEOUT_MS = 15000;
const CONCURRENCY = 4;
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Recipe photos saved on disk, so they show without internet. A photo is saved the first time
 * it is shown, and downloadAll() fetches the rest. Photos are only served while an API key is
 * configured, the same as the recipes they belong to.
 */
function createPhotoCache({ dir, fetcher = fetch, getUrl, listIds, hasKey }) {
  const pending = new Map();
  let job = null;

  const fileFor = (id) => path.join(dir, id + '.jpg');
  const validId = (id) => /^\d{1,10}$/.test(id);

  async function download(id) {
    const url = getUrl(id);
    if (!url) throw Error('no photo');
    const res = await fetcher(url + SIZE_SUFFIX, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok || !/^image\//.test(res.headers.get('content-type') || 'image/jpeg'))
      throw Error('unavailable');
    const bytes = Buffer.from(await res.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_BYTES) throw Error('invalid');
    await fs.mkdir(dir, { recursive: true });
    const tmp = fileFor(id) + '.' + process.pid + '.tmp';
    await fs.writeFile(tmp, bytes);
    await fs.rename(tmp, fileFor(id));
    return bytes;
  }
  /** Reads a saved photo, downloading it first if needed. Concurrent requests share one download. */
  async function get(id) {
    if (!validId(id) || !hasKey()) return null;
    try {
      return await fs.readFile(fileFor(id));
    } catch {
      /* Not saved yet. */
    }
    if (!pending.has(id))
      pending.set(
        id,
        download(id)
          .catch(() => null)
          .finally(() => pending.delete(id)),
      );
    return pending.get(id);
  }

  async function saved() {
    try {
      const names = await fs.readdir(dir);
      const ids = names.filter((n) => /^\d+\.jpg$/.test(n));
      let bytes = 0;
      for (const n of ids) bytes += (await fs.stat(path.join(dir, n))).size;
      return { ids: new Set(ids.map((n) => n.slice(0, -4))), bytes };
    } catch {
      return { ids: new Set(), bytes: 0 };
    }
  }
  async function status() {
    const all = await listIds();
    const { ids, bytes } = await saved();
    return {
      total: all.length,
      saved: all.filter((id) => ids.has(id)).length,
      bytes,
      downloading: Boolean(job),
    };
  }

  /** Downloads every missing photo. Calls onProgress({ done, total, failed }) as it goes. */
  async function downloadAll(onProgress) {
    if (job) return job.promise;
    if (!hasKey()) return { ok: false, message: 'Add your API key first.' };
    const { ids } = await saved();
    const missing = (await listIds()).filter((id) => validId(id) && !ids.has(id));
    const state = { done: 0, total: missing.length, failed: 0, stopped: false };
    job = { state };
    job.promise = (async () => {
      let next = 0;
      const worker = async () => {
        while (!state.stopped && next < missing.length) {
          const id = missing[next++];
          if (!(await get(id))) state.failed++;
          state.done++;
          onProgress({ ...state });
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, worker));
      job = null;
      return { ok: true, ...state };
    })();
    onProgress({ ...state });
    return job.promise;
  }
  function cancel() {
    if (job) job.state.stopped = true;
  }
  async function clear() {
    cancel();
    await job?.promise;
    await fs.rm(dir, { recursive: true, force: true });
  }

  return { get, status, downloadAll, cancel, clear };
}

module.exports = { createPhotoCache };

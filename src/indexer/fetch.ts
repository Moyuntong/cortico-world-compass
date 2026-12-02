import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';

export const market = 'https://raw.githubusercontent.com/Pal-AI-Lab/cortico-extensions/main';
const dir = new URL('../../.cache/', import.meta.url);
export const stale = new Set<string>();
export const missing = new Set<string>();
export const sourceDates = new Map<string, string>();
const offline = process.argv.includes('--offline');

export async function json<T>(url: string, accept = 'application/json'): Promise<T | null> {
  const file = new URL(createHash('sha256').update(url).digest('hex') + '.json', dir);
  let cached: { at: number; body: T | null } | undefined;
  try { cached = JSON.parse(await readFile(file, 'utf8')); } catch { /* first run */ }
  if (cached && (offline || (!process.argv.includes('--refresh') && Date.now() - cached.at < 21_600_000))) {
    if (Date.now() - cached.at >= 21_600_000) stale.add(url);
    sourceDates.set(url, new Date(cached.at).toISOString());
    return cached.body;
  }
  if (!offline) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(20_000) });
        if (!response.ok && response.status !== 404) throw new Error(String(response.status));
        const body = response.ok ? await response.json() as T : null;
        const at = Date.now();
        const temp = new URL(randomUUID() + '.tmp', dir);
        await mkdir(dir, { recursive: true });
        await writeFile(temp, JSON.stringify({ at, body }));
        await rename(temp, file);
        sourceDates.set(url, new Date(at).toISOString());
        return body;
      } catch {
        if (attempt === 0) await new Promise(resolve => setTimeout(resolve, 400));
      }
    }
  }
  if (cached) {
    stale.add(url);
    sourceDates.set(url, new Date(cached.at).toISOString());
    return cached.body;
  }
  missing.add(url);
  return null;
}

export async function pool<T, R>(items: T[], fn: (item: T) => Promise<R>, workers = 12): Promise<R[]> {
  const output: R[] = [];
  let cursor = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      output[index] = await fn(items[index]);
    }
  }));
  return output;
}

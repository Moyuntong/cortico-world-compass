import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { ExtensionUpdateResult } from 'cortico/web/server.ts';

const DAY = 24 * 60 * 60_000;

type Update = ExtensionUpdateResult['updates'][number];

export function isUpdateInterval(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 168;
}

export function newStableUpdates(updates: readonly Update[], notified: ReadonlyMap<string, string>): Update[] {
  return updates.filter(update => /^\d+\.\d+\.\d+(?:\+[\da-z.-]+)?$/i.test(update.latestVersion)
    && !update.problems.length && notified.get(update.name) !== update.latestVersion);
}

export function startUpdateWatcher(options: {
  path: string;
  enabled(): boolean;
  intervalHours(): number;
  check(signal: AbortSignal): Promise<ExtensionUpdateResult>;
  emit(updates: readonly Update[]): Promise<void>;
  log(error: unknown): void;
}) {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let pending: Promise<void> | undefined;
  let rescheduled = false;
  const interval = () => {
    const hours = options.intervalHours();
    return isUpdateInterval(hours) ? hours * 60 * 60_000 : DAY;
  };
  async function check() {
    if (!options.enabled() || abort.signal.aborted) return;
    let notified = new Map<string, string>();
    try {
      const saved = JSON.parse(await readFile(options.path, 'utf8')) as Record<string, unknown>;
      if (typeof saved.checkedAt === 'number') {
        const remaining = interval() - Math.max(0, Date.now() - saved.checkedAt);
        if (remaining > 0) return remaining;
      }
      const versions = saved.versions && typeof saved.versions === 'object' ? saved.versions : saved;
      notified = new Map(Object.entries(versions).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
    const result = await options.check(abort.signal);
    if (abort.signal.aborted || !options.enabled()) return;
    const updates = newStableUpdates(result.updates, notified);
    if (updates.length) await options.emit(updates);
    const keep = new Set([...result.updates, ...result.errors].map(entry => entry.name));
    const next = new Map([...notified].filter(([name]) => keep.has(name)));
    for (const update of updates) next.set(update.name, update.latestVersion);
    if (result.errors.length && !result.updates.length) return;
    await mkdir(dirname(options.path), { recursive: true });
    const temp = options.path + '.tmp';
    try {
      await writeFile(temp, JSON.stringify({ checkedAt: Date.now(), versions: Object.fromEntries(next) }), 'utf8');
      await rename(temp, options.path);
    } finally {
      await unlink(temp).catch(() => {});
    }
  }
  function schedule(milliseconds: number) {
    timer = setTimeout(() => {
      pending = check().catch(error => {
        if (!abort.signal.aborted) options.log(error);
      }).then(delay => {
        pending = undefined;
        if (!abort.signal.aborted && options.enabled()) schedule(rescheduled ? 0 : delay ?? interval());
        rescheduled = false;
      });
    }, milliseconds);
    timer.unref();
  }
  if (options.enabled()) schedule(30_000);
  return {
    reschedule() {
      clearTimeout(timer);
      if (pending) rescheduled = true;
      else if (!abort.signal.aborted && options.enabled()) schedule(0);
    },
    async stop() {
      abort.abort();
      clearTimeout(timer);
      await pending;
    },
  };
}

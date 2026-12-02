import { compare, parse, satisfies, validRange } from 'semver';
import type { Release } from '../compass/types.ts';
import type { Registry } from './sources.ts';

export function registryArchive(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.origin === 'https://registry.npmjs.org' && !url.username && !url.password && url.pathname.endsWith('.tgz')) return url.href;
  } catch { /* invalid URL */ }
  return undefined;
}

export function indexReleases(registry: Registry | null, kind: string): Release[] {
  const expected = { world: 6, provider: 6, bot: 7 }[kind];
  return Object.entries(registry?.versions ?? {}).flatMap(([version, entry]) => {
    const parsed = parse(version);
    if (!parsed) return [];
    const engine = entry.engines?.cortico;
    const engineMismatch = engine && validRange(engine) && !satisfies('0.2.19', engine, { includePrerelease: true });
    const api = entry.cortico?.api;
    const contract = engineMismatch || (typeof api === 'number' && expected && api !== expected)
      ? 'mismatch' : typeof api === 'number' && api === expected ? 'matches' : 'unknown';
    return [{ version, date: registry?.time?.[version] ?? null, archive: registryArchive(entry.dist?.tarball),
      os: entry.os ?? [], contract, deprecated: entry.deprecated, prerelease: parsed.prerelease.length > 0 } satisfies Release];
  }).sort((a, b) => {
    const dateOrder = (b.date ?? '').localeCompare(a.date ?? '');
    return dateOrder || compare(b.version, a.version);
  });
}

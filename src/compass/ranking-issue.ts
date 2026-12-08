import { isRisingCandidate } from './rankings.ts';
import type { Catalog } from './types.ts';
import type { DownloadCounts } from '../world/ranking-downloads.ts';

export const RANKING_INTERVAL_MS = 6 * 60 * 60_000;

export type RankingIssue = { catalog: Catalog; publishedAt: number; source: 'downloads' | 'registry' };

export function prepareRankingPreview(
  catalog: Catalog, board: 'hot' | 'rising', now: number,
  primary: DownloadCounts = {}, alternative?: DownloadCounts,
): RankingIssue {
  const month = board === 'hot';
  const candidates = catalog.packages.filter(pkg => month || isRisingCandidate(pkg, catalog));
  const sameDay = catalog.generatedAt.slice(0, 10) === new Date(now).toISOString().slice(0, 10);
  const metric = (pkg: Catalog['packages'][number]) =>
    (sameDay ? (month ? pkg.score.downloads : pkg.score.adjusted) : null)
    ?? (Object.hasOwn(primary, pkg.id) ? primary[pkg.id]! : null);
  const useRegistry = alternative && candidates.filter(pkg => Object.hasOwn(alternative, pkg.id)).length
    > candidates.filter(pkg => metric(pkg) !== null).length;
  const packages = candidates.map(pkg => {
    const count = useRegistry ? (Object.hasOwn(alternative, pkg.id) ? alternative[pkg.id]! : null) : metric(pkg);
    return { ...pkg, score: { ...pkg.score, ...(month ? { downloads: count } : { adjusted: count }) } };
  });
  return { catalog: { ...catalog, packages }, publishedAt: now, source: useRegistry ? 'registry' : 'downloads' };
}

export function prepareRankingIssue(
  catalog: Catalog, board: 'hot' | 'rising', now: number,
  primary: DownloadCounts, alternative?: DownloadCounts,
): RankingIssue | null {
  const candidates = catalog.packages.filter(pkg => board === 'hot' || isRisingCandidate(pkg, catalog));
  const month = board === 'hot';
  const sameDay = catalog.generatedAt.slice(0, 10) === new Date(now).toISOString().slice(0, 10);
  const metric = (pkg: Catalog['packages'][number]) =>
    (Object.hasOwn(primary, pkg.id) ? primary[pkg.id] : null)
    ?? (sameDay ? (month ? pkg.score.downloads : pkg.score.adjusted) : null);
  if (!catalog.packages.length) return null;
  const primaryComplete = candidates.every(pkg => metric(pkg) !== null);
  const registryComplete = alternative && candidates.every(pkg => Object.hasOwn(alternative, pkg.id));
  if (!primaryComplete && !registryComplete) return null;
  const utcDay = Math.floor(now / 86_400_000) * 86_400_000;
  const date = (time: number) => new Date(time).toISOString().slice(0, 10);
  const window = primaryComplete && month
    ? { start: date(utcDay - 30 * 86_400_000), end: date(utcDay - 86_400_000) } : null;
  const packages = candidates.map(pkg => {
    const count = primaryComplete ? metric(pkg) : alternative![pkg.id]!;
    return { ...pkg, tools: null, events: null,
      score: { ...pkg.score, ...(month ? { downloads: count } : { adjusted: count }), window } };
  });
  return { catalog: { ...catalog, packages }, publishedAt: now, source: primaryComplete ? 'downloads' : 'registry' };
}

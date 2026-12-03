import { compatibility, isFresh, receipt } from './search.ts';
import type { Catalog, Package, Platform } from './types.ts';

export type RankingId = 'hot' | 'rising';
export type RankingOptions = { platform: Platform; compatibleOnly: boolean };

export type RankedEntry = ReturnType<typeof receipt> & {
  rank: number;
  metricValue: number;
  freshNote?: string;
};

export type RankingBoard = {
  id: RankingId;
  window: { start: string; end: string } | null;
  officialNewDays: number;
  entries: RankedEntry[];
};

function latestWindow(items: Package[]): { start: string; end: string } | null {
  for (const item of items) {
    if (item.score.window) return item.score.window;
  }
  return null;
}

export function buildRanking(catalog: Catalog, id: RankingId, options: RankingOptions, limit = 50): RankingBoard {
  const eligible = catalog.packages.filter(item =>
    !options.compatibleOnly || compatibility(item, options.platform).allowed,
  );
  const window = latestWindow(eligible) ?? latestWindow(catalog.packages);
  const officialNewDays = catalog.officialNewDays ?? 14;

  if (id === 'hot') {
    const sorted = eligible
      .filter(item => (item.score.downloads ?? 0) > 0)
      .sort((a, b) => (b.score.downloads ?? 0) - (a.score.downloads ?? 0) || a.id.localeCompare(b.id))
      .slice(0, limit);
    return {
      id,
      window,
      officialNewDays,
      entries: sorted.map((item, index) => {
        const published = item.metadata?.published ?? item.metadata?.created;
        return {
          ...receipt(item, options.platform),
          rank: index + 1,
          metricValue: item.score.downloads ?? 0,
          freshNote: published ? `${published.slice(5, 10)} 发布` : undefined,
        };
      }),
    };
  }

  const risingMetric = (item: Package) => item.score.adjusted ?? item.score.downloads ?? 0;
  const sorted = eligible
    .filter(item => isFresh(item) && risingMetric(item) > 0)
    .sort((a, b) => risingMetric(b) - risingMetric(a) || (b.score.downloads ?? 0) - (a.score.downloads ?? 0) || a.id.localeCompare(b.id))
    .slice(0, limit);

  return {
    id,
    window,
    officialNewDays,
    entries: sorted.map((item, index) => {
      const latestFresh = item.fresh
        .slice()
        .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
      const releaseDate = latestFresh?.date ?? item.metadata?.published ?? item.metadata?.created;
      return {
        ...receipt(item, options.platform),
        rank: index + 1,
        metricValue: risingMetric(item),
        freshNote: releaseDate ? `${releaseDate.slice(5, 10)} 发布` : undefined,
      };
    }),
  };
}

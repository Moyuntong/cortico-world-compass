import type { DownloadCounts, DownloadWindow } from './ranking-downloads.ts';

export type RegistryRanking = Record<DownloadWindow, DownloadCounts>;
const KINDS = ['world', 'provider', 'bot'] as const;

export async function readRegistryRanking(fetcher: typeof fetch = fetch): Promise<RegistryRanking> {
  const result: RegistryRanking = { month: Object.create(null), week: Object.create(null) };
  const signal = AbortSignal.timeout(10_000);
  await Promise.all(KINDS.map(async kind => {
    const size = 250;
    for (let from = 0; from < 1000 && !signal.aborted; from += size) {
      const url = new URL('https://registry.npmjs.org/-/v1/search');
      url.search = new URLSearchParams({ text: `keywords:cortico-${kind}`, size: String(size), from: String(from) }).toString();
      try {
        const response = await fetcher(url, { signal });
        if (!response.ok) return;
        const page = await response.json() as {
          total?: number;
          objects?: { package?: { name?: string }; downloads?: { monthly?: number; weekly?: number } }[];
        };
        if (!Array.isArray(page.objects)) return;
        for (const item of page.objects) {
          const name = item.package?.name;
          if (!name) continue;
          for (const [window, value] of [['week', item.downloads?.weekly], ['month', item.downloads?.monthly]] as const) {
            if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) result[window][name] = value;
          }
        }
        if (page.objects.length < size || (typeof page.total === 'number' && from + size >= page.total)) return;
      } catch {
        return;
      }
    }
  }));
  return result;
}

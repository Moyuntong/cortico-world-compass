import { mkdir, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { json, market, missing, pool, sourceDates, stale } from './fetch.ts';
import { indexReleases } from './releases.ts';
import { enhance } from './enhance.ts';
import { packagePath, type Comments, type Detail, type Downloads, type Index, type OfficialCatalog, type Registry } from './sources.ts';
import type { Catalog, DiscussionCatalog } from '../compass/types.ts';

const [index, official] = await Promise.all([
  json<Index>(market + '/index.json'),
  json<OfficialCatalog>(market + '/catalog.json'),
]);
if (index?.schema !== 1 || official?.schema !== 1) throw new Error('无法读取官方 schema 1 市场索引');
const names = Object.keys(official.packages).filter(id => !Object.hasOwn(index.blocked?.packages ?? {}, id));
const regular = names.filter(id => !id.startsWith('@'));
const groups: string[][] = [];
for (let i = 0; i < regular.length; i += 128) groups.push(regular.slice(i, i + 128));
groups.push(...names.filter(id => id.startsWith('@')).map(id => [id]));
const downloads = new Map<string, Downloads>();
const endpoint = 'https://api.npmjs.org/downloads/point/last-month/';
await pool(groups, async group => {
  const response = await json<Downloads | Record<string, Downloads | null>>(endpoint +
    group.map(id => id.startsWith('@') ? id.split('/').map(encodeURIComponent).join('/') : encodeURIComponent(id)).join(','));
  for (const id of group) {
    const entry = group.length === 1 ? response as Downloads | null : (response as Record<string, Downloads | null>)?.[id];
    if (typeof entry?.downloads === 'number') downloads.set(id, entry);
  }
}, 5);
const now = Date.now();
const rows = await pool(names, async id => {
  const item = official.packages[id];
  const commentUrl = market + '/' + packagePath(id).replace('packages/', 'comments/');
  const [detail, registry, comments] = await Promise.all([
    json<Detail>(market + '/' + packagePath(id)),
    json<Registry>('https://registry.npmjs.org/' + encodeURIComponent(id)),
    (item.discussion?.comments ?? 0) > 0 ? json<Comments>(commentUrl) : null,
  ]);
  const current = registry?.versions?.[item.version];
  const publisher = current?._npmUser?.name ?? item.publisher;
  const blocked = Object.keys(index.blocked?.publishers ?? {});
  if (publisher ? blocked.includes(publisher) : blocked.some(name => item.maintainers?.includes(name))) return null;
  return { item: enhance(id, item, index, official.sticky?.[id] ?? [], detail, registry, downloads.get(id), now, comments),
    history: !!registry?.time, releases: indexReleases(registry, item.kind),
    discussion: comments?.schema === 1 && comments.discussion === item.discussion?.url && Array.isArray(comments.comments)
      ? { fetchedAt: sourceDates.get(commentUrl), comments: comments.comments } : null };
});
const included = rows.filter(row => row !== null);
const output: Catalog = {
  schema: 1, generatedAt: new Date(now).toISOString(), officialNewDays: index.newDays ?? null,
  universe: Object.keys(official.packages).length,
  coverage: { details: included.filter(row => row.item.tools !== null).length,
    histories: included.filter(row => row.history).length,
    downloads: included.filter(row => row.item.score.downloads !== null).length, stale: stale.size, missing: missing.size },
  packages: included.map(row => row.item).sort((a, b) => (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id)),
};
const dir = new URL('../../data/', import.meta.url);
const temp = new URL(randomUUID() + '.tmp', dir);
await mkdir(dir, { recursive: true });
await writeFile(temp, JSON.stringify(output));
await rename(temp, new URL('enhanced-catalog.json', dir));
const releaseTemp = new URL(randomUUID() + '.tmp', dir);
await writeFile(releaseTemp, JSON.stringify({ schema: 1, packages: Object.fromEntries(included.map(row => [row.item.id, row.releases])) }));
await rename(releaseTemp, new URL('release-history.json', dir));
const discussions: DiscussionCatalog = {
  schema: 1,
  packages: Object.fromEntries(included.flatMap(row => row.discussion ? [[row.item.id, row.discussion]] : [])),
};
const discussionTemp = new URL(randomUUID() + '.tmp', dir);
await writeFile(discussionTemp, JSON.stringify(discussions));
await rename(discussionTemp, new URL('discussions.json', dir));
console.log(JSON.stringify({ discussions: Object.keys(discussions.packages).length, indexed: output.packages.length, universe: output.universe, ...output.coverage }));

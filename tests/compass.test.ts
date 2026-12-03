import { findByName, findByPurpose, guide } from '../src/compass/guide.ts';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkIdea, compare, compatibility, detectPlatform, isFresh, recommend } from '../src/compass/search.ts';
import type { Catalog } from '../src/compass/types.ts';
import world from '../src/world/index.ts';

const catalog: Catalog = JSON.parse(await readFile(new URL('../data/enhanced-catalog.json', import.meta.url), 'utf8'));
const options = { platform: 'darwin', compatibleOnly: true } as const;

test('real catalog and scoring boundaries', () => {
  assert.ok(catalog.packages.length > 300);
  assert.ok(catalog.coverage.downloads > 300);
  for (const { score } of catalog.packages) {
    assert.ok(score.heat === null || (score.heat >= 0 && score.heat <= 40));
    assert.ok(score.trust === null || (score.trust >= 0 && score.trust <= 30));
    assert.ok(score.health >= 0 && score.health <= 30);
    assert.ok(score.total === null || (score.total >= 0 && score.total <= 100));
  }
});

test('platform declarations and fresh expiry', () => {
  const base = catalog.packages[0];
  assert.equal(detectPlatform('Macintosh'), 'darwin');
  assert.equal(detectPlatform('Android Linux'), 'unknown');
  assert.equal(compatibility({ ...base, os: ['!darwin'], implicitWinOnly: false }, 'darwin').allowed, false);
  assert.equal(compatibility({ ...base, os: [], implicitWinOnly: true }, 'linux').allowed, false);
  const first = '2026-11-15T00:00:00Z';
  const fresh = { ...base, fresh: [{ date: first, reason: '首次发布' }] };
  assert.equal(isFresh(fresh, Date.parse(first) + 14 * 86_400_000), true);
  assert.equal(isFresh(fresh, Date.parse(first) + 14 * 86_400_000 + 1), false);
});

test('multi-need routing and related packages', () => {
  const result = recommend(catalog, '我是 Mac，想听歌、连 QQ 群，还能记日程，别太费 Token', options);
  assert.equal(result.needs.length, 3);
  assert.equal(result.preferLight, true);
  assert.ok(result.needs.every(need => need.candidateCount > 0));
  const qq = result.needs.find(need => need.need.includes('OneBot'))!;
  const candidates = qq.lanes.flatMap(lane => lane.candidates);
  assert.ok(qq.lanes.some(lane => lane.lane === 'OneBot／QQ 桥接'));
  assert.ok(qq.lanes.some(lane => lane.lane === 'QQ 专项能力'));
  assert.ok(candidates.every(candidate => candidate.compatibility.allowed));
  const bridges = qq.lanes.find(lane => lane.lane === 'OneBot／QQ 桥接')!;
  const qq2 = bridges.candidates.find(candidate => candidate.id === 'cortico-world-qq2')!;
  assert.ok(qq2.relative.features.some(feature => feature.label === '群聊四档' && feature.declaredBy === 1));
  assert.equal(qq2.relative.cohortSize, bridges.candidates.length);
  assert.ok(!candidates.some(candidate => candidate.id === 'cortico-world-parlor'));
  assert.equal(checkIdea(catalog, '我想做一个查天气的扩展', 'darwin').candidates[0]?.group, '天气');
  assert.ok(compare(catalog, '音乐点歌', options).count > 1);
});

test('guided routes stay grounded in the current catalog and name search finds exact entries', () => {
  for (const category of guide) {
    for (const purpose of category.purposes) {
      const result = findByPurpose(catalog, category.id, purpose.id, options);
      const all = findByPurpose(catalog, category.id, purpose.id, { ...options, compatibleOnly: false });
      assert.ok(all?.entries.length, purpose.id);
      assert.ok(result?.entries.every(entry => entry.match && compatibility(entry.item, 'darwin').allowed));
    }
  }
  const automation = findByPurpose(catalog, 'schedule', 'automate', options);
  assert.ok(automation?.entries.some(entry => entry.item.id === 'cortico-world-model-schedule'));
  const qq = findByPurpose(catalog, 'qq', 'join', options);
  assert.ok(!qq?.entries.some(entry => entry.item.id === 'cortico-world-parlor'));
  assert.equal(findByName(catalog, '定时管家', options)[0]?.id, 'cortico-world-model-schedule');
});

test('World mounts and handles all three tools using the bundled index', async () => {
  const instance = world.create({} as Parameters<typeof world.create>[0]);
  const declarationOnly = await instance.webUi?.()?.invoke?.('compass', 'snapshot', ['enhanced-catalog.json']) as Catalog;
  assert.equal(declarationOnly.packages.length, catalog.packages.length);
  await instance.start({ store: { latestCursor: () => 0 } } as Parameters<typeof instance.start>[0]);
  for (const tool of instance.tools()) {
    const result = await tool.handler({ query: '音乐点歌' }, {} as Parameters<typeof tool.handler>[1]);
    assert.equal(typeof result === 'string' ? undefined : result.failed, undefined);
    const payload = JSON.parse(typeof result === 'string' ? result : result.text);
    assert.equal(payload.asOf, catalog.generatedAt);
  }
  const panels = instance.webUi?.();
  assert.deepEqual(panels?.panels?.map(panel => panel.id), ['compass']);
  assert.equal(await panels?.invoke?.('compass', 'platform', []), detectPlatform(process.platform));
  const snapshot = await panels?.invoke?.('compass', 'snapshot', ['enhanced-catalog.json']) as Catalog;
  assert.equal(snapshot.packages.length, catalog.packages.length);
  await assert.rejects(async () => panels?.invoke?.('compass', 'snapshot', ['../package.json']), /未知快照/);
  await instance.stop();
});

test('full-field search recalls every game tag without name restrictions', async () => {
  const { searchCatalog } = await import('../src/compass/search.ts');
  const all = { platform: 'unknown', compatibleOnly: false } as const;
  for (const query of ['游戏', '陪玩']) {
    const ids = new Set(searchCatalog(catalog, query, all).map(item => item.id));
    for (const item of catalog.packages.filter(item => item.tags.includes('game'))) assert.ok(ids.has(item.id), item.id);
    assert.ok(searchCatalog(catalog, query, all).some(item => /我的世界/.test(item.name)));
  }
  assert.ok(!searchCatalog(catalog, 'QQ', all).some(item => item.id === 'cortico-world-parlor'));
  const calendars = searchCatalog(catalog, '日历', options);
  assert.ok(calendars.length > 0 && calendars.length <= 5);
  assert.ok(calendars.some(item => item.metadata?.keywords?.includes('calendar')));
  assert.equal(searchCatalog(catalog, 'zz987654321nonexistent', all).length, 0);
  assert.ok(searchCatalog(catalog, '扩展', all).some(item => item.id === 'cortico-world-compass'));
  assert.ok(searchCatalog(catalog, '插件', all).length > 0);
});

test('identity precedes metadata and description regardless of popularity', async () => {
  const { searchCatalog } = await import('../src/compass/search.ts');
  const seed = catalog.packages[0];
  const make = (id: string, name: string, description: string, keywords: string[], downloads: number) => ({
    ...seed, id, name, description, tags: [], topics: [], group: null, tools: [],
    metadata: { keywords }, score: { ...seed.score, downloads },
  });
  const sample = { ...catalog, packages: [
    make('source', '说明命中', 'needle', [], 10000),
    make('metadata', '关键词命中', '', ['needle'], 1000),
    make('needle', '名字命中', '', [], 1),
  ] };
  assert.deepEqual(searchCatalog(sample, 'needle', { platform: 'unknown', compatibleOnly: false }).map(item => item.id), ['needle', 'metadata', 'source']);
});

test('recommend QQ places fallback lane after explicit QQ role lanes', () => {
  const lanes = recommend(catalog, 'QQ', options).needs[0]?.lanes.map(lane => lane.lane) ?? [];
  const fallbackIndex = lanes.indexOf('相关扩展');
  assert.ok(fallbackIndex === -1 || fallbackIndex === lanes.length - 1, 'unexpected lane order: ' + lanes.join(', '));
});

test('every indexed package is discoverable by id, display name, and author', async () => {
  const { searchCatalog } = await import('../src/compass/search.ts');
  const all = { platform: 'unknown', compatibleOnly: false } as const;
  for (const item of catalog.packages) {
    const byId = searchCatalog(catalog, item.id, all);
    assert.equal(byId[0]?.id, item.id, 'missing or misranked by id: ' + item.id);
    if (item.name.trim().length >= 2) {
      assert.ok(searchCatalog(catalog, item.name, all).some(hit => hit.id === item.id), 'missing by name: ' + item.name);
    }
    const author = item.metadata?.author?.trim();
    if (author && author.length >= 2) {
      assert.ok(searchCatalog(catalog, author, all).some(hit => hit.id === item.id), 'missing by author: ' + author + ' for ' + item.id);
    }
  }
});

test('hot and rising rankings stay sorted, transparent, and respect platform compatibility', async () => {
  const { buildRanking } = await import('../src/compass/rankings.ts');
  const hot = buildRanking(catalog, 'hot', options, 30);
  assert.ok(hot.entries.length > 0 && hot.entries.length <= 30);
  assert.ok(hot.window?.start && hot.window?.end);
  for (let i = 0; i < hot.entries.length; i++) {
    assert.equal(hot.entries[i].rank, i + 1);
    assert.ok(hot.entries[i].compatibility.allowed);
    if (i > 0) assert.ok((hot.entries[i - 1].score.downloads ?? 0) >= (hot.entries[i].score.downloads ?? 0));
  }
  const rising = buildRanking(catalog, 'rising', options, 30);
  assert.ok(rising.entries.length > 0 && rising.entries.length <= 30);
  for (let i = 0; i < rising.entries.length; i++) {
    assert.equal(rising.entries[i].rank, i + 1);
    assert.ok(rising.entries[i].compatibility.allowed);
    assert.ok(rising.entries[i].freshNote);
    if (i > 0) assert.ok(rising.entries[i - 1].metricValue >= rising.entries[i].metricValue);
  }
});

test('i18n resolves zh / zh-Hant / en / ja with safe fallbacks and covers every guide purpose', async () => {
  const { getStrings, LANG_OPTIONS, resolveLang } = await import('../src/web/strings.ts');
  assert.equal(resolveLang('zh-CN'), 'zh');
  assert.equal(resolveLang('zh'), 'zh');
  assert.equal(resolveLang('zh-TW'), 'zh-Hant');
  assert.equal(resolveLang('zh-HK'), 'zh-Hant');
  assert.equal(resolveLang('zh-Hant'), 'zh-Hant');
  assert.equal(resolveLang('ja'), 'ja');
  assert.equal(resolveLang('ja-JP'), 'ja');
  assert.equal(resolveLang('en-US'), 'en');
  assert.equal(resolveLang('fr-FR'), 'en');
  assert.equal(resolveLang('de'), 'en');
  assert.equal(resolveLang('ko'), 'en');
  assert.equal(resolveLang(''), 'en');

  for (const { value } of LANG_OPTIONS) {
    const s = getStrings(value);
    assert.equal(s.lang, value);
    assert.ok(s.brandName && s.heroTitle && s.searchSubmit);
    for (const key of ['fresh', 'chat', 'media', 'daily', 'game', 'web_work', 'infra'] as const) {
      assert.ok(s.sectionNames[key], `${value} missing sectionNames.${key}`);
      assert.ok(s.shortNavNames[key], `${value} missing shortNavNames.${key}`);
    }
    for (const category of guide) {
      for (const purpose of category.purposes) {
        const entry = s.guidePurposes[purpose.id];
        assert.ok(entry?.name && entry?.example, `${value} missing guidePurposes.${purpose.id}`);
      }
    }
  }
});

import { CompassOverlay } from '../src/world/overlay.ts';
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
  for (const tool of instance.tools().filter(tool => tool.name !== 'compass_open_overlay')) {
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

test('short local commands open once and ordinary requests do not open the overlay', async t => {
  const open = t.mock.method(CompassOverlay.prototype, 'open', async () => 'overlay' as const);
  const instance = world.create({} as Parameters<typeof world.create>[0]);
  let cursor = 0;
  let events: unknown[] = [];
  const replies: string[] = [];
  await instance.start({
    store: { latestCursor: () => cursor, range: () => events },
    pushEvent: async (event: { text?: string }) => { replies.push(event.text ?? ''); },
  } as unknown as Parameters<typeof instance.start>[0]);
  t.after(() => instance.stop());
  const deliver = async (text: string, senderKey = 'desktop-pet.chat') => {
    cursor++;
    events = [{ cursor, type: 'desktop-pet.message', senderKey, meta: { text, via: 'chat' }, ts: new Date().toISOString() }];
    instance.onRunPhase?.({ state: 'delivering' } as Parameters<NonNullable<typeof instance.onRunPhase>>[0]);
    await new Promise<void>(resolve => setImmediate(resolve));
  };
  await deliver('请推荐几个扩展');
  await deliver('打开扩展指南针', 'qq.friend');
  assert.equal(open.mock.callCount(), 0);
  for (const command of ['打开扩展指南针', '打开推荐扩展', '打开扩展指南针桌面箱庭']) await deliver(command);
  assert.equal(open.mock.callCount(), 3);
  const tool = instance.tools().find(item => item.name === 'compass_open_overlay')!;
  await tool.handler({}, {} as Parameters<typeof tool.handler>[1]);
  assert.equal(open.mock.callCount(), 3);
  assert.ok(replies.every(text => text.includes('已打开')));
  assert.equal(replies.length, 3);
});

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { classifyPackage, type CuratedSection } from '../src/compass/classify.ts';
import { findByPurpose } from '../src/compass/guide.ts';
import { searchCatalog } from '../src/compass/search.ts';
import type { Catalog } from '../src/compass/types.ts';

const catalog: Catalog = JSON.parse(await readFile(new URL('../data/enhanced-catalog.json', import.meta.url), 'utf8'));
const byId = new Map(catalog.packages.map(pkg => [pkg.id, pkg]));

type CaseSpec = {
  id: string;
  section: CuratedSection;
  query: string;
  scene?: [string, string];
  notInScenes?: [string, string][];
};

// 36 real extensions spanning all 8 categories, secondary purpose entries, and negative guards
const CASES: readonly CaseSpec[] = [
  // media · TTS & voice synthesis
  { id: '@wocwang/cortico-world-gpt-sovits-for-coopanion', section: 'media', query: '大肥鱼语音全能包', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-gpt-sovits-for-coopanion', section: 'media', query: 'GPTSovits 语音', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-cosyvoice-tts', section: 'media', query: 'CosyVoice', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-doubao-tts', section: 'media', query: '豆包语音', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-mimo-tts', section: 'media', query: '米Mo语音', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-natural-voice', section: 'media', query: '自然语音', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-breezeblue-tts', section: 'media', query: 'BreezeBlue', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-streamvoice', section: 'media', query: '流式语音播报', scene: ['music', 'read-aloud'] },
  { id: '@kmchai/cortico-world-voice', section: 'media', query: 'Kmch AI · 语音', scene: ['music', 'read-aloud'] },
  // media · ASR negative guards (must NOT enter read-aloud TTS)
  { id: 'cortico-world-asr', section: 'media', query: '语音识别', notInScenes: [['music', 'read-aloud']] },
  { id: 'cortico-world-mimo-asr', section: 'media', query: '小米语音识别', notInScenes: [['music', 'read-aloud']] },
  // media · music & listening
  { id: '@niuzhi/cortico-world-listening-companion', section: 'media', query: '听搭子', scene: ['music', 'together'] },
  { id: 'cortico-world-netease-play', section: 'media', query: '陪听', scene: ['music', 'together'] },
  { id: 'cortico-world-figure', section: 'daily', query: 'Live2D', notInScenes: [['infra', 'model'], ['music', 'read-aloud']] },
  { id: 'cortico-world-screen-sense', section: 'daily', query: '窥屏助手' },
  { id: 'cortico-world-wardrobe-studio', section: 'daily', query: '装扮工作室' },
  { id: 'cortico-world-browser', section: 'work', query: '浏览器' },
  { id: 'cortico-world-ego', section: 'work', query: 'Ego 浏览器' },
  { id: 'cortico-world-todo-alont1', section: 'work', query: '任务板' },
  { id: 'cortico-world-notes', section: 'work', query: '记事本' },
  { id: 'cortico-world-timetable', section: 'work', query: '课程表', scene: ['schedule', 'remind'] },
  { id: 'cortico-world-slim', section: 'infra', query: '上下文瘦身' },
  { id: 'cortico-world-astrbot-livingmemory', section: 'memory', query: 'LivingMemory' },
  { id: 'cortico-world-postcard', section: 'game', query: '旅行大肥鱼' },
  // chat · QQ & WeChat
  { id: 'cortico-world-qq2', section: 'chat', query: 'cortico-world-qq2', scene: ['qq', 'join'], notInScenes: [['music', 'read-aloud']] },
  { id: 'cortico-world-astrbot', section: 'chat', query: 'AstrBot', notInScenes: [['music', 'read-aloud']] },
  { id: 'cortico-world-local-voice-studio', section: 'chat', query: '大肥鱼语音助手', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-ellen-voice', section: 'chat', query: '艾莲语音', scene: ['music', 'read-aloud'] },
  { id: 'cortico-world-wechat', section: 'chat', query: '微信消息提示', scene: ['qq', 'wechat'] },
  { id: 'cortico-world-agent-wechat-native', section: 'chat', query: 'NAS 微信', scene: ['qq', 'wechat'] },
  { id: 'cortico-world-audio', section: 'chat', query: '听觉（音频理解）', notInScenes: [['music', 'lyrics'], ['music', 'read-aloud']] },
  // work · schedule, reminders, search, office, weather
  { id: 'cortico-world-agenda', section: 'work', query: '日程与便签', scene: ['schedule', 'record'] },
  { id: 'cortico-world-calendar-reminder', section: 'work', query: '日历提醒', scene: ['schedule', 'remind'] },
  { id: 'cortico-world-bigfish-reminder', section: 'work', query: '大肥鱼提醒事项', scene: ['schedule', 'remind'] },
  { id: 'cortico-world-calendar', section: 'work', query: 'cortico-world-calendar', scene: ['schedule', 'remind'] },
  { id: 'cortico-world-websearch', section: 'work', query: 'WebSearch', scene: ['work', 'web-search'] },
  { id: 'cortico-world-office', section: 'work', query: '本地办公文档', scene: ['work', 'office'] },
  { id: 'cortico-world-realtime-weather', section: 'work', query: '实时天气', scene: ['schedule', 'weather'] },
  // game · RPG, game buddy, and negative guards
  { id: 'cortico-world-dol-sfw', section: 'game', query: '欲都孤鱼', notInScenes: [['music', 'read-aloud']] },
  { id: 'cortico-world-ets2-dafeiyu', section: 'game', query: '欧卡', scene: ['game', 'game-buddy'], notInScenes: [['music', 'read-aloud']] },
  { id: 'cortico-world-minecraft', section: 'game', query: 'Minecraft', scene: ['game', 'game-buddy'] },
  { id: 'cortico-world-mc-task-agent', section: 'game', query: '联机版我的世界', scene: ['game', 'game-buddy'] },
  // creative
  { id: 'cortico-world-image', section: 'creative', query: '图片工坊' },
  { id: '@aqualcross/cortico-world-audio', section: 'creative', query: '@aqualcross/cortico-world-audio', scene: ['music', 'read-aloud'] },
  { id: '@wocwang/cortico-world-singer-for-coopanion', section: 'creative', query: 'DiffSinger唱歌', notInScenes: [['music', 'read-aloud']] },
  // infra · providers & diagnostics
  { id: 'cortico-provider-deepseek', section: 'infra', query: 'cortico-provider-deepseek', scene: ['infra', 'model'] },
  { id: 'cortico-world-deepseek-usage', section: 'infra', query: 'DeepSeek 余额', scene: ['infra', 'diagnose'] },
  { id: 'cortico-world-model-schedule', section: 'infra', query: '定时管家', scene: ['schedule', 'automate'] },
];

test('36 real extensions pass unified category, scene, search, and negative-guard checks', () => {
  assert.ok(CASES.length >= 30);
  const allOpts = { platform: 'unknown', compatibleOnly: false } as const;

  for (const spec of CASES) {
    const pkg = byId.get(spec.id);
    assert.ok(pkg, `missing catalog package: ${spec.id}`);
    assert.equal(classifyPackage(pkg), spec.section, `wrong category for ${spec.id} (${pkg.name})`);

    const hits = searchCatalog(catalog, spec.query, allOpts);
    assert.ok(hits.some(item => item.id === spec.id), `search "${spec.query}" missed ${spec.id}`);

    if (spec.scene) {
      const [catId, purposeId] = spec.scene;
      const res = findByPurpose(catalog, catId, purposeId, allOpts);
      assert.ok(res?.entries.some(e => e.item.id === spec.id), `scene ${catId}/${purposeId} missed ${spec.id} (${pkg.name})`);
    }

    for (const [catId, purposeId] of spec.notInScenes ?? []) {
      const res = findByPurpose(catalog, catId, purposeId, allOpts);
      assert.ok(!res?.entries.some(e => e.item.id === spec.id), `scene ${catId}/${purposeId} wrongly included ${spec.id} (${pkg.name})`);
    }
  }

  // Verify macOS & Windows both include 大肥鱼语音全能包 in media + read-aloud
  for (const platform of ['darwin', 'win32'] as const) {
    const res = findByPurpose(catalog, 'music', 'read-aloud', { platform, compatibleOnly: true });
    assert.ok(
      res?.entries.some(e => e.item.id === '@wocwang/cortico-world-gpt-sovits-for-coopanion'),
      `platform ${platform} read-aloud missed 大肥鱼语音全能包`,
    );
  }
});

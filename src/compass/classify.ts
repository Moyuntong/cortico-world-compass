import { isMemoryExtension } from './memory.ts';
import type { Package } from './types.ts';

export type CuratedSection = 'chat' | 'media' | 'daily' | 'game' | 'creative' | 'work' | 'infra' | 'memory';

/**
 * Mirrors Cortico official `CATALOG_CATEGORIES` function-tag mapping so compass
 * categories and secondary scenes stay aligned with upstream tag semantics.
 */
export const OFFICIAL_CATEGORY_TAGS = {
  chat: ['im', 'qq'],
  game: ['game'],
  streaming: ['streaming'],
  companion: ['companion', 'memory'],
  media: ['voice', 'video'],
  creative: ['creative'],
  web: ['internet', 'browser'],
  computer: ['computer-use', 'apps', 'real-world'],
  diagnostics: ['diagnostics'],
} as const;

/**
 * Single source of truth for top-level extension classification.
 * Uses official Cortico function tags as the primary single-bucket skeleton,
 * with a dedicated `memory` bucket and minimal disambiguation for mislabeled edges.
 */
export function classifyPackage(
  pkg: Pick<Package, 'id' | 'name' | 'kind' | 'tags' | 'section' | 'group' | 'tools'>,
): CuratedSection {
  if (isMemoryExtension(pkg)) return 'memory';
  const tags = new Set(pkg.tags);
  const hasAny = (list: readonly string[]) => list.some(tag => tags.has(tag));
  const title = `${pkg.id.replace(/^.*?cortico-(?:world|bot|provider|persona)-/, '')} ${pkg.name}`.toLowerCase();

  if (
    pkg.kind === 'provider'
    || pkg.kind === 'bot'
    || hasAny(OFFICIAL_CATEGORY_TAGS.diagnostics)
    || tags.has('runtime')
    || /上下文瘦身|world\s*开关|\bshell\b/i.test(title)
  ) {
    return 'infra';
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.game)) return 'game';
  if (hasAny(OFFICIAL_CATEGORY_TAGS.chat)) return 'chat';
  if (/环游|旅行|鱼生|手账|日记|漂流瓶|纪念|塔罗|占卜|心情|情绪|live2d|装扮|换装|窥屏|看屏幕|看一眼屏幕|随手瞥一眼/.test(title)) {
    return 'daily';
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.creative)) return 'creative';
  if (
    /\b(?:browser|surfing)\b|浏览器|网上冲浪/i.test(title)
    && !/\b(?:bili|bilibili|douyin|video)\b|b站|抖音|视频|陪看/i.test(title)
  ) {
    return 'work';
  }
  if (
    hasAny(OFFICIAL_CATEGORY_TAGS.media)
    || hasAny(OFFICIAL_CATEGORY_TAGS.streaming)
    || /\b(?:music|netease|spotify|audio|tts|asr|bili|listening)\b|听歌|点歌|音乐|听搭子|陪听|一起听|语音|音频|b站|直播|弹幕/i.test(title)
  ) {
    return 'media';
  }
  if (
    hasAny(OFFICIAL_CATEGORY_TAGS.web)
    || hasAny(OFFICIAL_CATEGORY_TAGS.computer)
    || /\b(?:office|excel|doc|search|browser|weather|calendar|todo|schedule|notes?)\b|办公|文档|搜索|浏览|日程|课表|课程表|记事本|任务板|记账|提醒|天气/i.test(title)
  ) {
    return 'work';
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.companion)) return 'daily';

  if (pkg.section === 'web_work') return 'work';
  if (pkg.section === 'infra') return 'infra';
  if (pkg.section === 'game') return 'game';
  if (pkg.section === 'chat') return 'chat';
  if (pkg.section === 'media') return 'media';
  return 'daily';
}

import { comparisonEvidence, discoveryEvidence } from './evidence.ts';
import { topics, type Section } from './topics.ts';
import type { Package } from './types.ts';

type PurposeDomain = {
  id: string;
  title: string;
  titleEn: string;
  query: RegExp;
  sections?: readonly Section[];
  topics?: readonly string[];
  tags?: readonly string[];
  capabilities: readonly string[];
};

const domains: readonly PurposeDomain[] = [
  { id: 'voice', title: '语音', titleEn: 'Voice', query: /^(?:语音|音频|voice|audio)$/i,
    topics: ['语音合成', '语音识别'], tags: ['voice'], capabilities: ['语音转写', '语音合成', '语音通话'] },
  { id: 'video', title: '视频与陪看', titleEn: 'Video', query: /^(?:视频|直播|b\s*站|哔哩哔哩|bilibili|video)$/i,
    topics: ['B站', '直播与视频'], tags: ['video', 'streaming'], capabilities: ['视频陪看'] },
  { id: 'music', title: '音乐', titleEn: 'Music', query: /^(?:音乐|听歌|music)$/i,
    topics: ['音乐点歌'], capabilities: ['同步听歌', '歌词', '音乐队列', '本地音源'] },
  { id: 'web', title: '网页与浏览', titleEn: 'Web and browsing', query: /^(?:网页|浏览器|联网|上网|搜索|browser)$/i,
    topics: ['搜索与浏览器'], capabilities: ['网页搜索', '浏览网页'] },
  { id: 'creative', title: '创作', titleEn: 'Creative', query: /^(?:创作|绘图|图片|生图|creative)$/i,
    topics: ['图像创作'], tags: ['creative'], capabilities: ['图像生成'] },
  { id: 'chat', title: '聊天与社交', titleEn: 'Chat and social', query: /^(?:聊天|社交|聊天平台|chat)$/i,
    sections: ['chat'], capabilities: ['QQ 群聊接入', 'QQ 群消息整理', 'QQ 聊天历史', '合并转发', '主动发起对话'] },
  { id: 'game', title: '游戏', titleEn: 'Games', query: /^(?:游戏|陪玩|game|gaming)$/i,
    sections: ['game'], tags: ['game'], capabilities: ['跑团与桌游', '游戏陪伴与助手'] },
  { id: 'media', title: '视听', titleEn: 'Media', query: /^(?:视听|影音|media)$/i,
    sections: ['media'], capabilities: ['语音转写', '语音合成', '视频陪看', '同步听歌', '音乐队列', '歌词'] },
  { id: 'daily', title: '陪伴与生活', titleEn: 'Companions and daily life', query: /^(?:陪伴|生活|桌宠|daily|companion)$/i,
    sections: ['daily'], capabilities: ['日程提醒', '日程管理', '日历同步', '记忆管理', '天气查询', '塔罗占卜'] },
  { id: 'work', title: '效率与办公', titleEn: 'Productivity', query: /^(?:效率|办公|work|productivity)$/i,
    sections: ['web_work'], capabilities: ['网页搜索', '浏览网页', '图像生成', '日程管理', '文档与表格'] },
  { id: 'infra', title: '模型与系统', titleEn: 'Models and system', query: /^(?:系统|模型|模型源|模型接入|provider|system)$/i,
    sections: ['infra'], capabilities: ['模型供应商', '上下文管理', '运行诊断'] },
];

const purposeCache=new WeakMap<Package,Set<string>>();
export function purposeFacts(pkg: Package): Set<string> {
  const cached=purposeCache.get(pkg);
  if(cached)return cached;
  const facts = new Set([
    ...discoveryEvidence(pkg).map(feature => feature.label),
    ...comparisonEvidence(pkg).features.map(feature => feature.label),
  ]);
  if (pkg.kind === 'provider') facts.add('模型供应商');
  purposeCache.set(pkg,facts);
  return facts;
}

function domainIncludes(domain: PurposeDomain, pkg: Package, facts: Set<string>): boolean {
  if (domain.id === 'web') return pkg.group === '搜索与浏览器' || domain.capabilities.some(capability => facts.has(capability));
  return Boolean(domain.sections?.includes(pkg.section) ||
    domain.tags?.some(tag => pkg.tags.includes(tag)) ||
    domain.topics?.some(topic => pkg.group === topic ||
      (pkg.topics.includes(topic) && (pkg.section === 'media' || pkg.section === 'web_work'))) ||
    domain.capabilities.some(capability => facts.has(capability)));
}

export function catalogPurposeGroups(packages: readonly Package[], query: string) {
  const domain = domains.find(entry => entry.query.test(query.trim().normalize('NFKC')));
  if (!domain) return null;
  const groups = new Map<string, Package[]>();
  for (const pkg of packages) {
    const facts = purposeFacts(pkg);
    if (!domainIncludes(domain, pkg, facts)) continue;
    const declared = domain.capabilities.find(name => facts.has(name));
    const topic = topics.find(([name, section]) => name === pkg.group &&
      (domain.topics?.includes(name) || domain.sections?.includes(section)))?.[0];
    const primary = declared ?? topic;
    const key = primary || '用途待核实';
    const group = groups.get(key) ?? [];
    group.push(pkg);
    groups.set(key, group);
  }
  if (groups.size < 2) return null;
  return [...groups].sort(([a, ax], [b, bx]) => Number(a === '用途待核实') - Number(b === '用途待核实')
    || bx.length - ax.length || a.localeCompare(b))
    .map(([title, packages], index) => ({ id: `purpose-${index}`, title, titleEn: title === '用途待核实' ? 'Purpose unverified' : title, packages }));
}

export function sharedPurpose(packages: readonly Package[]) {
  if (packages.length < 2) return null;
  const facts = packages.map(purposeFacts);
  const domain = domains.find(entry => packages.every((pkg, index) => domainIncludes(entry, pkg, facts[index]!))
    && entry.capabilities.some(capability => facts.some(values => values.has(capability))));
  if (!domain) return null;
  const rows = domain.capabilities.filter(capability => facts.some(values => values.has(capability)));
  return { title: domain.title, titleEn: domain.titleEn, rows };
}

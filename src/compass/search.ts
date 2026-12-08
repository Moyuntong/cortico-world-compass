import { compareEvidence, comparisonEvidence, discoveryEvidence, qqRole, qqTopic, withoutSupportContacts } from './evidence.ts';
import { sections, topics } from './topics.ts';
import { platforms, type Catalog, type Package, type Platform } from './types.ts';

export function detectPlatform(value: string): Platform {
  if (/android|iphone|ipad/i.test(value)) return 'unknown';
  if (/darwin|macintosh|macos|mac os|\bmac\b/i.test(value)) return 'darwin';
  if (/windows|win32|\bwin\b/i.test(value)) return 'win32';
  if (/linux|x11/i.test(value)) return 'linux';
  return 'unknown';
}

export function compatibility(item: Pick<Package, 'os' | 'implicitWinOnly' | 'osEvidence'>, platform: Platform): { allowed: boolean; note: string } {
  if (platform === 'unknown') return { allowed: true, note: '当前系统未识别，请手动选择' };
  if (item.implicitWinOnly) return {
    allowed: platform === 'win32', note: '仅 Windows 的文字线索 · ' + item.osEvidence,
  };
  if (!item.os.length) return { allowed: true, note: '未声明系统限制，兼容性待核实' };
  const positives = item.os.filter(os => !os.startsWith('!'));
  const allowed = !item.os.includes('!' + platform) && (!positives.length || positives.includes('any') || positives.includes(platform));
  return { allowed, note: (allowed ? '系统声明允许 ' : '系统声明排除 ') + platforms[platform] + ' · ' + item.os.join(', ') };
}

export function isFresh(item: Package, now = Date.now()): boolean {
  return item.fresh.some(({ date }) => {
    const age = now - Date.parse(date);
    return age >= 0 && age <= 14 * 86_400_000;
  });
}

type Options = { platform: Platform; compatibleOnly: boolean };
const deprecated = (item: Package) => item.signals.some(signal => signal.label === '已弃用');
const normalized = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();

function words(query: string): string[] {
  const clean = query.replace(/我想做一个|我想找一个|我想要|我想做|开发一个|扩展|插件|最好|可以|希望|请推荐/g, ' ');
  const extract = (text: string) => [...new Set(normalized(text).match(/[a-z\d]{2,}|[\p{Script=Han}]{2,}/gu) ?? [])].slice(0, 24);
  const cleaned = extract(clean);
  if (cleaned.length) return cleaned;
  const raw = extract(query);
  if (raw.length) return raw;
  const single = normalized(query);
  return single ? [single] : [];
}

// Match tiers are lexicographic: popularity never overrides a stronger field match.
const aliases = [
  ['game', 'gaming', '游戏', '陪玩'], ['im', '聊天', '社交'],
  ['voice', '语音'], ['video', '视频'], ['companion', '陪伴'],
  ['memory', '记忆'], ['browser', 'internet', '网页', '搜索', '浏览器'],
  ['music', '音乐', '听歌', '点歌'], ['calendar', '日历'],
];
function expanded(value: string): string[] {
  return [...new Set([value, ...aliases.filter(group => group.includes(value)).flat()])];
}
function rank(catalog: Catalog, query: string, options: Options, group?: string, preferLight = false, filterRisk = true) {
  const terms = words(query).flatMap(expanded);
  const needle = normalized(query);
  return catalog.packages.flatMap(item => {
    if ((options.compatibleOnly && !compatibility(item, options.platform).allowed) || (filterRisk && deprecated(item))) return [];
    const names = [normalized(item.id), normalized(item.name)];
    const metadata = normalized([...item.tags.flatMap(tag => expanded(normalized(tag))),
      ...(item.metadata?.keywords ?? []), sections[item.section], item.metadata?.author ?? '',
      ...(item.metadata?.maintainers ?? [])].join(' '));
    const source = normalized(withoutSupportContacts(item.description) + ' ' +
      (item.tools ?? []).map(tool => tool.name + ' ' + tool.description).join(' '));
    const direct = names.includes(needle);
    const nameHits = words(query).filter(term => names.some(name => name.includes(term)));
    const metaHits = terms.filter(term => term === 'im' ? item.tags.includes('im') || item.tags.includes('qq') : metadata.includes(term));
    const sourceHits = words(query).filter(term => source.includes(term));
    const topic = !!group && (item.topics.includes(group) || item.group === group);
    if (!direct && !nameHits.length && !metaHits.length && !sourceHits.length && !topic) return [];
    const tier = direct || nameHits.length ? 1 : metaHits.length || topic ? 2 : 3;
    const relevance = direct ? 100 : names.some(name => name.startsWith(needle)) ? 60 :
      nameHits.length * 8 + metaHits.length * 4 + sourceHits.length + (topic ? 4 : 0);
    const light = preferLight ? (item.context.label === '上下文极轻' ? 2 : item.context.label === '适中' ? 1 : 0) : 0;
    return [{ item, hits: [...new Set([...nameHits, ...metaHits, ...sourceHits])], topic, tier, relevance, light }];
  }).sort((a, b) => a.tier - b.tier || b.relevance - a.relevance || b.light - a.light ||
    (b.item.score.downloads ?? -1) - (a.item.score.downloads ?? -1) || a.item.id.localeCompare(b.item.id));
}

const searchIntents = [
  { label: 'QQ 群聊接入', query: /\bqq\b|onebot|napcat/i, keywords: 'qq onebot', capability: true },
  { label: 'QQ 群消息整理', query: /\bqq\b.*(?:整理|分类|摘要|总结).{0,5}(?:群)?消息|\bqq\b.*(?:群)?消息.{0,5}(?:整理|分类|摘要|总结)/i, keywords: '群消息整理 群消息摘要', capability: true },
  { label: 'QQ 聊天历史', query: /\bqq\b.*(?:聊天历史|历史消息|旧消息|旧信息|聊天记录)/i, keywords: '聊天历史 历史消息', capability: true },
  { label: 'QQ 合并转发', query: /\bqq\b.*(?:转发消息|合并转发)/i, keywords: '合并转发', capability: true },
  { label: '语音转写', query: /语音[\s-]*(?:转写|识别)|(?:语音条?|音频|录音).{0,16}(?:转|变成|变为|变)[\s]*(?:成|为)?[\s]*(?:文字|文本)|(?:语音条?|录音|音频).{0,10}(?:出|生成|加)(?:个)?字幕|听写|speech[ -]to[ -]text|\basr\b/i, keywords: '语音转写 transcription', capability: true },
  { label: '日程提醒', query: /日程提醒|定时提醒|周期提醒|重复提醒|闹钟|提醒我/i, keywords: '提醒 reminder', capability: true },
  { label: '日程管理', query: /管理日程|记录日程|日程管理|待办事项/i, keywords: '日程 calendar', capability: true },
  { label: '塔罗', query: /塔罗|\btarot\b|(?:每日|每天|今天).{0,8}抽.{0,4}(?:一张)?牌/i, keywords: '塔罗 tarot', capability: false },
  { label: '游戏', query: /游戏|陪玩|\bgam(?:e|ing)\b/i, keywords: '游戏', capability: false },
  { label: '音乐', query: /听歌|点歌|音乐|\bmusic\b/i, keywords: '音乐', capability: false },
  { label: '语音合成', query: /语音合成|(?:把)?文字.{0,5}(?:念|读)出来|文字转语音|\btts\b/i, keywords: '语音合成 tts', capability: true },
  { label: '图像生成', query: /(?:画|生成|做)(?:一)?(?:张|幅|个)?(?:图|图片)|生图|绘图|图像生成/i, keywords: '图像生成 生图', capability: true },
  { label: '跑团与桌游', query: /跑(?:个|一场)?团|掷骰|桌游/i, keywords: '跑团 桌游', capability: false },
  { label: '视频陪看', query: /陪看|陪(?:我|你|着)?看/i, keywords: '陪看', capability: true },
  { label: '网页搜索', query: /网页搜索|搜网页|上网查|联网搜索|web search/i, keywords: '网页搜索', capability: true },
  { label: '浏览网页', query: /浏览器|浏览网页|打开网页|\bbrowser\b/i, keywords: '浏览器', capability: true },
] as const;

const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
const stopWords = new Set('我 你 他 她 的 了 能 会 找 想 想要 一个 几个 有没有 有 可以 帮 负责 支持 扩展 插件 工具 coo world cortico 需要 想找 找个 能不能 用 来 能够 一起 怎么 如何'.split(' '));
const resultLimit = 12;

function searchTerms(query: string) {
  return [...new Set([...words(query), ...Array.from(segmenter.segment(normalized(query)))
    .filter(part => part.isWordLike && part.segment.length >= 2)
    .map(part => part.segment)])].filter(term => !stopWords.has(term)).slice(0, 24);
}

export function searchCatalogMatches(catalog: Catalog, query: string, options: Options) {
  const needle = normalized(query);
  if (!needle) return [];
  const intents = searchIntents.filter(intent => intent.query.test(needle));
  const specificQq = intents.find(intent => ['QQ 群消息整理', 'QQ 聊天历史', 'QQ 合并转发'].includes(intent.label));
  const required = intents.filter(intent => intent.capability && !(specificQq && intent.label === 'QQ 群聊接入')).map(intent => intent.label);
  const packageQuery = /^(?:@[^/]+\/)?(?:cortico|coopani|coopanion)-(?:world|provider|bot)-/i.test(query.trim());
  const exactPackage = catalog.packages.find(item => item.id.toLowerCase() === query.trim().normalize('NFKC').toLowerCase());
  if (exactPackage) {
    return !options.compatibleOnly || compatibility(exactPackage, options.platform).allowed
      ? [{ item: exactPackage, identity: 3, evidence: [], missing: [], score: 0, toolEvidence: 0, fallbackGame: '' }]
      : [];
  }
  const gameName = needle.match(/(?:陪(?:我|你)?(?:一起)?[玩打]|一起[玩打]|帮我玩)\s*[《「]?([^》」？?！!，,。]+?)(?:的(?:扩展|插件)?|吗|吧)?[》」？?！!。]*$/u)?.[1]?.trim();
  const namedGame = gameName && !/^(?:(?:个|点|一个)?(?:小游戏|游戏)|一局|一会儿)$/u.test(gameName) ? gameName : '';
  const modelSearch = !namedGame && /模型接入|模型源|模型供应商|模型提供/i.test(needle);
  const domains = topics.filter(([, , pattern]) => pattern.test(needle)).map(([label]) => label);
  const indexed = catalog.packages.filter(item => !options.compatibleOnly || compatibility(item, options.platform).allowed)
    .map(item => ({
      item,
      names: [item.id, item.name, item.id.split('/').at(-1) ?? ''].map(normalized),
      metadata: normalized([...item.tags, ...(item.metadata?.keywords ?? []), item.metadata?.author ?? '',
        ...(item.metadata?.maintainers ?? [])].join(' ')),
      body: normalized(withoutSupportContacts(item.description) + ' '
        + (item.tools ?? []).map(tool => tool.name + ' ' + tool.description).join(' ')),
    }));
  const embeddedNames = namedGame ? [] : indexed.map(entry => entry.names[1]!)
    .filter(name => /^[\p{Script=Han}]{2,}$/u.test(name) && needle.includes(name));
  const queryTerms = [...new Set([...searchTerms(namedGame || query), ...embeddedNames])];
  const expansions = namedGame ? [] : [...new Set([...queryTerms.flatMap(expanded), ...intents.flatMap(intent => searchTerms(intent.keywords))])]
    .filter(term => !queryTerms.includes(term));
  const terms = packageQuery ? [] : [...queryTerms, ...expansions];
  const matchesTerm = (entry: typeof indexed[number], term: string) => entry.names.some(name => name.includes(term))
    || entry.metadata.includes(term) || entry.body.includes(term);
  const weights = new Map(terms.map(term => [term, Math.log1p(indexed.length / (1 + indexed.filter(entry => matchesTerm(entry, term)).length))]));
  const rows = indexed.flatMap(entry => {
    const { item, names, metadata, body } = entry;
    const identity = names[0] === needle ? 3 : names.includes(needle) ? 2 : Number(names.some(name => name.startsWith(needle)));
    const mentionsGame = namedGame && (item.section === 'game' || item.tags.includes('game')) && matchesTerm(entry, namedGame);
    if (modelSearch && !identity && item.kind !== 'provider') return [];
    if (namedGame && !mentionsGame && !identity) return [];
    const evidence = required.length ? discoveryEvidence(item).filter(feature => required.some(label => label === feature.label)) : [];
    const missing = required.filter(label => !evidence.some(feature => feature.label === label));
    const domain = domains.some(label => label === item.group);
    const score = terms.reduce((sum, term) => {
      const field = names.some(name => name.includes(term)) ? 5 : metadata.includes(term) ? 3 : body.includes(term) ? 1 : 0;
      return sum + field * (weights.get(term) ?? 0) * (queryTerms.includes(term) ? 1 : 0.6);
    }, 0);
    if (!identity && !evidence.length && !score && !mentionsGame && !modelSearch) return [];
    const toolEvidence = evidence.filter(feature => feature.source === '工具声明').length;
    return [{ item, identity, evidence, missing, score: score + Number(domain) * 2, toolEvidence, fallbackGame: '' }];
  }).sort((a, b) => Math.floor(b.identity / 2) - Math.floor(a.identity / 2) || Number(b.identity === 3) - Number(a.identity === 3)
    || b.evidence.length - a.evidence.length || b.identity - a.identity || b.toolEvidence - a.toolEvidence
    || b.score - a.score || (b.item.score.downloads ?? 0) - (a.item.score.downloads ?? 0) || a.item.id.localeCompare(b.item.id));

  const best = rows[0];
  if (!best && namedGame) {
    return indexed.filter(({ item }) => item.section === 'game' && !deprecated(item))
      .sort((a, b) => Number(b.item.tags.includes('companion')) - Number(a.item.tags.includes('companion')) || a.item.id.localeCompare(b.item.id))
      .slice(0, 3).map(({ item }) => ({ item, identity: 0, evidence: [], missing: [], score: 0, toolEvidence: 0, fallbackGame: namedGame }));
  }
  if (!best) return [];
  const minScore = best.score * 0.42;
  const selected = rows.filter(row => row.identity || row.evidence.length || (!specificQq && !best.evidence.length && row.score >= minScore));
  if (best.evidence.length && required.length > 1) {
    const strong = selected.filter(row => row.identity || row.evidence.length === best.evidence.length);
    const partial = selected.filter(row => !row.identity && row.evidence.length < best.evidence.length).slice(0, 3);
    return [...strong, ...partial].slice(0, resultLimit);
  }
  return selected.slice(0, resultLimit);
}

export function searchCatalogGroups(catalog: Catalog, query: string, options: Options) {
  return [...new Set(query.split(/[；;\n]+|还想(?:要)?/).map(clause => clause.trim()).filter(Boolean))]
    .map(clause => ({ query: clause, hits: searchCatalogMatches(catalog, clause, options) }));
}

export function searchCatalog(catalog: Catalog, query: string, options: Options) {
  return searchCatalogMatches(catalog, query, options).map(result => result.item);
}

export function receipt(item: Package, platform: Platform) {
  return { id: item.id, name: item.name, version: item.version, description: item.description, descriptionLanguage: item.descriptionLanguage,
    evidence: comparisonEvidence(item), section: sections[item.section], group: item.group, compatibility: compatibility(item, platform),
    context: item.context, metadata: item.metadata, tags: item.tags, setup: item.setup, score: item.score, signals: item.signals, sources: item.sources };
}

export function recommend(catalog: Catalog, query: string, options: Options) {
  const platform = detectPlatform(query);
  const target = { ...options, platform: platform === 'unknown' ? options.platform : platform };
  const light = /省.*token|少.*token|别.*费.*token|轻量|上下文.*轻|low.token/i.test(query);
  const matched = topics.filter(([, , regex]) => regex.test(query));
  const clauses = query.split(/[，,。；;、\n]+|还想|还能|以及|并且/).map(x => x.trim()).filter(Boolean);
  const needs = matched.map(([topic, section, regex]) => ({
    query: clauses.find(clause => regex.test(clause))?.match(regex)?.[0] ?? topic, topic, section: sections[section],
  }));
  for (const clause of clauses) {
    if (matched.some(([, , regex]) => regex.test(clause))) continue;
    if (detectPlatform(clause) !== 'unknown' || /token|上下文|轻量/i.test(clause)) continue;
    needs.push({ query: clause, topic: '', section: '' });
  }
  return {
    asOf: catalog.generatedAt, platform: platforms[target.platform], compatibleOnly: target.compatibleOnly, preferLight: light,
    needs: needs.map(need => {
      const hits = rank(catalog, need.query, target, need.topic, light, false)
        .map(({ item, hits }) => ({ item, lane: need.topic === qqTopic ? qqRole(item) ?? '相关扩展' : need.topic || '关键词匹配', matched: hits }));
      const lanes = new Map<string, { lane: string; candidates: (ReturnType<typeof receipt> & { matched: string[] })[] }>();
      for (const { item, lane, matched } of hits) {
        const bucket = lanes.get(lane) ?? { lane, candidates: [] };
        bucket.candidates.push({ ...receipt(item, target.platform), matched });
        lanes.set(lane, bucket);
      }
      const laneOrder = ['QQ 官方接口', 'QQ 机器人接入', 'OneBot／QQ 桥接', 'QQ 专项能力'];
      const laneRank = (lane: string) => {
        const index = laneOrder.indexOf(lane);
        return index === -1 ? laneOrder.length : index;
      };
      return { need: need.topic || need.query, section: need.section || (hits[0] ? sections[hits[0].item.section] : null),
        candidateCount: hits.length, lanes: [...lanes.values()].sort((a, b) => laneRank(a.lane) - laneRank(b.lane))
          .map(lane => ({ ...lane, candidates: compareEvidence(lane.candidates) })) };
    }),
  };
}

export function compare(catalog: Catalog, query: string, options: Options) {
  const item = catalog.packages.find(entry => [entry.id, entry.name].includes(query));
  const group = item?.group ?? (catalog.packages.some(entry => entry.group === query) ? query : null);
  const matches = group
    ? catalog.packages.filter(entry => entry.group === group && (!options.compatibleOnly || compatibility(entry, options.platform).allowed))
    : item ? [item] : rank(catalog, query, options, undefined, false, false).slice(0, 8).map(result => result.item);
  const packages = compareCandidates(matches, options.platform);
  return { asOf: catalog.generatedAt, group, count: matches.length, packages: packages.slice(0, 20) };
}

export function compareCandidates(items: Package[], platform: Platform) {
  const cohorts = new Map<string, ReturnType<typeof receipt>[]>();
  for (const item of items) {
    const role = qqRole(item) ?? item.group ?? item.section;
    const entries = cohorts.get(role) ?? [];
    entries.push(receipt(item, platform));
    cohorts.set(role, entries);
  }
  const byId = new Map([...cohorts.values()].flatMap(entries => compareEvidence(entries)).map(entry => [entry.id, entry]));
  return items.map(item => byId.get(item.id)!);
}

export function checkIdea(catalog: Catalog, query: string, platform: Platform, limit = Infinity, editedRequirements?: readonly string[]) {
  const needle = normalized(query);
  const overview = !editedRequirements && /^(?:qq(?:\s*群(?:聊)?)?|onebot|napcat)$/i.test(needle);
  const requirements = editedRequirements ? [...editedRequirements] : overview ? [] : searchIntents.filter(intent => intent.capability && intent.query.test(needle)).map(intent => intent.label as string);
  if (!editedRequirements && !overview && /待办|todo/i.test(needle)) requirements.push('待办记录');
  if (!editedRequirements && !overview && /(?:导出|写入|同步|发送).{0,10}(?:飞书|lark)/i.test(needle)) requirements.push('导出到飞书');
  const matched = topics.filter(([, , regex]) => regex.test(query)).map(([topic]) => topic);
  const combined = new Map<string, ReturnType<typeof rank>[number]>();
  for (const topic of matched.length ? matched : ['']) {
    for (const entry of rank(catalog, query, { platform, compatibleOnly: false }, topic, false, false)) {
      if ((combined.get(entry.item.id)?.relevance ?? 0) < entry.relevance) combined.set(entry.item.id, entry);
    }
  }
  if (requirements.length) {
    for (const item of catalog.packages) {
      if (combined.has(item.id) || !discoveryEvidence(item).some(feature => requirements.includes(feature.label))) continue;
      combined.set(item.id, { item, hits: [], topic: false, tier: 3, relevance: 0, light: 0 });
    }
  }
  const results = [...combined.values()].map(entry => {
    const covered = discoveryEvidence(entry.item).filter(feature => requirements.includes(feature.label));
    return { ...entry, covered, missing: requirements.filter(label => !covered.some(feature => feature.label === label)) };
  }).sort((a, b) => b.covered.length - a.covered.length || b.relevance - a.relevance || a.item.id.localeCompare(b.item.id));
  return { asOf: catalog.generatedAt, scanned: catalog.packages.length, matched: results.length,
    requirements, overview, uncovered: requirements.filter(label => results.every(row => !row.covered.some(feature => feature.label === label))),
    coverage: catalog.coverage,
    candidates: results.slice(0, limit).map(({ item, hits, covered, missing }) => ({
      ...receipt(item, platform), tools: item.tools, matchingTerms: hits, covered, missing,
      matchingTopics: item.topics.filter(topic => matched.includes(topic)),
    })) };
}

export type NeedParser = (query: string) => Promise<string[]>;
export async function recommendWithFallback(catalog: Catalog, query: string, options: Options, parser?: NeedParser) {
  const baseline = recommend(catalog, query, options);
  if (!parser || baseline.needs.some(need => need.candidateCount)) return baseline;
  try {
    const clauses = await parser(query);
    const enriched = recommend(catalog, clauses.slice(0, 12).join('；'), options);
    return enriched.needs.some(need => need.candidateCount)
      ? { ...enriched, originalQuery: query, parsedClauses: clauses.slice(0, 12) } : baseline;
  } catch {
    return baseline;
  }
}

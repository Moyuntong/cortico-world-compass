import { compareEvidence, comparisonEvidence, qqRole, qqTopic } from './evidence.ts';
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
const ranked = (a: Package, b: Package) => (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id);
const normalized = (value: string) => value.toLowerCase().replace(/[_-]+/g, ' ').trim();

function words(query: string): string[] {
  const clean = query.replace(/我想做一个|我想找一个|我想要|我想做|开发一个|扩展|插件|最好|可以|希望|请推荐/g, ' ');
  return [...new Set(normalized(clean).match(/[a-z\d]{2,}|[\p{Script=Han}]{2,}/gu) ?? [])].slice(0, 24);
}

function rank(catalog: Catalog, query: string, options: Options, group?: string, preferLight = false, filterRisk = true) {
  const terms = words(query);
  const needle = normalized(query);
  return catalog.packages.flatMap(item => {
    if ((options.compatibleOnly && !compatibility(item, options.platform).allowed) || (filterRisk && deprecated(item))) return [];
    const identity = normalized(item.id + ' ' + item.name);
    const toolText = normalized((item.tools ?? []).map(tool => tool.name + ' ' + tool.description).join(' '));
    const source = normalized(item.description);
    const hits = terms.filter(term => identity.includes(term) || source.includes(term) || toolText.includes(term));
    const topic = !!group && item.topics.includes(group);
    const direct = needle === normalized(item.id) || needle === normalized(item.name);
    if (!topic && !hits.length && !direct) return [];
    const scopeMismatch = group === 'QQ 群与 OneBot' && item.section !== 'chat';
    const relevance = (direct ? 100 : 0) + (item.group === group && group ? 28 : topic ? 4 : 0) - (scopeMismatch ? 16 : 0)
      + hits.reduce((sum, word) => sum + (identity.includes(word) ? 5 : toolText.includes(word) ? 3 : 2), 0);
    const light = preferLight ? (item.context.label === '上下文极轻' ? 9 : item.context.label === '适中' ? 5 : 0) : 0;
    return [{ item, hits, topic, relevance, light }];
  }).sort((a, b) => (b.relevance + b.light - b.item.score.penalty) - (a.relevance + a.light - a.item.score.penalty) || ranked(a.item, b.item));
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
      const hits = need.topic === qqTopic
        ? catalog.packages.flatMap(item => {
          const lane = qqRole(item);
          if (!lane || (target.compatibleOnly && !compatibility(item, target.platform).allowed)) return [];
          return [{ item, lane, matched: ['公开 QQ 接入或专项工具声明'] }];
        })
        : rank(catalog, need.query, target, need.topic, false, false)
          .filter(result => !need.topic || result.item.group === need.topic ||
            (result.item.topics.includes(need.topic) && result.hits.length > 0 &&
              topics.find(([topic]) => topic === need.topic)?.[2].test(result.item.name + ' ' + result.item.id)))
          .map(({ item, hits }) => ({ item, lane: need.topic || '关键词匹配', matched: hits }));
      // Within each use case use a neutral, reproducible package-name order.
      hits.sort((a, b) => {
        if (light && a.item.context.label !== b.item.context.label) {
          const weight = (item: Package) => item.context.label === '上下文极轻' ? 0 : item.context.label === '适中' ? 1 : item.context.chars === null ? 3 : 2;
          const difference = weight(a.item) - weight(b.item);
          if (difference) return difference;
        }
        return a.item.id.localeCompare(b.item.id);
      });
      const lanes = new Map<string, { lane: string; candidates: (ReturnType<typeof receipt> & { matched: string[] })[] }>();
      for (const { item, lane, matched } of hits) {
        const bucket = lanes.get(lane) ?? { lane, candidates: [] };
        bucket.candidates.push({ ...receipt(item, target.platform), matched });
        lanes.set(lane, bucket);
      }
      const laneOrder = ['QQ 官方接口', 'QQ 机器人接入', 'OneBot／QQ 桥接', 'QQ 专项能力'];
      return { need: need.topic || need.query, section: need.section || (hits[0] ? sections[hits[0].item.section] : null),
        candidateCount: hits.length, lanes: [...lanes.values()].sort((a, b) => laneOrder.indexOf(a.lane) - laneOrder.indexOf(b.lane))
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

export function checkIdea(catalog: Catalog, query: string, platform: Platform) {
  const matched = topics.filter(([, , regex]) => regex.test(query)).map(([topic]) => topic);
  const combined = new Map<string, ReturnType<typeof rank>[number]>();
  for (const topic of matched.length ? matched : ['']) {
    for (const entry of rank(catalog, query, { platform, compatibleOnly: false }, topic, false, false)) {
      if ((combined.get(entry.item.id)?.relevance ?? 0) < entry.relevance) combined.set(entry.item.id, entry);
    }
  }
  const results = [...combined.values()].sort((a, b) => b.relevance - a.relevance || ranked(a.item, b.item));
  const described = results.some(result => (result.item.tools?.length ?? 0) > 0 && !deprecated(result.item));
  return { asOf: catalog.generatedAt, scanned: catalog.packages.length, matched: results.length,
    indicator: described ? '存在已公开工具声明的相似方案' : results.length ? '有相关条目，公开工具证据有限' : '当前索引未检出，可能存在差异化空白',
    coverage: catalog.coverage,
    candidates: results.slice(0, 6).map(({ item, hits }) => ({
      ...receipt(item, platform), tools: item.tools, matchingTerms: hits, matchingTopics: item.topics.filter(topic => matched.includes(topic)),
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

import { registryArchive } from './releases.ts';
import { qqRole, qqTopic, withoutSupportContacts } from '../compass/evidence.ts';
import { satisfies, valid, validRange } from 'semver';
import { topics } from '../compass/topics.ts';
import type { Package } from '../compass/types.ts';
import { market } from './fetch.ts';
import { packagePath, type Comments, type Detail, type Downloads, type Index, type Listed, type LocalText, type Registry } from './sources.ts';

const day = 86_400_000;
const rounded = (n: number) => Math.round(n * 100) / 100;
const localized = (x?: LocalText) => typeof x === 'string' ? x : x?.zh ?? x?.en ?? '';
const longest = (x?: LocalText) => typeof x === 'string' ? x.length : Math.max(0, ...Object.values(x ?? {}).map(v => typeof v === 'string' ? v.length : 0));
const recent = (date: string, now: number, days: number) => {
  const elapsed = now - Date.parse(date);
  return elapsed >= 0 && elapsed <= days * day;
};

export function enhance(id: string, item: Listed, index: Index, sticky: string[], detail: Detail | null,
  registry: Registry | null, downloads: Downloads | undefined, now: number, feedback?: Comments | null): Package {
  const override = index.overrides?.[id];
  const version = registry?.versions?.[item.version];
  const describe = detail?.version === item.version ? detail.describe : undefined;
  const tags = [...new Set([
    ...(item.declaredTags ?? []).filter(tag => index.tags[tag] && index.tags[tag].style !== 'official'),
    ...(item.keywords ?? []).filter(tag => index.tags[tag] && !index.tags[tag].style),
    ...sticky.filter(tag => index.tags[tag]?.style === 'warning'),
    ...(override?.addTags ?? []).filter(tag => index.tags[tag]),
  ])].filter(tag => !override?.removeTags?.includes(tag));
  const name = item.locales?.zh?.displayName ?? item.displayName ?? id;
  const preferredLocale = ['zh', 'zh-Hant'].find(locale => item.locales?.[locale]?.description);
  const description = (preferredLocale ? item.locales?.[preferredLocale]?.description : undefined)
    ?? item.description ?? item.locales?.en?.description ?? Object.values(item.locales ?? {}).find(locale => locale.description)?.description ?? '';
  const descriptionLanguage = preferredLocale ?? Object.entries(item.locales ?? {}).find(([, locale]) => locale.description === description)?.[0];
  const os = item.os ?? version?.os ?? [];
  const declaredText = [description, ...Object.values(item.locales ?? {}).map(x => x.description ?? ''), ...tags].join('\n');
  const osEvidence = os.length ? null : declaredText.match(/仅(?:支持|限)?\s*Windows|Windows\s*(?:only|专用|限定)|\.exe\b|\bpowershell\b|(?:本地)?(?:微信\s*PC\s*端|PC\s*端微信|微信桌面客户端)/i)?.[0] ?? null;
  const tools = describe ? (describe.tools ?? []).filter(t => typeof t.name === 'string' && typeof t.description === 'string')
    .map(({ name, description }) => ({ name, description })) : null;
  const hints = [id, name, withoutSupportContacts(description), ...tags, ...(tools ?? []).map(tool => tool.name)].join(' ').replaceAll('_', '-');
  const role = qqRole({ id, description, tools });
  const matched = topics.filter(([topic, , pattern]) => topic === qqTopic ? !!role : pattern.test(hints));
  const titleHits = matched.filter(([, , pattern]) => pattern.test(id.replace(/^.*?cortico-(world|bot|provider|persona)-/, '') + ' ' + name));
  const primary = role ? matched.find(([topic]) => topic === qqTopic) : titleHits.find(([, section]) => section === 'media' && /音频|语音|小嗓子|tts|asr/i.test(name))
    ?? titleHits[0] ?? matched[0];
  const forcedInfra = ['provider', 'bot', 'persona', 'memory'].includes(item.kind) && !titleHits.length;
  const section = forcedInfra ? 'infra' : primary?.[1] ?? 'web_work';
  const broadTopics = new Set(['聊天平台', '直播与视频', '桌宠与生活', '游戏', '搜索与浏览器', '办公与电脑操作', '诊断与上下文']);
  const group = !forcedInfra && primary && !broadTopics.has(primary[0]) ? primary[0] : null;
  const prompts = describe?.prompts;
  const chars = !describe ? null : Array.isArray(prompts) ? prompts.reduce((sum, prompt) => sum +
    (['envPrompt', 'prefix'].includes(prompt.role ?? '') ? longest(prompt.text ?? prompt.content) : 0) +
    longest(prompt.envPrompt) + longest(prompt.prefix), 0) : longest(prompts?.envPrompt) + longest(prompts?.prefix);
  const count = tools?.length ?? item.summary?.tools ?? null;
  const context = { chars, tools: count, label: chars === null || count === null ? '上下文未核实'
    : chars <= 300 && count <= 3 ? '上下文极轻' : chars <= 1500 && count <= 10 ? '适中'
    : chars > 0 ? '较重（含常驻提示词）' : '较重（工具较多）' };
  const setupRules: [string, RegExp][] = [
    ['开箱即用', /开箱即用|无需配置|works out of the box|no setup required/i],
    ['需配置密钥', /(?:需要|需|配置|填写|提供).{0,14}(?:API\s*(?:key|密钥)|访问令牌)|requires? (?:an? )?api key/i],
    ['需额外安装', /(?:需要|需|必须|请先|额外)(?:自行|手动|另外)?安装|requires? (?:an? )?(?:external|separate) installation/i],
    ['本地运行', /本地运行|离线运行|本地部署|runs? locally|runs? offline/i],
  ];
  const setup = setupRules.flatMap(([label, pattern]) => {
    const evidence = declaredText.match(pattern)?.[0];
    return evidence ? [{ label, evidence }] : [];
  });
  const releases = registry?.time ? Object.entries(registry.time).filter(([key]) => valid(key)) : null;
  const first = item.created ?? registry?.time?.created;
  const stable = releases?.filter(([key]) => Number(key.split('.')[0]) >= 1 && !key.split('+')[0].includes('-'))
    .map(([, date]) => date).sort()[0];
  const fresh = [[first, '首次发布'], [stable, '首个 1.0.0 以上正式版']].flatMap(([date, reason]) =>
    date && recent(date, now, 14) ? [{ date, reason: reason! }] : []);
  const releaseCount = releases?.filter(([, date]) => recent(date, Date.parse((downloads?.end ?? new Date(now).toISOString().slice(0, 10)) + 'T23:59:59Z'), 30)).length ?? null;
  const publishedDay = first && Number.isFinite(Date.parse(first)) ? new Date(Date.parse(first)).toISOString().slice(0, 10) : null;
  const downloadStatus = !downloads ? 'missing' : publishedDay && publishedDay > downloads.end ? 'before-release'
    : publishedDay && publishedDay > downloads.start ? 'partial' : 'observed';
  const monthly = downloadStatus === 'before-release' ? null : downloads?.downloads ?? null;
  const window = downloads ? { start: downloads.start, end: downloads.end } : null;
  const adjusted = monthly === null ? null : monthly / Math.sqrt(Math.max(1, releaseCount ?? 1));
  const heat = monthly === null ? null : rounded(Math.min(40, 8 * Math.log10(1 + monthly)));
  const repository = (item.links?.repository ?? registry?.repository?.url ?? '').replace(/^git\+/, '').toLowerCase();
  const official = !!item.maintainers?.some(author => index.official.maintainers.includes(author))
    && index.official.githubOwners.some(owner => repository.startsWith('https://github.com/' + owner.toLowerCase() + '/'));
  const certified = index.certified?.includes(id) ?? false;
  const up = item.discussion?.up ?? 0;
  const down = item.discussion?.down ?? 0;
  const trust = up + down ? rounded(30 * (up + 2) / (up + down + 4)) : null;
  const capability = (tools?.length ?? 0) + (describe?.events?.length ?? 0) > 0
    || (item.summary?.tools ?? 0) > 0;
  const compatibilityDisclosure = os.length > 0 || /(?:实测|验证|兼容|支持|tested|supported).{0,25}(?:macOS|Windows|Linux)|(?:macOS|Windows|Linux).{0,20}(?:实测|验证|supported)/i.test(declaredText);
  const limitation = /(?:限制|仅支持|尚不支持|暂不支持|未实测|only supports|does not support|limitations?)/i.test(declaredText);
  const healthItems = {
    '公开自描述或市场摘要': describe || item.summary ? 6 : 0,
    '公开工具或事件清单': capability ? 6 : 0,
    '接入条件有公开说明': setup.length ? 5 : 0,
    '平台范围有公开说明': compatibilityDisclosure ? 5 : 0,
    '功能限制有公开说明': limitation ? 4 : 0,
    '版本更新日志': item.changelog?.versions.length ? 2 : 0,
    '图标或截图': item.icon || item.screenshots?.length ? 2 : 0,
  };
  const health = Object.values(healthItems).reduce((sum, value) => sum + value, 0);
  const signals: Package['signals'] = [];
  const deprecated = version?.deprecated ?? item.deprecated;
  if (deprecated) signals.push({ label: '已弃用', evidence: typeof deprecated === 'string' ? deprecated : '市场目录标记 deprecated', penalty: 8 });
  if (override?.supersededBy) signals.push({ label: '官方指定替代', evidence: override.supersededBy, penalty: 6 });
  const engine = version?.engines?.cortico;
  if (engine && validRange(engine) && !satisfies('0.2.19', engine, { includePrerelease: true })) {
    signals.push({ label: 'Cortico 版本声明不匹配', evidence: engine + '（参考宿主 0.2.19）', penalty: 5 });
  }
  if (override?.note) signals.push({ label: '市场备注', evidence: localized(override.note), penalty: 0 });
  if (typeof version?.cortico?.api === 'number') {
    const expected = { world: 6, provider: 6, bot: 7 }[item.kind];
    if (expected && version.cortico.api !== expected) {
      signals.push({ label: 'Cortico 契约版本不匹配', evidence: item.kind + ' v' + version.cortico.api + '（当前参考 v' + expected + '）', penalty: 6 });
    }
  }
  if (feedback?.schema === 1 && feedback.discussion === item.discussion?.url) {
    const reports = feedback.comments.flatMap(comment => [comment, ...(comment.replies ?? [])]).filter(comment =>
      comment.author && !item.maintainers?.includes(comment.author) &&
      /无法(?:启动|安装|使用|连接)|启动失败|安装失败|一直报错|崩溃|fails? to (?:start|install|connect)|crashes? on/i.test(comment.body));
    const reporters = (from: number, until: number) => new Set(reports.filter(comment => {
      const age = now - Date.parse(comment.createdAt);
      return age >= from * day && age < until * day;
    }).map(comment => comment.author)).size;
    const current = reporters(0, 30);
    const prior = reporters(30, 60);
    if (current >= 3 && current >= prior * 2 + 2) {
      signals.push({ label: '报错关键词反馈增加',
        evidence: '同一公开讨论中，近 30 天 ' + current + ' 位非维护者命中报错关键词，前 30 天 ' + prior + ' 位 · ' + feedback.discussion, penalty: 4 });
    }
  }
  const penalty = Math.min(12, signals.reduce((sum, value) => sum + value.penalty, 0));
  const archive = registryArchive(version?.dist?.tarball);
  return {
    id, name, description, descriptionLanguage, version: item.version, kind: item.kind, section, group,
    topics: matched.map(topic => topic[0]), tags, os, implicitWinOnly: osEvidence !== null, osEvidence,
    context, setup, tools, metadata: {
      author: item.author, maintainers: item.maintainers, license: item.license, created: first,
      published: registry?.time?.[item.version] ?? item.published, releaseCount: releases?.length,
      bytes: version?.dist?.unpackedSize, fileCount: version?.dist?.fileCount, node: version?.engines?.node,
      dependencies: version ? Object.keys(version.dependencies ?? {}) : undefined, keywords: item.keywords,
      comments: item.discussion?.comments, screenshots: item.screenshots?.map(path => market + '/' + path),
      repository: item.links?.repository,
    }, events: describe ? (describe.events ?? []).map(event => event.type) : null, fresh, signals,
    score: { total: heat === null || trust === null || downloadStatus !== 'observed' ? null : rounded(Math.max(0, heat + trust + health - penalty)), heat, trust, health, penalty,
      downloadStatus, window, downloads: monthly, releases: releaseCount, adjusted: adjusted === null ? null : rounded(adjusted),
      official, certified, up, down, healthItems },
    sources: { market: market + '/' + packagePath(id), npm: 'https://www.npmjs.com/package/' + id, archive,
      discussion: item.discussion?.url, changelog: item.changelog?.url, icon: item.icon ? market + '/' + item.icon : undefined },
  };
}

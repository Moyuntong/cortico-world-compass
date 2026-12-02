import { isTheme, themes, type Theme } from '../compass/themes.ts';
import { findByName, findByPurpose, guide } from '../compass/guide.ts';
import { canEnableTranslation, enableTranslation, onLanguagesChange, pendingLanguages, translateToChinese } from './translate.ts';
import { checkIdea, compareCandidates, compatibility, detectPlatform, isFresh, receipt, recommend } from '../compass/search.ts';
import { sections, type Section } from '../compass/topics.ts';
import { platforms, type Catalog, type Package, type Platform, type Release, type ReleaseCatalog, type DiscussionCatalog, type DiscussionComment } from '../compass/types.ts';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
export type CompassDataFile = 'enhanced-catalog.json' | 'release-history.json' | 'discussions.json';

export type CompassInstallTarget = { name: string; version: string; kind: 'world' | 'provider' };
type InstallInCoo = (target: CompassInstallTarget) => Promise<boolean>;

export function mountCompass(
  root: HTMLElement,
  readData: <T>(file: CompassDataFile) => Promise<T>,
  signal?: AbortSignal,
  hostPlatform?: Platform,
  themePreference?: { read(): Promise<unknown>; write(theme: Theme): Promise<void> },
  installInCoo?: InstallInCoo,
): () => void {
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const platform = get<HTMLSelectElement>('platform');
  const compatible = get<HTMLInputElement>('compatible');
  const status = get('status');
  const order = get<HTMLSelectElement>('order');
  const shelves = get('shelves');
  const nav = get('nav');
  const panel = get('results');
  const input = get<HTMLInputElement>('query');
  const form = get<HTMLFormElement>('query-form');
  const themeSelect = get<HTMLSelectElement>('theme');
  for (const [key, label] of Object.entries(themes)) themeSelect.add(new Option(label, key));
  function applyTheme(theme: Theme) {
    root.dataset.theme = theme;
    themeSelect.value = theme;
  }
  let savedTheme: string | null = null;
  try { savedTheme = localStorage.getItem('extension-compass-theme'); } catch { /* storage disabled */ }
  applyTheme(isTheme(savedTheme) ? savedTheme : 'whale');
  let themeChanged = false;
  void themePreference?.read().then(theme => {
    if (!themeChanged && !signal?.aborted && isTheme(theme)) applyTheme(theme);
  }).catch(() => {});
  themeSelect.addEventListener('change', () => {
    const theme = themeSelect.value;
    if (!isTheme(theme)) return;
    themeChanged = true;
    applyTheme(theme);
    void themePreference?.write(theme).catch(() => {});
    try { localStorage.setItem('extension-compass-theme', theme); } catch { /* storage disabled */ }
  }, { signal });
  let catalog: Catalog;
  let view: 'guided' | 'name-search' | 'idea' = 'guided';
  let guideCategory = '';
  let guidePurpose = '';
  let submitted = '';
  let guidedQuery = '';
  let sortMatchesByScore = false;
  const plain = (label: string) => label.replace(/[\p{Extended_Pictographic}\uFE0F]\s?/gu, '').trim();
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
  for (const [value, label] of Object.entries(platforms)) platform.add(new Option(label, value));
  const detected = detectPlatform(uaData?.platform ?? '');
  platform.value = hostPlatform ?? (detected === 'unknown' ? detectPlatform(navigator.userAgent) : detected);
  const options = () => ({ platform: platform.value as Platform, compatibleOnly: compatible.checked });
  const idFor = (id: string) => 'package-' + encodeURIComponent(id).replaceAll('%', '_');
  const link = (label: string, href: string, external = false) => {
    const anchor = element('a', label);
    if (external) {
      try { if (new URL(href).protocol !== 'https:') return anchor; } catch { return anchor; }
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    anchor.href = href;
    if (!external && href.startsWith('#') && signal) {
      anchor.addEventListener('click', event => {
        event.preventDefault();
        root.querySelector(href)?.scrollIntoView({ block: 'start' });
      });
    }
    return anchor;
  };

  function showDescription(container: HTMLElement, description: string, fullText = false) {
    const text = !fullText && description.length > 138 ? description.slice(0, 138) + '…' : description;
    container.append(element('p', text));
  }

  function evidenceExcerpt(value: string) {
    const box = element('div');
    box.append(element('p', '原文 · ' + value));
    void translateToChinese(value).then(zh => {
      if (zh) box.prepend(element('p', '译文 · ' + zh));
    });
    return box;
  }

  type Entry = ReturnType<typeof receipt> & Partial<Pick<ReturnType<typeof compareCandidates>[number], 'relative'>> & { guideMatch?: string };
  function card(item: Entry, shelfCard = false, expanded = false, note?: string) {
    const root = element('article', undefined, 'card');
    root.dataset.section = Object.keys(sections).find(key => sections[key as Section] === item.section) ?? 'infra';
    if (shelfCard) root.id = idFor(item.id);
    const tile = element('div', undefined, 'row-icon');
    if (item.sources.icon) {
      const icon = element('img', undefined, 'extension-icon');
      icon.src = item.sources.icon;
      icon.alt = '';
      icon.loading = 'lazy';
      icon.addEventListener('error', () => { icon.remove(); tile.append(element('span', [...item.name.trim()][0] ?? '?', 'row-letter')); });
      tile.append(icon);
    } else tile.append(element('span', [...item.name.trim()][0] ?? '?', 'row-letter'));
    const title = element('h3', item.name);
    if (!expanded) {
      const action = element('button', item.name, 'title-button');
      action.type = 'button';
      action.setAttribute('aria-haspopup', 'dialog');
      action.addEventListener('click', () => openExtension(item));
      title.replaceChildren(action);
      root.classList.add('card-link');
      root.addEventListener('click', event => {
        if (event.defaultPrevented || !(event.target instanceof Element) ||
            event.target.closest('a, button, summary, input, select, textarea, label')) return;
        if (document.getSelection()?.toString()) return;
        action.focus({ preventScroll: true });
        openExtension(item);
      });
    }
    const main = element('div', undefined, 'row-main');
    main.append(title, element('small', item.guideMatch && !expanded ? '版本 ' + item.version : item.id + ' · ' + item.version, 'row-id'));
    if (item.description && (!item.guideMatch || expanded)) {
      const copy = element('div', undefined, 'card-copy');
      showDescription(copy, item.description, expanded);
      if (!item.descriptionLanguage?.startsWith('zh')) {
        void translateToChinese(item.description, item.descriptionLanguage).then(translated => {
          if (!translated) return;
          copy.replaceChildren(element('small', '中文译文', 'muted'));
          showDescription(copy, translated, expanded);
          const original = element('details', undefined, 'description');
          original.append(element('summary', '查看原文'), element('p', item.description));
          if (expanded) copy.append(original);
        });
      }
      main.append(copy);
    }
    if (!expanded) {
      const summary = element('div', undefined, 'compact-meta');
      const author = item.metadata?.author ?? item.metadata?.maintainers?.[0];
      if (author) summary.append(element('span', author));
      const chips = item.guideMatch
        ? item.evidence.features.flatMap(feature => {
          const label = plainFeatureLabels[feature.label];
          return label ? [label] : [];
        }).slice(0, 2)
        : [...item.tags.slice(0, 2), ...(item.relative?.features.length ? item.relative.features : item.evidence.features).slice(0, 2).map(feature => feature.label)];
      for (const chip of chips) summary.append(element('span', chip, 'pill'));
      if (item.score.up + item.score.down || item.metadata?.comments) {
        summary.append(element('span', '赞 ' + item.score.up + ' · 踩 ' + item.score.down + ' · 评论 ' + (item.metadata?.comments ?? '—')));
      }
      main.append(summary);
      if (item.guideMatch && item.guideMatch.length >= 5) {
        const snippet = item.guideMatch.length > 64 ? item.guideMatch.slice(0, 64) + '…' : item.guideMatch;
        main.append(element('p', '匹配依据 · 「' + snippet + '」', 'row-reason'));
      }
      const actions = element('div', undefined, 'row-actions');
      const install = installButton(item, item.version);
      if (install) actions.append(install);
      if (item.sources.archive) actions.append(downloadButton(item.sources.archive, '下载扩展'));
      if (note) actions.append(element('small', note, 'row-id'));
      root.append(tile, main, actions);
      return root;
    }
    const head = element('div', undefined, 'head');
    head.append(tile, main);
    root.append(head);
    if (item.guideMatch) {
      const reason = element('details', undefined, 'tools-evidence');
      reason.append(element('summary', '为什么出现在这里'), evidenceExcerpt(item.guideMatch));
      root.append(reason);
    }
    if (item.relative) {
      const relative = element('div', undefined, 'relative-features');
      relative.append(element('strong', '公开声明对比'));
      const compareWith = element('details');
      compareWith.append(element('summary', '比较范围 · ' + item.relative.cohortSize + ' 个候选（含本项）'));
      const peers = element('ul');
      for (const peer of item.relative.peers) {
        const row = element('li', peer.name + ' · ' + peer.id + (peer.id === item.id ? '（本项）' : ''));
        peers.append(row);
      }
      compareWith.append(peers);
      relative.append(compareWith);
      if (!item.relative.features.length) {
        relative.append(element('p', '现有公开资料未提取到可对照的不同点。'));
      } else {
        const list = element('ul');
        for (const feature of item.relative.features.slice(0, 3)) {
          const row = element('li');
          row.append(element('b', feature.label), element('small', ' · ' + feature.declaredBy + ' / ' + item.relative.cohortSize + ' 个候选有公开线索'));
          const source = element('details');
          source.append(element('summary', '查看声明与出处'));
          for (const claim of feature.claims) {
            const claimLine = element('div', undefined, 'claim-evidence');
            claimLine.append(element('strong', claim.name + ' · ' + claim.id), evidenceExcerpt(claim.excerpt));
            source.append(claimLine);
          }
          row.append(source);
          list.append(row);
        }
        relative.append(list);
      }
      root.append(relative);
    }
    const pills = element('div', undefined, 'pills');
    const context = element('span', item.context.label, 'pill');
    context.title = '常驻提示词字符数 ' + (item.context.chars ?? '未知') + ' · 工具数 ' + (item.context.tools ?? '未知');
    pills.append(context);
    for (const setup of item.setup) {
      const chip = element('span', setup.label, 'pill');
      chip.title = '声明原文 · ' + setup.evidence;
      pills.append(chip);
    }
    if (!item.setup.length) pills.append(element('span', '接入要求待核实', 'pill'));
    if (item.score.certified) pills.append(element('span', '认证', 'pill'));
    if (item.score.official) pills.append(element('span', '官方', 'pill'));
    for (const feature of item.evidence.features.slice(0, 6)) {
      const chip = element('span', feature.label, 'pill feature');
      chip.title = '公开声明线索 · ' + feature.excerpt;
      pills.append(chip);
    }
    root.append(pills, element('small', item.compatibility.note, 'muted'));
    if (item.evidence.tools?.length) {
      const tools = element('details', undefined, 'tools-evidence');
      tools.append(element('summary', '公开工具 · ' + item.evidence.tools.length + ' 项'),
        element('p', item.evidence.tools.join('、')));
      root.append(tools);
    }
    for (const signal of item.signals) {
      root.append(element('p', (signal.penalty ? '可能失效 · ' : '') + signal.label + ' · ' + signal.evidence,
        signal.penalty ? 'pill warning' : 'pill'));
    }
    const details = element('details', undefined, 'score-wrap');
    const breakdown = element('div', undefined, 'score-panel');
    const score = item.score;
    const downloadLabels = { observed: '完整统计窗口', partial: '窗口仅覆盖部分上架时间',
      'before-release': '统计窗口未覆盖首发', missing: '下载数据暂缺' };
    breakdown.append(
      element('p', '近期热度 ' + (score.heat === null ? '待观测' : score.heat + '/40') + ' · ' + downloadLabels[score.downloadStatus]),
      element('small', (score.window ? 'npm ' + score.window.start + ' 至 ' + score.window.end + ' · ' : '') +
        (score.downloads === null ? '下载数未知' : '下载 ' + score.downloads + ' · 发版平滑参考 ' + (score.adjusted ?? '待观测'))),
      element('p', '社区口碑 ' + (score.trust === null ? '暂无赞踩记录' : score.trust + '/30 · 赞 ' + score.up + ' / 踩 ' + score.down)),
      element('small', '有投票时，按 30 ×（赞 + 2）÷（总票数 + 4）平滑。官方与认证单独显示。'),
      element('p', '公开资料 ' + score.health + '/30 · ' + Object.entries(score.healthItems).map(([key, points]) => key + ' +' + points).join('、')),
      element('p', '实质信号降权 −' + score.penalty + '（上限 12）'),
      element('small', '下载覆盖完整窗口且有赞踩记录时显示市场分。公开资料单项随时可查看。'),
    );
    details.append(element('summary', '资料 ' + score.health + '/30 · ' +
      (score.total === null ? '市场分待观测' : '市场分 ' + score.total + '/100')), breakdown);
    root.append(details);
    const links = element('div', undefined, 'links');
    links.append(link('npm', item.sources.npm, true), link('官方自描述', item.sources.market, true));
    if (item.sources.changelog) links.append(link('更新日志', item.sources.changelog, true));
    if (item.sources.discussion) links.append(link('市场讨论', item.sources.discussion, true));
    root.append(links, releaseHistory(item));
    return root;
  }

  const modal = get<HTMLDialogElement>('extension-detail');
  function openExtension(item: Entry) {
    get('extension-title').textContent = item.name;
    const headerActions = get('extension-actions');
    headerActions.replaceChildren();
    const headerInstall = installButton(item, item.version);
    if (headerInstall) headerActions.append(headerInstall);
    if (item.sources.archive) headerActions.append(downloadButton(item.sources.archive, '下载扩展'));
    const body = get('extension-body');
    const overview = card(item, false, true);
    const sidebar = element('aside', undefined, 'detail-sidebar');
    sidebar.append(element('h3', '包信息'));
    const metadata = item.metadata;
    const fieldList = element('dl', undefined, 'detail-fields');
    const size = metadata?.bytes === undefined ? undefined :
      new Intl.NumberFormat('zh-CN', { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 1 }).format(metadata.bytes / 1024);
    const info: [string, string | undefined][] = [
      ['作者', metadata?.author], ['索引版本', item.version],
      ['版本发布时间', metadata?.published?.slice(0, 10)], ['首次发布', metadata?.created?.slice(0, 10)],
      ['发布版本', metadata?.releaseCount?.toString()], ['许可证', metadata?.license],
      ['解包大小', size], ['文件数', metadata?.fileCount?.toString()],
      ['维护者', metadata?.maintainers?.join('、')], ['Node.js', metadata?.node], ['系统', item.compatibility.note],
      ['npm 依赖', metadata?.dependencies ? metadata.dependencies.join('、') || '无' : undefined],
      ['关键词', metadata?.keywords?.join('、')], ['近月下载', item.score.downloads?.toString()],
    ];
    for (const [label, value] of info) fieldList.append(element('dt', label), element('dd', value || '未收录'));
    sidebar.append(fieldList);
    if (metadata?.repository) {
      const repository = element('p');
      repository.append(link('源代码仓库', metadata.repository, true));
      sidebar.append(repository);
    }
    if (metadata?.screenshots?.length) {
      const captures = element('section', undefined, 'detail-screenshots');
      captures.append(element('h3', '截图'));
      for (const src of metadata.screenshots) {
        const picture = element('img');
        picture.src = src;
        picture.alt = item.name + '的市场截图';
        picture.loading = 'lazy';
        picture.addEventListener('error', () => picture.remove());
        captures.append(picture);
      }
      overview.append(captures);
    }
    body.replaceChildren(overview, discussionPanel(item), sidebar);
    if (!modal.open) modal.showModal();
    body.scrollTop = 0;
  }
  get('extension-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => { get('extension-body').replaceChildren(); get('extension-actions').replaceChildren(); });

  let discussionRequest: Promise<DiscussionCatalog> | undefined;
  function discussionPanel(item: Entry) {
    const root = element('section', undefined, 'detail-sidebar discussion-panel');
    root.append(element('h3', 'GitHub 市场讨论'),
      element('p', '赞 ' + item.score.up + ' · 踩 ' + item.score.down + ' · 评论 ' +
        (item.metadata?.comments ?? '未收录'), 'muted'));
    if (item.sources.discussion) root.append(link('在 GitHub 查看原贴或参与讨论', item.sources.discussion, true));
    const body = element('div', undefined, 'comment-feed');
    root.append(body);
    if (!item.sources.discussion) {
      body.append(element('p', '当前索引未收录 GitHub 讨论帖。', 'muted'));
      return root;
    }
    if (item.metadata?.comments === 0) {
      body.append(element('p', '市场快照暂无评论。', 'muted'));
      return root;
    }

    function renderComment(comment: DiscussionComment, reply = false): HTMLElement {
      const row = element('article', undefined, reply ? 'comment-reply' : 'discussion-comment');
      const header = element('header');
      const author = comment.author?.trim();
      if (author && /^[a-z0-9-]+$/i.test(author)) header.append(link(author, 'https://github.com/' + author, true));
      else header.append(element('strong', author || '已删除的 GitHub 用户'));
      if (comment.createdAt) {
        const date = new Date(comment.createdAt);
        if (!Number.isNaN(date.getTime())) {
          const time = element('time', date.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' }), 'muted');
          time.dateTime = comment.createdAt;
          header.append(time);
        }
      }
      row.append(header, element('p', comment.body, 'comment-body'));
      if (!reply && comment.replies?.length) {
        const replies = element('details', undefined, 'comment-replies');
        replies.append(element('summary', comment.replies.length + ' 条回复'),
          ...comment.replies.map(entry => renderComment(entry, true)));
        row.append(replies);
      }
      return row;
    }

    const load = async () => {
      body.replaceChildren(element('p', '正在读取 GitHub 评论快照…', 'muted'));
      discussionRequest ??= readData<DiscussionCatalog>('discussions.json').then(snapshots => {
        if (snapshots.schema !== 1) throw new Error('schema');
        return snapshots;
      }).catch(error => {
        discussionRequest = undefined;
        throw error;
      });
      try {
        const snapshot = (await discussionRequest).packages[item.id];
        if (!snapshot?.comments.length) {
          body.replaceChildren(element('p', '当前快照未收录评论正文，可打开 GitHub 查看。', 'muted'));
          return;
        }
        const snapshotLabel = snapshot.fetchedAt
          ? '公开快照 · 读取于 ' + new Date(snapshot.fetchedAt).toLocaleString('zh-CN')
          : 'GitHub 公开快照';
        body.replaceChildren(element('p', snapshotLabel, 'muted'));
        let offset = 0;
        const more = element('button', undefined, 'more');
        const append = () => {
          more.remove();
          body.append(...snapshot.comments.slice(offset, offset + 5).map(comment => renderComment(comment)));
          offset += 5;
          if (offset < snapshot.comments.length) {
            more.textContent = '显示更多评论 · 还有 ' + (snapshot.comments.length - offset) + ' 条';
            body.append(more);
          }
        };
        more.addEventListener('click', append);
        append();
      } catch {
        const retry = element('button', '重新读取评论', 'detail-action');
        retry.addEventListener('click', () => void load());
        body.replaceChildren(element('p', '评论快照暂时无法读取。', 'muted'), retry);
      }
    };
    void load();
    return root;
  }

  function installButton(item: Entry, version: string) {
    if (!installInCoo || !version) return;
    const kind = catalog.packages.find(pkg => pkg.id === item.id)?.kind;
    if (kind !== 'world' && kind !== 'provider') return;
    const target: CompassInstallTarget = { name: item.id, version, kind };
    const group = element('span', undefined, 'dl-wrap');
    const button = element('button', '安装到 Coo', 'download install');
    button.type = 'button';
    const feedback = element('small', '由 Coo 安装，重启后生效', 'download-status');
    feedback.setAttribute('role', 'status');
    button.addEventListener('click', async event => {
      event.stopPropagation();
      button.disabled = true;
      feedback.textContent = '正在处理安装请求…';
      try {
        const installed = await installInCoo(target);
        feedback.textContent = installed ? '已安装，重启 Coo 进程后生效。' : '';
        if (installed) button.textContent = '已安装';
      } catch (error) {
        if (!signal?.aborted) feedback.textContent = '安装失败：' + (error instanceof Error ? error.message : String(error));
      } finally {
        button.disabled = button.textContent === '已安装';
      }
    }, { signal });
    group.append(button, feedback);
    return group;
  }

  function downloadButton(archive: string, label = '下载扩展') {
    const root = element('span', undefined, 'dl-wrap');
    const action = link(label, archive, true);
    action.className = 'download';
    const feedback = element('small', '安装包 .tgz', 'download-status');
    feedback.setAttribute('role', 'status');
    let url: URL;
    try {
      url = new URL(archive);
      if (url.origin !== 'https://registry.npmjs.org' || !url.pathname.endsWith('.tgz')) throw new Error('archive');
    } catch {
      return element('span', '此版本下载地址待核实', 'muted');
    }
    let busy = false;
    action.addEventListener('click', async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      feedback.textContent = '正在下载…';
      try {
        const response = await fetch(url.href, { credentials: 'omit', signal });
        if (!response.ok) throw new Error(String(response.status));
        const objectUrl = URL.createObjectURL(await response.blob());
        const save = element('a');
        save.href = objectUrl;
        save.download = decodeURIComponent(url.pathname.split('/').at(-1)!);
        save.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
        feedback.textContent = '已交给浏览器保存。';
      } catch {
        if (!signal?.aborted) feedback.replaceChildren(link('从 npm 下载重试', url.href, true));
      } finally {
        busy = false;
      }
    });
    root.append(action, feedback);
    return root;
  }

  let releaseRequest: Promise<ReleaseCatalog> | undefined;
  function loadReleases() {
    releaseRequest ??= readData<ReleaseCatalog>('release-history.json').then(catalog => {
      if (catalog.schema !== 1) throw new Error('schema');
      return catalog;
    }).catch(error => {
      releaseRequest = undefined;
      throw error;
    });
    return releaseRequest;
  }

  function releaseHistory(item: Entry) {
    const details = element('details', undefined, 'release-history');
    const body = element('div');
    details.append(element('summary', '历史版本'), body);
    let rendered = false;
    const renderRelease = (release: Release) => {
      const row = element('div', undefined, 'release-row');
      const info = element('div');
      info.append(element('strong', release.version), element('small', ' · ' + (release.date?.slice(0, 10) ?? '发布日期待核实'), 'muted'));
      if (release.version === item.version) info.append(element('small', ' · 当前索引版', 'muted'));
      if (release.prerelease) info.append(element('small', ' · 预发行版', 'muted'));
      const system = compatibility({ os: release.os, implicitWinOnly: false, osEvidence: null }, options().platform);
      const contract = release.contract === 'matches' ? '契约匹配 Cortico 0.2.19'
        : release.contract === 'mismatch' ? '与参考 Cortico 0.2.19 的契约或版本要求不匹配' : 'Cortico 契约待核实';
      info.append(element('p', system.note + ' · ' + contract, 'muted'));
      if (release.deprecated) info.append(element('p', 'npm 已弃用 · ' + release.deprecated, 'pill warning'));
      const download = release.archive ? downloadButton(release.archive, '下载此版本') : element('small', '安装包地址待核实', 'muted');
      const install = installButton(item, release.version);
      row.append(info);
      if (install) {
        const actions = element('div', undefined, 'links');
        actions.append(install, download);
        row.append(actions);
      } else {
        row.append(download);
      }
      return row;
    };
    details.addEventListener('toggle', async () => {
      if (!details.open || rendered) return;
      rendered = true;
      body.replaceChildren(element('p', '正在读取版本记录…', 'muted'));
      try {
        const releases = (await loadReleases()).packages[item.id] ?? [];
        if (!releases.length) {
          body.replaceChildren(element('p', '当前快照暂无历史版本。', 'muted'));
          return;
        }
        body.replaceChildren(element('p', '共 ' + releases.length + ' 个版本。系统与契约提示按该版本公开声明显示。', 'muted'));
        let offset = 0;
        const more = element('button', undefined, 'more');
        const show = () => {
          more.remove();
          body.append(...releases.slice(offset, offset + 12).map(renderRelease));
          offset += 12;
          if (offset < releases.length) {
            more.textContent = '显示更多版本 · 还有 ' + (releases.length - offset) + ' 个';
            body.append(more);
          }
        };
        more.addEventListener('click', show);
        show();
      } catch {
        rendered = false;
        body.replaceChildren(element('p', '读取失败，收起后重新展开可重试。', 'muted'));
      }
    });
    return details;
  }

  function conditionComparison(entries: Entry[], suggested: string[] = []) {
    const labels = [...new Set([...suggested, ...entries.flatMap(entry => entry.evidence.features.map(feature => feature.label))])];
    if (!labels.length || (entries.length < 2 && !suggested.length)) return null;
    const root = element('section', undefined, 'condition-comparison');
    const choices = element('fieldset');
    choices.append(element('legend', '选择你在意的条件'));
    const output = element('div', undefined, 'compare-table');
    const selected = new Set<string>(suggested);
    const paint = () => {
      if (!selected.size) {
        output.replaceChildren(element('p', '选中条件后，按公开依据并排比较。', 'muted'));
        return;
      }
      const table = element('table');
      const head = table.createTHead().insertRow();
      for (const title of ['扩展', ...selected]) head.append(element('th', title));
      const score = (entry: Entry) => entry.evidence.features.filter(feature => selected.has(feature.label)).length;
      const sorted = [...entries].sort((a, b) => score(b) - score(a));
      const body = table.createTBody();
      for (const entry of sorted) {
        const row = body.insertRow();
        const name = element('th');
        name.scope = 'row';
        name.append(link(entry.name, entry.sources.npm, true));
        row.append(name);
        for (const dimension of selected) {
          const cell = row.insertCell();
          cell.dataset.label = dimension;
          const feature = entry.evidence.features.find(value => value.label === dimension);
          if (feature) {
            const detail = element('details');
            detail.append(element('summary', '有公开线索'), evidenceExcerpt(feature.excerpt));
            cell.append(detail);
          } else if (dimension === '上下文开销') {
            cell.textContent = entry.context.label;
          } else if (dimension === '系统声明') {
            cell.textContent = entry.compatibility.note;
          } else if (dimension === '接入要求' || dimension === '本地运行') {
            cell.textContent = entry.setup.filter(setup => dimension === '接入要求' || setup.label === dimension)
              .map(setup => setup.label + ' · ' + setup.evidence).join('、') || '待核实';
          } else {
            cell.textContent = '待核实';
          }
        }
      }
      output.replaceChildren(table);
    };
    for (const label of labels) {
      const choice = element('label');
      const box = element('input');
      box.type = 'checkbox';
      box.checked = selected.has(label);
      box.addEventListener('change', () => {
        if (box.checked) selected.add(label);
        else selected.delete(label);
        paint();
      });
      choice.append(box, label);
      choices.append(choice);
    }
    paint();
    root.append(choices, output);
    return root;
  }

  const shortNav: Record<string, string> = {
    fresh: '最新上架', chat: '聊天', media: '视听', daily: '陪伴',
    game: '游戏', web_work: '效率', infra: '系统',
  };
  const pageSize = 8;

  function shelf(key: string, label: string, items: Package[], cluster: boolean) {
    const section = element('section', undefined, 'shelf');
    section.id = key;
    section.dataset.section = key;
    const heading = element('h2', plain(label));
    const count = element('small');
    heading.append(count);
    section.append(heading);
    if (!cluster) section.append(element('p', '按入窗日期由近及远排列，包含首次发布和首个正式版。', 'muted'));
    const jump = link('', '#' + key);
    jump.title = label;
    jump.setAttribute('aria-label', plain(label));
    jump.textContent = shortNav[key] ?? plain(label);
    nav.append(jump);
    if (!items.length) {
      count.textContent = '0 个扩展';
      section.append(element('p', '当前筛选下暂无扩展。', 'muted'));
      return section;
    }
    const grid = element('div', undefined, 'grid');
    section.append(grid);
    const buckets = new Map<string, Package[]>();
    for (const item of items) {
      const key = cluster && item.group ? 'group:' + item.group : item.id;
      const bucket = buckets.get(key) ?? [];
      bucket.push(item);
      buckets.set(key, bucket);
    }
    const groups = [...buckets.values()];
    const more = element('button', undefined, 'more');
    const footer = element('div', undefined, 'pagination');
    let shown = 0;
    function append() {
      for (const entries of groups.slice(shown, shown + pageSize)) {
        if (entries.length === 1) {
          const first = entries[0];
          grid.append(card(receipt(first, options().platform), true, false,
            first.fresh.length ? '上架 ' + first.fresh.map(reason => reason.date.slice(0, 10)).join(' / ') : undefined));
        } else {
          const cluster = element('details', undefined, 'group-card');
          cluster.dataset.section = entries[0].section;
          const preview = element('div', undefined, 'group-preview');
          preview.append(element('strong', entries[0].group ?? ''),
            element('span', entries.map(entry => entry.name).slice(0, 3).join(' · '), 'muted'));
          const summary = element('summary');
          summary.append(preview, element('span', '比较 ' + entries.length + ' 个扩展', 'group-action'));
          cluster.append(summary);
          cluster.addEventListener('toggle', () => {
            if (!cluster.open || cluster.childElementCount > 1) return;
            const comparison = element('div', undefined, 'grid group-grid');
            const candidates = compareCandidates(entries, options().platform);
            const controls = conditionComparison(candidates);
            if (controls) cluster.append(controls);
            comparison.append(...candidates.map(entry => card(entry, true)));
            cluster.append(comparison);
          });
          grid.append(cluster);
        }
      }
      shown = Math.min(shown + pageSize, groups.length);
      const shownPackages = groups.slice(0, shown).reduce((sum, entries) => sum + entries.length, 0);
      count.textContent = '已列出 ' + shownPackages + ' / ' + items.length + ' 个扩展';
      more.textContent = '显示更多 · 还有 ' + (groups.length - shown) + ' 项 ↓';
      footer.hidden = shown === groups.length;
    }
    more.addEventListener('click', append);
    append();
    footer.append(more);
    section.append(footer);
    return section;
  }

  function renderShelves() {
    nav.replaceChildren();
    const eligible = catalog.packages.filter(item => !compatible.checked || compatibility(item, options().platform).allowed);
    const dateOf = (item: Package) => Math.max(...item.fresh.map(reason => Date.parse(reason.date)));
    const fresh = eligible.filter(item => isFresh(item)).sort((a, b) => dateOf(b) - dateOf(a) || a.id.localeCompare(b.id));
    const day = new Date().toLocaleDateString('sv-SE');
    const rotation = (id: string) => {
      let hash = 2166136261;
      for (const char of day + id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
      return hash >>> 0;
    };
    const regular = eligible.filter(item => !isFresh(item)).sort((a, b) => {
      if (order.value === 'score') return (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id);
      if (order.value === 'name') return a.id.localeCompare(b.id);
      return rotation(a.group ?? a.id) - rotation(b.group ?? b.id) || a.id.localeCompare(b.id);
    });
    get('order-note').textContent = order.value === 'daily' ? '展示位置每天轮换一次，同类排在一起。' : '';
    status.textContent = '市场快照 ' + new Date(catalog.generatedAt).toLocaleString('zh-CN') + ' · 共 ' + catalog.packages.length + ' 个扩展 · 正在显示 ' + eligible.length +
      ((catalog.packages.length - eligible.length) ? ' · 隐藏 ' + (catalog.packages.length - eligible.length) + ' 个在这台电脑上跑不起来的' : '');
    shelves.replaceChildren(shelf('fresh', '最新上架', fresh, false),
      ...Object.entries(sections).map(([key, label]) => shelf(key, label, regular.filter(item => item.section === key), true)));
  }

  const plainFeatureLabels: Record<string, string> = {
    '扫码绑定': '扫码连接', '发送前确认': '发消息前先问你', '聊天历史': '能找旧消息',
    '拆解嵌套合并转发': '能拆开多层转发', '群消息整理': '能整理群消息',
    '合并转发': '能处理转发消息', '语音转写': '语音变文字',
    '同步听歌': '可以一起听', '歌词': '能看歌词', '音乐队列': '能排歌单',
    '周期提醒': '可以重复提醒', '课表导入': '能导入课表', '日历同步': '能同步日历',
  };

  function renderGuide() {
    const picker = get('guide-picker');
    picker.replaceChildren();
    const groups = element('div', undefined, 'guide-options');
    groups.setAttribute('aria-label', '选择大类');
    const groupButton = (id: string, label: string, selected: boolean, choose: () => void) => {
      const button = element('button', label, 'guide-option');
      button.type = 'button';
      button.dataset.choice = id;
      button.setAttribute('aria-pressed', String(selected));
      button.addEventListener('click', () => {
        choose();
        guidedQuery = '';
        renderGuide();
        picker.querySelector<HTMLButtonElement>('[data-choice="' + id + '"]')?.focus();
        if (catalog) renderQuery();
      });
      return button;
    };
    for (const category of guide) {
      groups.append(groupButton(category.id, plain(category.title), guideCategory === category.id, () => {
        if (guideCategory === category.id) return;
        guideCategory = category.id;
        guidePurpose = '';
      }));
    }
    const newest = link('最新上架', '#fresh');
    newest.className = 'guide-option';
    groups.prepend(newest);
    picker.append(element('h2', '或者直接点一个场景：'));
    if (!guideCategory) picker.append(element('p', '点一个熟悉的场景，候选会按相关度列在下方，每行可点开看详情。', 'muted'));
    picker.append(groups);
    const category = guide.find(entry => entry.id === guideCategory);
    if (!category) return;
    const purposes = element('div', undefined, 'guide-options guide-purposes');
    purposes.setAttribute('aria-label', '选择具体用途');
    for (const purpose of category.purposes) {
      const button = groupButton(purpose.id, purpose.name, guidePurpose === purpose.id, () => { guidePurpose = purpose.id; });
      button.replaceChildren(element('strong', purpose.name), element('span', purpose.example));
      purposes.append(button);
    }
    picker.append(purposes);
  }

  function resultCards(entries: Entry[], parent: HTMLElement) {
    const grid = element('div', undefined, 'grid');
    const more = element('button', undefined, 'more');
    let offset = 0;
    const append = () => {
      grid.append(...entries.slice(offset, offset + pageSize).map(entry => card(entry)));
      offset += pageSize;
      more.hidden = offset >= entries.length;
      more.textContent = '显示更多 · 还有 ' + (entries.length - offset) + ' 个';
    };
    more.type = 'button';
    more.addEventListener('click', append);
    append();
    parent.append(grid, more);
  }

  function renderQuery() {
    panel.replaceChildren();
    if (view === 'guided' && !guidedQuery) {
      const result = findByPurpose(catalog, guideCategory, guidePurpose, options());
      if (!result) return;
      const matches = new Map(result.entries.map(entry => [entry.item.id, entry.match]));
      const candidates = compareCandidates(result.entries.map(entry => entry.item), options().platform)
        .map(entry => ({ ...entry, guideMatch: matches.get(entry.id) }));
      panel.append(element('h2', result.purpose.name),
        element('p', candidates.length ? '找到 ' + candidates.length + ' 个候选 · 整行可点开看详情，右侧按钮直接下载。' : '这个场景在当前系统下没找到匹配的扩展，可以在上面换句话再搜。', 'muted'));
      if (compatible.checked) {
        const all = findByPurpose(catalog, guideCategory, guidePurpose, { ...options(), compatibleOnly: false });
        const hidden = (all?.entries.length ?? 0) - candidates.length;
        if (hidden > 0) {
          const show = element('button', '另有 ' + hidden + ' 个在别的系统上能用 · 全部显示', 'guide-cta');
          show.type = 'button';
          show.addEventListener('click', () => {
            compatible.checked = false;
            compatible.dispatchEvent(new Event('change'));
          });
          panel.append(show);
        }
      }
      if (!candidates.length) {
        const ask = element('button', '在上面用一句话重新搜 →', 'guide-cta');
        ask.type = 'button';
        ask.addEventListener('click', () => input.focus());
        panel.append(ask);
        return;
      }
      const relevant = (entry: Entry) => entry.evidence.features.filter(feature => result.purpose.conditions.includes(feature.label)).length;
      candidates.sort((a, b) => relevant(b) - relevant(a) || a.id.localeCompare(b.id));
      resultCards(candidates, panel);
      const comparison = conditionComparison(candidates, [...new Set([...result.purpose.conditions, '上下文开销', '接入要求'])]);
      if (comparison) {
        const advanced = element('details', undefined, 'guide-advanced');
        advanced.append(element('summary', '展开对比表 · 谁有这个能力、要什么配置、费多少上下文'), comparison);
        panel.append(advanced);
      }
      return;
    }
    if (view !== 'guided' && !submitted) return;
    if (view === 'name-search') {
      const matches = findByName(catalog, submitted, options());
      panel.append(element('h2', '名称搜索结果'), element('p', '找到 ' + matches.length + ' 个扩展 · 整行可点开看详情', 'muted'));
      if (!matches.length) panel.append(element('p', '当前筛选下没有名称匹配的扩展，可以只输入名字的一小段试试。', 'muted'));
      else resultCards(matches.map(item => receipt(item, options().platform)), panel);
      return;
    }
    if (view === 'idea') {
      const result = checkIdea(catalog, submitted, options().platform);
      panel.append(element('h2', '开发者查重结果'),
        element('p', result.indicator + ' · 检出 ' + result.matched + ' 个结果 / 扫描 ' + result.scanned + ' 条 · 最多展示 6 个', 'muted'));
      for (const candidate of result.candidates) {
        const node = card(candidate);
        node.append(element('p', '匹配依据 · ' + [...candidate.matchingTopics, ...candidate.matchingTerms].join('、')));
        const tools = element('details', undefined, 'cluster');
        tools.append(element('summary', candidate.tools === null ? '工具声明未核实' : '工具声明 · ' + candidate.tools.length + ' 项'));
        const list = element('ul');
        for (const tool of candidate.tools ?? []) {
          const row = element('li');
          row.append(element('code', tool.name), evidenceExcerpt(tool.description));
          list.append(row);
        }
        tools.append(list);
        node.append(tools);
        panel.append(node);
      }
      return;
    }
    const result = recommend(catalog, view === 'guided' ? guidedQuery : submitted, options());
    if (view === 'guided') {
      const back = element('button', '← 回到场景浏览', 'guide-cta');
      back.type = 'button';
      back.addEventListener('click', () => { guidedQuery = ''; renderQuery(); });
      panel.append(back);
    }
    panel.append(element('h2', '按你说的需求找到的扩展'), element('p', result.platform + ' · '
      + (result.compatibleOnly ? '只看能用的' : '包括其他系统的') + (sortMatchesByScore ? ' · 同用途内市场分高的在前' : result.preferLight ? ' · 同用途内费上下文少的在前' : ' · 同用途内按包名排'), 'muted'));
    panel.append(element('p', '依据来自作者的公开简介和工具声明，点每行里的条目可以看原文。', 'muted'));
    const sortLabel = element('label', undefined, 'match-sort');
    const sort = element('input');
    sort.type = 'checkbox';
    sort.checked = sortMatchesByScore;
    sort.addEventListener('change', () => {
      sortMatchesByScore = sort.checked;
      renderQuery();
      panel.querySelector<HTMLInputElement>('.match-sort input')?.focus();
    });
    sortLabel.append(sort, ' 同用途内改按市场分排');
    panel.append(sortLabel);
    if (!result.needs.length) panel.append(element('p', '这句话拆不出具体用途，换个说法试试，例如「听歌」「连 QQ 群」「记日程」。', 'muted'));
    for (const need of result.needs) {
      const node = element('section', undefined, 'result');
      node.append(element('h3', need.need + (need.section ? ' · ' + plain(need.section) : '')),
        element('p', '匹配 ' + need.candidateCount + ' 个扩展', 'muted'));
      const comparison = conditionComparison(need.lanes.flatMap(lane => lane.candidates));
      if (comparison) node.append(comparison);
      if (!need.candidateCount) node.append(element('p', '当前筛选下没有检出匹配项。'));
      for (const lane of need.lanes) {
        const grid = element('div', undefined, 'grid');
        const ordered = sortMatchesByScore ? [...lane.candidates].sort((a, b) =>
          (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id)) : lane.candidates;
        for (const candidate of ordered) grid.append(card(candidate));
        if (need.lanes.length > 1) node.append(element('h4', lane.lane + ' · ' + lane.candidates.length));
        node.append(grid);
      }
      const section = Object.keys(sections).find(key => sections[key as Section] === need.section);
      if (section) node.append(link('跳到这个分区', '#' + section));
      panel.append(node);
    }
  }

  const views = ['guided', 'name-search', 'idea'] as const;
  function setView(value: typeof view) {
    view = value;
    submitted = '';
    guidedQuery = '';
    get('guided').hidden = view === 'guided';
    get('name-search').hidden = view === 'name-search';
    get('idea').hidden = view === 'idea';
    get('guide-picker').hidden = view !== 'guided';
    if (view === 'guided') renderGuide();
    const labels: Record<string, [string, string]> = {
      guided: ['帮我找', '例如：一起听歌、连 QQ 群、到点提醒我喝水'],
      'name-search': ['搜索', '输入扩展名或包名的一部分，比如：定时'],
      idea: ['查重复', '描述你想做的扩展，比如：能查天气、提醒带伞'],
    };
    [get('submit').textContent, input.placeholder] = labels[view];
    panel.replaceChildren();
    if (catalog) renderQuery();
  }

  for (const id of views) get(id).addEventListener('click', () => setView(id));
  setView('guided');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (view === 'guided') guidedQuery = text;
    else submitted = text;
    if (catalog) renderQuery();
  });
  for (const control of [platform, compatible, order]) control.addEventListener('change', () => {
    if (!catalog) return;
    renderShelves();
    renderQuery();
  });

  const translate = get<HTMLButtonElement>('translate');
  const translationStatus = get('translate-status');
  const translationOptions = element('select');
  translationOptions.setAttribute('aria-label', '待下载的翻译语言包');
  translate.before(translationOptions);
  const languageNames = new Intl.DisplayNames(['zh-CN'], { type: 'language', fallback: 'code' });
  let enabled = false;
  function refreshLanguageOptions() {
    const selected = translationOptions.value;
    const languages = [...pendingLanguages];
    if (!enabled && !languages.includes('en')) languages.unshift('en');
    translationOptions.replaceChildren(...languages.map(language => new Option(languageNames.of(language) ?? language, language)));
    if (languages.includes(selected)) translationOptions.value = selected;
    translationOptions.hidden = !canEnableTranslation || !languages.length;
    translate.hidden = translationOptions.hidden;
  }
  refreshLanguageOptions();
  const unsubscribe = onLanguagesChange(refreshLanguageOptions);
  if (!canEnableTranslation) translationStatus.textContent = '已收录的中文译文自动显示。完整自动翻译使用支持内置翻译的桌面浏览器。';
  translate.addEventListener('click', async () => {
    translate.disabled = true;
    translationStatus.textContent = '正在准备本地翻译语言包…';
    const ready = await enableTranslation(translationOptions.value || 'en');
    enabled ||= ready;
    translationStatus.textContent = ready ? '支持的语种自动译为中文。其他语种首次使用可下载安装语言包。' : '语言包暂不可用，当前显示原文和已收录译文。';
    translate.disabled = false;
    refreshLanguageOptions();
    if (ready && catalog) {
      renderShelves();
      renderQuery();
    }
  });
  const top = root.querySelector('.top')!;
  const resize = new ResizeObserver(() => root.style.setProperty('--sticky-height', top.getBoundingClientRect().height + 'px'));
  resize.observe(top);
  void readData<Catalog>('enhanced-catalog.json').then(data => {
    if (signal?.aborted) return;
    if (data.schema !== 1) throw new Error('schema');
    catalog = data;
    renderShelves();
    renderQuery();
  }).catch(() => {
    if (!signal?.aborted) status.textContent = '市场快照读取失败，请刷新后重试。';
  });
  return () => {
    resize.disconnect();
    unsubscribe();
    if (modal.open) modal.close();
  };
}

import { isInstallableKind, type CompassInstallTarget } from '../compass/install.ts';
import { type Theme } from '../compass/themes.ts';
import { findByPurpose, guide } from '../compass/guide.ts';
import { buildRanking, type RankingId } from '../compass/rankings.ts';
import { getStrings, LANG_OPTIONS, LANG_STORAGE_KEY, resolveLang, type Lang } from './strings.ts';
import { translateToChinese } from './translate.ts';
import { compareCandidates, compatibility, detectPlatform, isFresh, receipt, recommend, searchCatalog } from '../compass/search.ts';
import { sections, type Section } from '../compass/topics.ts';
import { platforms, type Catalog, type Package, type Platform, type Release, type ReleaseCatalog, type DiscussionCatalog, type DiscussionComment } from '../compass/types.ts';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, className?: string) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function svgIcon(name: 'download' | 'check' | 'grid' | 'list'): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', name === 'grid' || name === 'list' ? '15' : '18');
  svg.setAttribute('height', name === 'grid' || name === 'list' ? '15' : '18');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const paths: Record<typeof name, string[]> = {
    download: ['M12 4v11', 'm7 11 5 5 5-5', 'M5 20h14'],
    check: ['M5 13l4 4L19 7'],
    grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
    list: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  };
  for (const d of paths[name]) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}
export type CompassDataFile = 'enhanced-catalog.json' | 'release-history.json' | 'discussions.json';


type InstallInCoo = (target: CompassInstallTarget) => Promise<boolean>;

export function mountCompass(
  root: HTMLElement,
  readData: <T>(file: CompassDataFile) => Promise<T>,
  signal?: AbortSignal,
  hostPlatform?: Platform,
  themePreference?: { read(): Promise<unknown>; write(theme: Theme): Promise<void> },
  installInCoo?: InstallInCoo,
  hostLang?: string,
): () => void {
  const get = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id)!;
  const maybe = <T extends HTMLElement>(id: string) => root.querySelector<T>('#' + id);
  const langSelect = maybe<HTMLSelectElement>('lang');
  const platform = get<HTMLSelectElement>('platform');
  const compatible = get<HTMLInputElement>('compatible');
  const status = get('status');
  const order = get<HTMLSelectElement>('order');
  const pageSizeSelect = maybe<HTMLSelectElement>('page-size');
  const shelves = get('shelves');
  const nav = get('nav');
  const panel = get('results');
  const hero = get('hero');
  const pageBar = get('page-bar');
  const pageHeader = get('page-header');
  const rankingsPanel = get('rankings');
  const tabHome = get<HTMLButtonElement>('tab-home');
  const tabRankings = get<HTMLButtonElement>('tab-rankings');
  const input = get<HTMLInputElement>('query');
  const form = get<HTMLFormElement>('query-form');
  root.classList.add('compass-surface-theme');
  const readSavedLang = () => {
    try { return window.localStorage.getItem(LANG_STORAGE_KEY); } catch { return null; }
  };
  const writeSavedLang = (value: Lang) => {
    try { window.localStorage.setItem(LANG_STORAGE_KEY, value); } catch { /* ignore storage restrictions */ }
  };
  let lang: Lang = resolveLang(readSavedLang() ?? hostLang);
  let S = getStrings(lang);
  let formatNum = new Intl.NumberFormat(S.locale);
  const isZh = () => lang === 'zh' || lang === 'zh-Hant';
  if (langSelect) {
    langSelect.replaceChildren(...LANG_OPTIONS.map(opt => new Option(opt.label, opt.value)));
    langSelect.value = lang;
  }
  const setText = (id: string, value: string) => { const el = maybe(id); if (el) el.textContent = value; };
  const setAria = (id: string, value: string) => { const el = maybe(id); if (el) el.setAttribute('aria-label', value); };
  function syncPlatformOptions() {
    const selected = platform.value;
    platform.replaceChildren(...(Object.keys(platforms) as Platform[]).map(key => new Option(S.platforms[key], key)));
    if (selected) platform.value = selected;
  }
  function applyStaticStrings() {
    formatNum = new Intl.NumberFormat(S.locale);
    if (!root.classList.contains('compass-surface')) {
      document.documentElement.lang = S.htmlLang;
      document.title = S.pageTitle;
    }
    setText('brand-name', S.brandName);
    setText('brand-sub', S.brandSub);
    setAria('primary-tabs', S.primaryNavLabel);
    tabHome.textContent = S.navHome;
    tabRankings.textContent = S.navRankings;
    setAria('lang', S.langLabel);
    setText('platform-label', S.platformLabel);
    platform.setAttribute('aria-label', S.platformLabel);
    syncPlatformOptions();
    setText('compatible-label', S.hideIncompatible);
    setAria('back-top', S.backTopLabel);
    setAria('page-bar', S.breadcrumbLabel);
    hero.setAttribute('aria-label', S.heroSectionLabel);
    setText('hero-title', S.heroTitle);
    setText('hero-sub', S.heroSub);
    setAria('search-toggle', S.searchExpandLabel);
    setText('query-label', S.searchInputLabel);
    setAria('clear-query', S.searchClearLabel);
    get('submit').textContent = S.searchSubmit;
    input.placeholder = S.searchPlaceholder;
    setText('order-label', S.orderLabel);
    setText('page-size-label', S.perPage);
    if (pageSizeSelect) pageSizeSelect.setAttribute('aria-label', S.perPage);
    const orderTexts: Record<string, string> = {
      daily: S.orderDaily,
      downloads: S.orderDownloads,
      score: S.orderScore,
      name: S.orderName,
    };
    for (const option of Array.from(order.options)) {
      if (orderTexts[option.value]) option.textContent = orderTexts[option.value];
    }
    nav.setAttribute('aria-label', S.shelfNavLabel);
    setText('footer-index', S.footerOfficialIndex);
    setText('footer-npm', S.footerNpmNote);
    setText('extension-close', S.closeModal);
    if (!catalog) status.textContent = S.loadingSnapshot;
  }
  let catalog: Catalog;
  let activeTab: 'home' | 'rankings' = 'home';
  let activeRanking: RankingId = 'hot';
  let guideCategory = '';
  let guidePurpose = '';
  let submittedQuery = '';
  let selectedAuthor = '';
  let matchOrder = 'relevance';
  let returnFromAuthor: (() => void) | undefined;
  let openedItem: Entry | null = null;
  applyStaticStrings();
  const authorOf = (item: Pick<Package, 'metadata'>) => (item.metadata?.author ?? item.metadata?.maintainers?.[0] ?? '').trim();
  const githubRepo = (raw?: string) => {
    const match = (raw ?? '').replace(/^git\+/, '').match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?.]+)/i);
    return match ? `https://github.com/${match[1]}/${match[2].replace(/\.git$/i, '')}` : null;
  };
  const authorHomeUrl = (author: string, items: Package[]) => {
    for (const item of items) {
      const repo = githubRepo(item.metadata?.repository);
      if (repo) return repo.split('/').slice(0, 4).join('/');
    }
    return /^[a-z0-9-]+$/i.test(author) ? 'https://github.com/' + author : null;
  };
  const conflictReportUrl = (item: Entry, currentPlatform: Platform) => {
    const repo = githubRepo(item.metadata?.repository);
    if (repo) {
      const title = `[反馈/冲突] ${item.name} (${item.id}@${item.version})`;
      const body = [
        `- 扩展：\`${item.id}\` @ \`${item.version}\``,
        `- 系统：${platforms[currentPlatform]}`,
        '- 问题描述（如与其他扩展同时启用发生冲突，请注明另一扩展名称）：',
        '',
      ].join('\n');
      return `${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    }
    return item.sources.discussion ?? null;
  };
  function openAuthor(author: string) {
    if (!author) return;
    if (author === selectedAuthor) {
      if (modal.open) modal.close();
      return;
    }
    const previous = {
      activeTab, activeRanking, guideCategory, guidePurpose, submittedQuery, selectedAuthor, matchOrder,
      returnFromAuthor, input: input.value, scrollTop: scrollRoot.scrollTop,
    };
    clearNavigation();
    returnFromAuthor = () => {
      activeTab = previous.activeTab;
      activeRanking = previous.activeRanking;
      guideCategory = previous.guideCategory;
      guidePurpose = previous.guidePurpose;
      submittedQuery = previous.submittedQuery;
      selectedAuthor = previous.selectedAuthor;
      matchOrder = previous.matchOrder;
      returnFromAuthor = previous.returnFromAuthor;
      input.value = previous.input;
      renderView();
      scrollRoot.scrollTo({ top: previous.scrollTop });
      syncScroll();
    };
    activeTab = 'home';
    selectedAuthor = author;
    renderView();
    scrollToTop();
  }
  const plain = (label: string) => label.replace(/[\p{Extended_Pictographic}\uFE0F]\s?/gu, '').trim();
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData;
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
    box.append(element('p', S.originalTextPrefix + value));
    if (isZh()) {
      void translateToChinese(value).then(zhText => {
        if (zhText) box.prepend(element('p', S.translatedTextPrefix + zhText));
      });
    }
    return box;
  }

  type Entry = ReturnType<typeof receipt> & Partial<Pick<ReturnType<typeof compareCandidates>[number], 'relative'>> & {
    guideMatch?: string;
    matchedConditions?: string[];
    rank?: number;
    metricMain?: string;
    metricSub?: string;
    freshNote?: string;
  };
  function extensionActions(item: Entry, compact = false): HTMLElement[] {
    const deprecated = item.signals.some(signal => signal.label === '已弃用');
    const replacementId = item.signals.find(signal => signal.label === '官方指定替代')?.evidence;
    if (deprecated || replacementId) {
      const replacement = replacementId && catalog.packages.find(pkg => pkg.id === replacementId && pkg.id !== item.id);
      if (replacement) {
        const action = element('button', S.viewReplacement, 'detail-action');
        action.type = 'button';
        action.title = replacement.name;
        action.setAttribute('aria-haspopup', 'dialog');
        action.addEventListener('click', () => openExtension(receipt(replacement, options().platform)));
        return [action];
      }
      return [];
    }
    const actions: HTMLElement[] = [];
    const install = installButton(item, item.version, compact);
    if (install) {
      actions.push(install);
      if (compact) return actions;
    }
    if (item.sources.archive) actions.push(downloadButton(item.sources.archive, S.downloadExtension, compact));
    return actions;
  }

  function installNotes(item: Entry, expanded: boolean) {
    const notes = element('div', undefined, 'install-notes');
    const deprecated = item.signals.some(signal => signal.label === '已弃用');
    const replacement = item.signals.find(signal => signal.label === '官方指定替代');
    if (deprecated || replacement) {
      notes.append(element('strong', deprecated ? S.deprecatedPill : S.supersededPill, 'pill warning'));
      if (replacement) notes.append(element('span', S.replacementPrefix(replacement.evidence)));
    }
    const prerequisites = [...item.description.matchAll(
      /(?:^|[。！？；\n])\s*((?:(?:需先安装|需要先安装|必须先安装|需先配置|需要先配置)[^。！？；\n]{1,100}|需要[^。！？；\n]{1,40}(?:账号|权限)[^。！？；\n]{0,30}))(?=$|[。！？；\n])/gu,
    )].map(([, text]) => text.trim());
    const setup = [...new Set([...prerequisites, ...item.setup.map(condition => condition.label)])];
    if (expanded) {
      notes.append(element('span', item.compatibility.note));
      notes.append(element('span', setup.length ? setup.join(' · ') : S.setupPending));
    } else {
      if (!item.compatibility.allowed || /待核实|未识别/u.test(item.compatibility.note)) {
        notes.append(element('span', item.compatibility.allowed
          ? (item.compatibility.note.includes('未识别') ? S.osUnknownShort : S.osPendingShort)
          : S.osUnsupportedShort));
      }
      if (setup.length) notes.append(element('span', setup.join(' · ')));
    }
    return notes;
  }

  function card(item: Entry, shelfCard = false, expanded = false) {
    const root = element('article', undefined, 'card');
    root.dataset.section = Object.keys(sections).find(key => sections[key as Section] === item.section) ?? 'infra';
    if (shelfCard) root.id = idFor(item.id);
    if (!expanded && item.rank !== undefined) {
      const badge = element('div', String(item.rank), 'rank-badge');
      if (item.rank <= 3) badge.dataset.rank = String(item.rank);
      badge.setAttribute('aria-label', S.rankBadgeAria(item.rank));
      root.append(badge);
    }
    const tile = element('div', undefined, 'row-icon');
    tile.setAttribute('aria-hidden', 'true');
    if (item.sources.icon) {
      const icon = element('img', undefined, 'extension-icon');
      icon.src = item.sources.icon;
      icon.alt = '';
      icon.loading = 'lazy';
      icon.addEventListener('error', () => icon.remove());
      tile.append(icon);
    }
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
    main.append(title, element('small', item.guideMatch && !expanded ? S.versionPrefix(item.version) : item.id + ' · ' + item.version, 'row-id'));
    if (!expanded) main.append(installNotes(item, false));
    if (item.description && (!item.guideMatch || expanded)) {
      const copy = element('div', undefined, 'card-copy');
      showDescription(copy, item.description, expanded);
      if (isZh() && !item.descriptionLanguage?.startsWith('zh')) {
        void translateToChinese(item.description, item.descriptionLanguage).then(translated => {
          if (!translated) return;
          copy.replaceChildren(element('small', S.zhTranslationLabel, 'muted'));
          showDescription(copy, translated, expanded);
          const original = element('details', undefined, 'description');
          original.append(element('summary', S.viewOriginal), element('p', item.description));
          if (expanded) copy.append(original);
        });
      }
      main.append(copy);
    }
    if (!expanded) {
      const summary = element('div', undefined, 'compact-meta');
      const author = authorOf(item);
      if (author) {
        const authorBtn = element('button', author, 'author-link');
        authorBtn.type = 'button';
        authorBtn.title = S.authorLabel + ': ' + author;
        authorBtn.addEventListener('click', event => { event.stopPropagation(); openAuthor(author); });
        summary.append(authorBtn);
      }
      const published = item.metadata?.published ?? item.metadata?.created;
      const dateLabel = item.freshNote ?? (published ? S.publishedOn(published.slice(5, 10)) : '');
      if (dateLabel) summary.append(element('span', dateLabel, 'publication-date'));
      if (item.score.up + item.score.down || item.metadata?.comments) {
        summary.append(element('span', S.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? '—')));
      }
      for (const label of item.matchedConditions ?? []) summary.append(element('span', label, 'pill matched-condition'));
      main.append(summary);
      const actions = element('div', undefined, 'row-actions');
      if (item.metricMain) {
        const metric = element('div', undefined, 'row-metric');
        metric.append(element('strong', item.metricMain));
        if (item.metricSub) metric.append(element('small', item.metricSub));
        actions.append(metric);
      }
      actions.append(...extensionActions(item, true));
      root.append(tile, main, actions);
      return root;
    }
    const head = element('div', undefined, 'head');
    head.append(tile, main);
    root.append(installNotes(item, true), head);
    if (item.guideMatch) {
      const reason = element('details', undefined, 'tools-evidence');
      reason.append(element('summary', S.whyHere), evidenceExcerpt(item.guideMatch));
      root.append(reason);
    }
    if (item.relative) {
      const relative = element('div', undefined, 'relative-features');
      relative.append(element('strong', S.publicComparison));
      const compareWith = element('details');
      compareWith.append(element('summary', S.comparisonScope(item.relative.cohortSize)));
      const peers = element('ul');
      for (const peer of item.relative.peers) {
        const row = element('li', peer.name + ' · ' + peer.id + (peer.id === item.id ? S.thisItemSuffix : ''));
        peers.append(row);
      }
      compareWith.append(peers);
      relative.append(compareWith);
      if (!item.relative.features.length) {
        relative.append(element('p', S.noDiffExtracted));
      } else {
        const list = element('ul');
        for (const feature of item.relative.features.slice(0, 3)) {
          const row = element('li');
          row.append(element('b', S.plainFeatures[feature.label] ?? feature.label), element('small', S.declaredByCount(feature.declaredBy, item.relative.cohortSize)));
          const source = element('details');
          source.append(element('summary', S.viewClaimSource));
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
    context.title = S.contextTooltip(item.context.chars ?? S.unknownValue, item.context.tools ?? S.unknownValue);
    pills.append(context);
    if (item.score.certified) pills.append(element('span', S.certifiedPill, 'pill'));
    if (item.score.official) pills.append(element('span', S.officialPill, 'pill'));
    for (const feature of item.evidence.features.slice(0, 6)) {
      const chip = element('span', S.plainFeatures[feature.label] ?? feature.label, 'pill feature');
      chip.title = S.publicClaimHint(feature.excerpt);
      pills.append(chip);
    }
    root.append(pills);
    if (item.evidence.tools?.length) {
      const tools = element('details', undefined, 'tools-evidence');
      tools.append(element('summary', S.publicToolsSummary(item.evidence.tools.length)),
        element('p', item.evidence.tools.join(S.listSeparator)));
      root.append(tools);
    }
    for (const signal of item.signals) {
      root.append(element('p', (signal.penalty ? S.maybeBrokenPrefix : '') + signal.label + ' · ' + signal.evidence,
        signal.penalty ? 'pill warning' : 'pill'));
    }
    const details = element('details', undefined, 'score-wrap');
    const breakdown = element('div', undefined, 'score-panel');
    const score = item.score;
    const downloadLabels = S.downloadWindowLabels;
    const windowText = score.window ? `npm ${score.window.start} ~ ${score.window.end} · ` : '';
    breakdown.append(
      element('p', S.scoreHeatLine(score.heat, downloadLabels[score.downloadStatus])),
      element('small', S.scoreDownloadsLine(windowText, score.downloads, score.adjusted)),
      element('p', S.scoreTrustLine(score.trust, score.up, score.down)),
      element('small', S.scoreTrustFormula),
      element('p', S.scoreHealthLine(score.health, Object.entries(score.healthItems).map(([key, points]) => key + ' +' + points).join(S.listSeparator))),
      element('p', S.scorePenaltyLine(score.penalty)),
      element('small', S.scoreFootnote),
    );
    details.append(element('summary', S.scoreSummary(score.health, score.total)), breakdown);
    root.append(details);
    const links = element('div', undefined, 'links');
    links.append(link('npm', item.sources.npm, true), link(S.linkOfficialDescribe, item.sources.market, true));
    if (item.sources.changelog) links.append(link(S.linkChangelog, item.sources.changelog, true));
    if (item.sources.discussion) links.append(link(S.linkDiscussion, item.sources.discussion, true));
    root.append(links, releaseHistory(item));
    return root;
  }

  const modal = get<HTMLDialogElement>('extension-detail');
  function openExtension(item: Entry) {
    openedItem = item;
    get('extension-title').textContent = item.name;
    const headerActions = get('extension-actions');
    headerActions.replaceChildren(...extensionActions(item));
    const reportUrl = conflictReportUrl(item, options().platform);
    if (reportUrl) {
      const report = link(S.reportIssue, reportUrl, true);
      report.className = 'report-link';
      headerActions.append(report);
    }
    const body = get('extension-body');
    const overview = card(item, false, true);
    const sidebar = element('aside', undefined, 'detail-sidebar');
    sidebar.append(element('h3', S.packageInfoHeading));
    const metadata = item.metadata;
    const fieldList = element('dl', undefined, 'detail-fields');
    const size = metadata?.bytes === undefined ? undefined :
      new Intl.NumberFormat(S.locale, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 1 }).format(metadata.bytes / 1024);
    const info: [string, string | undefined, boolean?][] = [
      [S.fieldAuthor, metadata?.author, true], [S.fieldVersion, item.version],
      [S.fieldPublished, metadata?.published?.slice(0, 10)], [S.fieldCreated, metadata?.created?.slice(0, 10)],
      [S.fieldReleaseCount, metadata?.releaseCount?.toString()], [S.fieldLicense, metadata?.license],
      [S.fieldUnpackedSize, size], [S.fieldFileCount, metadata?.fileCount?.toString()],
      [S.fieldMaintainers, metadata?.maintainers?.join(S.listSeparator)], [S.fieldNode, metadata?.node], [S.fieldSystem, item.compatibility.note],
      [S.fieldDependencies, metadata?.dependencies ? metadata.dependencies.join(S.listSeparator) || S.noneValue : undefined],
      [S.fieldKeywords, metadata?.keywords?.join(S.listSeparator)], [S.fieldMonthlyDownloads, item.score.downloads?.toString()],
    ];
    for (const [label, value, isAuthor] of info) {
      fieldList.append(element('dt', label));
      const dd = element('dd');
      if (isAuthor && value) {
        const authorBtn = element('button', value, 'author-link');
        authorBtn.type = 'button';
        authorBtn.addEventListener('click', () => openAuthor(value));
        dd.append(authorBtn);
      } else dd.textContent = value || S.notIndexed;
      fieldList.append(dd);
    }
    sidebar.append(fieldList);
    if (metadata?.repository) {
      const repository = element('p');
      repository.append(link(S.sourceRepoLink, metadata.repository, true));
      sidebar.append(repository);
    }
    if (metadata?.screenshots?.length) {
      const captures = element('section', undefined, 'detail-screenshots');
      captures.append(element('h3', S.screenshotsHeading));
      for (const src of metadata.screenshots) {
        const picture = element('img');
        picture.src = src;
        picture.alt = S.screenshotAlt(item.name);
        picture.loading = 'lazy';
        picture.addEventListener('error', () => picture.remove());
        captures.append(picture);
      }
      overview.append(captures);
    }
    body.replaceChildren(overview, discussionPanel(item), sidebar);
    if (!modal.open) modal.showModal();
    else get('extension-close').focus();
    body.scrollTop = 0;
  }
  get('extension-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => { openedItem = null; get('extension-body').replaceChildren(); get('extension-actions').replaceChildren(); });

  let discussionRequest: Promise<DiscussionCatalog> | undefined;
  function discussionPanel(item: Entry) {
    const root = element('section', undefined, 'detail-sidebar discussion-panel');
    root.append(element('h3', S.discussionHeading),
      element('p', S.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? S.notIndexed), 'muted'));
    if (item.sources.discussion) root.append(link(S.openGithubDiscussion, item.sources.discussion, true));
    const body = element('div', undefined, 'comment-feed');
    root.append(body);
    if (!item.sources.discussion) {
      body.append(element('p', S.noDiscussionIndexed, 'muted'));
      return root;
    }
    if (item.metadata?.comments === 0) {
      body.append(element('p', S.noCommentsInSnapshot, 'muted'));
      return root;
    }

    function renderComment(comment: DiscussionComment, reply = false): HTMLElement {
      const row = element('article', undefined, reply ? 'comment-reply' : 'discussion-comment');
      const header = element('header');
      const author = comment.author?.trim();
      if (author && /^[a-z0-9-]+$/i.test(author)) header.append(link(author, 'https://github.com/' + author, true));
      else header.append(element('strong', author || S.deletedGithubUser));
      if (comment.createdAt) {
        const date = new Date(comment.createdAt);
        if (!Number.isNaN(date.getTime())) {
          const time = element('time', date.toLocaleString(S.locale, { dateStyle: 'medium', timeStyle: 'short' }), 'muted');
          time.dateTime = comment.createdAt;
          header.append(time);
        }
      }
      row.append(header, element('p', comment.body, 'comment-body'));
      if (!reply && comment.replies?.length) {
        const replies = element('details', undefined, 'comment-replies');
        replies.append(element('summary', S.repliesSummary(comment.replies.length)),
          ...comment.replies.map(entry => renderComment(entry, true)));
        row.append(replies);
      }
      return row;
    }

    const load = async () => {
      body.replaceChildren(element('p', S.loadingComments, 'muted'));
      let live = false;
      let snapshot: { fetchedAt?: string; comments: DiscussionComment[] } | undefined;
      try {
        const liveUrl = item.sources.market.replace('/packages/', '/comments/');
        const ctrl = typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(3000) : undefined;
        const response = await fetch(liveUrl, ctrl ? { signal: ctrl } : undefined);
        if (response.ok) {
          const parsed = await response.json() as { schema?: number; fetchedAt?: string; comments?: DiscussionComment[] };
          if (parsed?.schema === 1 && Array.isArray(parsed.comments)) {
            snapshot = { fetchedAt: parsed.fetchedAt ?? new Date().toISOString(), comments: parsed.comments };
            live = true;
          }
        }
      } catch { /* fall back to bundled snapshot */ }
      try {
        if (!snapshot) {
          discussionRequest ??= readData<DiscussionCatalog>('discussions.json').then(snapshots => {
            if (snapshots.schema !== 1) throw new Error('schema');
            return snapshots;
          }).catch(error => {
            discussionRequest = undefined;
            throw error;
          });
          snapshot = (await discussionRequest).packages[item.id];
        }
        if (!snapshot?.comments.length) {
          body.replaceChildren(element('p', S.noCommentBody, 'muted'));
          return;
        }
        const comments = snapshot.comments;
        const timeStr = snapshot.fetchedAt ? new Date(snapshot.fetchedAt).toLocaleString(S.locale) : '';
        const snapshotLabel = timeStr
          ? (live ? S.liveCommentsLabel(timeStr) : S.snapshotCommentsLabel(timeStr))
          : S.publicSnapshotFallback;
        body.replaceChildren(element('p', snapshotLabel, 'muted'));
        let offset = 0;
        const more = element('button', undefined, 'more');
        const append = () => {
          more.remove();
          body.append(...comments.slice(offset, offset + 5).map(comment => renderComment(comment)));
          offset += 5;
          if (offset < comments.length) {
            more.textContent = S.moreComments(comments.length - offset);
            body.append(more);
          }
        };
        more.addEventListener('click', append);
        append();
      } catch {
        const retry = element('button', S.retryComments, 'detail-action');
        retry.addEventListener('click', () => void load());
        body.replaceChildren(element('p', S.commentsLoadFailed, 'muted'), retry);
      }
    };
    void load();
    return root;
  }

  function installButton(item: Entry, version: string, compact = false) {
    if (!installInCoo || !version) return;
    const kind = catalog.packages.find(pkg => pkg.id === item.id)?.kind;
    if (!isInstallableKind(kind)) return;
    const target: CompassInstallTarget = { name: item.id, version, kind };
    const group = element('span', undefined, 'dl-wrap');
    const button = element('button', compact ? undefined : S.installToCoo, compact ? 'icon-action install' : 'download install');
    button.type = 'button';
    button.title = S.installToCooTitle;
    button.setAttribute('aria-label', S.installToCoo);
    if (compact) button.append(svgIcon('download'));
    const feedback = element('small', '', 'download-status');
    feedback.setAttribute('role', 'status');
    let installedDone = false;
    button.addEventListener('click', async event => {
      event.stopPropagation();
      button.disabled = true;
      feedback.textContent = S.installProcessing;
      try {
        const installed = await installInCoo(target);
        feedback.textContent = installed ? S.installedRestartNote : '';
        if (installed) {
          installedDone = true;
          if (compact) {
            button.classList.add('is-installed');
            button.replaceChildren(svgIcon('check'));
            button.title = S.installedLabel;
            button.setAttribute('aria-label', S.installedLabel);
          } else {
            button.textContent = S.installedLabel;
          }
        }
      } catch (error) {
        if (!signal?.aborted) feedback.textContent = S.installFailed(error instanceof Error ? error.message : String(error));
      } finally {
        button.disabled = installedDone;
      }
    }, { signal });
    group.append(button, feedback);
    return group;
  }

  function downloadButton(archive: string, label = S.downloadExtension, compact = false) {
    const root = element('span', undefined, 'dl-wrap');
    const action = link(compact ? '' : label, archive, true);
    action.className = compact ? 'icon-action' : 'download';
    action.title = label;
    action.setAttribute('aria-label', label);
    if (compact) action.append(svgIcon('download'));
    const feedback = element('small', '', 'download-status');
    feedback.setAttribute('role', 'status');
    let url: URL;
    try {
      url = new URL(archive);
      if (url.origin !== 'https://registry.npmjs.org' || !url.pathname.endsWith('.tgz')) throw new Error('archive');
    } catch {
      return element('span', S.downloadUrlPending, 'muted');
    }
    let busy = false;
    action.addEventListener('click', async event => {
      event.preventDefault();
      event.stopPropagation();
      if (busy) return;
      busy = true;
      feedback.textContent = S.downloading;
      try {
        const response = await fetch(url.href, { credentials: 'omit', signal });
        if (!response.ok) throw new Error(String(response.status));
        const objectUrl = URL.createObjectURL(await response.blob());
        const save = element('a');
        save.href = objectUrl;
        save.download = decodeURIComponent(url.pathname.split('/').at(-1)!);
        save.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
        feedback.textContent = S.savedToBrowser;
      } catch {
        if (!signal?.aborted) feedback.replaceChildren(link(S.retryFromNpm, url.href, true));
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
    details.append(element('summary', S.releaseHistoryHeading), body);
    let rendered = false;
    const renderRelease = (release: Release) => {
      const row = element('div', undefined, 'release-row');
      const info = element('div');
      info.append(element('strong', release.version), element('small', ' · ' + (release.date?.slice(0, 10) ?? S.releaseDatePending), 'muted'));
      if (release.version === item.version) info.append(element('small', ' · ' + S.currentIndexedVersion, 'muted'));
      if (release.prerelease) info.append(element('small', ' · ' + S.prereleaseTag, 'muted'));
      const system = compatibility({ os: release.os, implicitWinOnly: false, osEvidence: null }, options().platform);
      const contract = release.contract === 'matches' ? S.contractMatches
        : release.contract === 'mismatch' ? S.contractMismatch : S.contractPending;
      info.append(element('p', system.note + ' · ' + contract, 'muted'));
      if (release.deprecated) info.append(element('p', S.npmDeprecatedPrefix(release.deprecated), 'pill warning'));
      row.append(info);
      if (release.deprecated || (release.version === item.version &&
        item.signals.some(signal => signal.label === '已弃用' || signal.label === '官方指定替代'))) return row;
      const download = release.archive ? downloadButton(release.archive, S.downloadThisVersion) : element('small', S.downloadUrlPending, 'muted');
      const install = installButton(item, release.version);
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
      body.replaceChildren(element('p', S.loadingReleases, 'muted'));
      try {
        const releases = (await loadReleases()).packages[item.id] ?? [];
        if (!releases.length) {
          body.replaceChildren(element('p', S.noReleasesInSnapshot, 'muted'));
          return;
        }
        body.replaceChildren(element('p', S.releasesTotalNote(releases.length), 'muted'));
        let offset = 0;
        const more = element('button', undefined, 'more');
        const show = () => {
          more.remove();
          body.append(...releases.slice(offset, offset + 12).map(renderRelease));
          offset += 12;
          if (offset < releases.length) {
            more.textContent = S.moreReleases(releases.length - offset);
            body.append(more);
          }
        };
        more.addEventListener('click', show);
        show();
      } catch {
        rendered = false;
        body.replaceChildren(element('p', S.releasesLoadFailed, 'muted'));
      }
    });
    return details;
  }

  function conditionComparison(entries: Entry[], suggested: string[] = []) {
    if (entries.length <= 5) return null;
    const bundles: [string, RegExp][] = [
      [S.conditionBundles.official_qq, /QQ 官方|扫码/], [S.conditionBundles.onebot, /OneBot/],
      [S.conditionBundles.chat_history, /聊天历史|群消息|转发/], [S.conditionBundles.voice_stt, /语音|转写/],
      [S.conditionBundles.confirm_send, /发送前确认/], [S.conditionBundles.qzone_emoji, /空间|表情/],
    ];
    const raw = [...new Set(entries.flatMap(entry => entry.evidence.features.map(feature => feature.label)))];
    const labels = [...bundles.filter(([, re]) => raw.some(label => re.test(label))).map(([label]) => label),
      ...raw.filter(label => !bundles.some(([, re]) => re.test(label))).map(label => S.plainFeatures[label] ?? label)];
    if (!labels.length) return null;
    const section = element('section', undefined, 'condition-comparison');
    const choices = element('fieldset');
    choices.append(element('legend', S.chooseConditionsLegend));
    const extra = element('details', undefined, 'more-filters');
    extra.append(element('summary', S.moreFiltersSummary));
    const clear = element('button', S.clearSelectedFilters, 'clear-filters');
    clear.type = 'button';
    const output = element('div', undefined, 'filtered-list');
    const selected = new Set<string>();
    const matches = (entry: Entry, label: string) => entry.evidence.features.some(feature => {
      const bundle = bundles.find(([name]) => name === label);
      return bundle ? bundle[1].test(feature.label) : (S.plainFeatures[feature.label] ?? feature.label) === label;
    });
    const paint = () => {
      clear.hidden = !selected.size;
      output.replaceChildren();
      const count = (entry: Entry) => [...selected].filter(label => matches(entry, label)).length;
      const ordered = selected.size ? entries.filter(count).sort((a, b) => count(b) - count(a)) : entries;
      if (!ordered.length) output.append(element('p', S.noMatchingConditions));
      resultCards(ordered.map(entry => ({ ...entry, matchedConditions: [...selected].filter(label => matches(entry, label)) })), output);
    };
    labels.forEach((label, i) => {
      const choice = element('label');
      const box = element('input');
      box.type = 'checkbox';
      box.addEventListener('change', () => { box.checked ? selected.add(label) : selected.delete(label); paint(); });
      choice.append(box, label);
      (i < 6 ? choices : extra).append(choice);
    });
    clear.addEventListener('click', () => {
      selected.clear();
      section.querySelectorAll<HTMLInputElement>('input').forEach(box => { box.checked = false; });
      paint();
    });
    section.append(choices);
    if (labels.length > 6) section.append(extra);
    section.append(clear, output);
    paint();
    return section;
  }

  const PAGE_SIZE_STORAGE_KEY = 'compass-page-size';
  const PAGE_SIZE_OPTIONS = [10, 20, 30, 50] as const;
  const readSavedPageSize = () => {
    try {
      const raw = Number(window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY));
      return PAGE_SIZE_OPTIONS.includes(raw as typeof PAGE_SIZE_OPTIONS[number]) ? raw : 30;
    } catch { return 30; }
  };
  const writeSavedPageSize = (value: number) => {
    try { window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(value)); } catch { /* ignore */ }
  };
  let pageSize = readSavedPageSize();
  if (pageSizeSelect) pageSizeSelect.value = String(pageSize);

  function setPageSize(next: number) {
    if (!PAGE_SIZE_OPTIONS.includes(next as typeof PAGE_SIZE_OPTIONS[number])) return;
    pageSize = next;
    writeSavedPageSize(next);
    if (pageSizeSelect) pageSizeSelect.value = String(next);
    if (!catalog) return;
    renderShelves();
    renderView();
  }

  const LAYOUT_STORAGE_KEY = 'compass-layout';
  type LayoutMode = 'grid' | 'list';
  const readSavedLayout = (): LayoutMode => {
    try {
      const value = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
      return value === 'list' ? 'list' : 'grid';
    } catch { return 'grid'; }
  };
  let layoutMode: LayoutMode = readSavedLayout();
  root.dataset.layout = layoutMode;

  function setLayoutMode(next: LayoutMode) {
    layoutMode = next;
    root.dataset.layout = next;
    try { window.localStorage.setItem(LAYOUT_STORAGE_KEY, next); } catch { /* ignore */ }
    for (const btn of root.querySelectorAll<HTMLButtonElement>('.layout-btn[data-mode]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === next));
    }
  }

  function createLayoutSwitch() {
    const group = element('div', undefined, 'layout-switch');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', S.layoutLabel);
    const makeBtn = (mode: LayoutMode, label: string) => {
      const btn = element('button', undefined, 'layout-btn');
      btn.type = 'button';
      btn.dataset.mode = mode;
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', String(layoutMode === mode));
      btn.append(svgIcon(mode));
      btn.addEventListener('click', () => setLayoutMode(mode));
      return btn;
    };
    group.append(makeBtn('grid', S.layoutGrid), makeBtn('list', S.layoutList));
    return group;
  }

  const homeLayoutSlot = maybe('layout-switch-home');
  const mountHomeLayoutSwitch = () => { homeLayoutSlot?.replaceChildren(createLayoutSwitch()); };
  mountHomeLayoutSwitch();

  function createPageSizeControl() {
    const wrap = element('label', undefined, 'ctl');
    const select = element('select');
    select.setAttribute('aria-label', S.perPage);
    for (const value of PAGE_SIZE_OPTIONS) select.add(new Option(String(value), String(value)));
    select.value = String(pageSize);
    select.addEventListener('change', () => setPageSize(Number(select.value)));
    wrap.append(element('span', S.perPage), select);
    return wrap;
  }

  function renderPager(bar: HTMLElement, total: number, page: number, size: number, onPage: (next: number) => void) {
    const pages = Math.max(1, Math.ceil(total / size));
    bar.replaceChildren();
    bar.hidden = pages <= 1;
    if (pages <= 1) return;
    const from = page * size + 1;
    const to = Math.min(total, (page + 1) * size);
    const info = element('span', S.pagerShown(from, to, total), 'pager-info');
    const navWrap = element('div', undefined, 'pager-nav');
    const prev = element('button', S.prevPage, 'pager-btn');
    prev.type = 'button';
    prev.disabled = page <= 0;
    prev.addEventListener('click', () => onPage(page - 1));
    const current = element('span', S.pageOf(page + 1, pages), 'pager-page');
    const next = element('button', S.nextPage, 'pager-btn');
    next.type = 'button';
    next.disabled = page >= pages - 1;
    next.addEventListener('click', () => onPage(page + 1));
    navWrap.append(prev, current, next);
    bar.append(info, navWrap);
  }

  function shelf(key: 'fresh' | Section, label: string, items: Package[], cluster: boolean) {
    const section = element('section', undefined, 'shelf');
    section.id = key;
    section.dataset.section = key;
    const heading = element('h2', plain(label));
    const count = element('small');
    heading.append(count);
    section.append(heading);
    const jump = link('', '#' + key);
    jump.title = label;
    jump.setAttribute('aria-label', plain(label));
    jump.textContent = S.shortNavNames[key] ?? plain(label);
    nav.append(jump);
    if (!items.length) {
      count.textContent = S.zeroExtensions;
      section.append(element('p', S.emptySection, 'muted'));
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
    const groups = [...buckets.values()].sort((a, b) => Number(b.length > 1) - Number(a.length > 1));
    const footer = element('div', undefined, 'pager');
    let page = 0;
    function paintPage(scrollIntoView = false) {
      grid.replaceChildren();
      const slice = groups.slice(page * pageSize, (page + 1) * pageSize);
      if (slice.some(entries => entries.length > 1)) grid.append(element('h3', S.collectionHeading, 'collection-heading'));
      for (const entries of slice) {
        if (entries.length === 1) {
          const first = entries[0];
          grid.append(card(receipt(first, options().platform), true));
        } else {
          const clusterEl = element('details', undefined, 'group-card');
          clusterEl.dataset.section = entries[0].section;
          const preview = element('div', undefined, 'group-preview');
          preview.append(element('strong', entries[0].group ?? ''),
            element('span', entries.map(entry => entry.name).slice(0, 3).join(' · '), 'muted'));
          const summary = element('summary');
          preview.append(element('span', S.collectionBadge(entries.length), 'collection-badge'));
          summary.append(preview, element('span', S.expandLabel, 'group-action'));
          clusterEl.append(summary);
          clusterEl.addEventListener('toggle', () => {
            summary.querySelector('.group-action')!.textContent = clusterEl.open ? S.collapseLabel : S.expandLabel;
            while (clusterEl.children.length > 1) clusterEl.lastElementChild!.remove();
            if (!clusterEl.open) return;
            const comparison = element('div', undefined, 'grid group-grid');
            const candidates = compareCandidates(entries, options().platform);
            const controls = conditionComparison(candidates);
            if (controls) clusterEl.append(controls);
            else { comparison.append(...candidates.map(entry => card(entry, true))); clusterEl.append(comparison); }
          });
          grid.append(clusterEl);
        }
      }
      count.textContent = S.sectionPageSub(items.length);
      renderPager(footer, groups.length, page, pageSize, nextPage => {
        page = nextPage;
        paintPage(true);
      });
      if (scrollIntoView) {
        if (currentPage() === 'section') scrollToTop();
        else section.scrollIntoView({ block: 'start' });
      }
    }
    paintPage(false);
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
    const regular = eligible.slice().sort((a, b) => {
      if (order.value === 'downloads') return (b.score.downloads ?? -1) - (a.score.downloads ?? -1) || a.id.localeCompare(b.id);
      if (order.value === 'score') return (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id);
      if (order.value === 'name') return a.id.localeCompare(b.id);
      return rotation(a.group ?? a.id) - rotation(b.group ?? b.id) || a.id.localeCompare(b.id);
    });
    get('order-note').textContent = '';
    const updatedDate = new Date(catalog.generatedAt);
    const shortDate = `${String(updatedDate.getMonth() + 1).padStart(2, '0')}-${String(updatedDate.getDate()).padStart(2, '0')}`;
    status.textContent = S.snapshotStatus(eligible.length, shortDate);
    status.title = S.snapshotTimeTitle(updatedDate.toLocaleString(S.locale));
    shelves.replaceChildren(shelf('fresh', S.sectionNames.fresh, fresh, false),
      ...(Object.keys(sections) as Section[]).map(key => shelf(key, S.sectionNames[key], regular.filter(item => item.section === key), true)));
  }

  function syncPrimaryTabs() {
    if (activeTab === 'home') {
      tabHome.setAttribute('aria-current', 'page');
      tabRankings.removeAttribute('aria-current');
    } else {
      tabRankings.setAttribute('aria-current', 'page');
      tabHome.removeAttribute('aria-current');
    }
  }

  type Page = 'home' | 'section' | 'purpose' | 'author' | 'search' | 'rankings';
  type Crumb = { label: string; go?: () => void };
  function currentPage(): Page {
    if (activeTab === 'rankings') return 'rankings';
    if (selectedAuthor) return 'author';
    if (submittedQuery) return 'search';
    if (guidePurpose) return 'purpose';
    if (guideCategory) return 'section';
    return 'home';
  }

  /** Sub-page chrome: a top bar (back + breadcrumb) and a flat identity header. */
  function renderPage(opts: { crumbs: Crumb[]; title: string; subtitle?: string; avatarText?: string; action?: HTMLElement | null }) {
    const previous = currentPage() === 'author' ? returnFromAuthor : undefined;
    const back = element('button', previous ? S.backPrevious : S.backHome, 'back-home-btn');
    back.type = 'button';
    back.addEventListener('click', previous ?? resetHome);
    const trail = element('ol', undefined, 'crumbs');
    opts.crumbs.forEach((crumb, index) => {
      const item = element('li');
      const last = index === opts.crumbs.length - 1;
      if (crumb.go && !last) {
        const button = element('button', crumb.label);
        button.type = 'button';
        button.addEventListener('click', () => { crumb.go!(); scrollToTop(); });
        item.append(button);
      } else {
        item.textContent = crumb.label;
        if (last) item.setAttribute('aria-current', 'page');
      }
      trail.append(item);
    });
    pageBar.replaceChildren(back, trail);

    pageHeader.replaceChildren();
    if (opts.avatarText) {
      const avatar = element('span', opts.avatarText, 'page-avatar');
      avatar.setAttribute('aria-hidden', 'true');
      pageHeader.append(avatar);
    }
    const copy = element('div', undefined, 'page-header-copy');
    copy.append(element('h1', opts.title));
    if (opts.subtitle) copy.append(element('p', opts.subtitle, 'page-header-sub'));
    pageHeader.append(copy);
    if (opts.action) {
      const actions = element('div', undefined, 'page-header-actions');
      actions.append(opts.action);
      pageHeader.append(actions);
    }
  }

  function renderRankings() {
    rankingsPanel.replaceChildren();
    const bar = element('div', undefined, 'ranking-bar');
    const tabs = element('div', undefined, 'ranking-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', S.rankingsTitle);
    const makeSubTab = (id: RankingId, label: string) => {
      const btn = element('button', label, 'ranking-tab');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(activeRanking === id));
      btn.addEventListener('click', () => {
        if (activeRanking === id) return;
        activeRanking = id;
        renderView();
      });
      return btn;
    };
    tabs.append(makeSubTab('hot', S.rankingHotTab), makeSubTab('rising', S.rankingRisingTab));
    const barTools = element('div', undefined, 'result-controls');
    barTools.append(createPageSizeControl(), createLayoutSwitch());
    bar.append(tabs, barTools);
    rankingsPanel.append(bar);

    const board = buildRanking(catalog, activeRanking, options(), 50);
    const windowText = board.window ? `${board.window.start} ~ ${board.window.end}` : '';
    rankingsPanel.append(element('p',
      activeRanking === 'hot' ? S.rankingHotRule(windowText) : S.rankingRisingRule(board.officialNewDays),
      'ranking-rule'));
    if (!board.entries.length) {
      rankingsPanel.append(element('p', S.rankingEmpty, 'muted'));
      return;
    }
    const entries: Entry[] = board.entries.map(item => ({
      ...item,
      metricMain: activeRanking === 'hot'
        ? S.downloadsUnit(formatNum.format(item.score.downloads ?? 0))
        : S.risingHeatMain(formatNum.format(Math.round(item.metricValue))),
      metricSub: activeRanking === 'rising'
        ? S.risingDownloadsSub(formatNum.format(item.score.downloads ?? 0))
        : undefined,
    }));
    resultCards(entries, rankingsPanel);
  }

  function renderGuide() {
    const picker = get('guide-picker');
    const purposesSlot = get('guide-purposes');
    picker.replaceChildren();
    purposesSlot.replaceChildren();
    const navigate = (apply: () => void) => {
      activeTab = 'home'; submittedQuery = ''; selectedAuthor = ''; input.value = '';
      matchOrder = 'relevance';
      apply();
      if (catalog) renderView();
      scrollToTop();
    };
    const option = (id: string, selected: boolean) => {
      const button = element('button', undefined, 'guide-option');
      button.type = 'button';
      button.dataset.choice = id;
      button.setAttribute('aria-pressed', String(selected));
      return button;
    };

    const groups = element('div', undefined, 'guide-options');
    groups.setAttribute('aria-label', S.chooseSectionAria);
    const sectionsList: [string, string][] = [['fresh', S.freshTitle], ...guide.map(c => [c.id, S.shortNavNames[c.section]] as [string, string])];
    for (const [id, label] of sectionsList) {
      const button = option(id, guideCategory === id);
      button.textContent = label;
      button.addEventListener('click', () => navigate(() => { guideCategory = id; guidePurpose = ''; }));
      groups.append(button);
    }
    picker.append(groups);

    const category = guide.find(entry => entry.id === guideCategory);
    const page = currentPage();
    purposesSlot.hidden = !category || (page !== 'section' && page !== 'purpose');
    if (purposesSlot.hidden || !category) return;
    const purposes = element('div', undefined, 'guide-options guide-purposes');
    purposes.setAttribute('aria-label', S.choosePurposeAria);
    for (const purpose of category.purposes) {
      const localized = S.guidePurposes[purpose.id];
      const button = option(purpose.id, guidePurpose === purpose.id);
      button.append(element('strong', localized?.name ?? purpose.name), element('span', localized?.example ?? purpose.example));
      button.addEventListener('click', () => navigate(() => {
        guidePurpose = guidePurpose === purpose.id ? '' : purpose.id;
      }));
      purposes.append(button);
    }
    purposesSlot.append(purposes);
  }

  function resultCards(entries: Entry[], parent: HTMLElement, step = pageSize) {
    const grid = element('div', undefined, 'grid');
    const pagerBar = element('div', undefined, 'pager');
    let page = 0;
    const paint = (scroll = false) => {
      const slice = entries.slice(page * step, (page + 1) * step);
      grid.replaceChildren(...slice.map(entry => card(entry)));
      renderPager(pagerBar, entries.length, page, step, nextPage => {
        page = nextPage;
        paint(true);
      });
      if (scroll) scrollToTop();
    };
    paint(false);
    parent.append(grid, pagerBar);
  }

  function renderView() {
    const page = currentPage();
    root.dataset.page = page;
    panel.replaceChildren();
    get('clear-query').hidden = !input.value;
    syncPrimaryTabs();

    // Home owns the hero, the big search and the section chips. Sub-pages get a back bar instead.
    hero.hidden = page !== 'home';
    dock.hidden = page !== 'home' && page !== 'search';
    get('guide-picker').hidden = page !== 'home';
    pageBar.hidden = page === 'home';
    pageHeader.hidden = page === 'home';
    rankingsPanel.hidden = page !== 'rankings';
    shelves.hidden = page !== 'home' && page !== 'section';
    get('browse-head').hidden = shelves.hidden;
    status.hidden = page === 'section';
    nav.hidden = true;
    shelves.classList.toggle('shelf-focused', page === 'section');
    renderGuide();
    syncStickyHeight();

    const eligible = () => catalog.packages.filter(item => !compatible.checked || compatibility(item, options().platform).allowed);

    if (page === 'home') {
      shelves.querySelectorAll<HTMLElement>('.shelf').forEach(node => { node.hidden = false; });
      syncScroll();
      return;
    }

    if (page === 'rankings') {
      renderPage({
        crumbs: [{ label: S.navRankings }, { label: activeRanking === 'hot' ? S.rankingHotTab : S.rankingRisingTab }],
        title: S.rankingsTitle,
        subtitle: S.rankingsSub,
      });
      renderRankings();
      syncScroll();
      return;
    }

    if (page === 'section') {
      const targetSection = guideCategory === 'fresh'
        ? 'fresh'
        : guide.find(category => category.id === guideCategory)?.section ?? '';
      shelves.querySelectorAll<HTMLElement>('.shelf').forEach(node => { node.hidden = node.id !== targetSection; });
      const items = eligible();
      const cat = guide.find(entry => entry.id === guideCategory);
      const title = targetSection === 'fresh'
        ? S.freshTitle
        : cat ? S.sectionNames[cat.section] : (S.sectionNames[targetSection as Section] ?? targetSection);
      const count = targetSection === 'fresh'
        ? items.filter(item => isFresh(item)).length
        : items.filter(item => item.section === targetSection).length;
      renderPage({
        crumbs: [{ label: S.crumbSection }, { label: title }],
        title,
        subtitle: targetSection === 'fresh' ? `${S.sectionPageSub(count)} · ${S.freshSub}` : S.sectionPageSub(count),
      });
      syncScroll();
      return;
    }

    const display = (entries: Entry[], title: string) => {
      const section = element('section', undefined, 'result');
      const heading = element('div', undefined, 'result-heading');
      const sort = element('select'); sort.setAttribute('aria-label', S.sortLabel);
      for (const [value, label] of [['relevance', S.sortRelevance], ['downloads', S.sortDownloads], ['score', S.sortScore]]) sort.add(new Option(label, value));
      sort.value = matchOrder;
      sort.addEventListener('change', () => { matchOrder = sort.value; renderView(); });
      const controls = element('div', undefined, 'result-controls');
      controls.append(sort, createPageSizeControl(), createLayoutSwitch());
      heading.append(element('h2', title), controls); section.append(heading);
      const ordered = [...entries];
      if (matchOrder !== 'relevance') ordered.sort((a, b) => matchOrder === 'downloads'
        ? (b.score.downloads ?? -1) - (a.score.downloads ?? -1) : (b.score.total ?? -1) - (a.score.total ?? -1));
      if (!entries.length) {
        section.append(element('p', S.noResults, 'muted'));
        const clear = element('button', S.clearSearch, 'secondary-button');
        clear.type = 'button'; clear.addEventListener('click', resetHome); section.append(clear);
      } else {
        const filters = conditionComparison(ordered);
        if (filters) section.append(filters); else resultCards(ordered, section);
      }
      panel.append(section);
    };

    if (page === 'author') {
      const target = selectedAuthor.toLowerCase();
      const matched = eligible().filter(item =>
        authorOf(item).toLowerCase() === target || item.metadata?.maintainers?.some(m => m.toLowerCase() === target));
      const profileUrl = authorHomeUrl(selectedAuthor, matched);
      let action: HTMLElement | null = null;
      if (profileUrl) {
        action = link(S.authorProfile, profileUrl, true);
        action.className = 'report-link';
      }
      renderPage({
        crumbs: [{ label: S.authorLabel }, { label: selectedAuthor }],
        title: selectedAuthor,
        subtitle: S.sectionPageSub(matched.length),
        avatarText: selectedAuthor.slice(0, 1).toUpperCase(),
        action,
      });
      display(compareCandidates(matched, options().platform), S.allResults);
      syncScroll();
      return;
    }

    if (page === 'purpose') {
      const cat = guide.find(entry => entry.id === guideCategory);
      const result = findByPurpose(catalog, guideCategory, guidePurpose, options());
      const sectionLabel = cat ? S.sectionNames[cat.section] : S.crumbSection;
      const localizedPurpose = result ? S.guidePurposes[result.purpose.id] : undefined;
      const purposeName = localizedPurpose?.name ?? result?.purpose.name ?? '';
      const purposeExample = localizedPurpose?.example ?? result?.purpose.example ?? '';
      renderPage({
        crumbs: [
          { label: S.crumbSection },
          { label: sectionLabel, go: () => { guidePurpose = ''; renderView(); } },
          { label: purposeName },
        ],
        title: purposeName || sectionLabel,
        subtitle: result ? `${purposeExample} · ${S.sectionPageSub(result.entries.length)}` : undefined,
      });
      if (result) display(compareCandidates(result.entries.map(entry => entry.item), options().platform), S.matchedResults);
      syncScroll();
      return;
    }

    const query = submittedQuery;
    if (/[，,。；;、\n]|还想|还能|以及|并且/.test(query)) {
      const result = recommend(catalog, query, options());
      const total = result.needs.reduce((sum, need) => sum + need.candidateCount, 0);
      renderPage({ crumbs: [{ label: S.crumbSearch }, { label: query }], title: S.searchPageTitle(query), subtitle: S.searchPageSub(total) });
      for (const need of result.needs) display(need.lanes.flatMap(lane => lane.candidates), need.need + '（' + need.candidateCount + '）');
    } else {
      const entries = searchCatalog(catalog, query, options());
      renderPage({ crumbs: [{ label: S.crumbSearch }, { label: query }], title: S.searchPageTitle(query), subtitle: S.searchPageSub(entries.length) });
      display(compareCandidates(entries, options().platform), S.allResults);
    }
    syncScroll();
  }

  function clearNavigation() {
    if (modal.open) modal.close();
    input.value = '';
    guideCategory = '';
    guidePurpose = '';
    submittedQuery = '';
    selectedAuthor = '';
    matchOrder = 'relevance';
    activeRanking = 'hot';
    returnFromAuthor = undefined;
    get('clear-query').hidden = true;
  }

  function resetHome() {
    switchTab('home');
  }

  function switchTab(tab: 'home' | 'rankings') {
    if (tab === 'rankings' && activeTab === tab) {
      scrollToTop();
      return;
    }
    clearNavigation();
    activeTab = tab;
    syncPrimaryTabs();
    if (catalog) renderView();
    scrollToTop();
  }

  tabHome.addEventListener('click', () => switchTab('home'));
  tabRankings.addEventListener('click', () => switchTab('rankings'));
  renderGuide();

  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    activeTab = 'home';
    guideCategory = ''; guidePurpose = ''; selectedAuthor = ''; matchOrder = 'relevance';
    if (!text) { resetHome(); return; }
    submittedQuery = text;
    if (catalog) renderView();
    scrollToTop();
  });
  for (const control of [platform, compatible, order]) control.addEventListener('change', () => {
    if (!catalog) return;
    renderShelves();
    renderView();
  });
  pageSizeSelect?.addEventListener('change', () => setPageSize(Number(pageSizeSelect.value)), { signal });
  langSelect?.addEventListener('change', () => {
    lang = resolveLang(langSelect.value);
    S = getStrings(lang);
    writeSavedLang(lang);
    applyStaticStrings();
    mountHomeLayoutSwitch();
    if (!catalog) {
      renderGuide();
      return;
    }
    renderShelves();
    renderView();
    if (modal.open && openedItem) openExtension(openedItem);
  }, { signal });

  get('clear-query').addEventListener('click', () => { resetHome(); input.focus({ preventScroll: true }); });
  input.addEventListener('input', () => { get('clear-query').hidden = !input.value; });
  root.querySelector('.brand')!.addEventListener('click', event => { event.preventDefault(); resetHome(); });
  const scrollRoot = root.classList.contains('compass-surface') ? root : document.scrollingElement as HTMLElement;
  const scrollTarget = scrollRoot === root ? root : window;
  const dock = get('search-dock');
  const top = root.querySelector<HTMLElement>('.top')!;
  const sentinel = get('search-sentinel');
  const searchToggle = get('search-toggle');
  const backTop = get('back-top');
  let searchExpanded = false;
  let compact = false;
  function scrollToTop() {
    scrollRoot.scrollTo({ top: 0 });
    syncScroll();
  }
  function syncStickyHeight() {
    const topHeight = top.getBoundingClientRect().height;
    const dockHeight = currentPage() === 'home' ? dock.getBoundingClientRect().height : 0;
    root.style.setProperty('--top-height', topHeight + 'px');
    root.style.setProperty('--sticky-height', topHeight + dockHeight + 'px');
  }
  function syncScroll() {
    const topPos = scrollRoot.scrollTop;
    const home = currentPage() === 'home' && !dock.hidden;
    if (!home) {
      compact = false;
      searchExpanded = false;
    } else {
      const scrollViewportTop = scrollRoot === root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const dockStart = sentinel.getBoundingClientRect().top - scrollViewportTop + topPos;
      const enterThreshold = Math.max(120, dockStart - top.getBoundingClientRect().height + 48);
      if (!compact && topPos > enterThreshold) compact = true;
      else if (compact && topPos <= 24) { compact = false; searchExpanded = false; }
    }
    dock.classList.toggle('compact', home && compact);
    dock.classList.toggle('search-expanded', searchExpanded);
    backTop.hidden = topPos <= scrollRoot.clientHeight / 2;
  }
  searchToggle.addEventListener('click', () => { searchExpanded = true; syncScroll(); input.focus(); });
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact && searchExpanded) { event.preventDefault(); event.stopPropagation(); searchExpanded = false; syncScroll(); searchToggle.focus(); }
  });
  root.addEventListener('click', event => { if (!event.composedPath().includes(dock)) { searchExpanded = false; syncScroll(); } });
  form.addEventListener('submit', () => { searchExpanded = false; syncScroll(); });
  backTop.addEventListener('click', () => {
    scrollRoot.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  scrollTarget.addEventListener('scroll', syncScroll, { passive: true, signal });
  window.addEventListener('resize', syncScroll, { signal });
  const resize = new ResizeObserver(syncStickyHeight);
  resize.observe(top);
  resize.observe(dock);
  syncStickyHeight();
  void readData<Catalog>('enhanced-catalog.json').then(data => {
    if (signal?.aborted) return;
    if (data.schema !== 1) throw new Error('schema');
    catalog = data;
    renderShelves();
    renderView();
  }).catch(() => {
    if (!signal?.aborted) status.textContent = S.snapshotFailed;
  });
  return () => {
    resize.disconnect();
    scrollTarget.removeEventListener('scroll', syncScroll);
    window.removeEventListener('resize', syncScroll);
    if (modal.open) modal.close();
  };
}

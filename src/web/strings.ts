export type Lang = 'zh' | 'zh-Hant' | 'en' | 'ja';

export const LANG_OPTIONS: readonly { value: Lang; label: string }[] = [
  { value: 'zh', label: '简体中文' },
  { value: 'zh-Hant', label: '繁體中文' },
  { value: 'en', label: 'English' },
  { value: 'ja', label: '日本語' },
];

export const LANG_STORAGE_KEY = 'compass-lang';

export function resolveLang(raw?: string | null): Lang {
  const value = (raw ?? (typeof navigator !== 'undefined' ? navigator.language : 'zh')).trim().toLowerCase().replace(/_/g, '-');
  if (!value) return 'en';
  if (value === 'zh-hant' || value.startsWith('zh-tw') || value.startsWith('zh-hk') || value.startsWith('zh-mo') || value.includes('-hant')) {
    return 'zh-Hant';
  }
  if (value === 'zh' || value.startsWith('zh-')) return 'zh';
  if (value === 'ja' || value.startsWith('ja-')) return 'ja';
  return 'en';
}

export interface Strings {
  lang: Lang;
  htmlLang: string;
  locale: string;
  pageTitle: string;
  brandName: string;
  brandSub: string;
  primaryNavLabel: string;
  langLabel: string;
  platformLabel: string;
  hideIncompatible: string;
  backTopLabel: string;
  breadcrumbLabel: string;
  heroSectionLabel: string;
  heroTitle: string;
  heroSub: string;
  searchExpandLabel: string;
  searchInputLabel: string;
  searchClearLabel: string;
  orderLabel: string;
  orderDaily: string;
  orderDownloads: string;
  orderScore: string;
  orderName: string;
  shelfNavLabel: string;
  footerOfficialIndex: string;
  footerNpmNote: string;
  closeModal: string;
  loadingSnapshot: string;
  snapshotFailed: string;
  snapshotStatus: (count: number, shortDate: string) => string;
  snapshotTimeTitle: (time: string) => string;
  allExtensions: string;
  navHome: string;
  navRankings: string;
  backHome: string;
  backPrevious: string;
  crumbSection: string;
  crumbSearch: string;
  allResults: string;
  matchedResults: string;
  searchPlaceholder: string;
  searchSubmit: string;
  searchPageTitle: (query: string) => string;
  searchPageSub: (count: number) => string;
  sectionPageSub: (count: number) => string;
  freshTitle: string;
  freshSub: string;
  authorLabel: string;
  authorProfile: string;
  authorSummary: (author: string, count: number) => string;
  reportIssue: string;
  liveCommentsLabel: (time: string) => string;
  snapshotCommentsLabel: (time: string) => string;
  publicSnapshotFallback: string;
  sortLabel: string;
  sortRelevance: string;
  sortDownloads: string;
  sortScore: string;
  noResults: string;
  clearSearch: string;
  rankingsTitle: string;
  rankingsSub: string;
  rankingHotTab: string;
  rankingRisingTab: string;
  rankingHotRule: (windowText: string) => string;
  rankingRisingRule: (days: number) => string;
  rankingEmpty: string;
  downloadsUnit: (n: string) => string;
  risingHeatMain: (heat: string) => string;
  risingDownloadsSub: (downloads: string) => string;
  rankBadgeAria: (rank: number) => string;
  versionPrefix: (version: string) => string;
  publishedOn: (mmdd: string) => string;
  votesMeta: (up: number, down: number, comments: number | string) => string;
  viewReplacement: string;
  deprecatedPill: string;
  supersededPill: string;
  replacementPrefix: (id: string) => string;
  setupPending: string;
  osUnknownShort: string;
  osPendingShort: string;
  osUnsupportedShort: string;
  originalTextPrefix: string;
  translatedTextPrefix: string;
  zhTranslationLabel: string;
  viewOriginal: string;
  whyHere: string;
  publicComparison: string;
  comparisonScope: (count: number) => string;
  thisItemSuffix: string;
  noDiffExtracted: string;
  declaredByCount: (declared: number, total: number) => string;
  viewClaimSource: string;
  contextTooltip: (chars: number | string, tools: number | string) => string;
  unknownValue: string;
  certifiedPill: string;
  officialPill: string;
  publicClaimHint: (excerpt: string) => string;
  publicToolsSummary: (count: number) => string;
  maybeBrokenPrefix: string;
  downloadWindowLabels: Record<'observed' | 'partial' | 'before-release' | 'missing', string>;
  scoreHeatLine: (heat: number | null, windowLabel: string) => string;
  scoreDownloadsLine: (windowText: string, downloads: number | null, adjusted: number | null) => string;
  scoreTrustLine: (trust: number | null, up: number, down: number) => string;
  scoreTrustFormula: string;
  scoreHealthLine: (health: number, breakdown: string) => string;
  scorePenaltyLine: (penalty: number) => string;
  scoreFootnote: string;
  scoreSummary: (health: number, total: number | null) => string;
  linkOfficialDescribe: string;
  linkChangelog: string;
  linkDiscussion: string;
  packageInfoHeading: string;
  fieldAuthor: string;
  fieldVersion: string;
  fieldPublished: string;
  fieldCreated: string;
  fieldReleaseCount: string;
  fieldLicense: string;
  fieldUnpackedSize: string;
  fieldFileCount: string;
  fieldMaintainers: string;
  fieldNode: string;
  fieldSystem: string;
  fieldDependencies: string;
  fieldKeywords: string;
  fieldMonthlyDownloads: string;
  noneValue: string;
  notIndexed: string;
  sourceRepoLink: string;
  screenshotsHeading: string;
  screenshotAlt: (name: string) => string;
  discussionHeading: string;
  openGithubDiscussion: string;
  noDiscussionIndexed: string;
  noCommentsInSnapshot: string;
  deletedGithubUser: string;
  repliesSummary: (count: number) => string;
  loadingComments: string;
  noCommentBody: string;
  moreComments: (remaining: number) => string;
  retryComments: string;
  commentsLoadFailed: string;
  installToCoo: string;
  installToCooTitle: string;
  installProcessing: string;
  installedRestartNote: string;
  installedLabel: string;
  installFailed: (msg: string) => string;
  installConfirmBody: (name: string, version: string) => string;
  installWaitCurrent: string;
  installUnconfirmed: string;
  cancelBtn: string;
  confirmInstallBtn: string;
  downloadExtension: string;
  downloadThisVersion: string;
  downloadUrlPending: string;
  downloading: string;
  savedToBrowser: string;
  retryFromNpm: string;
  releaseHistoryHeading: string;
  releaseDatePending: string;
  currentIndexedVersion: string;
  prereleaseTag: string;
  contractMatches: string;
  contractMismatch: string;
  contractPending: string;
  npmDeprecatedPrefix: (msg: string) => string;
  loadingReleases: string;
  noReleasesInSnapshot: string;
  releasesTotalNote: (count: number) => string;
  moreReleases: (remaining: number) => string;
  releasesLoadFailed: string;
  chooseConditionsLegend: string;
  moreFiltersSummary: string;
  clearSelectedFilters: string;
  noMatchingConditions: string;
  collectionHeading: string;
  zeroExtensions: string;
  emptySection: string;
  collectionBadge: (count: number) => string;
  expandLabel: string;
  collapseLabel: string;
  listedCount: (shown: number, total: number) => string;
  perPage: string;
  layoutLabel: string;
  layoutGrid: string;
  layoutList: string;
  pagerShown: (from: number, to: number, total: number) => string;
  prevPage: string;
  nextPage: string;
  pageOf: (page: number, pages: number) => string;
  showMoreItems: (remaining: number) => string;
  showMoreCards: (remaining: number) => string;
  chooseSectionAria: string;
  choosePurposeAria: string;
  listSeparator: string;
  platforms: Record<'darwin' | 'win32' | 'linux' | 'unknown', string>;
  sectionNames: Record<'fresh' | 'chat' | 'media' | 'daily' | 'game' | 'web_work' | 'infra', string>;
  shortNavNames: Record<'fresh' | 'chat' | 'media' | 'daily' | 'game' | 'web_work' | 'infra', string>;
  guidePurposes: Record<string, { name: string; example: string }>;
  conditionBundles: Record<string, string>;
  plainFeatures: Record<string, string>;
}

const zh: Strings = {
  lang: 'zh',
  htmlLang: 'zh-CN',
  locale: 'zh-CN',
  pageTitle: '扩展指南针 · Cortico',
  brandName: '扩展指南针',
  brandSub: 'Cortico 扩展市场',
  primaryNavLabel: '主导航',
  langLabel: '界面语言',
  platformLabel: '我的系统',
  hideIncompatible: '隐藏已知不兼容',
  backTopLabel: '回到顶部',
  breadcrumbLabel: '当前位置',
  heroSectionLabel: '找扩展',
  heroTitle: '找 Coo 扩展',
  heroSub: '输入关键词（如「提醒」「一起听歌」「连 QQ 群」），或点下方的场景浏览扩展。',
  searchExpandLabel: '展开搜索',
  searchInputLabel: '搜索扩展',
  searchClearLabel: '清空搜索',
  orderLabel: '排列',
  orderDaily: '每天轮换',
  orderDownloads: '近月下载多的在前',
  orderScore: '市场分高的在前',
  orderName: '按名字',
  shelfNavLabel: '快速跳到分区',
  footerOfficialIndex: 'Cortico 官方市场索引',
  footerNpmNote: '下载统计来自 npm',
  closeModal: '关闭 · Esc',
  loadingSnapshot: '正在读取市场快照…',
  snapshotFailed: '市场快照读取失败，请刷新后重试。',
  snapshotStatus: (count, shortDate) => `共 ${count} 个扩展 · 更新于 ${shortDate}`,
  snapshotTimeTitle: time => '市场快照时间：' + time,
  allExtensions: '全部扩展',
  navHome: '首页',
  navRankings: '榜单',
  backHome: '← 返回首页',
  backPrevious: '← 返回上一页',
  crumbSection: '分区',
  crumbSearch: '搜索',
  allResults: '全部结果',
  matchedResults: '匹配的扩展',
  searchPlaceholder: '输入关键词、扩展名、包名或作者',
  searchSubmit: '搜索',
  searchPageTitle: query => `搜索「${query}」`,
  searchPageSub: count => `共找到 ${count} 个相关扩展`,
  sectionPageSub: count => `${count} 个扩展`,
  freshTitle: '最新上架',
  freshSub: '按发布时间由近及远排列',
  authorLabel: '作者',
  authorProfile: 'GitHub 主页 ↗',
  authorSummary: (author, count) => `${author} · 共 ${count} 个扩展`,
  reportIssue: '反馈问题 / 冲突 ↗',
  liveCommentsLabel: time => '在线最新快照 · 读取于 ' + time,
  snapshotCommentsLabel: time => '本地公开快照 · 读取于 ' + time,
  publicSnapshotFallback: 'GitHub 公开快照',
  sortLabel: '排序',
  sortRelevance: '综合',
  sortDownloads: '下载量',
  sortScore: '市场分',
  noResults: '暂无相关扩展',
  clearSearch: '清除搜索',
  rankingsTitle: '扩展榜单',
  rankingsSub: '基于近 30 天 npm 下载统计与市场公开快照',
  rankingHotTab: '热门下载榜',
  rankingRisingTab: '近期黑马榜',
  rankingHotRule: windowText => `按近 30 天下载量排序${windowText ? `（${windowText}）` : ''}`,
  rankingRisingRule: days => `近 ${days} 天新发布的扩展，按近期热度排序`,
  rankingEmpty: '当前筛选条件下暂无上榜扩展。',
  downloadsUnit: n => `${n} 次下载`,
  risingHeatMain: heat => `热度 ${heat}`,
  risingDownloadsSub: downloads => `${downloads} 次下载`,
  rankBadgeAria: rank => `第 ${rank} 名`,
  versionPrefix: version => `版本 ${version}`,
  publishedOn: mmdd => `${mmdd} 发布`,
  votesMeta: (up, down, comments) => `赞 ${up} · 踩 ${down} · 评论 ${comments}`,
  viewReplacement: '查看替代扩展',
  deprecatedPill: '已弃用',
  supersededPill: '已有替代扩展',
  replacementPrefix: id => `替代扩展 ${id}`,
  setupPending: '接入要求待核实',
  osUnknownShort: '系统未识别',
  osPendingShort: '系统兼容待核实',
  osUnsupportedShort: '所选系统不受支持',
  originalTextPrefix: '原文 · ',
  translatedTextPrefix: '译文 · ',
  zhTranslationLabel: '中文译文',
  viewOriginal: '查看原文',
  whyHere: '为什么出现在这里',
  publicComparison: '公开声明对比',
  comparisonScope: count => `比较范围 · ${count} 个候选（含本项）`,
  thisItemSuffix: '（本项）',
  noDiffExtracted: '现有公开资料未提取到可对照的不同点。',
  declaredByCount: (declared, total) => ` · ${declared} / ${total} 个候选有公开线索`,
  viewClaimSource: '查看声明与出处',
  contextTooltip: (chars, tools) => `常驻提示词字符数 ${chars} · 工具数 ${tools}`,
  unknownValue: '未知',
  certifiedPill: '认证',
  officialPill: '官方',
  publicClaimHint: excerpt => `公开声明线索 · ${excerpt}`,
  publicToolsSummary: count => `公开工具 · ${count} 项`,
  maybeBrokenPrefix: '可能失效 · ',
  downloadWindowLabels: {
    observed: '完整统计窗口',
    partial: '窗口仅覆盖部分上架时间',
    'before-release': '统计窗口未覆盖首发',
    missing: '下载数据暂缺',
  },
  scoreHeatLine: (heat, windowLabel) => `近期热度 ${heat === null ? '待观测' : `${heat}/40`} · ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) =>
    `${windowText}${downloads === null ? '下载数未知' : `下载 ${downloads} · 发版平滑参考 ${adjusted ?? '待观测'}`}`,
  scoreTrustLine: (trust, up, down) =>
    `社区口碑 ${trust === null ? '暂无赞踩记录' : `${trust}/30 · 赞 ${up} / 踩 ${down}`}`,
  scoreTrustFormula: '有投票时，按 30 ×（赞 + 2）÷（总票数 + 4）平滑。官方与认证单独显示。',
  scoreHealthLine: (health, breakdown) => `公开资料 ${health}/30 · ${breakdown}`,
  scorePenaltyLine: penalty => `实质信号降权 −${penalty}（上限 12）`,
  scoreFootnote: '下载覆盖完整窗口且有赞踩记录时显示市场分。公开资料单项随时可查看。',
  scoreSummary: (health, total) => `资料 ${health}/30 · ${total === null ? '市场分待观测' : `市场分 ${total}/100`}`,
  linkOfficialDescribe: '官方自描述',
  linkChangelog: '更新日志',
  linkDiscussion: '市场讨论',
  packageInfoHeading: '包信息',
  fieldAuthor: '作者',
  fieldVersion: '索引版本',
  fieldPublished: '版本发布时间',
  fieldCreated: '首次发布',
  fieldReleaseCount: '发布版本',
  fieldLicense: '许可证',
  fieldUnpackedSize: '解包大小',
  fieldFileCount: '文件数',
  fieldMaintainers: '维护者',
  fieldNode: 'Node.js',
  fieldSystem: '系统',
  fieldDependencies: 'npm 依赖',
  fieldKeywords: '关键词',
  fieldMonthlyDownloads: '近月下载',
  noneValue: '无',
  notIndexed: '未收录',
  sourceRepoLink: '源代码仓库',
  screenshotsHeading: '截图',
  screenshotAlt: name => `${name}的市场截图`,
  discussionHeading: 'GitHub 市场讨论',
  openGithubDiscussion: '在 GitHub 查看原贴或参与讨论',
  noDiscussionIndexed: '当前索引未收录 GitHub 讨论帖。',
  noCommentsInSnapshot: '市场快照暂无评论。',
  deletedGithubUser: '已删除的 GitHub 用户',
  repliesSummary: count => `${count} 条回复`,
  loadingComments: '正在读取 GitHub 评论…',
  noCommentBody: '当前快照未收录评论正文，可打开 GitHub 查看。',
  moreComments: remaining => `显示更多评论 · 还有 ${remaining} 条`,
  retryComments: '重新读取评论',
  commentsLoadFailed: '评论快照暂时无法读取。',
  installToCoo: '安装到 Coo',
  installToCooTitle: '由 Coo 安装，重启后生效',
  installProcessing: '正在处理安装请求…',
  installedRestartNote: '已安装，重启 Coo 进程后生效。',
  installedLabel: '已安装',
  installFailed: msg => `安装失败：${msg}`,
  installConfirmBody: (name, version) => `安装 ${name}@${version}？请确认信任扩展发布者。安装后需要重启 Coo。`,
  installWaitCurrent: '请等待当前安装完成。',
  installUnconfirmed: 'Coo 未确认安装成功。',
  cancelBtn: '取消',
  confirmInstallBtn: '确认安装',
  downloadExtension: '下载扩展',
  downloadThisVersion: '下载此版本',
  downloadUrlPending: '此版本下载地址待核实',
  downloading: '正在下载…',
  savedToBrowser: '已交给浏览器保存。',
  retryFromNpm: '从 npm 下载重试',
  releaseHistoryHeading: '历史版本',
  releaseDatePending: '发布日期待核实',
  currentIndexedVersion: '当前索引版',
  prereleaseTag: '预发行版',
  contractMatches: '契约匹配 Cortico 0.2.19',
  contractMismatch: '与参考 Cortico 0.2.19 的契约或版本要求不匹配',
  contractPending: 'Cortico 契约待核实',
  npmDeprecatedPrefix: msg => `npm 已弃用 · ${msg}`,
  loadingReleases: '正在读取版本记录…',
  noReleasesInSnapshot: '当前快照暂无历史版本。',
  releasesTotalNote: count => `共 ${count} 个版本。系统与契约提示按该版本公开声明显示。`,
  moreReleases: remaining => `显示更多版本 · 还有 ${remaining} 个`,
  releasesLoadFailed: '读取失败，收起后重新展开可重试。',
  chooseConditionsLegend: '选择你在意的条件',
  moreFiltersSummary: '更多筛选 ▾',
  clearSelectedFilters: '清除已选',
  noMatchingConditions: '暂无符合所选条件的扩展',
  collectionHeading: '同类合集',
  zeroExtensions: '0 个扩展',
  emptySection: '当前筛选下暂无扩展。',
  collectionBadge: count => `合集 · ${count} 个同类`,
  expandLabel: '展开 ▾',
  collapseLabel: '收起 ▴',
  listedCount: (shown, total) => `已列出 ${shown} / ${total} 个扩展`,
  perPage: '每页显示',
  layoutLabel: '布局切换',
  layoutGrid: '双列卡片',
  layoutList: '单列列表',
  pagerShown: (from, to, total) => `显示 ${from}–${to}，共 ${total} 个`,
  prevPage: '‹ 上一页',
  nextPage: '下一页 ›',
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: remaining => `显示更多 · 还有 ${remaining} 项 ↓`,
  showMoreCards: remaining => `显示更多 · 还有 ${remaining} 个`,
  chooseSectionAria: '选择分区',
  choosePurposeAria: '选择具体用途',
  listSeparator: '、',
  platforms: { darwin: 'macOS', win32: 'Windows', linux: 'Linux', unknown: '未识别' },
  sectionNames: {
    fresh: '最新上架',
    chat: '聊天与社交',
    media: '语音与视听',
    daily: '陪伴与桌宠生活',
    game: '游戏与娱乐',
    web_work: '效率与办公上网',
    infra: '模型源与系统维护',
  },
  shortNavNames: {
    fresh: '最新上架',
    chat: '聊天',
    media: '视听',
    daily: '陪伴',
    game: '游戏',
    web_work: '效率',
    infra: '系统',
  },
  guidePurposes: {
    join: { name: '在 QQ 群里一起聊天', example: '让 Coopanion 在群里看消息、回消息。' },
    organize: { name: '帮我找回群里的消息', example: '找历史消息，或把一长串转发翻开看。' },
    voice: { name: '把群语音变成文字', example: '收到语音时，也能知道对方说了什么。' },
    wechat: { name: '在微信里一起聊', example: '想把日常对话接到微信。' },
    together: { name: '找个一起听歌的搭子', example: '放歌时聊聊这首歌，或一起跟着听。' },
    lyrics: { name: '听歌时想看歌词', example: '看看现在唱到哪句，也能聊聊歌词。' },
    'request-song': { name: '说个歌名，它帮我放', example: '说出想听的歌，适合想少动鼠标的人。' },
    'read-aloud': { name: '把文字念出来', example: '用更喜欢的声音听它说话。' },
    record: { name: '帮我记个待办', example: '比如记下明天要交的东西。' },
    remind: { name: '到点提醒我', example: '比如上课前、喝水时提醒一句。' },
    automate: { name: '到点帮我切换设置', example: '比如晚上自动换个模型、关掉插件。' },
    weather: { name: '看看今天要不要带伞', example: '看看当地天气，出门前心里有数。' },
    tarot: { name: '一起抽张牌', example: '试试每日一抽，或用牌阵整理思路。' },
    rpg: { name: '一起玩故事或跑团', example: '一起探索故事，掷骰决定接下来发生什么。' },
    'game-buddy': { name: '玩游戏时让它陪我', example: '聊聊正在玩的游戏，或请它帮忙看看局势。' },
    'web-search': { name: '帮我上网找资料', example: '遇到问题时，帮我搜网页或找来源。' },
    office: { name: '帮我处理文档', example: '读文件、整理表格或生成办公文档。' },
    model: { name: '试试别的 AI 模型', example: '连接另一家模型服务，或试试电脑上的模型。' },
    diagnose: { name: '看看哪里出了问题', example: '遇到异常时查看日志、检查运行状态。' },
  },
  conditionBundles: {
    official_qq: '官方接口 / 扫码即用',
    onebot: 'OneBot 桥接',
    chat_history: '聊天记录与拆转发',
    voice_stt: '语音 / 转文字',
    confirm_send: '发送前确认',
    qzone_emoji: 'QQ 空间与表情包',
  },
  plainFeatures: {
    '扫码绑定': '扫码连接',
    '发送前确认': '发消息前先问你',
    '聊天历史': '能找旧消息',
    '拆解嵌套合并转发': '能拆开多层转发',
    '群消息整理': '能整理群消息',
    '合并转发': '能处理转发消息',
    '语音转写': '语音变文字',
    '同步听歌': '可以一起听',
    '歌词': '能看歌词',
    '音乐队列': '能排歌单',
    '周期提醒': '可以重复提醒',
    '课表导入': '能导入课表',
    '日历同步': '能同步日历',
  },
};

const zhHant: Strings = {
  lang: 'zh-Hant',
  htmlLang: 'zh-Hant',
  locale: 'zh-TW',
  pageTitle: '擴充指南針 · Cortico',
  brandName: '擴充指南針',
  brandSub: 'Cortico 擴充市集',
  primaryNavLabel: '主導覽',
  langLabel: '介面語言',
  platformLabel: '我的系統',
  hideIncompatible: '隱藏已知不相容',
  backTopLabel: '回到頂部',
  breadcrumbLabel: '目前位置',
  heroSectionLabel: '找擴充',
  heroTitle: '找 Coo 擴充',
  heroSub: '輸入關鍵字（如「提醒」「一起聽歌」「連 QQ 群」），或點下方的場景瀏覽擴充。',
  searchExpandLabel: '展開搜尋',
  searchInputLabel: '搜尋擴充',
  searchClearLabel: '清除搜尋',
  orderLabel: '排序',
  orderDaily: '每日輪換',
  orderDownloads: '近月下載多者優先',
  orderScore: '市集分高者優先',
  orderName: '按名稱',
  shelfNavLabel: '快速跳至分區',
  footerOfficialIndex: 'Cortico 官方市集索引',
  footerNpmNote: '下載統計來自 npm',
  closeModal: '關閉 · Esc',
  loadingSnapshot: '正在讀取市集快照…',
  snapshotFailed: '市集快照讀取失敗，請重新整理後重試。',
  snapshotStatus: (count, shortDate) => `共 ${count} 個擴充 · 更新於 ${shortDate}`,
  snapshotTimeTitle: time => '市集快照時間：' + time,
  allExtensions: '全部擴充',
  navHome: '首頁',
  navRankings: '榜單',
  backHome: '← 返回首頁',
  backPrevious: '← 返回上一頁',
  crumbSection: '分區',
  crumbSearch: '搜尋',
  allResults: '全部結果',
  matchedResults: '符合的擴充',
  searchPlaceholder: '輸入關鍵字、擴充名稱、套件名稱或作者',
  searchSubmit: '搜尋',
  searchPageTitle: query => `搜尋「${query}」`,
  searchPageSub: count => `共找到 ${count} 個相關擴充`,
  sectionPageSub: count => `${count} 個擴充`,
  freshTitle: '最新上架',
  freshSub: '依發布時間由新到舊排列',
  authorLabel: '作者',
  authorProfile: 'GitHub 主頁 ↗',
  authorSummary: (author, count) => `${author} · 共 ${count} 個擴充`,
  reportIssue: '回報問題 / 衝突 ↗',
  liveCommentsLabel: time => '線上最新快照 · 讀取於 ' + time,
  snapshotCommentsLabel: time => '本機公開快照 · 讀取於 ' + time,
  publicSnapshotFallback: 'GitHub 公開快照',
  sortLabel: '排序',
  sortRelevance: '綜合',
  sortDownloads: '下載量',
  sortScore: '市集分',
  noResults: '暫無相關擴充',
  clearSearch: '清除搜尋',
  rankingsTitle: '擴充榜單',
  rankingsSub: '基於近 30 天 npm 下載統計與市集公開快照',
  rankingHotTab: '熱門下載榜',
  rankingRisingTab: '近期黑馬榜',
  rankingHotRule: windowText => `依近 30 天下載量排序${windowText ? `（${windowText}）` : ''}`,
  rankingRisingRule: days => `近 ${days} 天新發布的擴充，依近期熱度排序`,
  rankingEmpty: '目前篩選條件下暫無上榜擴充。',
  downloadsUnit: n => `${n} 次下載`,
  risingHeatMain: heat => `熱度 ${heat}`,
  risingDownloadsSub: downloads => `${downloads} 次下載`,
  rankBadgeAria: rank => `第 ${rank} 名`,
  versionPrefix: version => `版本 ${version}`,
  publishedOn: mmdd => `${mmdd} 發布`,
  votesMeta: (up, down, comments) => `讚 ${up} · 踩 ${down} · 留言 ${comments}`,
  viewReplacement: '查看替代擴充',
  deprecatedPill: '已棄用',
  supersededPill: '已有替代擴充',
  replacementPrefix: id => `替代擴充 ${id}`,
  setupPending: '接入需求待核實',
  osUnknownShort: '系統未識別',
  osPendingShort: '系統相容待核實',
  osUnsupportedShort: '所選系統不支援',
  originalTextPrefix: '原文 · ',
  translatedTextPrefix: '譯文 · ',
  zhTranslationLabel: '中文譯文',
  viewOriginal: '查看原文',
  whyHere: '為什麼出現在這裡',
  publicComparison: '公開聲明對比',
  comparisonScope: count => `比較範圍 · ${count} 個候選（含本項）`,
  thisItemSuffix: '（本項）',
  noDiffExtracted: '現有公開資料未擷取到可對照的差異。',
  declaredByCount: (declared, total) => ` · ${declared} / ${total} 個候選有公開線索`,
  viewClaimSource: '查看聲明與出處',
  contextTooltip: (chars, tools) => `常駐提示詞字元數 ${chars} · 工具數 ${tools}`,
  unknownValue: '未知',
  certifiedPill: '認證',
  officialPill: '官方',
  publicClaimHint: excerpt => `公開聲明線索 · ${excerpt}`,
  publicToolsSummary: count => `公開工具 · ${count} 項`,
  maybeBrokenPrefix: '可能失效 · ',
  downloadWindowLabels: {
    observed: '完整統計視窗',
    partial: '視窗僅覆蓋部分上架時間',
    'before-release': '統計視窗未覆蓋首發',
    missing: '下載資料暫缺',
  },
  scoreHeatLine: (heat, windowLabel) => `近期熱度 ${heat === null ? '待觀測' : `${heat}/40`} · ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) =>
    `${windowText}${downloads === null ? '下載數未知' : `下載 ${downloads} · 發版平滑參考 ${adjusted ?? '待觀測'}`}`,
  scoreTrustLine: (trust, up, down) =>
    `社群口碑 ${trust === null ? '暫無讚踩紀錄' : `${trust}/30 · 讚 ${up} / 踩 ${down}`}`,
  scoreTrustFormula: '有投票時，依 30 ×（讚 + 2）÷（總票數 + 4）平滑。官方與認證單獨顯示。',
  scoreHealthLine: (health, breakdown) => `公開資料 ${health}/30 · ${breakdown}`,
  scorePenaltyLine: penalty => `實質訊號降權 −${penalty}（上限 12）`,
  scoreFootnote: '下載覆蓋完整視窗且有讚踩紀錄時顯示市集分。公開資料單項隨時可查看。',
  scoreSummary: (health, total) => `資料 ${health}/30 · ${total === null ? '市集分待觀測' : `市集分 ${total}/100`}`,
  linkOfficialDescribe: '官方自描述',
  linkChangelog: '更新日誌',
  linkDiscussion: '市集討論',
  packageInfoHeading: '套件資訊',
  fieldAuthor: '作者',
  fieldVersion: '索引版本',
  fieldPublished: '版本發布時間',
  fieldCreated: '首次發布',
  fieldReleaseCount: '發布版本',
  fieldLicense: '授權條款',
  fieldUnpackedSize: '解包大小',
  fieldFileCount: '檔案數',
  fieldMaintainers: '維護者',
  fieldNode: 'Node.js',
  fieldSystem: '系統',
  fieldDependencies: 'npm 相依',
  fieldKeywords: '關鍵字',
  fieldMonthlyDownloads: '近月下載',
  noneValue: '無',
  notIndexed: '未收錄',
  sourceRepoLink: '原始碼儲存庫',
  screenshotsHeading: '截圖',
  screenshotAlt: name => `${name}的市集截圖`,
  discussionHeading: 'GitHub 市集討論',
  openGithubDiscussion: '在 GitHub 查看原帖或參與討論',
  noDiscussionIndexed: '目前索引未收錄 GitHub 討論帖。',
  noCommentsInSnapshot: '市集快照暫無留言。',
  deletedGithubUser: '已刪除的 GitHub 使用者',
  repliesSummary: count => `${count} 則回覆`,
  loadingComments: '正在讀取 GitHub 留言…',
  noCommentBody: '目前快照未收錄留言內文，可開啟 GitHub 查看。',
  moreComments: remaining => `顯示更多留言 · 還有 ${remaining} 則`,
  retryComments: '重新讀取留言',
  commentsLoadFailed: '留言快照暫時無法讀取。',
  installToCoo: '安裝到 Coo',
  installToCooTitle: '由 Coo 安裝，重啟後生效',
  installProcessing: '正在處理安裝請求…',
  installedRestartNote: '已安裝，重啟 Coo 程序後生效。',
  installedLabel: '已安裝',
  installFailed: msg => `安裝失敗：${msg}`,
  installConfirmBody: (name, version) => `安裝 ${name}@${version}？請確認信任擴充發布者。安裝後需要重啟 Coo。`,
  installWaitCurrent: '請等待目前安裝完成。',
  installUnconfirmed: 'Coo 未確認安裝成功。',
  cancelBtn: '取消',
  confirmInstallBtn: '確認安裝',
  downloadExtension: '下載擴充',
  downloadThisVersion: '下載此版本',
  downloadUrlPending: '此版本下載位址待核實',
  downloading: '正在下載…',
  savedToBrowser: '已交給瀏覽器儲存。',
  retryFromNpm: '從 npm 下載重試',
  releaseHistoryHeading: '歷史版本',
  releaseDatePending: '發布日期待核實',
  currentIndexedVersion: '目前索引版',
  prereleaseTag: '預發行版',
  contractMatches: '契約符合 Cortico 0.2.19',
  contractMismatch: '與參考 Cortico 0.2.19 的契約或版本需求不符',
  contractPending: 'Cortico 契約待核實',
  npmDeprecatedPrefix: msg => `npm 已棄用 · ${msg}`,
  loadingReleases: '正在讀取版本紀錄…',
  noReleasesInSnapshot: '目前快照暫無歷史版本。',
  releasesTotalNote: count => `共 ${count} 個版本。系統與契約提示依該版本公開聲明顯示。`,
  moreReleases: remaining => `顯示更多版本 · 還有 ${remaining} 個`,
  releasesLoadFailed: '讀取失敗，收合後重新展開可重試。',
  chooseConditionsLegend: '選擇你在意的條件',
  moreFiltersSummary: '更多篩選 ▾',
  clearSelectedFilters: '清除已選',
  noMatchingConditions: '暫無符合所選條件的擴充',
  collectionHeading: '同類合集',
  zeroExtensions: '0 個擴充',
  emptySection: '目前篩選下暫無擴充。',
  collectionBadge: count => `合集 · ${count} 個同類`,
  expandLabel: '展開 ▾',
  collapseLabel: '收合 ▴',
  listedCount: (shown, total) => `已列出 ${shown} / ${total} 個擴充`,
  perPage: '每頁顯示',
  layoutLabel: '版面切換',
  layoutGrid: '雙欄卡片',
  layoutList: '單欄列表',
  pagerShown: (from, to, total) => `顯示 ${from}–${to}，共 ${total} 個`,
  prevPage: '‹ 上一頁',
  nextPage: '下一頁 ›',
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: remaining => `顯示更多 · 還有 ${remaining} 項 ↓`,
  showMoreCards: remaining => `顯示更多 · 還有 ${remaining} 個`,
  chooseSectionAria: '選擇分區',
  choosePurposeAria: '選擇具體用途',
  listSeparator: '、',
  platforms: { darwin: 'macOS', win32: 'Windows', linux: 'Linux', unknown: '未識別' },
  sectionNames: {
    fresh: '最新上架',
    chat: '聊天與社交',
    media: '語音與視聽',
    daily: '陪伴與桌寵生活',
    game: '遊戲與娛樂',
    web_work: '效率與辦公上網',
    infra: '模型源與系統維護',
  },
  shortNavNames: {
    fresh: '最新上架',
    chat: '聊天',
    media: '視聽',
    daily: '陪伴',
    game: '遊戲',
    web_work: '效率',
    infra: '系統',
  },
  guidePurposes: {
    join: { name: '在 QQ 群裡一起聊天', example: '讓 Coopanion 在群裡看訊息、回訊息。' },
    organize: { name: '幫我找回群裡的訊息', example: '找歷史訊息，或把一長串轉發翻開看。' },
    voice: { name: '把群語音變成文字', example: '收到語音時，也能知道對方說了什麼。' },
    wechat: { name: '在微信裡一起聊', example: '想把日常對話接到微信。' },
    together: { name: '找個一起聽歌的搭子', example: '放歌時聊聊這首歌，或一起跟著聽。' },
    lyrics: { name: '聽歌時想看歌詞', example: '看看現在唱到哪句，也能聊聊歌詞。' },
    'request-song': { name: '說個歌名，它幫我放', example: '說出想聽的歌，適合想少動滑鼠的人。' },
    'read-aloud': { name: '把文字唸出來', example: '用更喜歡的聲音聽它說話。' },
    record: { name: '幫我記個待辦', example: '比如記下明天要交的東西。' },
    remind: { name: '到點提醒我', example: '比如上課前、喝水時提醒一句。' },
    automate: { name: '到點幫我切換設定', example: '比如晚上自動換個模型、關掉外掛。' },
    weather: { name: '看看今天要不要帶傘', example: '看看當地天氣，出門前心裡有數。' },
    tarot: { name: '一起抽張牌', example: '試試每日一抽，或用牌陣整理思路。' },
    rpg: { name: '一起玩故事或跑團', example: '一起探索故事，擲骰決定接下來發生什麼。' },
    'game-buddy': { name: '玩遊戲時讓它陪我', example: '聊聊正在玩的遊戲，或請它幫忙看看局勢。' },
    'web-search': { name: '幫我上網找資料', example: '遇到問題時，幫我搜網頁或找來源。' },
    office: { name: '幫我處理文件', example: '讀檔案、整理表格或產生辦公文件。' },
    model: { name: '試試別的 AI 模型', example: '連接另一家模型服務，或試試電腦上的模型。' },
    diagnose: { name: '看看哪裡出了問題', example: '遇到異常時查看日誌、檢查執行狀態。' },
  },
  conditionBundles: {
    official_qq: '官方介面 / 掃碼即用',
    onebot: 'OneBot 橋接',
    chat_history: '聊天紀錄與拆轉發',
    voice_stt: '語音 / 轉文字',
    confirm_send: '傳送前確認',
    qzone_emoji: 'QQ 空間與表情包',
  },
  plainFeatures: {
    '扫码绑定': '掃碼連接',
    '发送前确认': '發訊息前先問你',
    '聊天历史': '能找舊訊息',
    '拆解嵌套合并转发': '能拆開多層轉發',
    '群消息整理': '能整理群訊息',
    '合并转发': '能處理轉發訊息',
    '语音转写': '語音變文字',
    '同步听歌': '可以一起聽',
    '歌词': '能看歌詞',
    '音乐队列': '能排歌單',
    '周期提醒': '可以重複提醒',
    '课表导入': '能匯入課表',
    '日历同步': '能同步日曆',
  },
};

const en: Strings = {
  lang: 'en',
  htmlLang: 'en',
  locale: 'en-US',
  pageTitle: 'Extension Compass · Cortico',
  brandName: 'Extension Compass',
  brandSub: 'Cortico Marketplace',
  primaryNavLabel: 'Primary navigation',
  langLabel: 'Language',
  platformLabel: 'Platform',
  hideIncompatible: 'Hide incompatible',
  backTopLabel: 'Back to top',
  breadcrumbLabel: 'Breadcrumb',
  heroSectionLabel: 'Find extensions',
  heroTitle: 'Find Coo Extensions',
  heroSub: 'Search by keyword (e.g. "calendar", "music", "QQ"), or pick a scenario below.',
  searchExpandLabel: 'Expand search',
  searchInputLabel: 'Search extensions',
  searchClearLabel: 'Clear search',
  orderLabel: 'Order',
  orderDaily: 'Daily shuffle',
  orderDownloads: 'Most downloaded',
  orderScore: 'Highest score',
  orderName: 'Name (A–Z)',
  shelfNavLabel: 'Jump to section',
  footerOfficialIndex: 'Official Cortico Market Index',
  footerNpmNote: 'Download stats from npm',
  closeModal: 'Close · Esc',
  loadingSnapshot: 'Loading marketplace snapshot…',
  snapshotFailed: 'Failed to load marketplace snapshot. Refresh to retry.',
  snapshotStatus: (count, shortDate) => `${count} extensions · updated ${shortDate}`,
  snapshotTimeTitle: time => 'Snapshot generated at: ' + time,
  allExtensions: 'All extensions',
  navHome: 'Home',
  navRankings: 'Rankings',
  backHome: '← Back to Home',
  backPrevious: '← Back',
  crumbSection: 'Sections',
  crumbSearch: 'Search',
  allResults: 'All results',
  matchedResults: 'Matching extensions',
  searchPlaceholder: 'Search by keyword, extension name, package ID, or author…',
  searchSubmit: 'Search',
  searchPageTitle: query => `Search "${query}"`,
  searchPageSub: count => `${count} matching extensions`,
  sectionPageSub: count => `${count} extensions`,
  freshTitle: 'New Releases',
  freshSub: 'Sorted by release date',
  authorLabel: 'Author',
  authorProfile: 'GitHub profile ↗',
  authorSummary: (author, count) => `${author} · ${count} extensions`,
  reportIssue: 'Report issue / conflict ↗',
  liveCommentsLabel: time => 'Live snapshot · fetched ' + time,
  snapshotCommentsLabel: time => 'Bundled snapshot · fetched ' + time,
  publicSnapshotFallback: 'GitHub public snapshot',
  sortLabel: 'Sort',
  sortRelevance: 'Relevance',
  sortDownloads: 'Downloads',
  sortScore: 'Score',
  noResults: 'No matching extensions',
  clearSearch: 'Clear search',
  rankingsTitle: 'Extension Rankings',
  rankingsSub: 'Based on 30-day npm downloads and public catalog snapshots',
  rankingHotTab: 'Top Downloads',
  rankingRisingTab: 'Rising Stars',
  rankingHotRule: windowText => `Sorted by 30-day downloads${windowText ? ` (${windowText})` : ''}`,
  rankingRisingRule: days => `Published in the last ${days} days, sorted by recent heat`,
  rankingEmpty: 'No extensions match the current platform filter.',
  downloadsUnit: n => `${n} downloads`,
  risingHeatMain: heat => `Heat ${heat}`,
  risingDownloadsSub: downloads => `${downloads} downloads`,
  rankBadgeAria: rank => `Rank #${rank}`,
  versionPrefix: version => `v${version}`,
  publishedOn: mmdd => `Published ${mmdd}`,
  votesMeta: (up, down, comments) => `▲ ${up} · ▼ ${down} · ${comments} comments`,
  viewReplacement: 'View replacement',
  deprecatedPill: 'Deprecated',
  supersededPill: 'Superseded',
  replacementPrefix: id => `Replaced by ${id}`,
  setupPending: 'Setup requirements unverified',
  osUnknownShort: 'Platform unknown',
  osPendingShort: 'Compatibility unverified',
  osUnsupportedShort: 'Unsupported on selected OS',
  originalTextPrefix: 'Original · ',
  translatedTextPrefix: 'Translated · ',
  zhTranslationLabel: 'Chinese translation',
  viewOriginal: 'View original',
  whyHere: 'Why this matched',
  publicComparison: 'Public feature comparison',
  comparisonScope: count => `Cohort · ${count} candidates (including this)`,
  thisItemSuffix: ' (this)',
  noDiffExtracted: 'No distinguishing claims found in public metadata.',
  declaredByCount: (declared, total) => ` · ${declared} / ${total} candidates declare this`,
  viewClaimSource: 'View claims & sources',
  contextTooltip: (chars, tools) => `Prompt chars: ${chars} · Tools: ${tools}`,
  unknownValue: 'unknown',
  certifiedPill: 'Certified',
  officialPill: 'Official',
  publicClaimHint: excerpt => `Public claim · ${excerpt}`,
  publicToolsSummary: count => `Declared tools · ${count}`,
  maybeBrokenPrefix: 'May be broken · ',
  downloadWindowLabels: {
    observed: 'Full 30-day window',
    partial: 'Partial window since release',
    'before-release': 'Window predates first release',
    missing: 'Download data unavailable',
  },
  scoreHeatLine: (heat, windowLabel) => `Recent heat ${heat === null ? 'pending' : `${heat}/40`} · ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) =>
    `${windowText}${downloads === null ? 'Downloads unknown' : `Downloads ${downloads} · release-adjusted ${adjusted ?? 'pending'}`}`,
  scoreTrustLine: (trust, up, down) =>
    `Community trust ${trust === null ? 'no votes yet' : `${trust}/30 · ▲ ${up} / ▼ ${down}`}`,
  scoreTrustFormula: 'Smoothed as 30 × (up + 2) ÷ (total + 4) when voted. Official & certified badges are shown separately.',
  scoreHealthLine: (health, breakdown) => `Public metadata ${health}/30 · ${breakdown}`,
  scorePenaltyLine: penalty => `Signal penalty −${penalty} (cap 12)`,
  scoreFootnote: 'Total score is shown once a full download window and votes are available.',
  scoreSummary: (health, total) => `Metadata ${health}/30 · ${total === null ? 'Score pending' : `Score ${total}/100`}`,
  linkOfficialDescribe: 'Official describe',
  linkChangelog: 'Changelog',
  linkDiscussion: 'Discussion',
  packageInfoHeading: 'Package Info',
  fieldAuthor: 'Author',
  fieldVersion: 'Indexed version',
  fieldPublished: 'Published',
  fieldCreated: 'First release',
  fieldReleaseCount: 'Releases',
  fieldLicense: 'License',
  fieldUnpackedSize: 'Unpacked size',
  fieldFileCount: 'Files',
  fieldMaintainers: 'Maintainers',
  fieldNode: 'Node.js',
  fieldSystem: 'Platform',
  fieldDependencies: 'npm deps',
  fieldKeywords: 'Keywords',
  fieldMonthlyDownloads: '30d downloads',
  noneValue: 'None',
  notIndexed: 'Not listed',
  sourceRepoLink: 'Source repository',
  screenshotsHeading: 'Screenshots',
  screenshotAlt: name => `Screenshot of ${name}`,
  discussionHeading: 'GitHub Discussions',
  openGithubDiscussion: 'View or join discussion on GitHub',
  noDiscussionIndexed: 'No GitHub discussion indexed yet.',
  noCommentsInSnapshot: 'No comments in snapshot yet.',
  deletedGithubUser: 'Deleted GitHub user',
  repliesSummary: count => `${count} replies`,
  loadingComments: 'Loading GitHub comments…',
  noCommentBody: 'Comment bodies are not in this snapshot. Open GitHub to view.',
  moreComments: remaining => `Show more comments · ${remaining} left`,
  retryComments: 'Retry loading comments',
  commentsLoadFailed: 'Unable to load comment snapshot.',
  installToCoo: 'Install to Coo',
  installToCooTitle: 'Install via Coo (takes effect after restart)',
  installProcessing: 'Installing…',
  installedRestartNote: 'Installed. Restart Coo to take effect.',
  installedLabel: 'Installed',
  installFailed: msg => `Install failed: ${msg}`,
  installConfirmBody: (name, version) => `Install ${name}@${version}? Confirm you trust the publisher. Coo must restart after installation.`,
  installWaitCurrent: 'Please wait for the current installation to finish.',
  installUnconfirmed: 'Coo did not confirm installation.',
  cancelBtn: 'Cancel',
  confirmInstallBtn: 'Confirm Install',
  downloadExtension: 'Download',
  downloadThisVersion: 'Download version',
  downloadUrlPending: 'Archive URL unverified',
  downloading: 'Downloading…',
  savedToBrowser: 'Saved via browser.',
  retryFromNpm: 'Retry from npm',
  releaseHistoryHeading: 'Release History',
  releaseDatePending: 'Date unverified',
  currentIndexedVersion: 'Indexed',
  prereleaseTag: 'Prerelease',
  contractMatches: 'Matches Cortico 0.2.19 contract',
  contractMismatch: 'Does not match Cortico 0.2.19 contract',
  contractPending: 'Cortico contract unverified',
  npmDeprecatedPrefix: msg => `Deprecated on npm · ${msg}`,
  loadingReleases: 'Loading release history…',
  noReleasesInSnapshot: 'No release history in snapshot.',
  releasesTotalNote: count => `${count} releases. Platform and contract notes reflect each version's manifest.`,
  moreReleases: remaining => `Show more releases · ${remaining} left`,
  releasesLoadFailed: 'Failed to load. Collapse and expand to retry.',
  chooseConditionsLegend: 'Filter by features you care about',
  moreFiltersSummary: 'More filters ▾',
  clearSelectedFilters: 'Clear selected',
  noMatchingConditions: 'No extensions match the selected filters',
  collectionHeading: 'Collections',
  zeroExtensions: '0 extensions',
  emptySection: 'No extensions under current filter.',
  collectionBadge: count => `Collection · ${count} similar`,
  expandLabel: 'Expand ▾',
  collapseLabel: 'Collapse ▴',
  listedCount: (shown, total) => `Showing ${shown} / ${total} extensions`,
  perPage: 'Per page',
  layoutLabel: 'Layout',
  layoutGrid: '2-column grid',
  layoutList: 'Single-column list',
  pagerShown: (from, to, total) => `Showing ${from}–${to} of ${total}`,
  prevPage: '‹ Previous',
  nextPage: 'Next ›',
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: remaining => `Show more · ${remaining} left ↓`,
  showMoreCards: remaining => `Show more · ${remaining} left`,
  chooseSectionAria: 'Choose section',
  choosePurposeAria: 'Choose purpose',
  listSeparator: ', ',
  platforms: { darwin: 'macOS', win32: 'Windows', linux: 'Linux', unknown: 'Unknown' },
  sectionNames: {
    fresh: 'New Releases',
    chat: 'Chat & Social',
    media: 'Audio & Media',
    daily: 'Companion & Daily',
    game: 'Games & Fun',
    web_work: 'Productivity & Web',
    infra: 'Models & System',
  },
  shortNavNames: {
    fresh: 'New',
    chat: 'Chat',
    media: 'Media',
    daily: 'Daily',
    game: 'Games',
    web_work: 'Work',
    infra: 'System',
  },
  guidePurposes: {
    join: { name: 'Chat in QQ groups', example: 'Let Coopanion read and reply in QQ groups.' },
    organize: { name: 'Search group chat history', example: 'Find past messages or unpack forwarded threads.' },
    voice: { name: 'Transcribe group voice messages', example: 'Turn incoming voice notes into text.' },
    wechat: { name: 'Chat on WeChat', example: 'Bring daily conversations to WeChat.' },
    together: { name: 'Listen to music together', example: 'Sync playback and chat about the track.' },
    lyrics: { name: 'Follow lyrics while listening', example: 'See current lyrics and talk about them.' },
    'request-song': { name: 'Play a song by name', example: 'Request tracks hands-free in chat.' },
    'read-aloud': { name: 'Read text aloud (TTS)', example: 'Hear replies with your preferred voice.' },
    record: { name: 'Save tasks & schedules', example: 'Keep track of to-dos and deadlines.' },
    remind: { name: 'Scheduled reminders', example: 'Get nudges before class or to drink water.' },
    automate: { name: 'Auto-switch settings on schedule', example: 'Switch models or toggle extensions at night.' },
    weather: { name: 'Check local weather', example: 'Know if you need an umbrella before heading out.' },
    tarot: { name: 'Draw tarot cards', example: 'Daily card draws or guided spreads.' },
    rpg: { name: 'Story & tabletop RPG', example: 'Roll dice and explore interactive stories.' },
    'game-buddy': { name: 'Gaming companion', example: 'Chat about the game or get live commentary.' },
    'web-search': { name: 'Search the web', example: 'Look up facts, pages, and sources online.' },
    office: { name: 'Work with local documents', example: 'Read files, spreadsheets, or generate docs.' },
    model: { name: 'Try other AI models', example: 'Connect external providers or local models.' },
    diagnose: { name: 'Diagnostics & monitoring', example: 'Inspect logs and runtime health.' },
  },
  conditionBundles: {
    official_qq: 'Official API / QR login',
    onebot: 'OneBot bridge',
    chat_history: 'History & forwarded threads',
    voice_stt: 'Voice / STT',
    confirm_send: 'Confirm before send',
    qzone_emoji: 'QZone & stickers',
  },
  plainFeatures: {
    '扫码绑定': 'QR login',
    '发送前确认': 'Confirm before send',
    '聊天历史': 'Chat history',
    '拆解嵌套合并转发': 'Nested forwards',
    '群消息整理': 'Group digest',
    '合并转发': 'Merged forwards',
    '语音转写': 'Voice to text',
    '同步听歌': 'Listen together',
    '歌词': 'Lyrics',
    '音乐队列': 'Music queue',
    '周期提醒': 'Recurring reminders',
    '课表导入': 'Timetable import',
    '日历同步': 'Calendar sync',
  },
};

const ja: Strings = {
  lang: 'ja',
  htmlLang: 'ja',
  locale: 'ja-JP',
  pageTitle: '拡張コンパス · Cortico',
  brandName: '拡張コンパス',
  brandSub: 'Cortico 拡張マーケット',
  primaryNavLabel: 'メインナビゲーション',
  langLabel: '表示言語',
  platformLabel: 'OS',
  hideIncompatible: '非対応を隠す',
  backTopLabel: 'トップへ戻る',
  breadcrumbLabel: '現在位置',
  heroSectionLabel: '拡張を探す',
  heroTitle: 'Coo 拡張を探す',
  heroSub: 'キーワード（例：「カレンダー」「音楽」「QQ」）で検索するか、下のシーンから探せます。',
  searchExpandLabel: '検索を開く',
  searchInputLabel: '拡張を検索',
  searchClearLabel: '検索をクリア',
  orderLabel: '並び替え',
  orderDaily: '日替わり',
  orderDownloads: '月間DL数順',
  orderScore: 'スコア順',
  orderName: '名前順',
  shelfNavLabel: 'カテゴリへ移動',
  footerOfficialIndex: 'Cortico 公式マーケット索引',
  footerNpmNote: 'DL 統計提供: npm',
  closeModal: '閉じる · Esc',
  loadingSnapshot: 'マーケットスナップショットを読み込み中…',
  snapshotFailed: 'スナップショットの読み込みに失敗しました。再読み込みしてください。',
  snapshotStatus: (count, shortDate) => `全 ${count} 件 · 更新 ${shortDate}`,
  snapshotTimeTitle: time => 'スナップショット取得日時: ' + time,
  allExtensions: 'すべての拡張',
  navHome: 'ホーム',
  navRankings: 'ランキング',
  backHome: '← ホームに戻る',
  backPrevious: '← 前のページへ',
  crumbSection: 'カテゴリ',
  crumbSearch: '検索',
  allResults: 'すべての結果',
  matchedResults: '一致した拡張',
  searchPlaceholder: 'キーワード・拡張名・パッケージ名・作者で検索…',
  searchSubmit: '検索',
  searchPageTitle: query => `「${query}」の検索結果`,
  searchPageSub: count => `${count} 件の拡張が見つかりました`,
  sectionPageSub: count => `${count} 件の拡張`,
  freshTitle: '新着',
  freshSub: '公開日時の新しい順',
  authorLabel: '作者',
  authorProfile: 'GitHub プロフィール ↗',
  authorSummary: (author, count) => `${author} · 全 ${count} 件`,
  reportIssue: '問題・競合を報告 ↗',
  liveCommentsLabel: time => '最新スナップショット · 取得 ' + time,
  snapshotCommentsLabel: time => '内蔵スナップショット · 取得 ' + time,
  publicSnapshotFallback: 'GitHub 公開スナップショット',
  sortLabel: '並び替え',
  sortRelevance: '関連順',
  sortDownloads: 'DL数',
  sortScore: 'スコア',
  noResults: '該当する拡張がありません',
  clearSearch: '検索をクリア',
  rankingsTitle: '拡張ランキング',
  rankingsSub: '直近 30 日間の npm ダウンロード数と公開カタログに基づく集計',
  rankingHotTab: '人気ダウンロード',
  rankingRisingTab: '注目の新着',
  rankingHotRule: windowText => `直近 30 日間のダウンロード数順${windowText ? `（${windowText}）` : ''}`,
  rankingRisingRule: days => `直近 ${days} 日以内に公開された拡張を注目度順に表示`,
  rankingEmpty: '現在の条件に一致する拡張がありません。',
  downloadsUnit: n => `${n} DL`,
  risingHeatMain: heat => `注目度 ${heat}`,
  risingDownloadsSub: downloads => `${downloads} DL`,
  rankBadgeAria: rank => `${rank} 位`,
  versionPrefix: version => `v${version}`,
  publishedOn: mmdd => `${mmdd} 公開`,
  votesMeta: (up, down, comments) => `▲ ${up} · ▼ ${down} · コメント ${comments}`,
  viewReplacement: '後継拡張を見る',
  deprecatedPill: '非推奨',
  supersededPill: '後継あり',
  replacementPrefix: id => `後継: ${id}`,
  setupPending: '導入要件は未確認',
  osUnknownShort: 'OS 未判別',
  osPendingShort: 'OS 対応未確認',
  osUnsupportedShort: '選択した OS に非対応',
  originalTextPrefix: '原文 · ',
  translatedTextPrefix: '訳文 · ',
  zhTranslationLabel: '中国語訳',
  viewOriginal: '原文を見る',
  whyHere: '一致した理由',
  publicComparison: '公開仕様の比較',
  comparisonScope: count => `比較対象 · ${count} 件（本項を含む）`,
  thisItemSuffix: '（本項）',
  noDiffExtracted: '公開情報から比較可能な差異は見つかりませんでした。',
  declaredByCount: (declared, total) => ` · ${declared} / ${total} 件に記載あり`,
  viewClaimSource: '根拠と出典を見る',
  contextTooltip: (chars, tools) => `常駐プロンプト文字数 ${chars} · ツール数 ${tools}`,
  unknownValue: '不明',
  certifiedPill: '認証済み',
  officialPill: '公式',
  publicClaimHint: excerpt => `公開記載 · ${excerpt}`,
  publicToolsSummary: count => `公開ツール · ${count} 件`,
  maybeBrokenPrefix: '動作不良の可能性 · ',
  downloadWindowLabels: {
    observed: '30日間の完全データ',
    partial: '公開後の一部期間のみ',
    'before-release': '集計期間が初版より前',
    missing: 'DL データなし',
  },
  scoreHeatLine: (heat, windowLabel) => `注目度 ${heat === null ? '集計中' : `${heat}/40`} · ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) =>
    `${windowText}${downloads === null ? 'DL数不明' : `DL ${downloads} · 平滑化参考 ${adjusted ?? '集計中'}`}`,
  scoreTrustLine: (trust, up, down) =>
    `評価 ${trust === null ? '投票なし' : `${trust}/30 · ▲ ${up} / ▼ ${down}`}`,
  scoreTrustFormula: '投票時は 30 × (賛成 + 2) ÷ (総票数 + 4) で平滑化。公式・認証バッジは別表示。',
  scoreHealthLine: (health, breakdown) => `公開情報 ${health}/30 · ${breakdown}`,
  scorePenaltyLine: penalty => `減点シグナル −${penalty}（上限 12）`,
  scoreFootnote: '完全な集計期間と投票が揃うと総合スコアを表示します。',
  scoreSummary: (health, total) => `情報 ${health}/30 · ${total === null ? 'スコア集計中' : `スコア ${total}/100`}`,
  linkOfficialDescribe: '公式メタ情報',
  linkChangelog: '更新履歴',
  linkDiscussion: 'ディスカッション',
  packageInfoHeading: 'パッケージ情報',
  fieldAuthor: '作者',
  fieldVersion: '索引バージョン',
  fieldPublished: '公開日',
  fieldCreated: '初回公開',
  fieldReleaseCount: 'リリース数',
  fieldLicense: 'ライセンス',
  fieldUnpackedSize: '展開サイズ',
  fieldFileCount: 'ファイル数',
  fieldMaintainers: 'メンテナー',
  fieldNode: 'Node.js',
  fieldSystem: '対応 OS',
  fieldDependencies: 'npm 依存関係',
  fieldKeywords: 'キーワード',
  fieldMonthlyDownloads: '月間 DL',
  noneValue: 'なし',
  notIndexed: '未収録',
  sourceRepoLink: 'ソースリポジトリ',
  screenshotsHeading: 'スクリーンショット',
  screenshotAlt: name => `${name} のスクリーンショット`,
  discussionHeading: 'GitHub ディスカッション',
  openGithubDiscussion: 'GitHub でスレッドを見る・参加する',
  noDiscussionIndexed: 'GitHub ディスカッションは未収録です。',
  noCommentsInSnapshot: 'スナップショットにコメントはありません。',
  deletedGithubUser: '削除された GitHub ユーザー',
  repliesSummary: count => `${count} 件の返信`,
  loadingComments: 'GitHub コメントを読み込み中…',
  noCommentBody: 'コメント本文は未収録です。GitHub でご確認ください。',
  moreComments: remaining => `さらに表示 · 残り ${remaining} 件`,
  retryComments: 'コメントを再読み込み',
  commentsLoadFailed: 'コメントを読み込めませんでした。',
  installToCoo: 'Coo にインストール',
  installToCooTitle: 'Coo でインストール（再起動後に反映）',
  installProcessing: 'インストール中…',
  installedRestartNote: 'インストール完了。Coo を再起動すると有効になります。',
  installedLabel: 'インストール済み',
  installFailed: msg => `インストール失敗: ${msg}`,
  installConfirmBody: (name, version) => `${name}@${version} をインストールしますか？発行元を信頼できるか確認してください。導入後は Coo の再起動が必要です。`,
  installWaitCurrent: '現在のインストール完了をお待ちください。',
  installUnconfirmed: 'Coo からインストール完了の確認がありませんでした。',
  cancelBtn: 'キャンセル',
  confirmInstallBtn: 'インストールする',
  downloadExtension: 'ダウンロード',
  downloadThisVersion: 'この版をDL',
  downloadUrlPending: 'DL URL 未確認',
  downloading: 'ダウンロード中…',
  savedToBrowser: 'ブラウザに保存しました。',
  retryFromNpm: 'npm から再試行',
  releaseHistoryHeading: 'リリース履歴',
  releaseDatePending: '公開日未確認',
  currentIndexedVersion: '現行索引版',
  prereleaseTag: 'プレリリース',
  contractMatches: 'Cortico 0.2.19 契約に適合',
  contractMismatch: 'Cortico 0.2.19 の契約または要件と不一致',
  contractPending: 'Cortico 契約未確認',
  npmDeprecatedPrefix: msg => `npm 非推奨 · ${msg}`,
  loadingReleases: '履歴を読み込み中…',
  noReleasesInSnapshot: '履歴データがありません。',
  releasesTotalNote: count => `全 ${count} バージョン。OS と契約の判定は各版の公開マニフェストに基づきます。`,
  moreReleases: remaining => `さらに表示 · 残り ${remaining} 件`,
  releasesLoadFailed: '読み込みに失敗しました。閉じて再度開いてください。',
  chooseConditionsLegend: '重視する条件で絞り込み',
  moreFiltersSummary: 'その他の条件 ▾',
  clearSelectedFilters: '選択をクリア',
  noMatchingConditions: '選択した条件に一致する拡張がありません',
  collectionHeading: '同種コレクション',
  zeroExtensions: '0 件',
  emptySection: '現在の条件に一致する拡張はありません。',
  collectionBadge: count => `コレクション · ${count} 件`,
  expandLabel: '展開 ▾',
  collapseLabel: '閉じる ▴',
  listedCount: (shown, total) => `${shown} / ${total} 件を表示`,
  perPage: '表示件数',
  layoutLabel: 'レイアウト',
  layoutGrid: '2列グリッド',
  layoutList: '1列リスト',
  pagerShown: (from, to, total) => `${from}–${to} 件を表示（全 ${total} 件）`,
  prevPage: '‹ 前へ',
  nextPage: '次へ ›',
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: remaining => `さらに表示 · 残り ${remaining} 件 ↓`,
  showMoreCards: remaining => `さらに表示 · 残り ${remaining} 件`,
  chooseSectionAria: 'カテゴリを選択',
  choosePurposeAria: '用途を選択',
  listSeparator: '、',
  platforms: { darwin: 'macOS', win32: 'Windows', linux: 'Linux', unknown: '不明' },
  sectionNames: {
    fresh: '新着',
    chat: 'チャット・SNS',
    media: '音声・音楽・動画',
    daily: 'コンパニオン・日常',
    game: 'ゲーム・エンタメ',
    web_work: '効率化・Web・事務',
    infra: 'モデル・システム',
  },
  shortNavNames: {
    fresh: '新着',
    chat: 'チャット',
    media: '音楽・音声',
    daily: '日常',
    game: 'ゲーム',
    web_work: '効率',
    infra: 'システム',
  },
  guidePurposes: {
    join: { name: 'QQ グループで一緒にチャット', example: 'Coopanion にグループで会話してもらいます。' },
    organize: { name: 'グループ履歴を検索・整理', example: '過去ログを探したり、転送スレッドを展開します。' },
    voice: { name: '音声メッセージを文字起こし', example: '届いたボイスメッセージをテキストで確認。' },
    wechat: { name: 'WeChat でチャット', example: '普段の会話を WeChat に接続します。' },
    together: { name: '一緒に音楽を聴く', example: '同期再生しながら曲の感想を話せます。' },
    lyrics: { name: '歌詞を見ながら聴く', example: '今流れている歌詞を確認しながら会話。' },
    'request-song': { name: '曲名でリクエスト再生', example: '聴きたい曲を伝えるだけで再生します。' },
    'read-aloud': { name: 'テキストを読み上げる (TTS)', example: '好みの声で返答を聴けます。' },
    record: { name: 'タスク・予定を記録', example: '締切や ToDo をサッとメモします。' },
    remind: { name: '時間になったらリマインド', example: '授業前や水分補給の合図をお知らせ。' },
    automate: { name: '時刻で設定を自動切替', example: '夜間にモデル変更や拡張のオンオフを自動化。' },
    weather: { name: '今日の天気をチェック', example: '出かける前に傘が必要か確認できます。' },
    tarot: { name: 'タロットを引く', example: '今日の1枚引きやスプレッドで気分転換。' },
    rpg: { name: 'TRPG・ストーリー体験', example: 'ダイスを振って物語を一緒に進めます。' },
    'game-buddy': { name: 'ゲームのお供にする', example: 'プレイ中のゲームについて話したり実況したり。' },
    'web-search': { name: 'Web 検索で調べる', example: '最新情報や出典をオンラインで調査します。' },
    office: { name: 'ローカル文書を扱う', example: 'ファイル読み込み・表整理・資料作成。' },
    model: { name: '別の AI モデルを試す', example: '他社プロバイダやローカルモデルを接続。' },
    diagnose: { name: '診断・状態チェック', example: 'ログや稼働状況を確認して問題を特定。' },
  },
  conditionBundles: {
    official_qq: '公式API / QRログイン',
    onebot: 'OneBot ブリッジ',
    chat_history: '履歴検索・転送展開',
    voice_stt: '音声 / 文字起こし',
    confirm_send: '送信前確認',
    qzone_emoji: 'QZone・スタンプ',
  },
  plainFeatures: {
    '扫码绑定': 'QRログイン',
    '发送前确认': '送信前確認',
    '聊天历史': '履歴検索',
    '拆解嵌套合并转发': '多重転送展開',
    '群消息整理': 'グループ要約',
    '合并转发': 'まとめ転送',
    '语音转写': '音声文字起こし',
    '同步听歌': '一緒に聴く',
    '歌词': '歌詞表示',
    '音乐队列': '再生キュー',
    '周期提醒': '繰り返し通知',
    '课表导入': '時間割インポート',
    '日历同步': 'カレンダー同期',
  },
};

const TABLES: Record<Lang, Strings> = { zh, 'zh-Hant': zhHant, en, ja };

export function getStrings(lang?: string | null): Strings {
  return TABLES[resolveLang(lang)];
}

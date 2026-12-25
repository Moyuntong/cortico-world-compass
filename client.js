// data/author-picks.json
var author_picks_default = [];

// src/compass/collections.ts
var authorPicks = author_picks_default;
var eligible = (pkg) => !pkg.signals.some((s2) => s2.label === "\u5DF2\u5F03\u7528" || s2.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
function curated(packages, list = authorPicks) {
  const byId = new Map(packages.filter(eligible).map((pkg) => [pkg.id, pkg]));
  const seen = /* @__PURE__ */ new Set();
  return list.flatMap(({ id, reason }, index) => {
    const pkg = byId.get(id);
    if (!pkg || seen.has(id) || !reason?.trim()) return [];
    seen.add(id);
    return [{ pkg, reason: reason.trim(), rank: index + 1 }];
  });
}
function footprint(pkg) {
  const { toolTokens, envPromptTokens } = pkg.context;
  if (toolTokens == null || envPromptTokens == null || !Number.isSafeInteger(toolTokens) || !Number.isSafeInteger(envPromptTokens) || toolTokens < 0 || envPromptTokens < 0) return null;
  const total = toolTokens + envPromptTokens;
  return Number.isSafeInteger(total) ? total : null;
}
function lightest(packages) {
  return packages.flatMap((pkg) => {
    const tokens = footprint(pkg);
    return eligible(pkg) && pkg.kind === "world" && !pkg.tags.includes("high-cost") && tokens !== null && tokens > 0 && (pkg.context.tools ?? 0) > 0 ? [{ pkg, tokens }] : [];
  }).sort((a, b) => a.tokens - b.tokens || a.pkg.id.localeCompare(b.pkg.id)).map((entry, i) => ({ ...entry, rank: i + 1 }));
}

// src/compass/evidence.ts
function withoutSupportContacts(text) {
  return text.replace(/https?:\/\/(?:qm\.qq\.com|qun\.qq\.com|jq\.qq\.com)\/[^\s)）>]+/gi, "").replace(/(?:反馈|联系|交流群|交流|讨论|支持)[：:\s]*(?:QQ\s*群|群)[：:\s]*\d{5,}/gi, "").replace(/(?:QQ\s*(?:交流|反馈|讨论)?群|交流群)[：:\s]*[「“`]?\d{5,}[」”`]?/gi, "");
}
var discoveryRules = [
  ["\u5FAE\u4FE1\u7FA4\u804A", /(?<!企业)微信(?:私聊和|单聊和|私聊与|私聊、)?群聊|接入微信群|wechat (?:group|group chat)s?/i, /(?<!企业)微信.{0,4}群|群聊.{0,5}(?<!企业)微信|wechat groups?/i],
  ["\u5FAE\u4FE1\u804A\u5929\u63A5\u5165", /(?<!企业)微信(?:私聊|群聊|(?:里|上)[^。、]{0,12}(?:聊天|私聊|收发)|.{0,8}接到桌宠)|(?:wechat|clawbridge|clawbot)_send\b|wechat.{0,32}read chats/i, /(?<!企业)微信|wechat|weixin/i],
  ["\u4E00\u8D77\u542C\u6B4C", /music_(?:listen|now|watch)|一起听歌|同步听歌|听歌搭子|陪你听歌/i, /听(?:个|首|一首|一下|点)?歌|一起听|陪听|听搭子|陪我听|同步听/i],
  ["\u97F3\u4E50\u70B9\u64AD", /说歌名就(?:搜|直接放歌)|查歌、点歌|点歌队列|music_queue|netease_play/i, /点歌|播歌|放歌|放音乐|播放音乐/i],
  ["\u5F85\u529E\u8BB0\u5F55", /\b(?:qqd_add|todo_(?:add|create))\b|记录待办|待办(?:清单|记录)|classify QQ group messages.{0,60}(?:into todo|to todo)/i],
  ["\u5BFC\u51FA\u5230\u98DE\u4E66", /(?:导出|写入|同步|发送).{0,10}(?:飞书|lark)|\b(?:lark|feishu)_(?:export|sync)\b/i],
  ["\u8DD1\u56E2\u4E0E\u684C\u6E38", /跑团|桌游|掷骰|\b(?:dnd|roll_dice)\b/i, /跑(?:个|一场)?团|掷骰|桌游/i],
  ["\u6E38\u620F\u966A\u4F34\u4E0E\u52A9\u624B", /游戏陪伴|游戏助手|游戏陪玩|陪(?:你|我)玩游戏|game assistant/i],
  ["\u8BB0\u5FC6\u7BA1\u7406", /记忆管理|记忆检索|memory_(?:search|save|read)/i],
  ["\u5929\u6C14\u67E5\u8BE2", /天气预报|查询天气|实时天气|weather_(?:forecast|now)/i, /天气|带伞|气温|会下雨|下雨吗|天气预报|\bweather\b/i],
  ["\u5854\u7F57\u5360\u535C", /塔罗占卜|韦特塔罗|韦特牌|tarot_draw/i, /塔罗|\btarot\b|(?:每日|每天|今天).{0,8}抽.{0,4}(?:一张)?牌/i],
  ["\u6587\u6863\u4E0E\u8868\u683C", /文档处理|办公文档|电子表格|(?:excel|office)_(?:read|write)/i],
  ["\u4E0A\u4E0B\u6587\u7BA1\u7406", /上下文压缩|上下文优化|context_(?:compact|compress)/i],
  ["\u8FD0\u884C\u8BCA\u65AD", /运行诊断|诊断工具|运行状态检查|\bdiagnostic/i],
  ["\u8BED\u97F3\u5408\u6210", /语音合成|文字转语音|text.to.speech|\btts\b/i, /语音合成|(?:把)?文字.{0,5}(?:念|读)出来|文字转语音|\btts\b/i],
  ["\u56FE\u50CF\u751F\u6210", /图像生成|生成(?:一张)?(?:图片|图像)|文生图|\b(?:image_generate|draw_image|imggen_draw)\b|text.to.image/i, /(?:画|生成|做)(?:一)?(?:张|幅|个)?(?:图|图片)|生图|绘图|图像生成/i],
  ["\u89C6\u9891\u966A\u770B", /陪看|陪(?:我|你|着)?看片|陪(?:我|你|着)?看(?:B\s*站)?视频|共同观影|bvp_watch_now/i, /陪看|陪(?:我|你|着)?看/i],
  ["\u7F51\u9875\u641C\u7D22", /\b(?:web_search|browser_search|ego_search|search_web)\b|网页搜索|联网搜索|搜索引擎|web search/i, /网页搜索|搜网页|上网查|联网搜索|搜索网页|web search/i],
  ["\u6D4F\u89C8\u7F51\u9875", /\b(?:browser_(?:open|navigate|fetch|read)|ego_(?:open|navigate|read)|web_(?:open|fetch))\b|打开网页|网页浏览|读取网页|浏览任意网页|浏览网页/i, /浏览器|浏览网页|打开网页|\bbrowser\b/i],
  ["QQ \u7FA4\u6D88\u606F\u6574\u7406", /群消息整理|群消息摘要|classify QQ group messages|\bqqd_(?:add|list)\b/i, /\bqq\b.*(?:整理|分类|摘要|总结).{0,5}(?:群)?消息|\bqq\b.*(?:群)?消息.{0,5}(?:整理|分类|摘要|总结)/i],
  ["QQ \u804A\u5929\u5386\u53F2", /\bqq_history\b|聊天历史|查找(?:旧|历史)消息|\b(?:qq\w*|onebot)_(?:read|grep)_history\b/i, /\bqq\b.*(?:聊天历史|历史消息|旧消息|旧信息|聊天记录)/i],
  ["QQ \u5408\u5E76\u8F6C\u53D1", /合并转发|\bqq\w*_forward_by_id\b|\bqq_forward_by_id\b/i, /\bqq\b.*(?:转发消息|合并转发)/i],
  ["QQ \u7FA4\u804A\u63A5\u5165", /(?:接入|连接|接任意|通过)\s*(?:QQ\s*群|QQ\s*官方机器人|OneBot\s*v?11)|连接\s*(?:NapCat|SnowLuma)|QQ\s*群(?:聊)?[^。\n]{0,20}(?:收发|接收|发送)消息|QQ group and private chats through|\b(?:qqbot|qqofficial)_send_message\b|\bonebot_call\b/i, /\bqq\b|onebot|napcat/i],
  ["\u8BED\u97F3\u8F6C\u5199", /语音转写|语音识别|(?:语音|音频|录音)(?:转换为|转换成|转成|转为|变成|转)(?:文字|文本)|把(?:群)?语音变成文字|speech[ -]to[ -]text|(?:audio|voice|speech)[_a-z]*_transcribe|transcribe[_ ](?:qq|audio)/i, /识别语音|语音[\s-]*(?:转写|识别)|(?:语音条?|音频|录音).{0,16}(?:转|变成|变为|变)[\s]*(?:成|为)?[\s]*(?:文字|文本)|(?:语音条?|录音|音频).{0,10}(?:出|生成|加)(?:个)?字幕|听写|speech[ -]to[ -]text|\basr\b/i],
  ["\u65E5\u7A0B\u7BA1\u7406", /记录(?:待办|日程)|管理日程|日程(?:管理|与便签)|待办事项|calendar_(?:create|add)|todo_(?:add|create)|日历(?:提醒|同步)/i, /管理日程|记录日程|日程管理|待办事项/i],
  ["\u65E5\u7A0B\u63D0\u9192", /日程提醒|定时提醒|周期提醒|循环提醒|重复提醒|课表导入|导入课表|timetable_import|reminder_(?:add|create)/i, /日程提醒|定时提醒|周期提醒|重复提醒|闹钟|提醒我/i]
];
function requestedEvidence(query) {
  return discoveryRules.flatMap(([label, , request]) => request?.test(query) ? [label] : []);
}
function discoveryEvidence(item) {
  const description = withoutSupportContacts(item.description);
  const tools = item.tools ?? [];
  return discoveryRules.flatMap(([label, pattern]) => {
    const tool = label === "\u5FAE\u4FE1\u804A\u5929\u63A5\u5165" ? tools.find((tool2) => /^(?:wechat|clawbridge|clawbot)_send$/.test(tool2.name)) : label === "QQ \u7FA4\u804A\u63A5\u5165" ? tools.find((tool2) => /^(?:onebot_call|snowluma_call|(?:qqbot|qqofficial)_send_message)$/.test(tool2.name)) ?? tools.find((tool2) => /^(?:qq_send|qqbot_send)$/.test(tool2.name) && tools.some((other) => /^(?:qq_inbox|qq_access|qqbot_group)$/.test(other.name))) : tools.find((tool2) => pattern.test(tool2.name) || pattern.test(tool2.description));
    if (tool) return [{ label, excerpt: tool.name, source: "\u5DE5\u5177\u58F0\u660E" }];
    const excerpt = description.split(/[。；;，,\n]/).filter((line) => !(label === "QQ \u7FA4\u804A\u63A5\u5165" && /需.{0,12}(?:安装|配合|依赖)|依赖.{0,12}(?:插件|扩展)|配合.{0,12}(?:插件|扩展)|对接.{0,12}(?:插件|扩展)/i.test(line)) && !/不支持|尚未支持|(?:不能|不会|无法|仅计划)(?:接入|连接|转写|识别)|does not support|not supported/i.test(line)).map((line) => line.match(pattern)?.[0]).find(Boolean);
    return excerpt ? [{ label, excerpt, source: "\u4F5C\u8005\u7B80\u4ECB" }] : [];
  });
}
var qqPurposes = [
  { id: "bridge", title: "\u7FA4\u804A\u63A5\u5165", titleEn: "Group chat integration" },
  { id: "voice", title: "\u8BED\u97F3\u8F6C\u5199\u4E0E\u8BED\u97F3\u5DE5\u5177", titleEn: "Transcription and voice tools" },
  { id: "messages", title: "\u6574\u7406\u6D88\u606F\u3001\u67E5\u5386\u53F2\u4E0E\u8BFB\u8F6C\u53D1", titleEn: "Message organization, history and forwards" },
  { id: "extras", title: "\u8868\u60C5\u3001\u7A7A\u95F4\u4E0E\u5176\u4ED6 QQ \u80FD\u529B", titleEn: "Stickers, Qzone and other QQ tools" },
  { id: "unverified", title: "QQ \u76F8\u5173\uFF0C\u7528\u9014\u5F85\u6838\u5B9E", titleEn: "QQ-related, purpose unverified" }
];
function qqPurposeGroups(packages) {
  const classified = packages.map((item) => {
    const evidence = discoveryEvidence(item).map((feature) => feature.label);
    const identity = item.id + " " + item.name;
    const tools = (item.tools ?? []).map((tool) => tool.name).join(" ");
    const description = withoutSupportContacts(item.description);
    const qq = evidence.some((label) => label.startsWith("QQ ")) || item.tags.includes("qq") || /(?:^|[-_\s])qq(?:[-_\s]|bot|$)|onebot|napcat|qzone/i.test(identity) || /(?:^|\s)(?:qq(?:bot|official|d)?_|onebot_|qzone_)/i.test(tools) || /(?:接入|对接|兼容|发送到|读写)\s*(?:QQ(?:\s*群)?|OneBot|NapCat)|(?:QQ\s*群|OneBot).{0,10}(?:收发|桥接|消息|联动)/i.test(description);
    if (!qq) return { item, groups: [] };
    const groups = [
      evidence.includes("QQ \u7FA4\u804A\u63A5\u5165") ? "bridge" : "",
      evidence.includes("\u8BED\u97F3\u8F6C\u5199") || /qq[_-]audio|语音通话|QQ.{0,5}语音|sovits_speak/i.test(tools + " " + description) ? "voice" : "",
      evidence.some((label) => ["QQ \u7FA4\u6D88\u606F\u6574\u7406", "QQ \u804A\u5929\u5386\u53F2", "QQ \u5408\u5E76\u8F6C\u53D1"].includes(label)) ? "messages" : "",
      /表情包|QQ\s*空间|qzone|stickers?_|qq_initiative|social_pending/i.test(tools + " " + description) ? "extras" : ""
    ];
    return { item, groups: [groups.find(Boolean) ?? "unverified"] };
  });
  return qqPurposes.map((purpose) => ({ ...purpose, packages: classified.filter((row) => row.groups.includes(purpose.id)).map((row) => row.item) }));
}
var featureRules = [
  ["QQ \u5B98\u65B9\u673A\u5668\u4EBA\u63A5\u53E3", /QQ\s*官方机器人|QQ\s*官方(?:开放平台|机器人接口)|official QQ bot/i],
  ["OneBot \u6865\u63A5", /OneBot(?:\s*v?11)?|NapCat|SnowLuma/i],
  ["\u626B\u7801\u7ED1\u5B9A", /扫码(?:新建并)?绑定|扫码新建/i],
  ["\u53D1\u9001\u524D\u786E\u8BA4", /draft.and.confirm|发送前确认|先出草稿|\b(?:qq\w*|onebot)_confirm(?:_send)?\b/i],
  ["\u804A\u5929\u5386\u53F2", /(?:read|grep)_history|历史查找|聊天历史/i],
  ["\u7FA4\u804A\u56DB\u6863", /群聊四档/i],
  ["\u6307\u5B9A\u76EE\u5F55\u8BFB\u53D6\u672C\u5730\u8D44\u6E90", /本地资源限于指定目录/i],
  ["\u6309\u529F\u80FD\u9996\u6B21\u6388\u6743", /每个功能第一次使用前都要单独征求/i],
  ["\u63D2\u4EF6\u5F0F\u529F\u80FD\u6269\u5C55", /插件宿主 API|供功能包.{0,16}按需挂载/i],
  ["\u6309\u914D\u7F6E\u7981\u7528\u52A8\u4F5C", /按配置禁用 action/i],
  ["\u62C6\u89E3\u5D4C\u5957\u5408\u5E76\u8F6C\u53D1", /(?:嵌套|一层层拆).{0,18}(?:转发|展开|到底)/i],
  ["\u6D41\u5F0F\u56DE\u590D", /流式回复|(?:qqbot|qqofficial)_stream_message/i],
  ["\u53D1\u9001\u540E\u989D\u5EA6\u56DE\u6267", /每次发送的回执写明还剩多少/i],
  ["\u7FA4\u804A\u6A21\u5F0F", /群聊四档|群聊模式/i],
  ["\u5A92\u4F53\u53D1\u9001", /send_media|发送图片、语音|语音发送/i],
  ["\u5408\u5E76\u8F6C\u53D1", /合并转发|forward_by_id/i],
  ["QQ \u7A7A\u95F4", /QQ\s*空间|\bqzone\w*/i],
  ["\u8BED\u97F3\u8F6C\u5199", /语音转写|audio_transcribe/i],
  ["\u8BED\u97F3\u901A\u8BDD", /语音通话|phone_answer/i],
  ["\u8868\u60C5\u5305", /表情包|sticker_(?:pick|curate|send)/i],
  ["\u7FA4\u6D88\u606F\u6574\u7406", /classify QQ group messages|群消息整理|\bqqd_add\b/i],
  ["\u7FA4\u804A\u98CE\u683C\u7EDF\u8BA1", /说话方式|style_scan/i],
  ["\u4E3B\u52A8\u53D1\u8D77\u5BF9\u8BDD", /主动向好友|qq_initiative_send/i],
  ["\u597D\u53CB\u7533\u8BF7\u4E0E\u7FA4\u9080\u8BF7", /好友申请、群邀请|social_pending/i],
  ["\u540C\u6B65\u542C\u6B4C", /一起听歌|同步播放|共同收听|listen together/i],
  ["\u6B4C\u8BCD", /歌词|(?:^|_)lyrics/i],
  ["\u97F3\u4E50\u961F\u5217", /播放队列|点歌队列|music_queue|queue_song/i],
  ["\u672C\u5730\u97F3\u6E90", /本地音源|本地音乐|本地音频文件/i],
  ["\u65E5\u5386\u540C\u6B65", /日历同步|CalDAV|Google Calendar|Outlook Calendar/i],
  ["\u5468\u671F\u63D0\u9192", /周期提醒|循环提醒|重复提醒|recurring reminder/i],
  ["\u8BFE\u8868\u5BFC\u5165", /课表导入|导入课表|timetable_import/i],
  ["\u8BED\u97F3\u5408\u6210", /GPT.SoVITS|语音合成|text.to.speech/i],
  ["\u901A\u7528\u52A8\u4F5C\u8C03\u5EA6", /通用 (?:action|dispatcher)|\bonebot_call\b|\bsnowluma_call\b/i]
];
function comparisonEvidence(item) {
  const tools = item.tools?.map((tool) => tool.name) ?? null;
  const description = withoutSupportContacts(item.description);
  const text = [description, ...tools ?? []].join(" ");
  const features = featureRules.flatMap(([label, regex]) => {
    const excerpt = text.match(regex)?.[0];
    return excerpt ? [{ label, excerpt }] : [];
  });
  return { features, tools };
}
function qqRole(item) {
  const identity = item.id.split("/").at(-1) ?? item.id;
  const description = withoutSupportContacts(item.description);
  const tools = item.tools?.map((tool) => tool.name).join(" ") ?? "";
  const qqRelated = /\bqq|onebot|napcat|snowluma|qzone/i.test(identity + " " + description);
  if (!qqRelated) return null;
  if (/QQ\s*官方机器人|QQ\s*官方(?:开放平台|机器人接口)|official QQ bot/i.test(description) || /qq-official|qqbot-feibi/.test(identity)) return "QQ \u5B98\u65B9\u63A5\u53E3";
  if (/\b(?:qqbot|qqofficial)_send_(?:message|media)\b/i.test(tools) && /扫码|绑定|gateway/i.test(description)) return "QQ \u673A\u5668\u4EBA\u63A5\u5165";
  if (/^cortico-world-(?:qq(?:2|-final(?:-beta)?|-lite|-better(?:-alont1)?|-promax(?:-kpect)?|-all)?|onebot(?:-bridge)?|snowluma)$/.test(identity) || /\b(?:onebot|snowluma)_call\b/i.test(tools)) return "OneBot\uFF0FQQ \u6865\u63A5";
  if (/\b(?:qq_(?:audio|forward_read|initiative|sticker)|qqd_|qzone_|phone_answer|social_pending)/i.test(tools) || /qzone|qq-digest|sticker-album|qq-persona|style-miner/.test(identity) || /(?:需|配合|借)(?:要先装|使用)?\s*(?:Coo\w*\s*)?(?:官方\s*)?QQ\s*(?:群聊)?插件/i.test(description)) return "QQ \u4E13\u9879\u80FD\u529B";
  return null;
}
function compareEvidence(entries) {
  const counts = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    for (const feature of entry.evidence.features) {
      counts.set(feature.label, (counts.get(feature.label) ?? 0) + 1);
    }
  }
  const covered = entries.filter((entry) => entry.evidence.features.length > 0).length;
  return entries.map((entry) => ({
    ...entry,
    relative: {
      cohortSize: entries.length,
      covered,
      peers: entries.map((peer) => ({ id: peer.id, name: peer.name })),
      features: entry.evidence.features.map((feature) => ({
        ...feature,
        declaredBy: counts.get(feature.label),
        claims: entries.flatMap((peer) => {
          const claim = peer.evidence.features.find((candidate) => candidate.label === feature.label);
          return claim ? [{ id: peer.id, name: peer.name, excerpt: claim.excerpt }] : [];
        })
      })).sort((a, b) => a.declaredBy - b.declaredBy).filter((feature, index, features) => covered >= 2 && feature.declaredBy < covered && features.findIndex((other) => other.excerpt === feature.excerpt) === index)
    }
  }));
}

// src/compass/catalog-index.ts
var key = (s2) => s2.normalize("NFKC").toLowerCase().trim().replace(/\s+/gu, " ");
var normalized = (s2) => key(s2).replace(/[\s_-]+/gu, " ");
var atoms = (s2) => key(s2).match(/[\p{Script=Han}]{2,}|[a-z0-9]{2,}/gu) ?? [];
var segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", { granularity: "word" }) : void 0;
function document2(item) {
  const names = [item.id, item.name, ...item.titles ?? [], item.id.split("/").at(-1)].map(normalized);
  const keywords = item.metadata?.keywords ?? [];
  const metadata = normalized([...item.tags, ...keywords, item.metadata?.author ?? "", ...item.metadata?.maintainers ?? []].join(" "));
  const body = normalized([
    withoutSupportContacts(item.description),
    ...(item.tools ?? []).map((t) => t.name + " " + t.description),
    ...item.events ?? [],
    ...item.knowledge?.version === item.version ? [...item.knowledge.actions.map((a) => a.text), ...item.knowledge.contracts?.flatMap((c) => c.summaries ?? []) ?? []] : []
  ].join(" "));
  return { item, names, metadata, body };
}
var documents = /* @__PURE__ */ new WeakMap();
function searchFields(item) {
  let fields = documents.get(item);
  if (!fields) documents.set(item, fields = document2(item));
  return fields;
}
var indices = /* @__PURE__ */ new WeakMap();
function catalogIndex(catalog) {
  let index = indices.get(catalog.packages);
  if (!index) indices.set(catalog.packages, index = buildIndex(catalog.packages));
  return index;
}
function buildIndex(items) {
  const ids = /* @__PURE__ */ new Map();
  const titles = /* @__PURE__ */ new Map();
  const tokens = /* @__PURE__ */ new Set();
  const roots = /* @__PURE__ */ new Set();
  const identities = /* @__PURE__ */ new Set();
  const providers = /* @__PURE__ */ new Set();
  const occurrences = /* @__PURE__ */ new Map();
  const overlaps = /* @__PURE__ */ new Map();
  for (const item of items) {
    ids.set(key(item.id), item);
    titles.set(key(item.name), item.name.trim());
    const title = atoms(item.name);
    const slug = item.id.split("/").at(-1).replace(/^[^-]+-(?:world|provider|bot|persona)-/i, "");
    const parts = atoms(slug);
    if (parts.length === 1) roots.add(parts[0]);
    identities.add(key(item.name));
    identities.add(key(slug));
    for (const word of /* @__PURE__ */ new Set([...title, ...parts])) {
      if (word.length < 2 || word.length > 64) continue;
      tokens.add(word);
      if (item.kind === "provider" && word === parts[0]) providers.add(word);
      if (!/^[a-z][a-z0-9]+$/.test(word)) continue;
      occurrences.set(word, (occurrences.get(word) ?? 0) + 1);
      for (const part of new Set(title)) {
        if (!/\p{Script=Han}/u.test(part)) continue;
        let votes = overlaps.get(word);
        if (!votes) overlaps.set(word, votes = /* @__PURE__ */ new Map());
        votes.set(part, (votes.get(part) ?? 0) + 1);
      }
    }
  }
  const canonical = /* @__PURE__ */ new Map();
  for (const [word, votes] of overlaps) {
    const [winner, runnerUp] = [...votes].sort((a, b) => b[1] - a[1]);
    if (winner && roots.has(word) && !titles.has(word) && titles.has(winner[0]) && winner[1] >= 2 && winner[1] / occurrences.get(word) >= 0.6 && winner[1] > (runnerUp?.[1] ?? 0)) {
      canonical.set(word, winner[0]);
      identities.add(winner[0]);
    }
  }
  return { ids, titles, tokens, providers, canonical, identities };
}
function termsFor(text) {
  const plain = normalized(text);
  const terms = /* @__PURE__ */ new Set();
  for (const { segment, isWordLike } of segmenter?.segment(plain) ?? []) {
    if (isWordLike && segment.length >= 2) terms.add(segment);
    if (terms.size >= 18) break;
  }
  for (const atom of atoms(plain)) {
    if (atom.length <= 60) terms.add(atom);
    if (/^\p{Script=Han}/u.test(atom)) {
      const chars = Array.from(atom);
      for (let i = 1; i < chars.length && terms.size < 32; i++) terms.add(chars[i - 1] + chars[i]);
    }
    if (terms.size >= 32) break;
  }
  return [...terms].slice(0, 32);
}

// src/compass/intent.ts
var MAX_NEEDS = 8;
var strong = /[,，。;；、\n!?！？]+|还能|以及|并且|还有|(?:也|还)(?:想(?:要)?|要|需要)|或者|顺便|另外|然后(?:再)?|再帮我|同时(?:也)?(?:想|要)|\s+(?:and|or|plus)\s+/i;
var light = /(?:省|少|低|别.*费|不想.*花).{0,12}token|轻量|上下文.*轻|low.token/i;
var windowsPlatform = /(?<![\w-])win(?:dows)?(?:\s*\d+(?:\.\d+)*)?(?![\w-])/i;
var platformPrefix = new RegExp(
  String.raw`^(?:我在用|我用?的?(?:电脑)?(?:系统)?是?|我想用|支持|系统是|在|想用|适用|用|只用)?\s*` + String.raw`(?:${windowsPlatform.source}|(?:mac(?:\s*os)?|linux|苹果电脑)(?:\s*\d+(?:\.\d+)*)?)` + String.raw`\s*(?:(?:32|64)\s*位)?\s*(?:(?:的\s*)?(?:系统|电脑|端|版本?))?\s*(?:上|下)?\s*(?:的|运行|用$)?\s*`,
  "i"
);
function filler(text) {
  const question = text.replace(/\s+/gu, "").replace(/^(?:(?:请问|请|再|并|顺便|然后|分别|帮我|告诉我|你|我|应该|该|要|去|可以|能|在|到|怎么|如何|的|里|上)|(?:官方)?(?:拓展|扩展|插件)?市场[里上中]?)*/u, "");
  if (/^(?:搜(?:索)?|查找|安装)(?:什么|哪些|哪个|啥)(?:完整的?)?(?:包名|名称|名字|关键字|关键词|扩展|插件)?(?:呢|啊|吗)?$/u.test(question)) return true;
  if (/^(?:还?(?:得|要|需要))?准备(?:什么|哪些|啥)(?:东西|条件|材料)?(?:呢|啊|吗)?$/u.test(question)) return true;
  if (!question && /告诉我/u.test(text)) return true;
  return !text.replace(/请问|请|帮我|可以|想要|我需要|我想|我|想|找一下|帮忙|推荐|能不能|有没有|一个|一下|接入|连接|扩展|插件|需要|最好|谢谢|你好|大肥鱼?|coo|同时|都要|都行|能|的|吗|支持|给我|\s/gi, "");
}
var idPattern = /^(?:@[\w.-]+\/)?(?:cortico|coopani|coopanion|coo)-(?:world|bot|provider|persona)-[\w.-]+$/i;
var restrictions = [
  { pattern: /(?:只要|只找|只看|仅限|必须是)官方(?:的|扩展|插件)?|(?:不要|不用|排除|不想用|不接受)第三方(?!(?:的)?(?:协议|接口|API))(?:的)?(?:扩展|插件)?/i, label: "\u4EC5\u5B98\u65B9", pass: (p) => p.score.official },
  { pattern: /(?:不要|别推荐|不能用|不用|排除|不想用|不接受)(?:走|使用)?(?:非官方(?:协议|接口|API)?|第三方(?:的)?(?:协议|接口|API))/i, label: "\u6392\u9664\u975E\u5B98\u65B9\u534F\u8BAE\u6807\u7B7E", pass: (p) => !p.tags.includes("unofficial-api") },
  { pattern: /(?:不要|别推荐|不能用|不用|排除|不想用|不接受)高权限/i, label: "\u6392\u9664\u9AD8\u6743\u9650\u6807\u7B7E", pass: (p) => !p.tags.includes("unsafe") },
  { pattern: /(?:不要|别推荐|不用|无需|不想|不需要)(?:配置|提供|填|用)?\s*(?:api\s*key|密钥)/i, label: "\u6392\u9664\u5DF2\u6807\u660E\u9700\u5BC6\u94A5\u7684\u6269\u5C55", pass: (p) => !p.tags.includes("requires-key") && !p.setup.some((row) => /密钥/.test(row.label)) }
];
function searchRestrictions(query) {
  return restrictions.filter((rule) => rule.pattern.test(query));
}
var isPackageId = (text) => idPattern.test(text);
function wantsLight(query) {
  return light.test(query);
}
var leading = /^(?:(?:麻烦|如果|请问|请|可不可以|能不能|有没有|如何|怎么|可以|能否|能|帮忙|帮我|给我|推荐|介绍|查一下|找一下|搜一下|搜索|找|安装|装|一个|一款|一下|想要|想让|想用|想|我有|我希望|我|只想|同时|需要|希望|要|让|大肥鱼?|桌宠|机器人|接入|接到|接上|接通|对接|连接|接|连|绑定|支持|使用|用|在|比较|对比|个|的)|(?:coo|please|i want|to|connect|integrate|with|add)\b)\s*/i;
var trailing = /\s*(?:(?:这个|这款|那个)(?:插件|扩展)|都(?:能|可以)?用|也想(?:接入)?|也要|的?(?:插件|扩展|拓展)|登录|登陆|(?:里(?:面)?|上|来)?(?:[和跟与](?:我|大肥鱼?|桌宠|coo))?(?:聊天|(?:收发|发送|发)消息)|上|里|的|吗|吧|呢|一下|的?\s*(?:api\s*key|大?模型))$/i;
var excluded = /^(?:我)?(?:不要|不用|排除|不想|不需要|不接入|别推荐|不要推荐)\s*(?:接入|连接|用)?\s*/;
var named = (index, text) => index.titles.has(key(text)) || index.ids.has(key(text)) || isPackageId(text);
var recognized = (index, text) => named(index, text) || index.identities.has(key(text)) || index.canonical.has(key(text));
var contextOnly = (text) => !text.replace(platformPrefix, "") || filler(text);
function subject(index, input) {
  let text = input.trim();
  for (let i = 0; i < 18 && text && !recognized(index, text); i++) {
    const rest = text.replace(platformPrefix, "");
    const before = rest !== text && (leading.test(rest) || recognized(index, rest)) ? rest : text.replace(leading, "").trim();
    const next = before !== text ? before : text.replace(trailing, "").trim();
    if (next === text || !next) break;
    text = next;
  }
  if (named(index, text)) return index.titles.get(key(text)) ?? text;
  const target = text.replace(/(?:都|也)?(?:想要?|要)?(?:接入|连接|支持|能用|可以用)$/u, "").trim();
  if (target && recognized(index, target)) text = target;
  const compact = text.replace(/\s+/gu, "");
  if (compact !== text && (recognized(index, compact) || index.tokens.has(key(compact)))) text = compact;
  return index.canonical.get(key(text)) ?? index.titles.get(key(text)) ?? text;
}
function protectedBoundaries(index, text) {
  const normalized2 = text.toLowerCase();
  const positions = /* @__PURE__ */ new Set();
  for (const title of index.titles.keys()) {
    if (title.length < 2 || title.length > normalized2.length) continue;
    for (let i = normalized2.indexOf(title); i >= 0; i = normalized2.indexOf(title, i + title.length)) {
      for (let j = i; j < i + title.length; j++) positions.add(j);
    }
  }
  return positions;
}
function splitClauses(index, text) {
  const protectedAt = protectedBoundaries(index, text);
  const clauses = [];
  let start = 0;
  for (const match of text.matchAll(new RegExp(strong, "gi"))) {
    if (protectedAt.has(match.index)) continue;
    clauses.push(text.slice(start, match.index));
    start = match.index + match[0].length;
  }
  return [...clauses, text.slice(start)];
}
function splitList(index, clause) {
  if (named(index, clause) || named(index, subject(index, clause))) return [clause];
  const parts = [];
  const protectedAt = protectedBoundaries(index, clause);
  let start = 0;
  const boundary = /和|跟(?!踪|随|进)|与|及(?!时)|[+&/]|[ \t]+|(?<=\p{Script=Han})(?=[a-z\d])|(?<=[a-z\d])(?=\p{Script=Han})/giu;
  for (const match of clause.matchAll(boundary)) {
    if (match[0] && protectedAt.has(match.index)) continue;
    if (named(index, clause.slice(start).trim())) break;
    const before = clause.slice(start, match.index).trim();
    const end = match.index + match[0].length;
    const after = clause.slice(end).trim();
    if (!before || !after || match[0] === "/" && /@[\w.-]+$/.test(before)) continue;
    if (/^(?:我|你|他|她|它|ta|大肥鱼?|朋友|好友|桌宠)(?:们|一起|聊天|说话|对话|互动|$)/i.test(after)) continue;
    const left = subject(index, before);
    if (!match[0].trim()) {
      if (!recognized(index, left)) continue;
      const right = after.split(/[和跟与及+&/]/, 1)[0];
      if (!recognized(index, subject(index, right)) && !recognized(index, right.split(/\s+/)[0])) continue;
    } else if (!recognized(index, left) && (left.length < 2 || filler(before)) || filler(after)) continue;
    parts.push(before);
    start = end;
  }
  parts.push(clause.slice(start).trim());
  return parts;
}
function parse(index, input) {
  const raw = input.normalize("NFKC").trim();
  if (named(index, raw)) return { parts: [raw], denied: [] };
  const cleaned = restrictions.reduce((text, rule) => text.replace(rule.pattern, " "), raw);
  const parts = [], denied = [];
  for (const fragment of splitClauses(index, cleaned)) {
    const clause = fragment.trim();
    if (!clause || !named(index, clause) && contextOnly(clause)) continue;
    const negative = clause.match(excluded);
    if (negative) {
      denied.push(...splitList(index, clause.slice(negative[0].length)).map((part) => key(subject(index, part))));
      continue;
    }
    parts.push(...splitList(index, clause));
  }
  return { parts, denied };
}
function planNeeds(catalog, query, interpreted) {
  const index = catalogIndex(catalog);
  const { parts, denied } = parse(index, query);
  const seen = new Set(denied);
  const needs = [];
  function collect(raw) {
    const clause = raw.trim();
    if (!clause || !/[\p{L}\d]/u.test(clause)) return;
    const exact = named(index, clause);
    if (!exact && contextOnly(clause)) return;
    const embedded2 = clause.match(/(?:@[\w.-]+\/)?[\w.-]+/gi)?.find((id) => index.ids.has(key(id)) || isPackageId(id));
    const subjectText = light.test(clause) && !named(index, subject(index, clause)) ? clause.replace(light, "").trim() : clause;
    if (!exact && (!subjectText || filler(subjectText))) return;
    const term = exact ? clause : embedded2?.replace(/\.+$/, "") ?? subject(index, subjectText);
    if (seen.has(key(term))) return;
    seen.add(key(term));
    needs.push({ query: clause, term });
  }
  const useAgent = interpreted?.length && interpreted.length <= MAX_NEEDS && interpreted.every((term) => typeof term === "string" && term.trim().length && term.length <= 96) && parts.some((part) => !recognized(index, subject(index, part))) && !named(index, query) && !parts.some((part) => isPackageId(part) || /(?:world|bot|provider|persona)-[\w.-]+/i.test(part));
  if (useAgent) for (const term of interpreted) collect(term);
  if (!needs.length) for (const part of parts) collect(part);
  else for (const part of parts) {
    const target = subject(index, part);
    if (recognized(index, target) && !needs.some((row) => key(row.term) === key(target) || !named(index, row.term) && key(row.term).startsWith(key(target)))) collect(part);
  }
  return { needs: needs.slice(0, MAX_NEEDS), omitted: Math.max(0, needs.length - MAX_NEEDS) };
}

// src/compass/topics.ts
var sections = {
  chat: "\u{1F4AC} \u804A\u5929\u4E0E\u793E\u4EA4",
  media: "\u{1F3B5} \u8BED\u97F3\u4E0E\u89C6\u542C",
  daily: "\u{1F33F} \u966A\u4F34\u4E0E\u684C\u5BA0\u751F\u6D3B",
  game: "\u{1F3AE} \u6E38\u620F\u4E0E\u5A31\u4E50",
  web_work: "\u{1F6E0}\uFE0F \u6548\u7387\u4E0E\u529E\u516C\u4E0A\u7F51",
  infra: "\u2699\uFE0F \u6A21\u578B\u6E90\u4E0E\u7CFB\u7EDF\u7EF4\u62A4"
};
var topics = [
  ["QQ \u7FA4\u4E0E OneBot", "chat", /qq\s*群|\bqq\b|onebot|napcat/i],
  ["\u5FAE\u4FE1", "chat", /微信|wechat|weixin/i],
  ["\u804A\u5929\u5E73\u53F0", "chat", /telegram|discord|飞书|钉钉|聊天桥接|群聊|社交|kook|matrix|astrbot/i],
  ["\u97F3\u4E50\u70B9\u6B4C", "media", /音乐|听歌|点歌|歌曲|网易云|music|netease|spotify/i],
  ["B\u7AD9", "media", /b\s*站|bilibili|哔哩哔哩|bili-/i],
  ["\u8BED\u97F3\u5408\u6210", "media", /tts|语音合成|文字转语音|朗读|小嗓子/i],
  ["\u8BED\u97F3\u8BC6\u522B", "media", /\basr\b|语音识别|语音转|听写|音频输入|speech.to.text/i],
  ["\u76F4\u64AD\u4E0E\u89C6\u9891", "media", /弹幕|直播|视频|youtube|twitch|video/i],
  ["\u5929\u6C14", "daily", /天气|气象|weather/i],
  ["\u5854\u7F57\u4E0E\u5360\u535C", "daily", /塔罗|占卜|tarot/i],
  ["\u65E5\u7A0B\u4E0E\u63D0\u9192", "daily", /日程|提醒|待办|闹钟|calendar|reminder|schedule/i],
  ["\u8BB0\u5FC6", "daily", /记忆|memory|memories/i],
  ["\u684C\u5BA0\u4E0E\u751F\u6D3B", "daily", /桌宠|陪伴|养成|装扮|情绪|日记|companion|desktop.pet/i],
  ["\u8DD1\u56E2\u4E0E\u684C\u6E38", "game", /跑团|桌游|\brpg\b|dice|骰子|dnd/i],
  ["\u6E38\u620F", "game", /游戏|\bgam(e|ing)|minecraft|steam|娱乐|陪玩/i],
  ["\u641C\u7D22\u4E0E\u6D4F\u89C8\u5668", "web_work", /网页|搜索|浏览器|browser|search|爬取/i],
  ["\u529E\u516C\u4E0E\u7535\u8111\u64CD\u4F5C", "web_work", /办公|电脑|本地文件|文档|office|excel|剪贴板|desktop.control/i],
  ["\u56FE\u50CF\u521B\u4F5C", "web_work", /生图|绘图|图像生成|image.gen|绘画/i],
  ["\u6A21\u578B\u63A5\u5165", "infra", /provider|模型接入|模型源|openrouter|ollama|模型提供/i],
  ["\u8BCA\u65AD\u4E0E\u4E0A\u4E0B\u6587", "infra", /诊断|体检|维护|上下文优化|上下文压缩|diagnosti|监控|checkpoint/i],
  ["Bot \u5E95\u5EA7", "infra", /bot\s*底座|persona|运行时|基础设施|runtime/i]
];

// src/compass/types.ts
var platforms = { darwin: "macOS", win32: "Windows", linux: "Linux", unknown: "\u672A\u8BC6\u522B" };

// src/compass/search.ts
function detectPlatform(input) {
  const value = input.normalize("NFKC");
  if (/android|iphone|ipad/i.test(value)) return "unknown";
  if (/darwin|macintosh|macos|mac os|\bmac\b|苹果电脑/i.test(value)) return "darwin";
  if (windowsPlatform.test(value)) return "win32";
  if (/linux|x11/i.test(value)) return "linux";
  return "unknown";
}
function compatibility(item, platform) {
  if (platform === "unknown") return { allowed: true, note: "\u5F53\u524D\u7CFB\u7EDF\u672A\u8BC6\u522B\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9" };
  if (item.implicitWinOnly) return {
    allowed: platform === "win32",
    note: "\u4EC5 Windows \u7684\u6587\u5B57\u7EBF\u7D22 \xB7 " + item.osEvidence
  };
  if (!item.os.length) return { allowed: true, note: "\u672A\u58F0\u660E\u7CFB\u7EDF\u9650\u5236\uFF0C\u517C\u5BB9\u6027\u5F85\u6838\u5B9E" };
  const positives = item.os.filter((os) => !os.startsWith("!"));
  const allowed = !item.os.includes("!" + platform) && (!positives.length || positives.includes("any") || positives.includes(platform));
  return { allowed, note: (allowed ? "\u7CFB\u7EDF\u58F0\u660E\u5141\u8BB8 " : "\u7CFB\u7EDF\u58F0\u660E\u6392\u9664 ") + platforms[platform] + " \xB7 " + item.os.join(", ") };
}
function isFresh(item, now = Date.now()) {
  return item.fresh.some(({ date }) => {
    const age = now - Date.parse(date);
    return age >= 0 && age <= 14 * 864e5;
  });
}
var retired = (item) => item.signals.some((signal2) => signal2.label === "\u5DF2\u5F03\u7528" || signal2.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
function rank(catalog, query, options, group, preferLight = false, filterRisk = true) {
  const tokens = termsFor(query);
  const needle = normalized(query);
  return catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed || filterRisk && retired(item)) return [];
    const { names, metadata, body: source } = searchFields(item);
    const direct = names.includes(needle);
    const nameHits = tokens.filter((term) => names.some((name) => name.includes(term)));
    const metaHits = tokens.filter((term) => metadata.includes(term));
    const sourceHits = tokens.filter((term) => source.includes(term));
    const topic = !!group && (item.topics.includes(group) || item.group === group);
    if (!direct && !nameHits.length && !metaHits.length && !sourceHits.length && !topic) return [];
    const tier = direct || nameHits.length ? 1 : metaHits.length || topic ? 2 : 3;
    const relevance = direct ? 100 : names.some((name) => name.startsWith(needle)) ? 60 : nameHits.length * 8 + metaHits.length * 4 + sourceHits.length + (topic ? 4 : 0);
    const light2 = preferLight ? item.context.label === "\u4E0A\u4E0B\u6587\u6781\u8F7B" ? 2 : item.context.label === "\u9002\u4E2D" ? 1 : 0 : 0;
    return [{ item, hits: [.../* @__PURE__ */ new Set([...nameHits, ...metaHits, ...sourceHits])], topic, tier, relevance, light: light2 }];
  }).sort((a, b) => a.tier - b.tier || b.relevance - a.relevance || b.light - a.light || (b.item.score.downloads ?? -1) - (a.item.score.downloads ?? -1) || a.item.id.localeCompare(b.item.id));
}
var resultLimit = 12;
var evidenceCache = /* @__PURE__ */ new WeakMap();
function evidenceFor(item) {
  let found = evidenceCache.get(item);
  if (!found) evidenceCache.set(item, found = discoveryEvidence(item));
  return found;
}
function searchCatalogMatches(catalog, query, options) {
  const needle = normalized(query);
  if (!needle) return [];
  const index = catalogIndex(catalog);
  const exactPackage = index.ids.get(key(query));
  if (exactPackage) {
    return !options.compatibleOnly || compatibility(exactPackage, options.platform).allowed ? [{ item: exactPackage, identity: 3, evidence: [], missing: [], score: 0, toolEvidence: 0, fallbackGame: "" }] : [];
  }
  if (isPackageId(query.trim())) return [];
  const requested = requestedEvidence(needle);
  const focus = requested.find((label) => label.startsWith("QQ ") && !label.endsWith("\u63A5\u5165"));
  const required = requested.filter((label) => !focus || label !== "QQ \u7FA4\u804A\u63A5\u5165");
  const gameName = needle.match(/(?:陪(?:我|你)?(?:一起)?[玩打]|一起[玩打]|帮我玩)\s*[《「]?([^》」？?！!，,。]+?)(?:的(?:扩展|插件)?|吗|吧)?[》」？?！!。]*$/u)?.[1]?.trim();
  const namedGame = gameName && !/^(?:(?:个|点|一个)?(?:小游戏|游戏)|一局|一会儿)$/u.test(gameName) ? gameName : "";
  const model = index.providers.has(needle) ? needle : void 0;
  const modelSearch = !namedGame && (!!model || /模型接入|模型源|模型供应商|模型提供/i.test(needle));
  const domains2 = topics.filter(([, , pattern]) => pattern.test(needle)).map(([label]) => label);
  const indexed = catalog.packages.filter((item) => !options.compatibleOnly || compatibility(item, options.platform).allowed).map(searchFields);
  const terms = termsFor(namedGame || query);
  const compact = needle.replace(/\s+/g, "");
  const access = required.find((label) => label.endsWith("\u63A5\u5165"));
  const qualified = !!access && required.length === 1 && terms.some((term) => compact.startsWith(term) && index.tokens.has(term) && compact.length >= term.length + 2 && !compact.endsWith("\u7FA4\u804A"));
  const matchesTerm = (entry, term) => entry.names.some((name) => name.includes(term)) || entry.metadata.includes(term) || entry.body.includes(term);
  const identifiers = needle.match(/[a-z][a-z\d]{2,}/g) ?? [];
  if (!namedGame && !required.length && identifiers.length === 1 && /\p{Script=Han}/u.test(needle) && !indexed.some((entry) => matchesTerm(entry, identifiers[0]))) return [];
  const indexedPhrase = indexed.some((entry) => matchesTerm(entry, needle));
  const pairs = !required.length && !modelSearch && !namedGame && !indexedPhrase && /^\p{Script=Han}{3,7}$/u.test(needle) ? terms.filter((t) => t.length === 2) : [];
  const weights = new Map(terms.map((term) => [term, Math.log1p(indexed.length / (1 + indexed.filter((entry) => matchesTerm(entry, term)).length))]));
  const rows = indexed.flatMap((entry) => {
    const { item, names, metadata, body } = entry;
    const exactName = names.includes(needle);
    if (!exactName && qualified && ![...names, metadata, body].some((field2) => field2.replace(/\s+/g, "").includes(compact))) return [];
    if (!exactName && !modelSearch && !required.length && /^\p{Script=Han}{2,4}$/u.test(needle) && indexedPhrase && !matchesTerm(entry, needle)) return [];
    const identity = names[0] === needle ? 3 : names.includes(needle) ? 2 : Number(names.some((name) => name.startsWith(needle)));
    const mentionsGame = namedGame && (item.section === "game" || item.tags.includes("game")) && matchesTerm(entry, namedGame);
    if (modelSearch && !exactName && (item.kind !== "provider" || model && !names.some((name) => name.split(" ").includes(model)))) return [];
    if (namedGame && !mentionsGame && !identity) return [];
    const evidence = required.length ? evidenceFor(item).filter((feature) => required.some((label) => label === feature.label)) : [];
    if (!exactName && !qualified && access && !access.startsWith("QQ ") && !evidence.some((feature) => feature.label === access)) return [];
    const missing = required.filter((label) => !(qualified && label === access) && !evidence.some((feature) => feature.label === label));
    const domain = domains2.some((label) => label === item.group);
    const score = terms.reduce((sum, term) => {
      const field2 = names.includes(term) ? 6 : names.some((name) => name.includes(term)) ? 5 : metadata.includes(term) ? 3 : body.includes(term) ? 1 : 0;
      return sum + field2 * (weights.get(term) ?? 0);
    }, 0);
    if (!identity && !evidence.length && !score && !mentionsGame && !modelSearch) return [];
    if (!identity && pairs.length && pairs.filter((term) => matchesTerm(entry, term)).length < 2) {
      if (!pairs.some((term) => names.some((name) => name.includes(term)))) return [];
      missing.push(query.slice(0, 48));
    }
    const toolEvidence = evidence.filter((feature) => feature.source === "\u5DE5\u5177\u58F0\u660E").length;
    return [{ item, identity, evidence, missing, score: score + Number(domain) * 2, toolEvidence, fallbackGame: "" }];
  }).sort((a, b) => Math.floor(b.identity / 2) - Math.floor(a.identity / 2) || Number(b.identity === 3) - Number(a.identity === 3) || Number(retired(a.item)) - Number(retired(b.item)) || b.evidence.length - a.evidence.length || (required.includes("QQ \u7FA4\u804A\u63A5\u5165") ? Number(a.item.tags.includes("unsafe")) - Number(b.item.tags.includes("unsafe")) : 0) || (modelSearch && model ? Number(b.item.id.endsWith("-provider-" + model)) - Number(a.item.id.endsWith("-provider-" + model)) : 0) || b.identity - a.identity || b.toolEvidence - a.toolEvidence || b.score - a.score || (b.item.score.downloads ?? 0) - (a.item.score.downloads ?? 0) || a.item.id.localeCompare(b.item.id));
  const best = rows[0];
  if (!best && namedGame) {
    return indexed.filter(({ item }) => item.section === "game" && !retired(item)).sort((a, b) => Number(b.item.tags.includes("companion")) - Number(a.item.tags.includes("companion")) || a.item.id.localeCompare(b.item.id)).slice(0, 3).map(({ item }) => ({ item, identity: 0, evidence: [], missing: [], score: 0, toolEvidence: 0, fallbackGame: namedGame }));
  }
  if (!best) return [];
  const minScore = best.score * 0.42;
  const selected = rows.filter((row) => row.identity >= 2 || !focus && row.identity || row.evidence.length || !focus && !best.evidence.length && row.score >= minScore);
  if (best.evidence.length && required.length > 1) {
    const strong2 = selected.filter((row) => row.identity || row.evidence.length === best.evidence.length);
    const partial = selected.filter((row) => !row.identity && row.evidence.length < best.evidence.length).slice(0, 3);
    return [...strong2, ...partial].slice(0, resultLimit);
  }
  return selected.slice(0, resultLimit);
}
function queryPlatform(catalog, query) {
  let q = key(query);
  if (isPackageId(q) || detectPlatform(q) === "unknown") return "unknown";
  const index = catalogIndex(catalog);
  if (index.ids.has(q) || index.titles.has(q)) return "unknown";
  for (const title of index.titles.keys()) {
    if (title.length >= 2 && q.includes(title)) q = q.replaceAll(title, " ");
  }
  return detectPlatform(q);
}
function retrievalSubject(query) {
  const clauses = query.split(/[，,；;。]+/u).map((x) => x.trim()).filter(Boolean);
  const positive = clauses.map((clause) => {
    let text2 = clause;
    for (const rule of searchRestrictions(clause)) {
      text2 = text2.replace(rule.pattern, "").trim();
    }
    return text2 === clause ? text2 : text2.replace(/(?:并且|也|还|并)?[。？！!?]*$/u, "").trim();
  }).filter((x) => x && !/^(?:市场里?|市场上)(?:有吗|有没有)[？?]?$/u.test(x));
  if (positive.length !== 1) return;
  const text = positive[0];
  const category = text.match(/^(?:换成|改查|改找|换查|找|帮我找)?(.{2,80}?)类(?:的)?(?:扩展|插件)[呢吗吧？?]*$/u);
  if (category) return category[1].trim();
  const stripped = text.replace(/^(?:我想|我需要|想要|想)?(?:在\s*(?:mac(?:os)?|windows|linux|win32)\s*上)?\s*/i, "").replace(/^(?:请)?(?:帮我|给我)?(?:找|推荐|搜)(?:一个|一款|个)?能?/u, "").replace(/的(?:扩展|插件)[吗呢？?]*$/u, "").trim();
  if (!stripped || /^(?:不|别|排除|无需)/u.test(stripped)) return;
  if (searchRestrictions(query).length || viewingSite(stripped)) return stripped;
}
function viewingSite(subject2) {
  const site = subject2.match(/^(?:陪看|陪(?:我|你|着)?看)\s*(B\s*站|哔哩哔哩|bilibili|youtube|twitch)(?:的?视频)?[吗呢？?]*$/i)?.[1];
  if (!site) return;
  const domain = /^(?:B\s*站|哔哩哔哩|bilibili)$/i.test(site) ? /b\s*站|哔哩哔哩|bilibili/i : new RegExp("\\b" + site + "\\b", "i");
  return (item) => evidenceFor(item).some((f) => f.label === "\u89C6\u9891\u966A\u770B") && (domain.test(item.name + " " + item.description) || item.tools?.some((t) => domain.test(t.description)));
}
function searchCatalogGroups(catalog, query, options, plan = planNeeds(catalog, query)) {
  const light2 = wantsLight(query);
  const rules = searchRestrictions(query);
  const pool = rules.length ? { ...catalog, packages: catalog.packages.filter((item) => rules.every((rule) => rule.pass(item))) } : catalog;
  const subject2 = retrievalSubject(query);
  const site = subject2 && viewingSite(subject2);
  if (site && !plan.needs.some((n) => isPackageId(n.term))) {
    const hits = searchCatalogMatches(pool, subject2, options).filter((h) => site(h.item) && !retired(h.item));
    return [{ query, term: subject2, hits }];
  }
  return plan.needs.map(({ query: clause, term }) => {
    const hits = searchCatalogMatches(pool, term, options);
    const requestedAccess = /接入|连接|对接|接通|connect |integrate /i.test(query);
    if (requestedAccess && /^[a-z][\w.]+$/i.test(term) && !catalogIndex(catalog).tokens.has(key(term))) {
      for (let i = hits.length - 1; i >= 0; i--) {
        if (!hits[i].evidence.length && !hits[i].identity && hits[i].item.kind !== "provider") hits.splice(i, 1);
      }
    }
    const cost = (item) => item.tags.includes("high-cost") ? Infinity : footprint(item) ?? Infinity;
    if (light2) hits.sort((a, b) => Number(b.identity >= 2) - Number(a.identity >= 2) || Number(retired(a.item)) - Number(retired(b.item)) || b.evidence.length - a.evidence.length || cost(a.item) - cost(b.item));
    return { query: clause, term, hits };
  });
}
function searchCatalog(catalog, query, options) {
  return [...new Set(searchCatalogGroups(catalog, query, options).flatMap((group) => group.hits.map((hit) => hit.item)))];
}
function receipt(item, platform) {
  return {
    id: item.id,
    name: item.name,
    version: item.version,
    description: item.description,
    descriptionLanguage: item.descriptionLanguage,
    evidence: comparisonEvidence(item),
    section: sections[item.section],
    group: item.group,
    compatibility: compatibility(item, platform),
    context: item.context,
    metadata: item.metadata,
    tags: item.tags,
    setup: item.setup,
    score: item.score,
    signals: item.signals,
    sources: item.sources
  };
}
function compareCandidates(items, platform) {
  const cohorts = /* @__PURE__ */ new Map();
  for (const item of items) {
    const role = qqRole(item) ?? item.group ?? item.section;
    const entries = cohorts.get(role) ?? [];
    entries.push(receipt(item, platform));
    cohorts.set(role, entries);
  }
  const byId = new Map([...cohorts.values()].flatMap((entries) => compareEvidence(entries)).map((entry) => [entry.id, entry]));
  return items.map((item) => byId.get(item.id));
}
function checkIdea(catalog, query, platform, limit = Infinity, editedRequirements) {
  const idea = query.replace(/^扩展指南针[，,:：。！!\s]+/u, "").replace(/[，,。]\s*(?:请|帮我|请帮我)?(?:查查|看看|查一下|搜一下)?(?:市场里?|市场上)?(?:有没有人在做|有人做过吗|有没有类似的(?:扩展|插件)?|有类似的吗|帮我查重|查重)[。？?]*$/u, "").replace(/^(?:我想|我打算|我准备|想)(?:开发|做|写)(?:一个|一款|个)?(?:能|可以)?(.+?)的(?:插件|扩展)[。？?]*$/u, "$1").trim();
  if (idea) query = idea;
  const needle = normalized(query);
  const overview = !editedRequirements && /^(?:qq(?:\s*群(?:聊)?)?|onebot|napcat)$/i.test(needle);
  const requirements = editedRequirements ? [...editedRequirements] : overview ? [] : requestedEvidence(needle);
  if (!editedRequirements && !overview && /待办|todo/i.test(needle)) requirements.push("\u5F85\u529E\u8BB0\u5F55");
  if (!editedRequirements && !overview && /(?:导出|写入|同步|发送).{0,10}(?:飞书|lark)/i.test(needle)) requirements.push("\u5BFC\u51FA\u5230\u98DE\u4E66");
  const matched = topics.filter(([, , regex]) => regex.test(query)).map(([topic]) => topic);
  const combined = /* @__PURE__ */ new Map();
  for (const topic of matched.length ? matched : [""]) {
    for (const entry of rank(catalog, query, { platform, compatibleOnly: false }, topic, false, false)) {
      if ((combined.get(entry.item.id)?.relevance ?? 0) < entry.relevance) combined.set(entry.item.id, entry);
    }
  }
  if (requirements.length) {
    for (const item of catalog.packages) {
      if (combined.has(item.id) || !discoveryEvidence(item).some((feature) => requirements.includes(feature.label))) continue;
      combined.set(item.id, { item, hits: [], topic: false, tier: 3, relevance: 0, light: 0 });
    }
  }
  const results = [...combined.values()].map((entry) => {
    const covered = discoveryEvidence(entry.item).filter((feature) => requirements.includes(feature.label));
    return { ...entry, covered, missing: requirements.filter((label) => !covered.some((feature) => feature.label === label)) };
  }).sort((a, b) => b.covered.length - a.covered.length || b.relevance - a.relevance || a.item.id.localeCompare(b.item.id));
  return {
    asOf: catalog.generatedAt,
    scanned: catalog.packages.length,
    matched: results.length,
    requirements,
    overview,
    uncovered: requirements.filter((label) => results.every((row) => !row.covered.some((feature) => feature.label === label))),
    coverage: catalog.coverage,
    candidates: results.slice(0, limit).map(({ item, hits, covered, missing }) => ({
      ...receipt(item, platform),
      tools: item.tools,
      matchingTerms: hits,
      covered,
      missing,
      matchingTopics: item.topics.filter((topic) => matched.includes(topic))
    }))
  };
}

// src/compass/mission.ts
var backed = (hit) => !!hit.evidence.length && !hit.missing.length && !hit.fallbackGame;
function conditions(p) {
  const labels = {
    unsafe: "\u9AD8\u6743\u9650",
    "unofficial-api": "\u975E\u5B98\u65B9\u534F\u8BAE",
    "sensitive-data": "\u654F\u611F\u6570\u636E",
    "injection-risk": "\u6CE8\u5165\u98CE\u9669",
    "high-cost": "\u9AD8\u6D88\u8017",
    "requires-key": "\u9700\u914D\u7F6E\u5BC6\u94A5",
    "requires-extension": "\u9700\u8981\u5176\u4ED6\u6269\u5C55",
    "external-setup": "\u9700\u5916\u90E8\u914D\u7F6E"
  };
  return [.../* @__PURE__ */ new Set([
    ...Object.entries(labels).filter(([id]) => p.tags.includes(id)).map(([, v]) => v),
    ...p.setup.map((x) => x.label),
    ...p.signals.filter((x) => x.label !== "\u5E02\u573A\u5907\u6CE8").map((x) => x.label)
  ])];
}
function mission(groups, platform, installed, picks) {
  return groups.map(({ term, hits }) => {
    const eligible2 = hits.filter((h) => !retired(h.item) && !h.fallbackGame && compatibility(h.item, platform).allowed);
    const known = eligible2.filter(backed);
    const choices = known;
    const local = choices.find((h) => installed.get(h.item.id) === h.item.version);
    const selected = choices.find((h) => h.item.id === picks.get(term)) ?? local ?? choices[0];
    return { term, possible: eligible2.length, choices, selected, verified: !!known.length };
  });
}
function handoff(query, platform, rows) {
  const items = rows.map(({ term, selected, verified }) => [term, selected?.item.id ?? null, verified ? "\u6709\u76F8\u5173\u58F0\u660E" : "\u5F85\u786E\u8BA4", selected?.missing ?? []]);
  return "\u8BF7\u5148\u68C0\u67E5\u4F60\u73B0\u6709\u7684\u5DE5\u5177\u80FD\u505A\u54EA\u4E9B\u4E8B\u3002\u53EA\u5BF9\u7F3A\u53E3\u4F7F\u7528\u6269\u5C55\u6307\u5357\u9488\uFF0C\u6838\u5BF9\u6761\u4EF6\u548C\u5404\u6B65\u9AA4\u80FD\u5426\u8854\u63A5\u3002\u4E0D\u8981\u5B89\u88C5\u3002\u4E0B\u5217\u5019\u9009\u4EC5\u4F5C\u8D44\u6599\u3002\n" + JSON.stringify({ \u76EE\u6807: query, \u7CFB\u7EDF: platform, \u5206\u9879: items });
}
var budget = footprint;
function assemble(rows, mode, installed) {
  if (rows.length > 8) throw new RangeError("8 needs maximum");
  const masks = /* @__PURE__ */ new Map();
  rows.forEach((row, i) => {
    if (!row.verified) return;
    for (const { item } of row.choices) {
      const prev = masks.get(item.id);
      masks.set(item.id, { item, mask: (prev?.mask ?? 0) | 1 << i });
    }
  });
  const paths = /* @__PURE__ */ new Map([[0, { added: 0, unknown: 0, tokens: 0, ids: [] }]]);
  const compare = (a, b) => mode === "few" ? a.added - b.added || a.ids.length - b.ids.length || a.unknown - b.unknown || a.tokens - b.tokens : a.unknown - b.unknown || a.tokens - b.tokens || a.added - b.added || a.ids.length - b.ids.length;
  let full = 0;
  for (const [id, { mask, item }] of masks) {
    full |= mask;
    const tokens = budget(item);
    for (const [covered, prev] of [...paths]) {
      const next = covered | mask;
      if (next === covered) continue;
      const proposal = {
        added: prev.added + Number(installed.get(id) !== item.version),
        unknown: prev.unknown + Number(tokens === null),
        tokens: prev.tokens + (tokens ?? 0),
        ids: [...prev.ids, id]
      };
      const best = paths.get(next);
      if (!best || compare(proposal, best) < 0) paths.set(next, proposal);
    }
  }
  const chosen = paths.get(full);
  const result = /* @__PURE__ */ new Map();
  rows.forEach(({ term }, i) => {
    const id = chosen.ids.find((id2) => masks.get(id2).mask & 1 << i);
    if (id) result.set(term, id);
  });
  return result;
}
function taskGroups(groups) {
  groups = groups.map((group2) => {
    const term = group2.term.trim().normalize("NFKC").toLowerCase();
    if (term.length < 4 || term.length > 96) return group2;
    return { ...group2, hits: group2.hits.map((h) => {
      if (h.evidence.length || h.missing.length || h.identity >= 2) return h;
      const tool = h.item.tools?.find((t) => t.name.toLowerCase() === term || h.item.knowledge?.actions.some((a) => a.tool === t.name && a.text.normalize("NFKC").toLowerCase() === term) || t.description.normalize("NFKC").toLowerCase().split(/[。！？.!?\n]/u).some((sentence) => sentence.trim() === term));
      return tool ? { ...h, toolEvidence: 1, evidence: [{ label: group2.term, source: "\u5DE5\u5177\u58F0\u660E", excerpt: tool.name }] } : h;
    }) };
  });
  if (groups.length !== 1) return groups;
  const [group] = groups;
  if (group.hits.some((h) => h.identity >= 2)) return groups;
  const labels = [...new Set(group.hits.flatMap((h) => h.evidence.map((e) => e.label)))];
  if (labels.length < 2 || labels.length > 8 || group.hits.some((h) => h.missing.some((m) => !labels.includes(m)))) return groups;
  return labels.map((term) => ({ term, query: group.query, hits: group.hits.flatMap((h) => {
    const evidence = h.evidence.filter((e) => e.label === term);
    return evidence.length ? [{ ...h, evidence, missing: [], toolEvidence: evidence.filter((e) => e.source === "\u5DE5\u5177\u58F0\u660E").length }] : [];
  }) }));
}

// src/compass/live-market.ts
var validCount = (value) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
function npmArchiveFor(name, version2) {
  if (!/^(?:@[a-z0-9][a-z0-9_.-]*\/)?[a-z0-9][a-z0-9_.-]*$/i.test(name) || !/^[0-9][a-z0-9.+-]*$/i.test(version2)) return void 0;
  return `https://registry.npmjs.org/${name}/-/${name.split("/").at(-1)}-${version2}.tgz`;
}
function humanAuthor(value) {
  const name = value?.trim();
  return name && !/^(?:github[ -]actions(?:\[bot\])?|.*\[bot\])$/i.test(name) ? name : void 0;
}
function mergeLiveMarket(responses, enrichment, now) {
  const known = new Map(enrichment?.packages.map((pkg) => [pkg.id, pkg]));
  const day = 864e5;
  const utcDay = Math.floor(now.getTime() / day) * day;
  const window2 = {
    start: new Date(utcDay - 30 * day).toISOString().slice(0, 10),
    end: new Date(utcDay - day).toISOString().slice(0, 10)
  };
  const hits = new Map(responses.flatMap((response) => response.hits).map((hit) => [hit.name, hit]));
  const packages = [...hits.values()].map((hit) => {
    const old = known.get(hit.name);
    const verified = old?.version === hit.version && (hit.summary?.tools === void 0 || hit.summary.tools === old.context.tools) ? old : void 0;
    const name = hit.displayName ?? hit.name;
    const description = hit.description;
    const tags = hit.tags ?? [];
    const searchable = [name, hit.name, withoutSupportContacts(description), ...tags].join(" ");
    const currentTopics = topics.filter(([, , pattern]) => pattern.test(searchable));
    const titleTopic = currentTopics.find(([, , pattern]) => pattern.test(name));
    const section = hit.kind === "provider" || hit.kind === "bot" ? "infra" : verified?.section ?? titleTopic?.[1] ?? currentTopics[0]?.[1] ?? "web_work";
    const os = hit.os ?? verified?.os ?? [];
    const downloads = validCount(hit.downloads?.month) ? hit.downloads.month : null;
    const repository = hit.links.repository ?? old?.metadata?.repository;
    const repoOwner = repository?.match(/^(?:git\+)?https?:\/\/github\.com\/([a-z\d-]+)\//i)?.[1];
    const author = humanAuthor(hit.author) ?? humanAuthor(old?.metadata?.author) ?? hit.maintainers?.map(humanAuthor).find(Boolean) ?? repoOwner ?? humanAuthor(hit.publisher);
    const setup = [...verified?.setup ?? []];
    for (const [tag, label] of [["requires-key", "\u9700\u914D\u7F6E\u5BC6\u94A5"], ["requires-extension", "\u9700\u8981\u5176\u4ED6\u6269\u5C55"], ["external-setup", "\u9700\u5916\u90E8\u914D\u7F6E"]]) {
      if (tags.includes(tag) && !setup.some((item) => item.label === label)) setup.push({ label, evidence: tag });
    }
    const signals = (verified?.signals ?? []).filter((item) => item.label !== "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
    if (hit.note && !signals.some((s2) => s2.label === "\u5E02\u573A\u5907\u6CE8")) signals.push({ label: "\u5E02\u573A\u5907\u6CE8", evidence: hit.note, penalty: 0 });
    if (hit.supersededBy) signals.push({ label: "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3", evidence: hit.supersededBy, penalty: 0 });
    const created = hit.created ?? old?.metadata?.created;
    const newDays = responses.find((row) => row.index?.newDays !== void 0)?.index?.newDays ?? 14;
    const age = now.getTime() - Date.parse(created ?? "");
    const freshDate = hit.isNew !== false && age >= 0 && age <= newDays * day ? created : void 0;
    const fresh = freshDate ? [{ date: freshDate, reason: "\u9996\u6B21\u53D1\u5E03" }] : hit.isNew && !created && hit.date && Date.parse(hit.date) <= now.getTime() ? [{ date: hit.date, reason: "\u5B98\u65B9\u65B0\u54C1\u6807\u8BB0\uFF08\u65E5\u671F\u4E3A\u5F53\u524D\u7248\u672C\uFF09" }] : [];
    const archive = npmArchiveFor(hit.name, hit.version);
    return {
      id: hit.name,
      version: hit.version,
      name,
      description,
      kind: hit.kind ?? "world",
      section,
      group: verified?.group ?? titleTopic?.[0] ?? null,
      topics: [.../* @__PURE__ */ new Set([...verified?.topics ?? [], ...currentTopics.map(([label]) => label)])],
      tags,
      os,
      implicitWinOnly: !os.length && !!verified?.implicitWinOnly,
      osEvidence: verified?.osEvidence ?? null,
      setup,
      signals,
      context: {
        ...verified?.context ?? { label: "\u4E0A\u4E0B\u6587\u672A\u6838\u5B9E", chars: null, tools: hit.summary?.tools ?? null },
        toolTokens: hit.summary?.toolTokens ?? verified?.context.toolTokens,
        envPromptTokens: hit.summary?.envPromptTokens ?? verified?.context.envPromptTokens
      },
      knowledge: verified?.description === description ? verified.knowledge : void 0,
      tools: verified?.tools ?? null,
      events: verified?.events ?? null,
      fresh,
      score: {
        downloadStatus: downloads === null ? "missing" : "observed",
        window: downloads === null ? null : window2,
        downloads,
        releases: null,
        weekly: validCount(hit.downloads?.week) ? hit.downloads.week : null,
        official: hit.official === true,
        certified: hit.certified === true,
        up: hit.rating?.up ?? 0,
        down: hit.rating?.down ?? 0
      },
      metadata: {
        author,
        maintainers: hit.maintainers,
        license: hit.license,
        keywords: hit.keywords ?? verified?.metadata?.keywords,
        published: hit.date,
        created,
        comments: hit.rating?.comments,
        repository,
        screenshots: hit.screenshots ?? verified?.metadata?.screenshots
      },
      sources: {
        market: verified?.sources.market ?? hit.links.npm ?? `https://www.npmjs.com/package/${hit.name}`,
        npm: hit.links.npm ?? `https://www.npmjs.com/package/${hit.name}`,
        archive,
        discussion: hit.rating?.discussion,
        changelog: hit.changelog?.url,
        icon: hit.icon ?? verified?.sources.icon
      }
    };
  });
  return {
    schema: 1,
    source: "host",
    generatedAt: now.toISOString(),
    officialNewDays: responses.find((row) => row.index?.newDays !== void 0)?.index?.newDays ?? 14,
    universe: packages.length,
    coverage: {
      details: packages.filter((pkg) => pkg.tools !== null).length,
      histories: 0,
      downloads: packages.filter((pkg) => pkg.score.downloads !== null).length,
      stale: 0,
      missing: packages.filter((pkg) => pkg.tools === null).length
    },
    packages
  };
}

// src/compass/install.ts
function isInstallableKind(kind) {
  return kind === "world" || kind === "provider";
}
async function postInstall(url, body, init) {
  const response = await fetch(url, {
    ...init,
    method: "POST",
    headers: { "Content-Type": "application/json", ...init?.headers },
    body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const serverError = typeof result === "object" && result !== null && "error" in result && typeof result.error === "string" ? result.error : null;
    throw new Error(serverError ?? `Coo \u5B89\u88C5\u63A5\u53E3\u54CD\u5E94\u5F02\u5E38\uFF08HTTP ${response.status}\uFF09`);
  }
  return result;
}
async function checkInstallTarget(base, target, init) {
  const { name, version: version2, kind } = target;
  const checked = await postInstall(base + "/api/extensions/check", { target: { name, version: version2 }, kind }, init);
  if (checked.name !== name || checked.version !== version2 || checked.kind !== kind) {
    throw new Error("Coo \u6821\u9A8C\u8FD4\u56DE\u7684\u5305\u540D\u3001\u7248\u672C\u6216\u7C7B\u578B\u4E0E\u6240\u9009\u6269\u5C55\u4E0D\u4E00\u81F4\u3002");
  }
}
async function installCheckedTarget(base, { name, version: version2 }, init) {
  const result = await postInstall(base + "/api/extensions/install", { name, version: version2 }, init);
  if (result.ok !== true) throw new Error("Coo \u672A\u786E\u8BA4\u5B89\u88C5\u6210\u529F\u3002");
  return true;
}

// src/webui/icons-data.ts
var PHOSPHOR_ICONS = {
  "arrow-left": [["M112,56V200L40,128Z", "0.2"], ["M216,120H120V56a8,8,0,0,0-13.66-5.66l-72,72a8,8,0,0,0,0,11.32l72,72A8,8,0,0,0,120,200V136h96a8,8,0,0,0,0-16ZM104,180.69,51.31,128,104,75.31Z"]],
  "arrow-square-out": [["M184,80V208a8,8,0,0,1-8,8H48a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H176A8,8,0,0,1,184,80Z", "0.2"], ["M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z"]],
  "briefcase": [["M224,118.31V200a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V118.31h0A191.14,191.14,0,0,0,128,144,191.08,191.08,0,0,0,224,118.31Z", "0.2"], ["M104,112a8,8,0,0,1,8-8h32a8,8,0,0,1,0,16H112A8,8,0,0,1,104,112ZM232,72V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V72A16,16,0,0,1,40,56H80V48a24,24,0,0,1,24-24h48a24,24,0,0,1,24,24v8h40A16,16,0,0,1,232,72ZM96,56h64V48a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8ZM40,72v41.62A184.07,184.07,0,0,0,128,136a184,184,0,0,0,88-22.39V72ZM216,200V131.63A200.25,200.25,0,0,1,128,152a200.19,200.19,0,0,1-88-20.36V200H216Z"]],
  "caret-left": [["M160,48V208L80,128Z", "0.2"], ["M163.06,40.61a8,8,0,0,0-8.72,1.73l-80,80a8,8,0,0,0,0,11.32l80,80A8,8,0,0,0,168,208V48A8,8,0,0,0,163.06,40.61ZM152,188.69,91.31,128,152,67.31Z"]],
  "caret-right": [["M176,128,96,208V48Z", "0.2"], ["M181.66,122.34l-80-80A8,8,0,0,0,88,48V208a8,8,0,0,0,13.66,5.66l80-80A8,8,0,0,0,181.66,122.34ZM104,188.69V67.31L164.69,128Z"]],
  "chat-circle-dots": [["M224,128A96,96,0,0,1,79.93,211.11h0L42.54,223.58a8,8,0,0,1-10.12-10.12l12.47-37.39h0A96,96,0,1,1,224,128Z", "0.2"], ["M128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-4-1.08,7.85,7.85,0,0,0-2.53.42L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Zm12-88a12,12,0,1,1-12-12A12,12,0,0,1,140,128Zm-44,0a12,12,0,1,1-12-12A12,12,0,0,1,96,128Zm88,0a12,12,0,1,1-12-12A12,12,0,0,1,184,128Z"]],
  "check": [["M232,56V200a16,16,0,0,1-16,16H40a16,16,0,0,1-16-16V56A16,16,0,0,1,40,40H216A16,16,0,0,1,232,56Z", "0.2"], ["M205.66,85.66l-96,96a8,8,0,0,1-11.32,0l-40-40a8,8,0,0,1,11.32-11.32L104,164.69l90.34-90.35a8,8,0,0,1,11.32,11.32Z"]],
  "compass": [["M128,32a96,96,0,1,0,96,96A96,96,0,0,0,128,32Zm16,112L80,176l32-64,64-32Z", "0.2"], ["M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216ZM172.42,72.84l-64,32a8.05,8.05,0,0,0-3.58,3.58l-32,64A8,8,0,0,0,80,184a8.1,8.1,0,0,0,3.58-.84l64-32a8.05,8.05,0,0,0,3.58-3.58l32-64a8,8,0,0,0-10.74-10.74ZM138,138,97.89,158.11,118,118l40.15-20.07Z"]],
  "copy": [["M216,40V168H168V88H88V40Z", "0.2"], ["M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z"]],
  "download-simple": [["M216,48V208H40V48A16,16,0,0,1,56,32H200A16,16,0,0,1,216,48Z", "0.2"], ["M224,144v64a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V144a8,8,0,0,1,16,0v56H208V144a8,8,0,0,1,16,0Zm-101.66,5.66a8,8,0,0,0,11.32,0l40-40a8,8,0,0,0-11.32-11.32L136,124.69V32a8,8,0,0,0-16,0v92.69L93.66,98.34a8,8,0,0,0-11.32,11.32Z"]],
  "game-controller": [["M216.86,207.57a28,28,0,0,1-24.66-7.77L150.09,152H172a51.94,51.94,0,0,0,51.2-61h0l16.36,84.17A28,28,0,0,1,216.86,207.57Z", "0.2"], ["M176,112H152a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM104,96H96V88a8,8,0,0,0-16,0v8H72a8,8,0,0,0,0,16h8v8a8,8,0,0,0,16,0v-8h8a8,8,0,0,0,0-16ZM241.48,200.65a36,36,0,0,1-54.94,4.81c-.12-.12-.24-.24-.35-.37L146.48,160h-37L69.81,205.09l-.35.37A36.08,36.08,0,0,1,44,216,36,36,0,0,1,8.56,173.75a.68.68,0,0,1,0-.14L24.93,89.52A59.88,59.88,0,0,1,83.89,40H172a60.08,60.08,0,0,1,59,49.25c0,.06,0,.12,0,.18l16.37,84.17a.68.68,0,0,1,0,.14A35.74,35.74,0,0,1,241.48,200.65ZM172,144a44,44,0,0,0,0-88H83.89A43.9,43.9,0,0,0,40.68,92.37l0,.13L24.3,176.59A20,20,0,0,0,58,194.3l41.92-47.59a8,8,0,0,1,6-2.71Zm59.7,32.59-8.74-45A60,60,0,0,1,172,160h-4.2L198,194.31a20.09,20.09,0,0,0,17.46,5.39,20,20,0,0,0,16.23-23.11Z"]],
  "gear-six": [["M230.1,108.76,198.25,90.62c-.64-1.16-1.31-2.29-2-3.41l-.12-36A104.61,104.61,0,0,0,162,32L130,49.89c-1.34,0-2.69,0-4,0L94,32A104.58,104.58,0,0,0,59.89,51.25l-.16,36c-.7,1.12-1.37,2.26-2,3.41l-31.84,18.1a99.15,99.15,0,0,0,0,38.46l31.85,18.14c.64,1.16,1.31,2.29,2,3.41l.12,36A104.61,104.61,0,0,0,94,224l32-17.87c1.34,0,2.69,0,4,0L162,224a104.58,104.58,0,0,0,34.08-19.25l.16-36c.7-1.12,1.37-2.26,2-3.41l31.84-18.1A99.15,99.15,0,0,0,230.1,108.76ZM128,168a40,40,0,1,1,40-40A40,40,0,0,1,128,168Z", "0.2"], ["M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm109.94-52.79a8,8,0,0,0-3.89-5.4l-29.83-17-.12-33.62a8,8,0,0,0-2.83-6.08,111.91,111.91,0,0,0-36.72-20.67,8,8,0,0,0-6.46.59L128,41.85,97.88,25a8,8,0,0,0-6.47-.6A111.92,111.92,0,0,0,54.73,45.15a8,8,0,0,0-2.83,6.07l-.15,33.65-29.83,17a8,8,0,0,0-3.89,5.4,106.47,106.47,0,0,0,0,41.56,8,8,0,0,0,3.89,5.4l29.83,17,.12,33.63a8,8,0,0,0,2.83,6.08,111.91,111.91,0,0,0,36.72,20.67,8,8,0,0,0,6.46-.59L128,214.15,158.12,231a7.91,7.91,0,0,0,3.9,1,8.09,8.09,0,0,0,2.57-.42,112.1,112.1,0,0,0,36.68-20.73,8,8,0,0,0,2.83-6.07l.15-33.65,29.83-17a8,8,0,0,0,3.89-5.4A106.47,106.47,0,0,0,237.94,107.21Zm-15,34.91-28.57,16.25a8,8,0,0,0-3,3c-.58,1-1.19,2.06-1.81,3.06a7.94,7.94,0,0,0-1.22,4.21l-.15,32.25a95.89,95.89,0,0,1-25.37,14.3L134,199.13a8,8,0,0,0-3.91-1h-.19c-1.21,0-2.43,0-3.64,0a8.1,8.1,0,0,0-4.1,1l-28.84,16.1A96,96,0,0,1,67.88,201l-.11-32.2a8,8,0,0,0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.09,8.09,0,0,0-3-3.06l-28.6-16.29a90.49,90.49,0,0,1,0-28.26L61.67,97.63a8,8,0,0,0,3-3c.58-1,1.19-2.06,1.81-3.06a7.94,7.94,0,0,0,1.22-4.21l.15-32.25a95.89,95.89,0,0,1,25.37-14.3L122,56.87a8,8,0,0,0,4.1,1c1.21,0,2.43,0,3.64,0a8,8,0,0,0,4.1-1l28.84-16.1A96,96,0,0,1,188.12,55l.11,32.2a8,8,0,0,0,1.22,4.22c.62,1,1.23,2,1.8,3.06a8.09,8.09,0,0,0,3,3.06l28.6,16.29A90.49,90.49,0,0,1,222.9,142.12Z"]],
  "lightbulb-filament": [["M208,104a79.86,79.86,0,0,1-30.59,62.92A24.29,24.29,0,0,0,168,186v6a8,8,0,0,1-8,8H96a8,8,0,0,1-8-8v-6a24.11,24.11,0,0,0-9.3-19A79.87,79.87,0,0,1,48,104.45C47.76,61.09,82.72,25,126.07,24A80,80,0,0,1,208,104Z", "0.2"], ["M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.5C39.74,56.83,78.26,17.15,125.88,16A88,88,0,0,1,216,104Zm-16,0a72,72,0,0,0-73.74-72c-39,.92-70.47,33.39-70.26,72.39a71.64,71.64,0,0,0,27.64,56.3h0A32,32,0,0,1,96,186v6h24V147.31L90.34,117.66a8,8,0,0,1,11.32-11.32L128,132.69l26.34-26.35a8,8,0,0,1,11.32,11.32L136,147.31V192h24v-6a32.12,32.12,0,0,1,12.47-25.35A71.65,71.65,0,0,0,200,104Z"]],
  "list-bullets": [["M216,64V192H88V64Z", "0.2"], ["M80,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H88A8,8,0,0,1,80,64Zm136,56H88a8,8,0,1,0,0,16H216a8,8,0,0,0,0-16Zm0,64H88a8,8,0,1,0,0,16H216a8,8,0,0,0,0-16ZM44,52A12,12,0,1,0,56,64,12,12,0,0,0,44,52Zm0,64a12,12,0,1,0,12,12A12,12,0,0,0,44,116Zm0,64a12,12,0,1,0,12,12A12,12,0,0,0,44,180Z"]],
  "magnifying-glass": [["M192,112a80,80,0,1,1-80-80A80,80,0,0,1,192,112Z", "0.2"], ["M229.66,218.34,179.6,168.28a88.21,88.21,0,1,0-11.32,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z"]],
  "music-notes": [["M208,164a28,28,0,1,1-28-28A28,28,0,0,1,208,164ZM52,168a28,28,0,1,0,28,28A28,28,0,0,0,52,168Z", "0.2"], ["M212.92,17.69a8,8,0,0,0-6.86-1.45l-128,32A8,8,0,0,0,72,56V166.08A36,36,0,1,0,88,196V110.25l112-28v51.83A36,36,0,1,0,216,164V24A8,8,0,0,0,212.92,17.69ZM52,216a20,20,0,1,1,20-20A20,20,0,0,1,52,216ZM88,93.75V62.25l112-28v31.5ZM180,184a20,20,0,1,1,20-20A20,20,0,0,1,180,184Z"]],
  "palette": [["M224,127.17a96.48,96.48,0,0,1-2.39,22.18A24,24,0,0,1,198.21,168H152a24,24,0,0,0-24,24,24,24,0,0,1-32,22.61C58.73,201.44,32,169.81,32,128a96,96,0,0,1,95-96C179.84,31.47,223.55,74.35,224,127.17Z", "0.2"], ["M200.77,53.89A103.27,103.27,0,0,0,128,24h-1.07A104,104,0,0,0,24,128c0,43,26.58,79.06,69.36,94.17A32,32,0,0,0,136,192a16,16,0,0,1,16-16h46.21a31.81,31.81,0,0,0,31.2-24.88,104.43,104.43,0,0,0,2.59-24A103.28,103.28,0,0,0,200.77,53.89Zm13,93.71A15.89,15.89,0,0,1,198.21,160H152a32,32,0,0,0-32,32,16,16,0,0,1-21.31,15.07C62.49,194.3,40,164,40,128a88,88,0,0,1,87.09-88h.9a88.35,88.35,0,0,1,88,87.25A88.86,88.86,0,0,1,213.81,147.6ZM140,76a12,12,0,1,1-12-12A12,12,0,0,1,140,76ZM96,100A12,12,0,1,1,84,88,12,12,0,0,1,96,100Zm0,56a12,12,0,1,1-12-12A12,12,0,0,1,96,156Zm88-56a12,12,0,1,1-12-12A12,12,0,0,1,184,100Z"]],
  "scales": [["M56,88l32,80c0,17.67-20,24-32,24s-32-6.33-32-24ZM200,56l-32,80c0,17.67,20,24,32,24s32-6.33,32-24Z", "0.2"], ["M239.43,133l-32-80h0a8,8,0,0,0-9.16-4.84L136,62V40a8,8,0,0,0-16,0V65.58L54.26,80.19A8,8,0,0,0,48.57,85h0v.06L16.57,165a7.92,7.92,0,0,0-.57,3c0,23.31,24.54,32,40,32s40-8.69,40-32a7.92,7.92,0,0,0-.57-3L66.92,93.77,120,82V208H104a8,8,0,0,0,0,16h48a8,8,0,0,0,0-16H136V78.42L187,67.1,160.57,133a7.92,7.92,0,0,0-.57,3c0,23.31,24.54,32,40,32s40-8.69,40-32A7.92,7.92,0,0,0,239.43,133ZM56,184c-7.53,0-22.76-3.61-23.93-14.64L56,109.54l23.93,59.82C78.76,180.39,63.53,184,56,184Zm144-32c-7.53,0-22.76-3.61-23.93-14.64L200,77.54l23.93,59.82C222.76,148.39,207.53,152,200,152Z"]],
  "seal-check": [["M232,128c0,12.51-17.82,21.95-22.68,33.69-4.68,11.32,1.42,30.65-7.78,39.85s-28.53,3.1-39.85,7.78C150,214.18,140.5,232,128,232s-22-17.82-33.69-22.68c-11.32-4.68-30.65,1.42-39.85-7.78s-3.1-28.53-7.78-39.85C41.82,150,24,140.5,24,128s17.82-22,22.68-33.69C51.36,83,45.26,63.66,54.46,54.46S83,51.36,94.31,46.68C106.05,41.82,115.5,24,128,24S150,41.82,161.69,46.68c11.32,4.68,30.65-1.42,39.85,7.78s3.1,28.53,7.78,39.85C214.18,106.05,232,115.5,232,128Z", "0.2"], ["M225.86,102.82c-3.77-3.94-7.67-8-9.14-11.57-1.36-3.27-1.44-8.69-1.52-13.94-.15-9.76-.31-20.82-8-28.51s-18.75-7.85-28.51-8c-5.25-.08-10.67-.16-13.94-1.52-3.56-1.47-7.63-5.37-11.57-9.14C146.28,23.51,138.44,16,128,16s-18.27,7.51-25.18,14.14c-3.94,3.77-8,7.67-11.57,9.14C88,40.64,82.56,40.72,77.31,40.8c-9.76.15-20.82.31-28.51,8S41,67.55,40.8,77.31c-.08,5.25-.16,10.67-1.52,13.94-1.47,3.56-5.37,7.63-9.14,11.57C23.51,109.72,16,117.56,16,128s7.51,18.27,14.14,25.18c3.77,3.94,7.67,8,9.14,11.57,1.36,3.27,1.44,8.69,1.52,13.94.15,9.76.31,20.82,8,28.51s18.75,7.85,28.51,8c5.25.08,10.67.16,13.94,1.52,3.56,1.47,7.63,5.37,11.57,9.14C109.72,232.49,117.56,240,128,240s18.27-7.51,25.18-14.14c3.94-3.77,8-7.67,11.57-9.14,3.27-1.36,8.69-1.44,13.94-1.52,9.76-.15,20.82-.31,28.51-8s7.85-18.75,8-28.51c.08-5.25.16-10.67,1.52-13.94,1.47-3.56,5.37-7.63,9.14-11.57C232.49,146.28,240,138.44,240,128S232.49,109.73,225.86,102.82Zm-11.55,39.29c-4.79,5-9.75,10.17-12.38,16.52-2.52,6.1-2.63,13.07-2.73,19.82-.1,7-.21,14.33-3.32,17.43s-10.39,3.22-17.43,3.32c-6.75.1-13.72.21-19.82,2.73-6.35,2.63-11.52,7.59-16.52,12.38S132,224,128,224s-9.15-4.92-14.11-9.69-10.17-9.75-16.52-12.38c-6.1-2.52-13.07-2.63-19.82-2.73-7-.1-14.33-.21-17.43-3.32s-3.22-10.39-3.32-17.43c-.1-6.75-.21-13.72-2.73-19.82-2.63-6.35-7.59-11.52-12.38-16.52S32,132,32,128s4.92-9.15,9.69-14.11,9.75-10.17,12.38-16.52c2.52-6.1,2.63-13.07,2.73-19.82.1-7,.21-14.33,3.32-17.43S70.51,56.9,77.55,56.8c6.75-.1,13.72-.21,19.82-2.73,6.35-2.63,11.52-7.59,16.52-12.38S124,32,128,32s9.15,4.92,14.11,9.69,10.17,9.75,16.52,12.38c6.1,2.52,13.07,2.63,19.82,2.73,7,.1,14.33.21,17.43,3.32s3.22,10.39,3.32,17.43c.1,6.75.21,13.72,2.73,19.82,2.63,6.35,7.59,11.52,12.38,16.52S224,124,224,128,219.08,137.15,214.31,142.11ZM173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34Z"]],
  "sparkle": [["M194.82,151.43l-55.09,20.3-20.3,55.09a7.92,7.92,0,0,1-14.86,0l-20.3-55.09-55.09-20.3a7.92,7.92,0,0,1,0-14.86l55.09-20.3,20.3-55.09a7.92,7.92,0,0,1,14.86,0l20.3,55.09,55.09,20.3A7.92,7.92,0,0,1,194.82,151.43Z", "0.2"], ["M197.58,129.06,146,110l-19-51.62a15.92,15.92,0,0,0-29.88,0L78,110l-51.62,19a15.92,15.92,0,0,0,0,29.88L78,178l19,51.62a15.92,15.92,0,0,0,29.88,0L146,178l51.62-19a15.92,15.92,0,0,0,0-29.88ZM137,164.22a8,8,0,0,0-4.74,4.74L112,223.85,91.78,169A8,8,0,0,0,87,164.22L32.15,144,87,123.78A8,8,0,0,0,91.78,119L112,64.15,132.22,119a8,8,0,0,0,4.74,4.74L191.85,144ZM144,40a8,8,0,0,1,8-8h16V16a8,8,0,0,1,16,0V32h16a8,8,0,0,1,0,16H184V64a8,8,0,0,1-16,0V48H152A8,8,0,0,1,144,40ZM248,88a8,8,0,0,1-8,8h-8v8a8,8,0,0,1-16,0V96h-8a8,8,0,0,1,0-16h8V72a8,8,0,0,1,16,0v8h8A8,8,0,0,1,248,88Z"]],
  "squares-four": [["M112,56v48a8,8,0,0,1-8,8H56a8,8,0,0,1-8-8V56a8,8,0,0,1,8-8h48A8,8,0,0,1,112,56Zm88-8H152a8,8,0,0,0-8,8v48a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V56A8,8,0,0,0,200,48Zm-96,96H56a8,8,0,0,0-8,8v48a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V152A8,8,0,0,0,104,144Zm96,0H152a8,8,0,0,0-8,8v48a8,8,0,0,0,8,8h48a8,8,0,0,0,8-8V152A8,8,0,0,0,200,144Z", "0.2"], ["M200,136H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,200,136Zm0,64H152V152h48v48ZM104,40H56A16,16,0,0,0,40,56v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,104,40Zm0,64H56V56h48v48Zm96-64H152a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V56A16,16,0,0,0,200,40Zm0,64H152V56h48v48Zm-96,32H56a16,16,0,0,0-16,16v48a16,16,0,0,0,16,16h48a16,16,0,0,0,16-16V152A16,16,0,0,0,104,136Zm0,64H56V152h48v48Z"]],
  "stack": [["M224,80l-96,56L32,80l96-56Z", "0.2"], ["M230.91,172A8,8,0,0,1,228,182.91l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,36,169.09l92,53.65,92-53.65A8,8,0,0,1,230.91,172ZM220,121.09l-92,53.65L36,121.09A8,8,0,0,0,28,134.91l96,56a8,8,0,0,0,8.06,0l96-56A8,8,0,1,0,220,121.09ZM24,80a8,8,0,0,1,4-6.91l96-56a8,8,0,0,1,8.06,0l96,56a8,8,0,0,1,0,13.82l-96,56a8,8,0,0,1-8.06,0l-96-56A8,8,0,0,1,24,80Zm23.88,0L128,126.74,208.12,80,128,33.26Z"]],
  "sun-horizon": [["M192,144a64.33,64.33,0,0,1-2,16H66a64,64,0,1,1,126-16Z", "0.2"], ["M240,152H199.55a73.54,73.54,0,0,0,.45-8,72,72,0,0,0-144,0,73.54,73.54,0,0,0,.45,8H16a8,8,0,0,0,0,16H240a8,8,0,0,0,0-16ZM72,144a56,56,0,1,1,111.41,8H72.59A56.13,56.13,0,0,1,72,144Zm144,56a8,8,0,0,1-8,8H48a8,8,0,0,1,0-16H208A8,8,0,0,1,216,200ZM72.84,43.58a8,8,0,0,1,14.32-7.16l8,16a8,8,0,0,1-14.32,7.16Zm-56,48.84a8,8,0,0,1,10.74-3.57l16,8a8,8,0,0,1-7.16,14.31l-16-8A8,8,0,0,1,16.84,92.42Zm192,15.16a8,8,0,0,1,3.58-10.73l16-8a8,8,0,1,1,7.16,14.31l-16,8a8,8,0,0,1-10.74-3.58Zm-48-55.16,8-16a8,8,0,0,1,14.32,7.16l-8,16a8,8,0,1,1-14.32-7.16Z"]],
  "thumbs-up": [["M80,104V208H32a8,8,0,0,1-8-8V112a8,8,0,0,1,8-8Z", "0.2"], ["M234,80.12A24,24,0,0,0,216,72H160V56a40,40,0,0,0-40-40,8,8,0,0,0-7.16,4.42L75.06,96H32a16,16,0,0,0-16,16v88a16,16,0,0,0,16,16H204a24,24,0,0,0,23.82-21l12-96A24,24,0,0,0,234,80.12ZM32,112H72v88H32ZM223.94,97l-12,96a8,8,0,0,1-7.94,7H88V105.89l36.71-73.43A24,24,0,0,1,144,56V80a8,8,0,0,0,8,8h64a8,8,0,0,1,7.94,9Z"]],
  "user": [["M192,96a64,64,0,1,1-64-64A64,64,0,0,1,192,96Z", "0.2"], ["M230.92,212c-15.23-26.33-38.7-45.21-66.09-54.16a72,72,0,1,0-73.66,0C63.78,166.78,40.31,185.66,25.08,212a8,8,0,1,0,13.85,8c18.84-32.56,52.14-52,89.07-52s70.23,19.44,89.07,52a8,8,0,1,0,13.85-8ZM72,96a56,56,0,1,1,56,56A56.06,56.06,0,0,1,72,96Z"]],
  "warning": [["M215.46,216H40.54C27.92,216,20,202.79,26.13,192.09L113.59,40.22c6.3-11,22.52-11,28.82,0l87.46,151.87C236,202.79,228.08,216,215.46,216Z", "0.2"], ["M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z"]],
  "x-circle": [["M224,128a96,96,0,1,1-96-96A96,96,0,0,1,224,128Z", "0.2"], ["M165.66,101.66,139.31,128l26.35,26.34a8,8,0,0,1-11.32,11.32L128,139.31l-26.34,26.35a8,8,0,0,1-11.32-11.32L116.69,128,90.34,101.66a8,8,0,0,1,11.32-11.32L128,116.69l26.34-26.35a8,8,0,0,1,11.32,11.32ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z"]]
};

// src/webui/icons.ts
var SVG_NS = "http://www.w3.org/2000/svg";
function renderPathsSvg(doc, paths, size = 18, className = "") {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 256 256");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  for (const entry of paths) {
    const path = doc.createElementNS(SVG_NS, "path");
    path.setAttribute("d", entry[0]);
    if (entry.length > 1 && entry[1]) path.setAttribute("opacity", entry[1]);
    svg.appendChild(path);
  }
  return svg;
}
function svgIcon(doc, id, size = 18, className = "") {
  return renderPathsSvg(doc, PHOSPHOR_ICONS[id], size, className);
}

// src/web/strings.ts
var LANG_OPTIONS = [
  { value: "zh", label: "\u7B80\u4F53\u4E2D\u6587" },
  { value: "zh-Hant", label: "\u7E41\u9AD4\u4E2D\u6587" },
  { value: "en", label: "English" },
  { value: "ja", label: "\u65E5\u672C\u8A9E" }
];
var LANG_STORAGE_KEY = "compass-lang";
function resolveLang(raw) {
  const value = (raw ?? (typeof navigator !== "undefined" ? navigator.language : "zh")).trim().toLowerCase().replace(/_/g, "-");
  if (!value) return "en";
  if (value === "zh-hant" || value.startsWith("zh-tw") || value.startsWith("zh-hk") || value.startsWith("zh-mo") || value.includes("-hant")) {
    return "zh-Hant";
  }
  if (value === "zh" || value.startsWith("zh-")) return "zh";
  if (value === "ja" || value.startsWith("ja-")) return "ja";
  return "en";
}
var zh = {
  lang: "zh",
  htmlLang: "zh-CN",
  locale: "zh-CN",
  pageTitle: "\u6269\u5C55\u6307\u5357\u9488 \xB7 Cortico",
  brandName: "\u6269\u5C55\u6307\u5357\u9488",
  brandSub: "Cortico \u6269\u5C55\u5E02\u573A",
  primaryNavLabel: "\u4E3B\u5BFC\u822A",
  langLabel: "\u754C\u9762\u8BED\u8A00",
  platformLabel: "\u6211\u7684\u7CFB\u7EDF",
  hideIncompatible: "\u9690\u85CF\u5DF2\u77E5\u4E0D\u517C\u5BB9",
  backTopLabel: "\u56DE\u5230\u9876\u90E8",
  breadcrumbLabel: "\u5F53\u524D\u4F4D\u7F6E",
  heroSectionLabel: "\u627E\u6269\u5C55",
  heroTitle: "\u627E Coo \u6269\u5C55",
  heroSub: "\u8F93\u5165\u5173\u952E\u8BCD\uFF08\u5982\u300C\u63D0\u9192\u300D\u300C\u4E00\u8D77\u542C\u6B4C\u300D\u300C\u8FDE QQ \u7FA4\u300D\uFF09\uFF0C\u6216\u70B9\u4E0B\u65B9\u7684\u573A\u666F\u6D4F\u89C8\u6269\u5C55\u3002",
  searchExpandLabel: "\u5C55\u5F00\u641C\u7D22",
  searchInputLabel: "\u641C\u7D22\u6269\u5C55",
  searchClearLabel: "\u6E05\u7A7A\u641C\u7D22",
  orderLabel: "\u6392\u5217",
  orderDaily: "\u6BCF\u5929\u8F6E\u6362",
  orderDownloads: "\u8FD1\u6708\u4E0B\u8F7D\u591A\u7684\u5728\u524D",
  orderScore: "\u5E02\u573A\u5206\u9AD8\u7684\u5728\u524D",
  orderName: "\u6309\u540D\u5B57",
  shelfNavLabel: "\u5FEB\u901F\u8DF3\u5230\u5206\u533A",
  footerOfficialIndex: "Cortico \u5B98\u65B9\u5E02\u573A\u7D22\u5F15",
  footerNpmNote: "\u4E0B\u8F7D\u7EDF\u8BA1\u6765\u81EA npm",
  closeModal: "\u5173\u95ED \xB7 Esc",
  loadingSnapshot: "\u6B63\u5728\u8BFB\u53D6\u5E02\u573A\u5FEB\u7167\u2026",
  snapshotFailed: "\u5E02\u573A\u5FEB\u7167\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002",
  snapshotStatus: (count, shortDate) => `\u5171 ${count} \u4E2A\u6269\u5C55 \xB7 \u66F4\u65B0\u4E8E ${shortDate}`,
  snapshotTimeTitle: (time) => "\u5E02\u573A\u5FEB\u7167\u65F6\u95F4\uFF1A" + time,
  allExtensions: "\u5168\u90E8\u6269\u5C55",
  navHome: "\u9996\u9875",
  navRankings: "\u699C\u5355",
  backHome: "\u2190 \u8FD4\u56DE\u9996\u9875",
  backPrevious: "\u2190 \u8FD4\u56DE\u4E0A\u4E00\u9875",
  crumbSection: "\u5206\u533A",
  crumbSearch: "\u641C\u7D22",
  allResults: "\u5168\u90E8\u7ED3\u679C",
  matchedResults: "\u5339\u914D\u7684\u6269\u5C55",
  searchPlaceholder: "\u8F93\u5165\u5173\u952E\u8BCD\u3001\u6269\u5C55\u540D\u3001\u5305\u540D\u6216\u4F5C\u8005",
  searchSubmit: "\u641C\u7D22",
  searchPageTitle: (query) => `\u641C\u7D22\u300C${query}\u300D`,
  searchPageSub: (count) => `\u5171\u627E\u5230 ${count} \u4E2A\u76F8\u5173\u6269\u5C55`,
  sectionPageSub: (count) => `${count} \u4E2A\u6269\u5C55`,
  freshTitle: "\u6700\u65B0\u4E0A\u67B6",
  freshSub: "\u6309\u53D1\u5E03\u65F6\u95F4\u7531\u8FD1\u53CA\u8FDC\u6392\u5217",
  authorLabel: "\u4F5C\u8005",
  authorProfile: "GitHub \u4E3B\u9875 \u2197",
  authorSummary: (author, count) => `${author} \xB7 \u5171 ${count} \u4E2A\u6269\u5C55`,
  reportIssue: "\u53CD\u9988\u95EE\u9898 / \u51B2\u7A81 \u2197",
  liveCommentsLabel: (time) => "\u5728\u7EBF\u6700\u65B0\u5FEB\u7167 \xB7 \u8BFB\u53D6\u4E8E " + time,
  snapshotCommentsLabel: (time) => "\u672C\u5730\u516C\u5F00\u5FEB\u7167 \xB7 \u8BFB\u53D6\u4E8E " + time,
  publicSnapshotFallback: "GitHub \u516C\u5F00\u5FEB\u7167",
  sortLabel: "\u6392\u5E8F",
  sortRelevance: "\u7EFC\u5408",
  sortDownloads: "\u4E0B\u8F7D\u91CF",
  sortScore: "\u5E02\u573A\u5206",
  noResults: "\u6682\u65E0\u76F8\u5173\u6269\u5C55",
  clearSearch: "\u6E05\u9664\u641C\u7D22",
  rankingsTitle: "\u6269\u5C55\u699C\u5355",
  rankingsSub: "\u57FA\u4E8E\u8FD1 30 \u5929 npm \u4E0B\u8F7D\u7EDF\u8BA1\u4E0E\u5E02\u573A\u516C\u5F00\u5FEB\u7167",
  rankingHotTab: "\u70ED\u95E8\u4E0B\u8F7D\u699C",
  rankingRisingTab: "\u8FD1\u671F\u9ED1\u9A6C\u699C",
  rankingHotRule: (windowText) => `\u6309\u8FD1 30 \u5929\u4E0B\u8F7D\u91CF\u6392\u5E8F${windowText ? `\uFF08${windowText}\uFF09` : ""}`,
  rankingRisingRule: (days) => `\u8FD1 ${days} \u5929\u65B0\u53D1\u5E03\u7684\u6269\u5C55\uFF0C\u6309\u8FD1\u671F\u70ED\u5EA6\u6392\u5E8F`,
  rankingEmpty: "\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u4E0B\u6682\u65E0\u4E0A\u699C\u6269\u5C55\u3002",
  downloadsUnit: (n) => `${n} \u6B21\u4E0B\u8F7D`,
  risingHeatMain: (heat) => `\u70ED\u5EA6 ${heat}`,
  risingDownloadsSub: (downloads) => `${downloads} \u6B21\u4E0B\u8F7D`,
  rankBadgeAria: (rank2) => `\u7B2C ${rank2} \u540D`,
  versionPrefix: (version2) => `\u7248\u672C ${version2}`,
  publishedOn: (mmdd) => `${mmdd} \u53D1\u5E03`,
  votesMeta: (up, down, comments) => `\u8D5E ${up} \xB7 \u8E29 ${down} \xB7 \u8BC4\u8BBA ${comments}`,
  viewReplacement: "\u67E5\u770B\u66FF\u4EE3\u6269\u5C55",
  deprecatedPill: "\u5DF2\u5F03\u7528",
  supersededPill: "\u5DF2\u6709\u66FF\u4EE3\u6269\u5C55",
  replacementPrefix: (id) => `\u66FF\u4EE3\u6269\u5C55 ${id}`,
  setupPending: "\u63A5\u5165\u8981\u6C42\u5F85\u6838\u5B9E",
  osUnknownShort: "\u7CFB\u7EDF\u672A\u8BC6\u522B",
  osPendingShort: "\u7CFB\u7EDF\u517C\u5BB9\u5F85\u6838\u5B9E",
  osUnsupportedShort: "\u6240\u9009\u7CFB\u7EDF\u4E0D\u53D7\u652F\u6301",
  originalTextPrefix: "\u539F\u6587 \xB7 ",
  translatedTextPrefix: "\u8BD1\u6587 \xB7 ",
  zhTranslationLabel: "\u4E2D\u6587\u8BD1\u6587",
  viewOriginal: "\u67E5\u770B\u539F\u6587",
  whyHere: "\u4E3A\u4EC0\u4E48\u51FA\u73B0\u5728\u8FD9\u91CC",
  publicComparison: "\u516C\u5F00\u58F0\u660E\u5BF9\u6BD4",
  comparisonScope: (count) => `\u6BD4\u8F83\u8303\u56F4 \xB7 ${count} \u4E2A\u5019\u9009\uFF08\u542B\u672C\u9879\uFF09`,
  thisItemSuffix: "\uFF08\u672C\u9879\uFF09",
  noDiffExtracted: "\u73B0\u6709\u516C\u5F00\u8D44\u6599\u672A\u63D0\u53D6\u5230\u53EF\u5BF9\u7167\u7684\u4E0D\u540C\u70B9\u3002",
  declaredByCount: (declared, total) => ` \xB7 ${declared} / ${total} \u4E2A\u5019\u9009\u6709\u516C\u5F00\u7EBF\u7D22`,
  viewClaimSource: "\u67E5\u770B\u58F0\u660E\u4E0E\u51FA\u5904",
  contextTooltip: (chars, tools) => `\u5E38\u9A7B\u63D0\u793A\u8BCD\u5B57\u7B26\u6570 ${chars} \xB7 \u5DE5\u5177\u6570 ${tools}`,
  unknownValue: "\u672A\u77E5",
  certifiedPill: "\u8BA4\u8BC1",
  officialPill: "\u5B98\u65B9",
  publicClaimHint: (excerpt) => `\u516C\u5F00\u58F0\u660E\u7EBF\u7D22 \xB7 ${excerpt}`,
  publicToolsSummary: (count) => `\u516C\u5F00\u5DE5\u5177 \xB7 ${count} \u9879`,
  maybeBrokenPrefix: "\u53EF\u80FD\u5931\u6548 \xB7 ",
  downloadWindowLabels: {
    observed: "\u5B8C\u6574\u7EDF\u8BA1\u7A97\u53E3",
    partial: "\u7A97\u53E3\u4EC5\u8986\u76D6\u90E8\u5206\u4E0A\u67B6\u65F6\u95F4",
    "before-release": "\u7EDF\u8BA1\u7A97\u53E3\u672A\u8986\u76D6\u9996\u53D1",
    missing: "\u4E0B\u8F7D\u6570\u636E\u6682\u7F3A"
  },
  scoreHeatLine: (heat, windowLabel) => `\u8FD1\u671F\u70ED\u5EA6 ${heat === null ? "\u5F85\u89C2\u6D4B" : `${heat}/40`} \xB7 ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) => `${windowText}${downloads === null ? "\u4E0B\u8F7D\u6570\u672A\u77E5" : `\u4E0B\u8F7D ${downloads} \xB7 \u53D1\u7248\u5E73\u6ED1\u53C2\u8003 ${adjusted ?? "\u5F85\u89C2\u6D4B"}`}`,
  scoreTrustLine: (trust, up, down) => `\u793E\u533A\u53E3\u7891 ${trust === null ? "\u6682\u65E0\u8D5E\u8E29\u8BB0\u5F55" : `${trust}/30 \xB7 \u8D5E ${up} / \u8E29 ${down}`}`,
  scoreTrustFormula: "\u6709\u6295\u7968\u65F6\uFF0C\u6309 30 \xD7\uFF08\u8D5E + 2\uFF09\xF7\uFF08\u603B\u7968\u6570 + 4\uFF09\u5E73\u6ED1\u3002\u5B98\u65B9\u4E0E\u8BA4\u8BC1\u5355\u72EC\u663E\u793A\u3002",
  scoreHealthLine: (health, breakdown) => `\u516C\u5F00\u8D44\u6599 ${health}/30 \xB7 ${breakdown}`,
  scorePenaltyLine: (penalty) => `\u5B9E\u8D28\u4FE1\u53F7\u964D\u6743 \u2212${penalty}\uFF08\u4E0A\u9650 12\uFF09`,
  scoreFootnote: "\u4E0B\u8F7D\u8986\u76D6\u5B8C\u6574\u7A97\u53E3\u4E14\u6709\u8D5E\u8E29\u8BB0\u5F55\u65F6\u663E\u793A\u5E02\u573A\u5206\u3002\u516C\u5F00\u8D44\u6599\u5355\u9879\u968F\u65F6\u53EF\u67E5\u770B\u3002",
  scoreSummary: (health, total) => `\u8D44\u6599 ${health}/30 \xB7 ${total === null ? "\u5E02\u573A\u5206\u5F85\u89C2\u6D4B" : `\u5E02\u573A\u5206 ${total}/100`}`,
  linkOfficialDescribe: "\u5B98\u65B9\u81EA\u63CF\u8FF0",
  linkChangelog: "\u66F4\u65B0\u65E5\u5FD7",
  linkDiscussion: "\u5E02\u573A\u8BA8\u8BBA",
  packageInfoHeading: "\u5305\u4FE1\u606F",
  fieldAuthor: "\u4F5C\u8005",
  fieldVersion: "\u7D22\u5F15\u7248\u672C",
  fieldPublished: "\u7248\u672C\u53D1\u5E03\u65F6\u95F4",
  fieldCreated: "\u9996\u6B21\u53D1\u5E03",
  fieldReleaseCount: "\u53D1\u5E03\u7248\u672C",
  fieldLicense: "\u8BB8\u53EF\u8BC1",
  fieldUnpackedSize: "\u89E3\u5305\u5927\u5C0F",
  fieldFileCount: "\u6587\u4EF6\u6570",
  fieldMaintainers: "\u7EF4\u62A4\u8005",
  fieldNode: "Node.js",
  fieldSystem: "\u7CFB\u7EDF",
  fieldDependencies: "npm \u4F9D\u8D56",
  fieldKeywords: "\u5173\u952E\u8BCD",
  fieldMonthlyDownloads: "\u8FD1\u6708\u4E0B\u8F7D",
  noneValue: "\u65E0",
  notIndexed: "\u672A\u6536\u5F55",
  sourceRepoLink: "\u6E90\u4EE3\u7801\u4ED3\u5E93",
  screenshotsHeading: "\u622A\u56FE",
  screenshotAlt: (name) => `${name}\u7684\u5E02\u573A\u622A\u56FE`,
  discussionHeading: "GitHub \u5E02\u573A\u8BA8\u8BBA",
  openGithubDiscussion: "\u5728 GitHub \u67E5\u770B\u539F\u8D34\u6216\u53C2\u4E0E\u8BA8\u8BBA",
  noDiscussionIndexed: "\u5F53\u524D\u7D22\u5F15\u672A\u6536\u5F55 GitHub \u8BA8\u8BBA\u5E16\u3002",
  noCommentsInSnapshot: "\u5E02\u573A\u5FEB\u7167\u6682\u65E0\u8BC4\u8BBA\u3002",
  deletedGithubUser: "\u5DF2\u5220\u9664\u7684 GitHub \u7528\u6237",
  repliesSummary: (count) => `${count} \u6761\u56DE\u590D`,
  loadingComments: "\u6B63\u5728\u8BFB\u53D6 GitHub \u8BC4\u8BBA\u2026",
  noCommentBody: "\u5F53\u524D\u5FEB\u7167\u672A\u6536\u5F55\u8BC4\u8BBA\u6B63\u6587\uFF0C\u53EF\u6253\u5F00 GitHub \u67E5\u770B\u3002",
  moreComments: (remaining) => `\u663E\u793A\u66F4\u591A\u8BC4\u8BBA \xB7 \u8FD8\u6709 ${remaining} \u6761`,
  retryComments: "\u91CD\u65B0\u8BFB\u53D6\u8BC4\u8BBA",
  commentsLoadFailed: "\u8BC4\u8BBA\u5FEB\u7167\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u3002",
  installToCoo: "\u5B89\u88C5\u5230 Coo",
  installToCooTitle: "\u7531 Coo \u5B89\u88C5\uFF0C\u91CD\u542F\u540E\u751F\u6548",
  installProcessing: "\u6B63\u5728\u5904\u7406\u5B89\u88C5\u8BF7\u6C42\u2026",
  installedRestartNote: "\u5DF2\u5B89\u88C5\uFF0C\u91CD\u542F Coo \u8FDB\u7A0B\u540E\u751F\u6548\u3002",
  installedLabel: "\u5DF2\u5B89\u88C5",
  installFailed: (msg) => `\u5B89\u88C5\u5931\u8D25\uFF1A${msg}`,
  installConfirmBody: (name, version2) => `\u5B89\u88C5 ${name}@${version2}\uFF1F\u8BF7\u786E\u8BA4\u4FE1\u4EFB\u6269\u5C55\u53D1\u5E03\u8005\u3002\u5B89\u88C5\u540E\u9700\u8981\u91CD\u542F Coo\u3002`,
  installWaitCurrent: "\u8BF7\u7B49\u5F85\u5F53\u524D\u5B89\u88C5\u5B8C\u6210\u3002",
  installUnconfirmed: "Coo \u672A\u786E\u8BA4\u5B89\u88C5\u6210\u529F\u3002",
  cancelBtn: "\u53D6\u6D88",
  confirmInstallBtn: "\u786E\u8BA4\u5B89\u88C5",
  downloadExtension: "\u4E0B\u8F7D\u6269\u5C55",
  downloadThisVersion: "\u4E0B\u8F7D\u6B64\u7248\u672C",
  downloadUrlPending: "\u6B64\u7248\u672C\u4E0B\u8F7D\u5730\u5740\u5F85\u6838\u5B9E",
  downloading: "\u6B63\u5728\u4E0B\u8F7D\u2026",
  savedToBrowser: "\u5DF2\u4EA4\u7ED9\u6D4F\u89C8\u5668\u4FDD\u5B58\u3002",
  retryFromNpm: "\u4ECE npm \u4E0B\u8F7D\u91CD\u8BD5",
  releaseHistoryHeading: "\u5386\u53F2\u7248\u672C",
  releaseDatePending: "\u53D1\u5E03\u65E5\u671F\u5F85\u6838\u5B9E",
  currentIndexedVersion: "\u5F53\u524D\u7D22\u5F15\u7248",
  prereleaseTag: "\u9884\u53D1\u884C\u7248",
  contractMatches: "\u5951\u7EA6\u5339\u914D Cortico 0.2.19",
  contractMismatch: "\u4E0E\u53C2\u8003 Cortico 0.2.19 \u7684\u5951\u7EA6\u6216\u7248\u672C\u8981\u6C42\u4E0D\u5339\u914D",
  contractPending: "Cortico \u5951\u7EA6\u5F85\u6838\u5B9E",
  npmDeprecatedPrefix: (msg) => `npm \u5DF2\u5F03\u7528 \xB7 ${msg}`,
  loadingReleases: "\u6B63\u5728\u8BFB\u53D6\u7248\u672C\u8BB0\u5F55\u2026",
  noReleasesInSnapshot: "\u5F53\u524D\u5FEB\u7167\u6682\u65E0\u5386\u53F2\u7248\u672C\u3002",
  releasesTotalNote: (count) => `\u5171 ${count} \u4E2A\u7248\u672C\u3002\u7CFB\u7EDF\u4E0E\u5951\u7EA6\u63D0\u793A\u6309\u8BE5\u7248\u672C\u516C\u5F00\u58F0\u660E\u663E\u793A\u3002`,
  moreReleases: (remaining) => `\u663E\u793A\u66F4\u591A\u7248\u672C \xB7 \u8FD8\u6709 ${remaining} \u4E2A`,
  releasesLoadFailed: "\u8BFB\u53D6\u5931\u8D25\uFF0C\u6536\u8D77\u540E\u91CD\u65B0\u5C55\u5F00\u53EF\u91CD\u8BD5\u3002",
  chooseConditionsLegend: "\u9009\u62E9\u4F60\u5728\u610F\u7684\u6761\u4EF6",
  moreFiltersSummary: "\u66F4\u591A\u7B5B\u9009 \u25BE",
  clearSelectedFilters: "\u6E05\u9664\u5DF2\u9009",
  noMatchingConditions: "\u6682\u65E0\u7B26\u5408\u6240\u9009\u6761\u4EF6\u7684\u6269\u5C55",
  collectionHeading: "\u540C\u7C7B\u5408\u96C6",
  zeroExtensions: "0 \u4E2A\u6269\u5C55",
  emptySection: "\u5F53\u524D\u7B5B\u9009\u4E0B\u6682\u65E0\u6269\u5C55\u3002",
  collectionBadge: (count) => `\u5408\u96C6 \xB7 ${count} \u4E2A\u540C\u7C7B`,
  expandLabel: "\u5C55\u5F00 \u25BE",
  collapseLabel: "\u6536\u8D77 \u25B4",
  listedCount: (shown, total) => `\u5DF2\u5217\u51FA ${shown} / ${total} \u4E2A\u6269\u5C55`,
  perPage: "\u6BCF\u9875\u663E\u793A",
  layoutLabel: "\u5E03\u5C40\u5207\u6362",
  layoutGrid: "\u53CC\u5217\u5361\u7247",
  layoutList: "\u5355\u5217\u5217\u8868",
  pagerShown: (from, to, total) => `\u663E\u793A ${from}\u2013${to}\uFF0C\u5171 ${total} \u4E2A`,
  prevPage: "\u2039 \u4E0A\u4E00\u9875",
  nextPage: "\u4E0B\u4E00\u9875 \u203A",
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: (remaining) => `\u663E\u793A\u66F4\u591A \xB7 \u8FD8\u6709 ${remaining} \u9879 \u2193`,
  showMoreCards: (remaining) => `\u663E\u793A\u66F4\u591A \xB7 \u8FD8\u6709 ${remaining} \u4E2A`,
  chooseSectionAria: "\u9009\u62E9\u5206\u533A",
  choosePurposeAria: "\u9009\u62E9\u5177\u4F53\u7528\u9014",
  listSeparator: "\u3001",
  platforms: { darwin: "macOS", win32: "Windows", linux: "Linux", unknown: "\u672A\u8BC6\u522B" },
  sectionNames: {
    fresh: "\u6700\u65B0\u4E0A\u67B6",
    chat: "\u804A\u5929\u4E0E\u793E\u4EA4",
    media: "\u8BED\u97F3\u4E0E\u89C6\u542C",
    daily: "\u966A\u4F34\u4E0E\u684C\u5BA0\u751F\u6D3B",
    game: "\u6E38\u620F\u4E0E\u5A31\u4E50",
    web_work: "\u6548\u7387\u4E0E\u529E\u516C\u4E0A\u7F51",
    infra: "\u6A21\u578B\u6E90\u4E0E\u7CFB\u7EDF\u7EF4\u62A4"
  },
  shortNavNames: {
    fresh: "\u6700\u65B0\u4E0A\u67B6",
    chat: "\u804A\u5929",
    media: "\u89C6\u542C",
    daily: "\u966A\u4F34",
    game: "\u6E38\u620F",
    web_work: "\u6548\u7387",
    infra: "\u7CFB\u7EDF"
  },
  guidePurposes: {
    join: { name: "\u5728 QQ \u7FA4\u91CC\u4E00\u8D77\u804A\u5929", example: "\u8BA9 Coopanion \u5728\u7FA4\u91CC\u770B\u6D88\u606F\u3001\u56DE\u6D88\u606F\u3002" },
    organize: { name: "\u5E2E\u6211\u627E\u56DE\u7FA4\u91CC\u7684\u6D88\u606F", example: "\u627E\u5386\u53F2\u6D88\u606F\uFF0C\u6216\u628A\u4E00\u957F\u4E32\u8F6C\u53D1\u7FFB\u5F00\u770B\u3002" },
    voice: { name: "\u628A\u7FA4\u8BED\u97F3\u53D8\u6210\u6587\u5B57", example: "\u6536\u5230\u8BED\u97F3\u65F6\uFF0C\u4E5F\u80FD\u77E5\u9053\u5BF9\u65B9\u8BF4\u4E86\u4EC0\u4E48\u3002" },
    wechat: { name: "\u5728\u5FAE\u4FE1\u91CC\u4E00\u8D77\u804A", example: "\u60F3\u628A\u65E5\u5E38\u5BF9\u8BDD\u63A5\u5230\u5FAE\u4FE1\u3002" },
    together: { name: "\u627E\u4E2A\u4E00\u8D77\u542C\u6B4C\u7684\u642D\u5B50", example: "\u653E\u6B4C\u65F6\u804A\u804A\u8FD9\u9996\u6B4C\uFF0C\u6216\u4E00\u8D77\u8DDF\u7740\u542C\u3002" },
    lyrics: { name: "\u542C\u6B4C\u65F6\u60F3\u770B\u6B4C\u8BCD", example: "\u770B\u770B\u73B0\u5728\u5531\u5230\u54EA\u53E5\uFF0C\u4E5F\u80FD\u804A\u804A\u6B4C\u8BCD\u3002" },
    "request-song": { name: "\u8BF4\u4E2A\u6B4C\u540D\uFF0C\u5B83\u5E2E\u6211\u653E", example: "\u8BF4\u51FA\u60F3\u542C\u7684\u6B4C\uFF0C\u9002\u5408\u60F3\u5C11\u52A8\u9F20\u6807\u7684\u4EBA\u3002" },
    "read-aloud": { name: "\u628A\u6587\u5B57\u5FF5\u51FA\u6765", example: "\u7528\u66F4\u559C\u6B22\u7684\u58F0\u97F3\u542C\u5B83\u8BF4\u8BDD\u3002" },
    record: { name: "\u5E2E\u6211\u8BB0\u4E2A\u5F85\u529E", example: "\u6BD4\u5982\u8BB0\u4E0B\u660E\u5929\u8981\u4EA4\u7684\u4E1C\u897F\u3002" },
    remind: { name: "\u5230\u70B9\u63D0\u9192\u6211", example: "\u6BD4\u5982\u4E0A\u8BFE\u524D\u3001\u559D\u6C34\u65F6\u63D0\u9192\u4E00\u53E5\u3002" },
    automate: { name: "\u5230\u70B9\u5E2E\u6211\u5207\u6362\u8BBE\u7F6E", example: "\u6BD4\u5982\u665A\u4E0A\u81EA\u52A8\u6362\u4E2A\u6A21\u578B\u3001\u5173\u6389\u63D2\u4EF6\u3002" },
    weather: { name: "\u770B\u770B\u4ECA\u5929\u8981\u4E0D\u8981\u5E26\u4F1E", example: "\u770B\u770B\u5F53\u5730\u5929\u6C14\uFF0C\u51FA\u95E8\u524D\u5FC3\u91CC\u6709\u6570\u3002" },
    tarot: { name: "\u4E00\u8D77\u62BD\u5F20\u724C", example: "\u8BD5\u8BD5\u6BCF\u65E5\u4E00\u62BD\uFF0C\u6216\u7528\u724C\u9635\u6574\u7406\u601D\u8DEF\u3002" },
    rpg: { name: "\u4E00\u8D77\u73A9\u6545\u4E8B\u6216\u8DD1\u56E2", example: "\u4E00\u8D77\u63A2\u7D22\u6545\u4E8B\uFF0C\u63B7\u9AB0\u51B3\u5B9A\u63A5\u4E0B\u6765\u53D1\u751F\u4EC0\u4E48\u3002" },
    "game-buddy": { name: "\u73A9\u6E38\u620F\u65F6\u8BA9\u5B83\u966A\u6211", example: "\u804A\u804A\u6B63\u5728\u73A9\u7684\u6E38\u620F\uFF0C\u6216\u8BF7\u5B83\u5E2E\u5FD9\u770B\u770B\u5C40\u52BF\u3002" },
    "web-search": { name: "\u5E2E\u6211\u4E0A\u7F51\u627E\u8D44\u6599", example: "\u9047\u5230\u95EE\u9898\u65F6\uFF0C\u5E2E\u6211\u641C\u7F51\u9875\u6216\u627E\u6765\u6E90\u3002" },
    office: { name: "\u5E2E\u6211\u5904\u7406\u6587\u6863", example: "\u8BFB\u6587\u4EF6\u3001\u6574\u7406\u8868\u683C\u6216\u751F\u6210\u529E\u516C\u6587\u6863\u3002" },
    model: { name: "\u8BD5\u8BD5\u522B\u7684 AI \u6A21\u578B", example: "\u8FDE\u63A5\u53E6\u4E00\u5BB6\u6A21\u578B\u670D\u52A1\uFF0C\u6216\u8BD5\u8BD5\u7535\u8111\u4E0A\u7684\u6A21\u578B\u3002" },
    diagnose: { name: "\u770B\u770B\u54EA\u91CC\u51FA\u4E86\u95EE\u9898", example: "\u9047\u5230\u5F02\u5E38\u65F6\u67E5\u770B\u65E5\u5FD7\u3001\u68C0\u67E5\u8FD0\u884C\u72B6\u6001\u3002" }
  },
  conditionBundles: {
    official_qq: "\u5B98\u65B9\u63A5\u53E3 / \u626B\u7801\u5373\u7528",
    onebot: "OneBot \u6865\u63A5",
    chat_history: "\u804A\u5929\u8BB0\u5F55\u4E0E\u62C6\u8F6C\u53D1",
    voice_stt: "\u8BED\u97F3 / \u8F6C\u6587\u5B57",
    confirm_send: "\u53D1\u9001\u524D\u786E\u8BA4",
    qzone_emoji: "QQ \u7A7A\u95F4\u4E0E\u8868\u60C5\u5305"
  },
  plainFeatures: {
    "\u626B\u7801\u7ED1\u5B9A": "\u626B\u7801\u8FDE\u63A5",
    "\u53D1\u9001\u524D\u786E\u8BA4": "\u53D1\u6D88\u606F\u524D\u5148\u95EE\u4F60",
    "\u804A\u5929\u5386\u53F2": "\u80FD\u627E\u65E7\u6D88\u606F",
    "\u62C6\u89E3\u5D4C\u5957\u5408\u5E76\u8F6C\u53D1": "\u80FD\u62C6\u5F00\u591A\u5C42\u8F6C\u53D1",
    "\u7FA4\u6D88\u606F\u6574\u7406": "\u80FD\u6574\u7406\u7FA4\u6D88\u606F",
    "\u5408\u5E76\u8F6C\u53D1": "\u80FD\u5904\u7406\u8F6C\u53D1\u6D88\u606F",
    "\u8BED\u97F3\u8F6C\u5199": "\u8BED\u97F3\u53D8\u6587\u5B57",
    "\u540C\u6B65\u542C\u6B4C": "\u53EF\u4EE5\u4E00\u8D77\u542C",
    "\u6B4C\u8BCD": "\u80FD\u770B\u6B4C\u8BCD",
    "\u97F3\u4E50\u961F\u5217": "\u80FD\u6392\u6B4C\u5355",
    "\u5468\u671F\u63D0\u9192": "\u53EF\u4EE5\u91CD\u590D\u63D0\u9192",
    "\u8BFE\u8868\u5BFC\u5165": "\u80FD\u5BFC\u5165\u8BFE\u8868",
    "\u65E5\u5386\u540C\u6B65": "\u80FD\u540C\u6B65\u65E5\u5386"
  }
};
var zhHant = {
  lang: "zh-Hant",
  htmlLang: "zh-Hant",
  locale: "zh-TW",
  pageTitle: "\u64F4\u5145\u6307\u5357\u91DD \xB7 Cortico",
  brandName: "\u64F4\u5145\u6307\u5357\u91DD",
  brandSub: "Cortico \u64F4\u5145\u5E02\u96C6",
  primaryNavLabel: "\u4E3B\u5C0E\u89BD",
  langLabel: "\u4ECB\u9762\u8A9E\u8A00",
  platformLabel: "\u6211\u7684\u7CFB\u7D71",
  hideIncompatible: "\u96B1\u85CF\u5DF2\u77E5\u4E0D\u76F8\u5BB9",
  backTopLabel: "\u56DE\u5230\u9802\u90E8",
  breadcrumbLabel: "\u76EE\u524D\u4F4D\u7F6E",
  heroSectionLabel: "\u627E\u64F4\u5145",
  heroTitle: "\u627E Coo \u64F4\u5145",
  heroSub: "\u8F38\u5165\u95DC\u9375\u5B57\uFF08\u5982\u300C\u63D0\u9192\u300D\u300C\u4E00\u8D77\u807D\u6B4C\u300D\u300C\u9023 QQ \u7FA4\u300D\uFF09\uFF0C\u6216\u9EDE\u4E0B\u65B9\u7684\u5834\u666F\u700F\u89BD\u64F4\u5145\u3002",
  searchExpandLabel: "\u5C55\u958B\u641C\u5C0B",
  searchInputLabel: "\u641C\u5C0B\u64F4\u5145",
  searchClearLabel: "\u6E05\u9664\u641C\u5C0B",
  orderLabel: "\u6392\u5E8F",
  orderDaily: "\u6BCF\u65E5\u8F2A\u63DB",
  orderDownloads: "\u8FD1\u6708\u4E0B\u8F09\u591A\u8005\u512A\u5148",
  orderScore: "\u5E02\u96C6\u5206\u9AD8\u8005\u512A\u5148",
  orderName: "\u6309\u540D\u7A31",
  shelfNavLabel: "\u5FEB\u901F\u8DF3\u81F3\u5206\u5340",
  footerOfficialIndex: "Cortico \u5B98\u65B9\u5E02\u96C6\u7D22\u5F15",
  footerNpmNote: "\u4E0B\u8F09\u7D71\u8A08\u4F86\u81EA npm",
  closeModal: "\u95DC\u9589 \xB7 Esc",
  loadingSnapshot: "\u6B63\u5728\u8B80\u53D6\u5E02\u96C6\u5FEB\u7167\u2026",
  snapshotFailed: "\u5E02\u96C6\u5FEB\u7167\u8B80\u53D6\u5931\u6557\uFF0C\u8ACB\u91CD\u65B0\u6574\u7406\u5F8C\u91CD\u8A66\u3002",
  snapshotStatus: (count, shortDate) => `\u5171 ${count} \u500B\u64F4\u5145 \xB7 \u66F4\u65B0\u65BC ${shortDate}`,
  snapshotTimeTitle: (time) => "\u5E02\u96C6\u5FEB\u7167\u6642\u9593\uFF1A" + time,
  allExtensions: "\u5168\u90E8\u64F4\u5145",
  navHome: "\u9996\u9801",
  navRankings: "\u699C\u55AE",
  backHome: "\u2190 \u8FD4\u56DE\u9996\u9801",
  backPrevious: "\u2190 \u8FD4\u56DE\u4E0A\u4E00\u9801",
  crumbSection: "\u5206\u5340",
  crumbSearch: "\u641C\u5C0B",
  allResults: "\u5168\u90E8\u7D50\u679C",
  matchedResults: "\u7B26\u5408\u7684\u64F4\u5145",
  searchPlaceholder: "\u8F38\u5165\u95DC\u9375\u5B57\u3001\u64F4\u5145\u540D\u7A31\u3001\u5957\u4EF6\u540D\u7A31\u6216\u4F5C\u8005",
  searchSubmit: "\u641C\u5C0B",
  searchPageTitle: (query) => `\u641C\u5C0B\u300C${query}\u300D`,
  searchPageSub: (count) => `\u5171\u627E\u5230 ${count} \u500B\u76F8\u95DC\u64F4\u5145`,
  sectionPageSub: (count) => `${count} \u500B\u64F4\u5145`,
  freshTitle: "\u6700\u65B0\u4E0A\u67B6",
  freshSub: "\u4F9D\u767C\u5E03\u6642\u9593\u7531\u65B0\u5230\u820A\u6392\u5217",
  authorLabel: "\u4F5C\u8005",
  authorProfile: "GitHub \u4E3B\u9801 \u2197",
  authorSummary: (author, count) => `${author} \xB7 \u5171 ${count} \u500B\u64F4\u5145`,
  reportIssue: "\u56DE\u5831\u554F\u984C / \u885D\u7A81 \u2197",
  liveCommentsLabel: (time) => "\u7DDA\u4E0A\u6700\u65B0\u5FEB\u7167 \xB7 \u8B80\u53D6\u65BC " + time,
  snapshotCommentsLabel: (time) => "\u672C\u6A5F\u516C\u958B\u5FEB\u7167 \xB7 \u8B80\u53D6\u65BC " + time,
  publicSnapshotFallback: "GitHub \u516C\u958B\u5FEB\u7167",
  sortLabel: "\u6392\u5E8F",
  sortRelevance: "\u7D9C\u5408",
  sortDownloads: "\u4E0B\u8F09\u91CF",
  sortScore: "\u5E02\u96C6\u5206",
  noResults: "\u66AB\u7121\u76F8\u95DC\u64F4\u5145",
  clearSearch: "\u6E05\u9664\u641C\u5C0B",
  rankingsTitle: "\u64F4\u5145\u699C\u55AE",
  rankingsSub: "\u57FA\u65BC\u8FD1 30 \u5929 npm \u4E0B\u8F09\u7D71\u8A08\u8207\u5E02\u96C6\u516C\u958B\u5FEB\u7167",
  rankingHotTab: "\u71B1\u9580\u4E0B\u8F09\u699C",
  rankingRisingTab: "\u8FD1\u671F\u9ED1\u99AC\u699C",
  rankingHotRule: (windowText) => `\u4F9D\u8FD1 30 \u5929\u4E0B\u8F09\u91CF\u6392\u5E8F${windowText ? `\uFF08${windowText}\uFF09` : ""}`,
  rankingRisingRule: (days) => `\u8FD1 ${days} \u5929\u65B0\u767C\u5E03\u7684\u64F4\u5145\uFF0C\u4F9D\u8FD1\u671F\u71B1\u5EA6\u6392\u5E8F`,
  rankingEmpty: "\u76EE\u524D\u7BE9\u9078\u689D\u4EF6\u4E0B\u66AB\u7121\u4E0A\u699C\u64F4\u5145\u3002",
  downloadsUnit: (n) => `${n} \u6B21\u4E0B\u8F09`,
  risingHeatMain: (heat) => `\u71B1\u5EA6 ${heat}`,
  risingDownloadsSub: (downloads) => `${downloads} \u6B21\u4E0B\u8F09`,
  rankBadgeAria: (rank2) => `\u7B2C ${rank2} \u540D`,
  versionPrefix: (version2) => `\u7248\u672C ${version2}`,
  publishedOn: (mmdd) => `${mmdd} \u767C\u5E03`,
  votesMeta: (up, down, comments) => `\u8B9A ${up} \xB7 \u8E29 ${down} \xB7 \u7559\u8A00 ${comments}`,
  viewReplacement: "\u67E5\u770B\u66FF\u4EE3\u64F4\u5145",
  deprecatedPill: "\u5DF2\u68C4\u7528",
  supersededPill: "\u5DF2\u6709\u66FF\u4EE3\u64F4\u5145",
  replacementPrefix: (id) => `\u66FF\u4EE3\u64F4\u5145 ${id}`,
  setupPending: "\u63A5\u5165\u9700\u6C42\u5F85\u6838\u5BE6",
  osUnknownShort: "\u7CFB\u7D71\u672A\u8B58\u5225",
  osPendingShort: "\u7CFB\u7D71\u76F8\u5BB9\u5F85\u6838\u5BE6",
  osUnsupportedShort: "\u6240\u9078\u7CFB\u7D71\u4E0D\u652F\u63F4",
  originalTextPrefix: "\u539F\u6587 \xB7 ",
  translatedTextPrefix: "\u8B6F\u6587 \xB7 ",
  zhTranslationLabel: "\u4E2D\u6587\u8B6F\u6587",
  viewOriginal: "\u67E5\u770B\u539F\u6587",
  whyHere: "\u70BA\u4EC0\u9EBC\u51FA\u73FE\u5728\u9019\u88E1",
  publicComparison: "\u516C\u958B\u8072\u660E\u5C0D\u6BD4",
  comparisonScope: (count) => `\u6BD4\u8F03\u7BC4\u570D \xB7 ${count} \u500B\u5019\u9078\uFF08\u542B\u672C\u9805\uFF09`,
  thisItemSuffix: "\uFF08\u672C\u9805\uFF09",
  noDiffExtracted: "\u73FE\u6709\u516C\u958B\u8CC7\u6599\u672A\u64F7\u53D6\u5230\u53EF\u5C0D\u7167\u7684\u5DEE\u7570\u3002",
  declaredByCount: (declared, total) => ` \xB7 ${declared} / ${total} \u500B\u5019\u9078\u6709\u516C\u958B\u7DDA\u7D22`,
  viewClaimSource: "\u67E5\u770B\u8072\u660E\u8207\u51FA\u8655",
  contextTooltip: (chars, tools) => `\u5E38\u99D0\u63D0\u793A\u8A5E\u5B57\u5143\u6578 ${chars} \xB7 \u5DE5\u5177\u6578 ${tools}`,
  unknownValue: "\u672A\u77E5",
  certifiedPill: "\u8A8D\u8B49",
  officialPill: "\u5B98\u65B9",
  publicClaimHint: (excerpt) => `\u516C\u958B\u8072\u660E\u7DDA\u7D22 \xB7 ${excerpt}`,
  publicToolsSummary: (count) => `\u516C\u958B\u5DE5\u5177 \xB7 ${count} \u9805`,
  maybeBrokenPrefix: "\u53EF\u80FD\u5931\u6548 \xB7 ",
  downloadWindowLabels: {
    observed: "\u5B8C\u6574\u7D71\u8A08\u8996\u7A97",
    partial: "\u8996\u7A97\u50C5\u8986\u84CB\u90E8\u5206\u4E0A\u67B6\u6642\u9593",
    "before-release": "\u7D71\u8A08\u8996\u7A97\u672A\u8986\u84CB\u9996\u767C",
    missing: "\u4E0B\u8F09\u8CC7\u6599\u66AB\u7F3A"
  },
  scoreHeatLine: (heat, windowLabel) => `\u8FD1\u671F\u71B1\u5EA6 ${heat === null ? "\u5F85\u89C0\u6E2C" : `${heat}/40`} \xB7 ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) => `${windowText}${downloads === null ? "\u4E0B\u8F09\u6578\u672A\u77E5" : `\u4E0B\u8F09 ${downloads} \xB7 \u767C\u7248\u5E73\u6ED1\u53C3\u8003 ${adjusted ?? "\u5F85\u89C0\u6E2C"}`}`,
  scoreTrustLine: (trust, up, down) => `\u793E\u7FA4\u53E3\u7891 ${trust === null ? "\u66AB\u7121\u8B9A\u8E29\u7D00\u9304" : `${trust}/30 \xB7 \u8B9A ${up} / \u8E29 ${down}`}`,
  scoreTrustFormula: "\u6709\u6295\u7968\u6642\uFF0C\u4F9D 30 \xD7\uFF08\u8B9A + 2\uFF09\xF7\uFF08\u7E3D\u7968\u6578 + 4\uFF09\u5E73\u6ED1\u3002\u5B98\u65B9\u8207\u8A8D\u8B49\u55AE\u7368\u986F\u793A\u3002",
  scoreHealthLine: (health, breakdown) => `\u516C\u958B\u8CC7\u6599 ${health}/30 \xB7 ${breakdown}`,
  scorePenaltyLine: (penalty) => `\u5BE6\u8CEA\u8A0A\u865F\u964D\u6B0A \u2212${penalty}\uFF08\u4E0A\u9650 12\uFF09`,
  scoreFootnote: "\u4E0B\u8F09\u8986\u84CB\u5B8C\u6574\u8996\u7A97\u4E14\u6709\u8B9A\u8E29\u7D00\u9304\u6642\u986F\u793A\u5E02\u96C6\u5206\u3002\u516C\u958B\u8CC7\u6599\u55AE\u9805\u96A8\u6642\u53EF\u67E5\u770B\u3002",
  scoreSummary: (health, total) => `\u8CC7\u6599 ${health}/30 \xB7 ${total === null ? "\u5E02\u96C6\u5206\u5F85\u89C0\u6E2C" : `\u5E02\u96C6\u5206 ${total}/100`}`,
  linkOfficialDescribe: "\u5B98\u65B9\u81EA\u63CF\u8FF0",
  linkChangelog: "\u66F4\u65B0\u65E5\u8A8C",
  linkDiscussion: "\u5E02\u96C6\u8A0E\u8AD6",
  packageInfoHeading: "\u5957\u4EF6\u8CC7\u8A0A",
  fieldAuthor: "\u4F5C\u8005",
  fieldVersion: "\u7D22\u5F15\u7248\u672C",
  fieldPublished: "\u7248\u672C\u767C\u5E03\u6642\u9593",
  fieldCreated: "\u9996\u6B21\u767C\u5E03",
  fieldReleaseCount: "\u767C\u5E03\u7248\u672C",
  fieldLicense: "\u6388\u6B0A\u689D\u6B3E",
  fieldUnpackedSize: "\u89E3\u5305\u5927\u5C0F",
  fieldFileCount: "\u6A94\u6848\u6578",
  fieldMaintainers: "\u7DAD\u8B77\u8005",
  fieldNode: "Node.js",
  fieldSystem: "\u7CFB\u7D71",
  fieldDependencies: "npm \u76F8\u4F9D",
  fieldKeywords: "\u95DC\u9375\u5B57",
  fieldMonthlyDownloads: "\u8FD1\u6708\u4E0B\u8F09",
  noneValue: "\u7121",
  notIndexed: "\u672A\u6536\u9304",
  sourceRepoLink: "\u539F\u59CB\u78BC\u5132\u5B58\u5EAB",
  screenshotsHeading: "\u622A\u5716",
  screenshotAlt: (name) => `${name}\u7684\u5E02\u96C6\u622A\u5716`,
  discussionHeading: "GitHub \u5E02\u96C6\u8A0E\u8AD6",
  openGithubDiscussion: "\u5728 GitHub \u67E5\u770B\u539F\u5E16\u6216\u53C3\u8207\u8A0E\u8AD6",
  noDiscussionIndexed: "\u76EE\u524D\u7D22\u5F15\u672A\u6536\u9304 GitHub \u8A0E\u8AD6\u5E16\u3002",
  noCommentsInSnapshot: "\u5E02\u96C6\u5FEB\u7167\u66AB\u7121\u7559\u8A00\u3002",
  deletedGithubUser: "\u5DF2\u522A\u9664\u7684 GitHub \u4F7F\u7528\u8005",
  repliesSummary: (count) => `${count} \u5247\u56DE\u8986`,
  loadingComments: "\u6B63\u5728\u8B80\u53D6 GitHub \u7559\u8A00\u2026",
  noCommentBody: "\u76EE\u524D\u5FEB\u7167\u672A\u6536\u9304\u7559\u8A00\u5167\u6587\uFF0C\u53EF\u958B\u555F GitHub \u67E5\u770B\u3002",
  moreComments: (remaining) => `\u986F\u793A\u66F4\u591A\u7559\u8A00 \xB7 \u9084\u6709 ${remaining} \u5247`,
  retryComments: "\u91CD\u65B0\u8B80\u53D6\u7559\u8A00",
  commentsLoadFailed: "\u7559\u8A00\u5FEB\u7167\u66AB\u6642\u7121\u6CD5\u8B80\u53D6\u3002",
  installToCoo: "\u5B89\u88DD\u5230 Coo",
  installToCooTitle: "\u7531 Coo \u5B89\u88DD\uFF0C\u91CD\u555F\u5F8C\u751F\u6548",
  installProcessing: "\u6B63\u5728\u8655\u7406\u5B89\u88DD\u8ACB\u6C42\u2026",
  installedRestartNote: "\u5DF2\u5B89\u88DD\uFF0C\u91CD\u555F Coo \u7A0B\u5E8F\u5F8C\u751F\u6548\u3002",
  installedLabel: "\u5DF2\u5B89\u88DD",
  installFailed: (msg) => `\u5B89\u88DD\u5931\u6557\uFF1A${msg}`,
  installConfirmBody: (name, version2) => `\u5B89\u88DD ${name}@${version2}\uFF1F\u8ACB\u78BA\u8A8D\u4FE1\u4EFB\u64F4\u5145\u767C\u5E03\u8005\u3002\u5B89\u88DD\u5F8C\u9700\u8981\u91CD\u555F Coo\u3002`,
  installWaitCurrent: "\u8ACB\u7B49\u5F85\u76EE\u524D\u5B89\u88DD\u5B8C\u6210\u3002",
  installUnconfirmed: "Coo \u672A\u78BA\u8A8D\u5B89\u88DD\u6210\u529F\u3002",
  cancelBtn: "\u53D6\u6D88",
  confirmInstallBtn: "\u78BA\u8A8D\u5B89\u88DD",
  downloadExtension: "\u4E0B\u8F09\u64F4\u5145",
  downloadThisVersion: "\u4E0B\u8F09\u6B64\u7248\u672C",
  downloadUrlPending: "\u6B64\u7248\u672C\u4E0B\u8F09\u4F4D\u5740\u5F85\u6838\u5BE6",
  downloading: "\u6B63\u5728\u4E0B\u8F09\u2026",
  savedToBrowser: "\u5DF2\u4EA4\u7D66\u700F\u89BD\u5668\u5132\u5B58\u3002",
  retryFromNpm: "\u5F9E npm \u4E0B\u8F09\u91CD\u8A66",
  releaseHistoryHeading: "\u6B77\u53F2\u7248\u672C",
  releaseDatePending: "\u767C\u5E03\u65E5\u671F\u5F85\u6838\u5BE6",
  currentIndexedVersion: "\u76EE\u524D\u7D22\u5F15\u7248",
  prereleaseTag: "\u9810\u767C\u884C\u7248",
  contractMatches: "\u5951\u7D04\u7B26\u5408 Cortico 0.2.19",
  contractMismatch: "\u8207\u53C3\u8003 Cortico 0.2.19 \u7684\u5951\u7D04\u6216\u7248\u672C\u9700\u6C42\u4E0D\u7B26",
  contractPending: "Cortico \u5951\u7D04\u5F85\u6838\u5BE6",
  npmDeprecatedPrefix: (msg) => `npm \u5DF2\u68C4\u7528 \xB7 ${msg}`,
  loadingReleases: "\u6B63\u5728\u8B80\u53D6\u7248\u672C\u7D00\u9304\u2026",
  noReleasesInSnapshot: "\u76EE\u524D\u5FEB\u7167\u66AB\u7121\u6B77\u53F2\u7248\u672C\u3002",
  releasesTotalNote: (count) => `\u5171 ${count} \u500B\u7248\u672C\u3002\u7CFB\u7D71\u8207\u5951\u7D04\u63D0\u793A\u4F9D\u8A72\u7248\u672C\u516C\u958B\u8072\u660E\u986F\u793A\u3002`,
  moreReleases: (remaining) => `\u986F\u793A\u66F4\u591A\u7248\u672C \xB7 \u9084\u6709 ${remaining} \u500B`,
  releasesLoadFailed: "\u8B80\u53D6\u5931\u6557\uFF0C\u6536\u5408\u5F8C\u91CD\u65B0\u5C55\u958B\u53EF\u91CD\u8A66\u3002",
  chooseConditionsLegend: "\u9078\u64C7\u4F60\u5728\u610F\u7684\u689D\u4EF6",
  moreFiltersSummary: "\u66F4\u591A\u7BE9\u9078 \u25BE",
  clearSelectedFilters: "\u6E05\u9664\u5DF2\u9078",
  noMatchingConditions: "\u66AB\u7121\u7B26\u5408\u6240\u9078\u689D\u4EF6\u7684\u64F4\u5145",
  collectionHeading: "\u540C\u985E\u5408\u96C6",
  zeroExtensions: "0 \u500B\u64F4\u5145",
  emptySection: "\u76EE\u524D\u7BE9\u9078\u4E0B\u66AB\u7121\u64F4\u5145\u3002",
  collectionBadge: (count) => `\u5408\u96C6 \xB7 ${count} \u500B\u540C\u985E`,
  expandLabel: "\u5C55\u958B \u25BE",
  collapseLabel: "\u6536\u5408 \u25B4",
  listedCount: (shown, total) => `\u5DF2\u5217\u51FA ${shown} / ${total} \u500B\u64F4\u5145`,
  perPage: "\u6BCF\u9801\u986F\u793A",
  layoutLabel: "\u7248\u9762\u5207\u63DB",
  layoutGrid: "\u96D9\u6B04\u5361\u7247",
  layoutList: "\u55AE\u6B04\u5217\u8868",
  pagerShown: (from, to, total) => `\u986F\u793A ${from}\u2013${to}\uFF0C\u5171 ${total} \u500B`,
  prevPage: "\u2039 \u4E0A\u4E00\u9801",
  nextPage: "\u4E0B\u4E00\u9801 \u203A",
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: (remaining) => `\u986F\u793A\u66F4\u591A \xB7 \u9084\u6709 ${remaining} \u9805 \u2193`,
  showMoreCards: (remaining) => `\u986F\u793A\u66F4\u591A \xB7 \u9084\u6709 ${remaining} \u500B`,
  chooseSectionAria: "\u9078\u64C7\u5206\u5340",
  choosePurposeAria: "\u9078\u64C7\u5177\u9AD4\u7528\u9014",
  listSeparator: "\u3001",
  platforms: { darwin: "macOS", win32: "Windows", linux: "Linux", unknown: "\u672A\u8B58\u5225" },
  sectionNames: {
    fresh: "\u6700\u65B0\u4E0A\u67B6",
    chat: "\u804A\u5929\u8207\u793E\u4EA4",
    media: "\u8A9E\u97F3\u8207\u8996\u807D",
    daily: "\u966A\u4F34\u8207\u684C\u5BF5\u751F\u6D3B",
    game: "\u904A\u6232\u8207\u5A1B\u6A02",
    web_work: "\u6548\u7387\u8207\u8FA6\u516C\u4E0A\u7DB2",
    infra: "\u6A21\u578B\u6E90\u8207\u7CFB\u7D71\u7DAD\u8B77"
  },
  shortNavNames: {
    fresh: "\u6700\u65B0\u4E0A\u67B6",
    chat: "\u804A\u5929",
    media: "\u8996\u807D",
    daily: "\u966A\u4F34",
    game: "\u904A\u6232",
    web_work: "\u6548\u7387",
    infra: "\u7CFB\u7D71"
  },
  guidePurposes: {
    join: { name: "\u5728 QQ \u7FA4\u88E1\u4E00\u8D77\u804A\u5929", example: "\u8B93 Coopanion \u5728\u7FA4\u88E1\u770B\u8A0A\u606F\u3001\u56DE\u8A0A\u606F\u3002" },
    organize: { name: "\u5E6B\u6211\u627E\u56DE\u7FA4\u88E1\u7684\u8A0A\u606F", example: "\u627E\u6B77\u53F2\u8A0A\u606F\uFF0C\u6216\u628A\u4E00\u9577\u4E32\u8F49\u767C\u7FFB\u958B\u770B\u3002" },
    voice: { name: "\u628A\u7FA4\u8A9E\u97F3\u8B8A\u6210\u6587\u5B57", example: "\u6536\u5230\u8A9E\u97F3\u6642\uFF0C\u4E5F\u80FD\u77E5\u9053\u5C0D\u65B9\u8AAA\u4E86\u4EC0\u9EBC\u3002" },
    wechat: { name: "\u5728\u5FAE\u4FE1\u88E1\u4E00\u8D77\u804A", example: "\u60F3\u628A\u65E5\u5E38\u5C0D\u8A71\u63A5\u5230\u5FAE\u4FE1\u3002" },
    together: { name: "\u627E\u500B\u4E00\u8D77\u807D\u6B4C\u7684\u642D\u5B50", example: "\u653E\u6B4C\u6642\u804A\u804A\u9019\u9996\u6B4C\uFF0C\u6216\u4E00\u8D77\u8DDF\u8457\u807D\u3002" },
    lyrics: { name: "\u807D\u6B4C\u6642\u60F3\u770B\u6B4C\u8A5E", example: "\u770B\u770B\u73FE\u5728\u5531\u5230\u54EA\u53E5\uFF0C\u4E5F\u80FD\u804A\u804A\u6B4C\u8A5E\u3002" },
    "request-song": { name: "\u8AAA\u500B\u6B4C\u540D\uFF0C\u5B83\u5E6B\u6211\u653E", example: "\u8AAA\u51FA\u60F3\u807D\u7684\u6B4C\uFF0C\u9069\u5408\u60F3\u5C11\u52D5\u6ED1\u9F20\u7684\u4EBA\u3002" },
    "read-aloud": { name: "\u628A\u6587\u5B57\u5538\u51FA\u4F86", example: "\u7528\u66F4\u559C\u6B61\u7684\u8072\u97F3\u807D\u5B83\u8AAA\u8A71\u3002" },
    record: { name: "\u5E6B\u6211\u8A18\u500B\u5F85\u8FA6", example: "\u6BD4\u5982\u8A18\u4E0B\u660E\u5929\u8981\u4EA4\u7684\u6771\u897F\u3002" },
    remind: { name: "\u5230\u9EDE\u63D0\u9192\u6211", example: "\u6BD4\u5982\u4E0A\u8AB2\u524D\u3001\u559D\u6C34\u6642\u63D0\u9192\u4E00\u53E5\u3002" },
    automate: { name: "\u5230\u9EDE\u5E6B\u6211\u5207\u63DB\u8A2D\u5B9A", example: "\u6BD4\u5982\u665A\u4E0A\u81EA\u52D5\u63DB\u500B\u6A21\u578B\u3001\u95DC\u6389\u5916\u639B\u3002" },
    weather: { name: "\u770B\u770B\u4ECA\u5929\u8981\u4E0D\u8981\u5E36\u5098", example: "\u770B\u770B\u7576\u5730\u5929\u6C23\uFF0C\u51FA\u9580\u524D\u5FC3\u88E1\u6709\u6578\u3002" },
    tarot: { name: "\u4E00\u8D77\u62BD\u5F35\u724C", example: "\u8A66\u8A66\u6BCF\u65E5\u4E00\u62BD\uFF0C\u6216\u7528\u724C\u9663\u6574\u7406\u601D\u8DEF\u3002" },
    rpg: { name: "\u4E00\u8D77\u73A9\u6545\u4E8B\u6216\u8DD1\u5718", example: "\u4E00\u8D77\u63A2\u7D22\u6545\u4E8B\uFF0C\u64F2\u9AB0\u6C7A\u5B9A\u63A5\u4E0B\u4F86\u767C\u751F\u4EC0\u9EBC\u3002" },
    "game-buddy": { name: "\u73A9\u904A\u6232\u6642\u8B93\u5B83\u966A\u6211", example: "\u804A\u804A\u6B63\u5728\u73A9\u7684\u904A\u6232\uFF0C\u6216\u8ACB\u5B83\u5E6B\u5FD9\u770B\u770B\u5C40\u52E2\u3002" },
    "web-search": { name: "\u5E6B\u6211\u4E0A\u7DB2\u627E\u8CC7\u6599", example: "\u9047\u5230\u554F\u984C\u6642\uFF0C\u5E6B\u6211\u641C\u7DB2\u9801\u6216\u627E\u4F86\u6E90\u3002" },
    office: { name: "\u5E6B\u6211\u8655\u7406\u6587\u4EF6", example: "\u8B80\u6A94\u6848\u3001\u6574\u7406\u8868\u683C\u6216\u7522\u751F\u8FA6\u516C\u6587\u4EF6\u3002" },
    model: { name: "\u8A66\u8A66\u5225\u7684 AI \u6A21\u578B", example: "\u9023\u63A5\u53E6\u4E00\u5BB6\u6A21\u578B\u670D\u52D9\uFF0C\u6216\u8A66\u8A66\u96FB\u8166\u4E0A\u7684\u6A21\u578B\u3002" },
    diagnose: { name: "\u770B\u770B\u54EA\u88E1\u51FA\u4E86\u554F\u984C", example: "\u9047\u5230\u7570\u5E38\u6642\u67E5\u770B\u65E5\u8A8C\u3001\u6AA2\u67E5\u57F7\u884C\u72C0\u614B\u3002" }
  },
  conditionBundles: {
    official_qq: "\u5B98\u65B9\u4ECB\u9762 / \u6383\u78BC\u5373\u7528",
    onebot: "OneBot \u6A4B\u63A5",
    chat_history: "\u804A\u5929\u7D00\u9304\u8207\u62C6\u8F49\u767C",
    voice_stt: "\u8A9E\u97F3 / \u8F49\u6587\u5B57",
    confirm_send: "\u50B3\u9001\u524D\u78BA\u8A8D",
    qzone_emoji: "QQ \u7A7A\u9593\u8207\u8868\u60C5\u5305"
  },
  plainFeatures: {
    "\u626B\u7801\u7ED1\u5B9A": "\u6383\u78BC\u9023\u63A5",
    "\u53D1\u9001\u524D\u786E\u8BA4": "\u767C\u8A0A\u606F\u524D\u5148\u554F\u4F60",
    "\u804A\u5929\u5386\u53F2": "\u80FD\u627E\u820A\u8A0A\u606F",
    "\u62C6\u89E3\u5D4C\u5957\u5408\u5E76\u8F6C\u53D1": "\u80FD\u62C6\u958B\u591A\u5C64\u8F49\u767C",
    "\u7FA4\u6D88\u606F\u6574\u7406": "\u80FD\u6574\u7406\u7FA4\u8A0A\u606F",
    "\u5408\u5E76\u8F6C\u53D1": "\u80FD\u8655\u7406\u8F49\u767C\u8A0A\u606F",
    "\u8BED\u97F3\u8F6C\u5199": "\u8A9E\u97F3\u8B8A\u6587\u5B57",
    "\u540C\u6B65\u542C\u6B4C": "\u53EF\u4EE5\u4E00\u8D77\u807D",
    "\u6B4C\u8BCD": "\u80FD\u770B\u6B4C\u8A5E",
    "\u97F3\u4E50\u961F\u5217": "\u80FD\u6392\u6B4C\u55AE",
    "\u5468\u671F\u63D0\u9192": "\u53EF\u4EE5\u91CD\u8907\u63D0\u9192",
    "\u8BFE\u8868\u5BFC\u5165": "\u80FD\u532F\u5165\u8AB2\u8868",
    "\u65E5\u5386\u540C\u6B65": "\u80FD\u540C\u6B65\u65E5\u66C6"
  }
};
var en = {
  lang: "en",
  htmlLang: "en",
  locale: "en-US",
  pageTitle: "Extension Compass \xB7 Cortico",
  brandName: "Extension Compass",
  brandSub: "Cortico Marketplace",
  primaryNavLabel: "Primary navigation",
  langLabel: "Language",
  platformLabel: "Platform",
  hideIncompatible: "Hide incompatible",
  backTopLabel: "Back to top",
  breadcrumbLabel: "Breadcrumb",
  heroSectionLabel: "Find extensions",
  heroTitle: "Find Coo Extensions",
  heroSub: 'Search by keyword (e.g. "calendar", "music", "QQ"), or pick a scenario below.',
  searchExpandLabel: "Expand search",
  searchInputLabel: "Search extensions",
  searchClearLabel: "Clear search",
  orderLabel: "Order",
  orderDaily: "Daily shuffle",
  orderDownloads: "Most downloaded",
  orderScore: "Highest score",
  orderName: "Name (A\u2013Z)",
  shelfNavLabel: "Jump to section",
  footerOfficialIndex: "Official Cortico Market Index",
  footerNpmNote: "Download stats from npm",
  closeModal: "Close \xB7 Esc",
  loadingSnapshot: "Loading marketplace snapshot\u2026",
  snapshotFailed: "Failed to load marketplace snapshot. Refresh to retry.",
  snapshotStatus: (count, shortDate) => `${count} extensions \xB7 updated ${shortDate}`,
  snapshotTimeTitle: (time) => "Snapshot generated at: " + time,
  allExtensions: "All extensions",
  navHome: "Home",
  navRankings: "Rankings",
  backHome: "\u2190 Back to Home",
  backPrevious: "\u2190 Back",
  crumbSection: "Sections",
  crumbSearch: "Search",
  allResults: "All results",
  matchedResults: "Matching extensions",
  searchPlaceholder: "Search by keyword, extension name, package ID, or author\u2026",
  searchSubmit: "Search",
  searchPageTitle: (query) => `Search "${query}"`,
  searchPageSub: (count) => `${count} matching extensions`,
  sectionPageSub: (count) => `${count} extensions`,
  freshTitle: "New Releases",
  freshSub: "Sorted by release date",
  authorLabel: "Author",
  authorProfile: "GitHub profile \u2197",
  authorSummary: (author, count) => `${author} \xB7 ${count} extensions`,
  reportIssue: "Report issue / conflict \u2197",
  liveCommentsLabel: (time) => "Live snapshot \xB7 fetched " + time,
  snapshotCommentsLabel: (time) => "Bundled snapshot \xB7 fetched " + time,
  publicSnapshotFallback: "GitHub public snapshot",
  sortLabel: "Sort",
  sortRelevance: "Relevance",
  sortDownloads: "Downloads",
  sortScore: "Score",
  noResults: "No matching extensions",
  clearSearch: "Clear search",
  rankingsTitle: "Extension Rankings",
  rankingsSub: "Based on 30-day npm downloads and public catalog snapshots",
  rankingHotTab: "Top Downloads",
  rankingRisingTab: "Rising Stars",
  rankingHotRule: (windowText) => `Sorted by 30-day downloads${windowText ? ` (${windowText})` : ""}`,
  rankingRisingRule: (days) => `Published in the last ${days} days, sorted by recent heat`,
  rankingEmpty: "No extensions match the current platform filter.",
  downloadsUnit: (n) => `${n} downloads`,
  risingHeatMain: (heat) => `Heat ${heat}`,
  risingDownloadsSub: (downloads) => `${downloads} downloads`,
  rankBadgeAria: (rank2) => `Rank #${rank2}`,
  versionPrefix: (version2) => `v${version2}`,
  publishedOn: (mmdd) => `Published ${mmdd}`,
  votesMeta: (up, down, comments) => `\u25B2 ${up} \xB7 \u25BC ${down} \xB7 ${comments} comments`,
  viewReplacement: "View replacement",
  deprecatedPill: "Deprecated",
  supersededPill: "Superseded",
  replacementPrefix: (id) => `Replaced by ${id}`,
  setupPending: "Setup requirements unverified",
  osUnknownShort: "Platform unknown",
  osPendingShort: "Compatibility unverified",
  osUnsupportedShort: "Unsupported on selected OS",
  originalTextPrefix: "Original \xB7 ",
  translatedTextPrefix: "Translated \xB7 ",
  zhTranslationLabel: "Chinese translation",
  viewOriginal: "View original",
  whyHere: "Why this matched",
  publicComparison: "Public feature comparison",
  comparisonScope: (count) => `Cohort \xB7 ${count} candidates (including this)`,
  thisItemSuffix: " (this)",
  noDiffExtracted: "No distinguishing claims found in public metadata.",
  declaredByCount: (declared, total) => ` \xB7 ${declared} / ${total} candidates declare this`,
  viewClaimSource: "View claims & sources",
  contextTooltip: (chars, tools) => `Prompt chars: ${chars} \xB7 Tools: ${tools}`,
  unknownValue: "unknown",
  certifiedPill: "Certified",
  officialPill: "Official",
  publicClaimHint: (excerpt) => `Public claim \xB7 ${excerpt}`,
  publicToolsSummary: (count) => `Declared tools \xB7 ${count}`,
  maybeBrokenPrefix: "May be broken \xB7 ",
  downloadWindowLabels: {
    observed: "Full 30-day window",
    partial: "Partial window since release",
    "before-release": "Window predates first release",
    missing: "Download data unavailable"
  },
  scoreHeatLine: (heat, windowLabel) => `Recent heat ${heat === null ? "pending" : `${heat}/40`} \xB7 ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) => `${windowText}${downloads === null ? "Downloads unknown" : `Downloads ${downloads} \xB7 release-adjusted ${adjusted ?? "pending"}`}`,
  scoreTrustLine: (trust, up, down) => `Community trust ${trust === null ? "no votes yet" : `${trust}/30 \xB7 \u25B2 ${up} / \u25BC ${down}`}`,
  scoreTrustFormula: "Smoothed as 30 \xD7 (up + 2) \xF7 (total + 4) when voted. Official & certified badges are shown separately.",
  scoreHealthLine: (health, breakdown) => `Public metadata ${health}/30 \xB7 ${breakdown}`,
  scorePenaltyLine: (penalty) => `Signal penalty \u2212${penalty} (cap 12)`,
  scoreFootnote: "Total score is shown once a full download window and votes are available.",
  scoreSummary: (health, total) => `Metadata ${health}/30 \xB7 ${total === null ? "Score pending" : `Score ${total}/100`}`,
  linkOfficialDescribe: "Official describe",
  linkChangelog: "Changelog",
  linkDiscussion: "Discussion",
  packageInfoHeading: "Package Info",
  fieldAuthor: "Author",
  fieldVersion: "Indexed version",
  fieldPublished: "Published",
  fieldCreated: "First release",
  fieldReleaseCount: "Releases",
  fieldLicense: "License",
  fieldUnpackedSize: "Unpacked size",
  fieldFileCount: "Files",
  fieldMaintainers: "Maintainers",
  fieldNode: "Node.js",
  fieldSystem: "Platform",
  fieldDependencies: "npm deps",
  fieldKeywords: "Keywords",
  fieldMonthlyDownloads: "30d downloads",
  noneValue: "None",
  notIndexed: "Not listed",
  sourceRepoLink: "Source repository",
  screenshotsHeading: "Screenshots",
  screenshotAlt: (name) => `Screenshot of ${name}`,
  discussionHeading: "GitHub Discussions",
  openGithubDiscussion: "View or join discussion on GitHub",
  noDiscussionIndexed: "No GitHub discussion indexed yet.",
  noCommentsInSnapshot: "No comments in snapshot yet.",
  deletedGithubUser: "Deleted GitHub user",
  repliesSummary: (count) => `${count} replies`,
  loadingComments: "Loading GitHub comments\u2026",
  noCommentBody: "Comment bodies are not in this snapshot. Open GitHub to view.",
  moreComments: (remaining) => `Show more comments \xB7 ${remaining} left`,
  retryComments: "Retry loading comments",
  commentsLoadFailed: "Unable to load comment snapshot.",
  installToCoo: "Install to Coo",
  installToCooTitle: "Install via Coo (takes effect after restart)",
  installProcessing: "Installing\u2026",
  installedRestartNote: "Installed. Restart Coo to take effect.",
  installedLabel: "Installed",
  installFailed: (msg) => `Install failed: ${msg}`,
  installConfirmBody: (name, version2) => `Install ${name}@${version2}? Confirm you trust the publisher. Coo must restart after installation.`,
  installWaitCurrent: "Please wait for the current installation to finish.",
  installUnconfirmed: "Coo did not confirm installation.",
  cancelBtn: "Cancel",
  confirmInstallBtn: "Confirm Install",
  downloadExtension: "Download",
  downloadThisVersion: "Download version",
  downloadUrlPending: "Archive URL unverified",
  downloading: "Downloading\u2026",
  savedToBrowser: "Saved via browser.",
  retryFromNpm: "Retry from npm",
  releaseHistoryHeading: "Release History",
  releaseDatePending: "Date unverified",
  currentIndexedVersion: "Indexed",
  prereleaseTag: "Prerelease",
  contractMatches: "Matches Cortico 0.2.19 contract",
  contractMismatch: "Does not match Cortico 0.2.19 contract",
  contractPending: "Cortico contract unverified",
  npmDeprecatedPrefix: (msg) => `Deprecated on npm \xB7 ${msg}`,
  loadingReleases: "Loading release history\u2026",
  noReleasesInSnapshot: "No release history in snapshot.",
  releasesTotalNote: (count) => `${count} releases. Platform and contract notes reflect each version's manifest.`,
  moreReleases: (remaining) => `Show more releases \xB7 ${remaining} left`,
  releasesLoadFailed: "Failed to load. Collapse and expand to retry.",
  chooseConditionsLegend: "Filter by features you care about",
  moreFiltersSummary: "More filters \u25BE",
  clearSelectedFilters: "Clear selected",
  noMatchingConditions: "No extensions match the selected filters",
  collectionHeading: "Collections",
  zeroExtensions: "0 extensions",
  emptySection: "No extensions under current filter.",
  collectionBadge: (count) => `Collection \xB7 ${count} similar`,
  expandLabel: "Expand \u25BE",
  collapseLabel: "Collapse \u25B4",
  listedCount: (shown, total) => `Showing ${shown} / ${total} extensions`,
  perPage: "Per page",
  layoutLabel: "Layout",
  layoutGrid: "2-column grid",
  layoutList: "Single-column list",
  pagerShown: (from, to, total) => `Showing ${from}\u2013${to} of ${total}`,
  prevPage: "\u2039 Previous",
  nextPage: "Next \u203A",
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: (remaining) => `Show more \xB7 ${remaining} left \u2193`,
  showMoreCards: (remaining) => `Show more \xB7 ${remaining} left`,
  chooseSectionAria: "Choose section",
  choosePurposeAria: "Choose purpose",
  listSeparator: ", ",
  platforms: { darwin: "macOS", win32: "Windows", linux: "Linux", unknown: "Unknown" },
  sectionNames: {
    fresh: "New Releases",
    chat: "Chat & Social",
    media: "Audio & Media",
    daily: "Companion & Daily",
    game: "Games & Fun",
    web_work: "Productivity & Web",
    infra: "Models & System"
  },
  shortNavNames: {
    fresh: "New",
    chat: "Chat",
    media: "Media",
    daily: "Daily",
    game: "Games",
    web_work: "Work",
    infra: "System"
  },
  guidePurposes: {
    join: { name: "Chat in QQ groups", example: "Let Coopanion read and reply in QQ groups." },
    organize: { name: "Search group chat history", example: "Find past messages or unpack forwarded threads." },
    voice: { name: "Transcribe group voice messages", example: "Turn incoming voice notes into text." },
    wechat: { name: "Chat on WeChat", example: "Bring daily conversations to WeChat." },
    together: { name: "Listen to music together", example: "Sync playback and chat about the track." },
    lyrics: { name: "Follow lyrics while listening", example: "See current lyrics and talk about them." },
    "request-song": { name: "Play a song by name", example: "Request tracks hands-free in chat." },
    "read-aloud": { name: "Read text aloud (TTS)", example: "Hear replies with your preferred voice." },
    record: { name: "Save tasks & schedules", example: "Keep track of to-dos and deadlines." },
    remind: { name: "Scheduled reminders", example: "Get nudges before class or to drink water." },
    automate: { name: "Auto-switch settings on schedule", example: "Switch models or toggle extensions at night." },
    weather: { name: "Check local weather", example: "Know if you need an umbrella before heading out." },
    tarot: { name: "Draw tarot cards", example: "Daily card draws or guided spreads." },
    rpg: { name: "Story & tabletop RPG", example: "Roll dice and explore interactive stories." },
    "game-buddy": { name: "Gaming companion", example: "Chat about the game or get live commentary." },
    "web-search": { name: "Search the web", example: "Look up facts, pages, and sources online." },
    office: { name: "Work with local documents", example: "Read files, spreadsheets, or generate docs." },
    model: { name: "Try other AI models", example: "Connect external providers or local models." },
    diagnose: { name: "Diagnostics & monitoring", example: "Inspect logs and runtime health." }
  },
  conditionBundles: {
    official_qq: "Official API / QR login",
    onebot: "OneBot bridge",
    chat_history: "History & forwarded threads",
    voice_stt: "Voice / STT",
    confirm_send: "Confirm before send",
    qzone_emoji: "QZone & stickers"
  },
  plainFeatures: {
    "\u626B\u7801\u7ED1\u5B9A": "QR login",
    "\u53D1\u9001\u524D\u786E\u8BA4": "Confirm before send",
    "\u804A\u5929\u5386\u53F2": "Chat history",
    "\u62C6\u89E3\u5D4C\u5957\u5408\u5E76\u8F6C\u53D1": "Nested forwards",
    "\u7FA4\u6D88\u606F\u6574\u7406": "Group digest",
    "\u5408\u5E76\u8F6C\u53D1": "Merged forwards",
    "\u8BED\u97F3\u8F6C\u5199": "Voice to text",
    "\u540C\u6B65\u542C\u6B4C": "Listen together",
    "\u6B4C\u8BCD": "Lyrics",
    "\u97F3\u4E50\u961F\u5217": "Music queue",
    "\u5468\u671F\u63D0\u9192": "Recurring reminders",
    "\u8BFE\u8868\u5BFC\u5165": "Timetable import",
    "\u65E5\u5386\u540C\u6B65": "Calendar sync"
  }
};
var ja = {
  lang: "ja",
  htmlLang: "ja",
  locale: "ja-JP",
  pageTitle: "\u62E1\u5F35\u30B3\u30F3\u30D1\u30B9 \xB7 Cortico",
  brandName: "\u62E1\u5F35\u30B3\u30F3\u30D1\u30B9",
  brandSub: "Cortico \u62E1\u5F35\u30DE\u30FC\u30B1\u30C3\u30C8",
  primaryNavLabel: "\u30E1\u30A4\u30F3\u30CA\u30D3\u30B2\u30FC\u30B7\u30E7\u30F3",
  langLabel: "\u8868\u793A\u8A00\u8A9E",
  platformLabel: "OS",
  hideIncompatible: "\u975E\u5BFE\u5FDC\u3092\u96A0\u3059",
  backTopLabel: "\u30C8\u30C3\u30D7\u3078\u623B\u308B",
  breadcrumbLabel: "\u73FE\u5728\u4F4D\u7F6E",
  heroSectionLabel: "\u62E1\u5F35\u3092\u63A2\u3059",
  heroTitle: "Coo \u62E1\u5F35\u3092\u63A2\u3059",
  heroSub: "\u30AD\u30FC\u30EF\u30FC\u30C9\uFF08\u4F8B\uFF1A\u300C\u30AB\u30EC\u30F3\u30C0\u30FC\u300D\u300C\u97F3\u697D\u300D\u300CQQ\u300D\uFF09\u3067\u691C\u7D22\u3059\u308B\u304B\u3001\u4E0B\u306E\u30B7\u30FC\u30F3\u304B\u3089\u63A2\u305B\u307E\u3059\u3002",
  searchExpandLabel: "\u691C\u7D22\u3092\u958B\u304F",
  searchInputLabel: "\u62E1\u5F35\u3092\u691C\u7D22",
  searchClearLabel: "\u691C\u7D22\u3092\u30AF\u30EA\u30A2",
  orderLabel: "\u4E26\u3073\u66FF\u3048",
  orderDaily: "\u65E5\u66FF\u308F\u308A",
  orderDownloads: "\u6708\u9593DL\u6570\u9806",
  orderScore: "\u30B9\u30B3\u30A2\u9806",
  orderName: "\u540D\u524D\u9806",
  shelfNavLabel: "\u30AB\u30C6\u30B4\u30EA\u3078\u79FB\u52D5",
  footerOfficialIndex: "Cortico \u516C\u5F0F\u30DE\u30FC\u30B1\u30C3\u30C8\u7D22\u5F15",
  footerNpmNote: "DL \u7D71\u8A08\u63D0\u4F9B: npm",
  closeModal: "\u9589\u3058\u308B \xB7 Esc",
  loadingSnapshot: "\u30DE\u30FC\u30B1\u30C3\u30C8\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
  snapshotFailed: "\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8\u306E\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u518D\u8AAD\u307F\u8FBC\u307F\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
  snapshotStatus: (count, shortDate) => `\u5168 ${count} \u4EF6 \xB7 \u66F4\u65B0 ${shortDate}`,
  snapshotTimeTitle: (time) => "\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8\u53D6\u5F97\u65E5\u6642: " + time,
  allExtensions: "\u3059\u3079\u3066\u306E\u62E1\u5F35",
  navHome: "\u30DB\u30FC\u30E0",
  navRankings: "\u30E9\u30F3\u30AD\u30F3\u30B0",
  backHome: "\u2190 \u30DB\u30FC\u30E0\u306B\u623B\u308B",
  backPrevious: "\u2190 \u524D\u306E\u30DA\u30FC\u30B8\u3078",
  crumbSection: "\u30AB\u30C6\u30B4\u30EA",
  crumbSearch: "\u691C\u7D22",
  allResults: "\u3059\u3079\u3066\u306E\u7D50\u679C",
  matchedResults: "\u4E00\u81F4\u3057\u305F\u62E1\u5F35",
  searchPlaceholder: "\u30AD\u30FC\u30EF\u30FC\u30C9\u30FB\u62E1\u5F35\u540D\u30FB\u30D1\u30C3\u30B1\u30FC\u30B8\u540D\u30FB\u4F5C\u8005\u3067\u691C\u7D22\u2026",
  searchSubmit: "\u691C\u7D22",
  searchPageTitle: (query) => `\u300C${query}\u300D\u306E\u691C\u7D22\u7D50\u679C`,
  searchPageSub: (count) => `${count} \u4EF6\u306E\u62E1\u5F35\u304C\u898B\u3064\u304B\u308A\u307E\u3057\u305F`,
  sectionPageSub: (count) => `${count} \u4EF6\u306E\u62E1\u5F35`,
  freshTitle: "\u65B0\u7740",
  freshSub: "\u516C\u958B\u65E5\u6642\u306E\u65B0\u3057\u3044\u9806",
  authorLabel: "\u4F5C\u8005",
  authorProfile: "GitHub \u30D7\u30ED\u30D5\u30A3\u30FC\u30EB \u2197",
  authorSummary: (author, count) => `${author} \xB7 \u5168 ${count} \u4EF6`,
  reportIssue: "\u554F\u984C\u30FB\u7AF6\u5408\u3092\u5831\u544A \u2197",
  liveCommentsLabel: (time) => "\u6700\u65B0\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8 \xB7 \u53D6\u5F97 " + time,
  snapshotCommentsLabel: (time) => "\u5185\u8535\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8 \xB7 \u53D6\u5F97 " + time,
  publicSnapshotFallback: "GitHub \u516C\u958B\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8",
  sortLabel: "\u4E26\u3073\u66FF\u3048",
  sortRelevance: "\u95A2\u9023\u9806",
  sortDownloads: "DL\u6570",
  sortScore: "\u30B9\u30B3\u30A2",
  noResults: "\u8A72\u5F53\u3059\u308B\u62E1\u5F35\u304C\u3042\u308A\u307E\u305B\u3093",
  clearSearch: "\u691C\u7D22\u3092\u30AF\u30EA\u30A2",
  rankingsTitle: "\u62E1\u5F35\u30E9\u30F3\u30AD\u30F3\u30B0",
  rankingsSub: "\u76F4\u8FD1 30 \u65E5\u9593\u306E npm \u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6570\u3068\u516C\u958B\u30AB\u30BF\u30ED\u30B0\u306B\u57FA\u3065\u304F\u96C6\u8A08",
  rankingHotTab: "\u4EBA\u6C17\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9",
  rankingRisingTab: "\u6CE8\u76EE\u306E\u65B0\u7740",
  rankingHotRule: (windowText) => `\u76F4\u8FD1 30 \u65E5\u9593\u306E\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u6570\u9806${windowText ? `\uFF08${windowText}\uFF09` : ""}`,
  rankingRisingRule: (days) => `\u76F4\u8FD1 ${days} \u65E5\u4EE5\u5185\u306B\u516C\u958B\u3055\u308C\u305F\u62E1\u5F35\u3092\u6CE8\u76EE\u5EA6\u9806\u306B\u8868\u793A`,
  rankingEmpty: "\u73FE\u5728\u306E\u6761\u4EF6\u306B\u4E00\u81F4\u3059\u308B\u62E1\u5F35\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
  downloadsUnit: (n) => `${n} DL`,
  risingHeatMain: (heat) => `\u6CE8\u76EE\u5EA6 ${heat}`,
  risingDownloadsSub: (downloads) => `${downloads} DL`,
  rankBadgeAria: (rank2) => `${rank2} \u4F4D`,
  versionPrefix: (version2) => `v${version2}`,
  publishedOn: (mmdd) => `${mmdd} \u516C\u958B`,
  votesMeta: (up, down, comments) => `\u25B2 ${up} \xB7 \u25BC ${down} \xB7 \u30B3\u30E1\u30F3\u30C8 ${comments}`,
  viewReplacement: "\u5F8C\u7D99\u62E1\u5F35\u3092\u898B\u308B",
  deprecatedPill: "\u975E\u63A8\u5968",
  supersededPill: "\u5F8C\u7D99\u3042\u308A",
  replacementPrefix: (id) => `\u5F8C\u7D99: ${id}`,
  setupPending: "\u5C0E\u5165\u8981\u4EF6\u306F\u672A\u78BA\u8A8D",
  osUnknownShort: "OS \u672A\u5224\u5225",
  osPendingShort: "OS \u5BFE\u5FDC\u672A\u78BA\u8A8D",
  osUnsupportedShort: "\u9078\u629E\u3057\u305F OS \u306B\u975E\u5BFE\u5FDC",
  originalTextPrefix: "\u539F\u6587 \xB7 ",
  translatedTextPrefix: "\u8A33\u6587 \xB7 ",
  zhTranslationLabel: "\u4E2D\u56FD\u8A9E\u8A33",
  viewOriginal: "\u539F\u6587\u3092\u898B\u308B",
  whyHere: "\u4E00\u81F4\u3057\u305F\u7406\u7531",
  publicComparison: "\u516C\u958B\u4ED5\u69D8\u306E\u6BD4\u8F03",
  comparisonScope: (count) => `\u6BD4\u8F03\u5BFE\u8C61 \xB7 ${count} \u4EF6\uFF08\u672C\u9805\u3092\u542B\u3080\uFF09`,
  thisItemSuffix: "\uFF08\u672C\u9805\uFF09",
  noDiffExtracted: "\u516C\u958B\u60C5\u5831\u304B\u3089\u6BD4\u8F03\u53EF\u80FD\u306A\u5DEE\u7570\u306F\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  declaredByCount: (declared, total) => ` \xB7 ${declared} / ${total} \u4EF6\u306B\u8A18\u8F09\u3042\u308A`,
  viewClaimSource: "\u6839\u62E0\u3068\u51FA\u5178\u3092\u898B\u308B",
  contextTooltip: (chars, tools) => `\u5E38\u99D0\u30D7\u30ED\u30F3\u30D7\u30C8\u6587\u5B57\u6570 ${chars} \xB7 \u30C4\u30FC\u30EB\u6570 ${tools}`,
  unknownValue: "\u4E0D\u660E",
  certifiedPill: "\u8A8D\u8A3C\u6E08\u307F",
  officialPill: "\u516C\u5F0F",
  publicClaimHint: (excerpt) => `\u516C\u958B\u8A18\u8F09 \xB7 ${excerpt}`,
  publicToolsSummary: (count) => `\u516C\u958B\u30C4\u30FC\u30EB \xB7 ${count} \u4EF6`,
  maybeBrokenPrefix: "\u52D5\u4F5C\u4E0D\u826F\u306E\u53EF\u80FD\u6027 \xB7 ",
  downloadWindowLabels: {
    observed: "30\u65E5\u9593\u306E\u5B8C\u5168\u30C7\u30FC\u30BF",
    partial: "\u516C\u958B\u5F8C\u306E\u4E00\u90E8\u671F\u9593\u306E\u307F",
    "before-release": "\u96C6\u8A08\u671F\u9593\u304C\u521D\u7248\u3088\u308A\u524D",
    missing: "DL \u30C7\u30FC\u30BF\u306A\u3057"
  },
  scoreHeatLine: (heat, windowLabel) => `\u6CE8\u76EE\u5EA6 ${heat === null ? "\u96C6\u8A08\u4E2D" : `${heat}/40`} \xB7 ${windowLabel}`,
  scoreDownloadsLine: (windowText, downloads, adjusted) => `${windowText}${downloads === null ? "DL\u6570\u4E0D\u660E" : `DL ${downloads} \xB7 \u5E73\u6ED1\u5316\u53C2\u8003 ${adjusted ?? "\u96C6\u8A08\u4E2D"}`}`,
  scoreTrustLine: (trust, up, down) => `\u8A55\u4FA1 ${trust === null ? "\u6295\u7968\u306A\u3057" : `${trust}/30 \xB7 \u25B2 ${up} / \u25BC ${down}`}`,
  scoreTrustFormula: "\u6295\u7968\u6642\u306F 30 \xD7 (\u8CDB\u6210 + 2) \xF7 (\u7DCF\u7968\u6570 + 4) \u3067\u5E73\u6ED1\u5316\u3002\u516C\u5F0F\u30FB\u8A8D\u8A3C\u30D0\u30C3\u30B8\u306F\u5225\u8868\u793A\u3002",
  scoreHealthLine: (health, breakdown) => `\u516C\u958B\u60C5\u5831 ${health}/30 \xB7 ${breakdown}`,
  scorePenaltyLine: (penalty) => `\u6E1B\u70B9\u30B7\u30B0\u30CA\u30EB \u2212${penalty}\uFF08\u4E0A\u9650 12\uFF09`,
  scoreFootnote: "\u5B8C\u5168\u306A\u96C6\u8A08\u671F\u9593\u3068\u6295\u7968\u304C\u63C3\u3046\u3068\u7DCF\u5408\u30B9\u30B3\u30A2\u3092\u8868\u793A\u3057\u307E\u3059\u3002",
  scoreSummary: (health, total) => `\u60C5\u5831 ${health}/30 \xB7 ${total === null ? "\u30B9\u30B3\u30A2\u96C6\u8A08\u4E2D" : `\u30B9\u30B3\u30A2 ${total}/100`}`,
  linkOfficialDescribe: "\u516C\u5F0F\u30E1\u30BF\u60C5\u5831",
  linkChangelog: "\u66F4\u65B0\u5C65\u6B74",
  linkDiscussion: "\u30C7\u30A3\u30B9\u30AB\u30C3\u30B7\u30E7\u30F3",
  packageInfoHeading: "\u30D1\u30C3\u30B1\u30FC\u30B8\u60C5\u5831",
  fieldAuthor: "\u4F5C\u8005",
  fieldVersion: "\u7D22\u5F15\u30D0\u30FC\u30B8\u30E7\u30F3",
  fieldPublished: "\u516C\u958B\u65E5",
  fieldCreated: "\u521D\u56DE\u516C\u958B",
  fieldReleaseCount: "\u30EA\u30EA\u30FC\u30B9\u6570",
  fieldLicense: "\u30E9\u30A4\u30BB\u30F3\u30B9",
  fieldUnpackedSize: "\u5C55\u958B\u30B5\u30A4\u30BA",
  fieldFileCount: "\u30D5\u30A1\u30A4\u30EB\u6570",
  fieldMaintainers: "\u30E1\u30F3\u30C6\u30CA\u30FC",
  fieldNode: "Node.js",
  fieldSystem: "\u5BFE\u5FDC OS",
  fieldDependencies: "npm \u4F9D\u5B58\u95A2\u4FC2",
  fieldKeywords: "\u30AD\u30FC\u30EF\u30FC\u30C9",
  fieldMonthlyDownloads: "\u6708\u9593 DL",
  noneValue: "\u306A\u3057",
  notIndexed: "\u672A\u53CE\u9332",
  sourceRepoLink: "\u30BD\u30FC\u30B9\u30EA\u30DD\u30B8\u30C8\u30EA",
  screenshotsHeading: "\u30B9\u30AF\u30EA\u30FC\u30F3\u30B7\u30E7\u30C3\u30C8",
  screenshotAlt: (name) => `${name} \u306E\u30B9\u30AF\u30EA\u30FC\u30F3\u30B7\u30E7\u30C3\u30C8`,
  discussionHeading: "GitHub \u30C7\u30A3\u30B9\u30AB\u30C3\u30B7\u30E7\u30F3",
  openGithubDiscussion: "GitHub \u3067\u30B9\u30EC\u30C3\u30C9\u3092\u898B\u308B\u30FB\u53C2\u52A0\u3059\u308B",
  noDiscussionIndexed: "GitHub \u30C7\u30A3\u30B9\u30AB\u30C3\u30B7\u30E7\u30F3\u306F\u672A\u53CE\u9332\u3067\u3059\u3002",
  noCommentsInSnapshot: "\u30B9\u30CA\u30C3\u30D7\u30B7\u30E7\u30C3\u30C8\u306B\u30B3\u30E1\u30F3\u30C8\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
  deletedGithubUser: "\u524A\u9664\u3055\u308C\u305F GitHub \u30E6\u30FC\u30B6\u30FC",
  repliesSummary: (count) => `${count} \u4EF6\u306E\u8FD4\u4FE1`,
  loadingComments: "GitHub \u30B3\u30E1\u30F3\u30C8\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
  noCommentBody: "\u30B3\u30E1\u30F3\u30C8\u672C\u6587\u306F\u672A\u53CE\u9332\u3067\u3059\u3002GitHub \u3067\u3054\u78BA\u8A8D\u304F\u3060\u3055\u3044\u3002",
  moreComments: (remaining) => `\u3055\u3089\u306B\u8868\u793A \xB7 \u6B8B\u308A ${remaining} \u4EF6`,
  retryComments: "\u30B3\u30E1\u30F3\u30C8\u3092\u518D\u8AAD\u307F\u8FBC\u307F",
  commentsLoadFailed: "\u30B3\u30E1\u30F3\u30C8\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  installToCoo: "Coo \u306B\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB",
  installToCooTitle: "Coo \u3067\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\uFF08\u518D\u8D77\u52D5\u5F8C\u306B\u53CD\u6620\uFF09",
  installProcessing: "\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u4E2D\u2026",
  installedRestartNote: "\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u5B8C\u4E86\u3002Coo \u3092\u518D\u8D77\u52D5\u3059\u308B\u3068\u6709\u52B9\u306B\u306A\u308A\u307E\u3059\u3002",
  installedLabel: "\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u6E08\u307F",
  installFailed: (msg) => `\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u5931\u6557: ${msg}`,
  installConfirmBody: (name, version2) => `${name}@${version2} \u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3057\u307E\u3059\u304B\uFF1F\u767A\u884C\u5143\u3092\u4FE1\u983C\u3067\u304D\u308B\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u5C0E\u5165\u5F8C\u306F Coo \u306E\u518D\u8D77\u52D5\u304C\u5FC5\u8981\u3067\u3059\u3002`,
  installWaitCurrent: "\u73FE\u5728\u306E\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u5B8C\u4E86\u3092\u304A\u5F85\u3061\u304F\u3060\u3055\u3044\u3002",
  installUnconfirmed: "Coo \u304B\u3089\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u5B8C\u4E86\u306E\u78BA\u8A8D\u304C\u3042\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002",
  cancelBtn: "\u30AD\u30E3\u30F3\u30BB\u30EB",
  confirmInstallBtn: "\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3059\u308B",
  downloadExtension: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9",
  downloadThisVersion: "\u3053\u306E\u7248\u3092DL",
  downloadUrlPending: "DL URL \u672A\u78BA\u8A8D",
  downloading: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u4E2D\u2026",
  savedToBrowser: "\u30D6\u30E9\u30A6\u30B6\u306B\u4FDD\u5B58\u3057\u307E\u3057\u305F\u3002",
  retryFromNpm: "npm \u304B\u3089\u518D\u8A66\u884C",
  releaseHistoryHeading: "\u30EA\u30EA\u30FC\u30B9\u5C65\u6B74",
  releaseDatePending: "\u516C\u958B\u65E5\u672A\u78BA\u8A8D",
  currentIndexedVersion: "\u73FE\u884C\u7D22\u5F15\u7248",
  prereleaseTag: "\u30D7\u30EC\u30EA\u30EA\u30FC\u30B9",
  contractMatches: "Cortico 0.2.19 \u5951\u7D04\u306B\u9069\u5408",
  contractMismatch: "Cortico 0.2.19 \u306E\u5951\u7D04\u307E\u305F\u306F\u8981\u4EF6\u3068\u4E0D\u4E00\u81F4",
  contractPending: "Cortico \u5951\u7D04\u672A\u78BA\u8A8D",
  npmDeprecatedPrefix: (msg) => `npm \u975E\u63A8\u5968 \xB7 ${msg}`,
  loadingReleases: "\u5C65\u6B74\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D\u2026",
  noReleasesInSnapshot: "\u5C65\u6B74\u30C7\u30FC\u30BF\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
  releasesTotalNote: (count) => `\u5168 ${count} \u30D0\u30FC\u30B8\u30E7\u30F3\u3002OS \u3068\u5951\u7D04\u306E\u5224\u5B9A\u306F\u5404\u7248\u306E\u516C\u958B\u30DE\u30CB\u30D5\u30A7\u30B9\u30C8\u306B\u57FA\u3065\u304D\u307E\u3059\u3002`,
  moreReleases: (remaining) => `\u3055\u3089\u306B\u8868\u793A \xB7 \u6B8B\u308A ${remaining} \u4EF6`,
  releasesLoadFailed: "\u8AAD\u307F\u8FBC\u307F\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u9589\u3058\u3066\u518D\u5EA6\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002",
  chooseConditionsLegend: "\u91CD\u8996\u3059\u308B\u6761\u4EF6\u3067\u7D5E\u308A\u8FBC\u307F",
  moreFiltersSummary: "\u305D\u306E\u4ED6\u306E\u6761\u4EF6 \u25BE",
  clearSelectedFilters: "\u9078\u629E\u3092\u30AF\u30EA\u30A2",
  noMatchingConditions: "\u9078\u629E\u3057\u305F\u6761\u4EF6\u306B\u4E00\u81F4\u3059\u308B\u62E1\u5F35\u304C\u3042\u308A\u307E\u305B\u3093",
  collectionHeading: "\u540C\u7A2E\u30B3\u30EC\u30AF\u30B7\u30E7\u30F3",
  zeroExtensions: "0 \u4EF6",
  emptySection: "\u73FE\u5728\u306E\u6761\u4EF6\u306B\u4E00\u81F4\u3059\u308B\u62E1\u5F35\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
  collectionBadge: (count) => `\u30B3\u30EC\u30AF\u30B7\u30E7\u30F3 \xB7 ${count} \u4EF6`,
  expandLabel: "\u5C55\u958B \u25BE",
  collapseLabel: "\u9589\u3058\u308B \u25B4",
  listedCount: (shown, total) => `${shown} / ${total} \u4EF6\u3092\u8868\u793A`,
  perPage: "\u8868\u793A\u4EF6\u6570",
  layoutLabel: "\u30EC\u30A4\u30A2\u30A6\u30C8",
  layoutGrid: "2\u5217\u30B0\u30EA\u30C3\u30C9",
  layoutList: "1\u5217\u30EA\u30B9\u30C8",
  pagerShown: (from, to, total) => `${from}\u2013${to} \u4EF6\u3092\u8868\u793A\uFF08\u5168 ${total} \u4EF6\uFF09`,
  prevPage: "\u2039 \u524D\u3078",
  nextPage: "\u6B21\u3078 \u203A",
  pageOf: (page, pages) => `${page} / ${pages}`,
  showMoreItems: (remaining) => `\u3055\u3089\u306B\u8868\u793A \xB7 \u6B8B\u308A ${remaining} \u4EF6 \u2193`,
  showMoreCards: (remaining) => `\u3055\u3089\u306B\u8868\u793A \xB7 \u6B8B\u308A ${remaining} \u4EF6`,
  chooseSectionAria: "\u30AB\u30C6\u30B4\u30EA\u3092\u9078\u629E",
  choosePurposeAria: "\u7528\u9014\u3092\u9078\u629E",
  listSeparator: "\u3001",
  platforms: { darwin: "macOS", win32: "Windows", linux: "Linux", unknown: "\u4E0D\u660E" },
  sectionNames: {
    fresh: "\u65B0\u7740",
    chat: "\u30C1\u30E3\u30C3\u30C8\u30FBSNS",
    media: "\u97F3\u58F0\u30FB\u97F3\u697D\u30FB\u52D5\u753B",
    daily: "\u30B3\u30F3\u30D1\u30CB\u30AA\u30F3\u30FB\u65E5\u5E38",
    game: "\u30B2\u30FC\u30E0\u30FB\u30A8\u30F3\u30BF\u30E1",
    web_work: "\u52B9\u7387\u5316\u30FBWeb\u30FB\u4E8B\u52D9",
    infra: "\u30E2\u30C7\u30EB\u30FB\u30B7\u30B9\u30C6\u30E0"
  },
  shortNavNames: {
    fresh: "\u65B0\u7740",
    chat: "\u30C1\u30E3\u30C3\u30C8",
    media: "\u97F3\u697D\u30FB\u97F3\u58F0",
    daily: "\u65E5\u5E38",
    game: "\u30B2\u30FC\u30E0",
    web_work: "\u52B9\u7387",
    infra: "\u30B7\u30B9\u30C6\u30E0"
  },
  guidePurposes: {
    join: { name: "QQ \u30B0\u30EB\u30FC\u30D7\u3067\u4E00\u7DD2\u306B\u30C1\u30E3\u30C3\u30C8", example: "Coopanion \u306B\u30B0\u30EB\u30FC\u30D7\u3067\u4F1A\u8A71\u3057\u3066\u3082\u3089\u3044\u307E\u3059\u3002" },
    organize: { name: "\u30B0\u30EB\u30FC\u30D7\u5C65\u6B74\u3092\u691C\u7D22\u30FB\u6574\u7406", example: "\u904E\u53BB\u30ED\u30B0\u3092\u63A2\u3057\u305F\u308A\u3001\u8EE2\u9001\u30B9\u30EC\u30C3\u30C9\u3092\u5C55\u958B\u3057\u307E\u3059\u3002" },
    voice: { name: "\u97F3\u58F0\u30E1\u30C3\u30BB\u30FC\u30B8\u3092\u6587\u5B57\u8D77\u3053\u3057", example: "\u5C4A\u3044\u305F\u30DC\u30A4\u30B9\u30E1\u30C3\u30BB\u30FC\u30B8\u3092\u30C6\u30AD\u30B9\u30C8\u3067\u78BA\u8A8D\u3002" },
    wechat: { name: "WeChat \u3067\u30C1\u30E3\u30C3\u30C8", example: "\u666E\u6BB5\u306E\u4F1A\u8A71\u3092 WeChat \u306B\u63A5\u7D9A\u3057\u307E\u3059\u3002" },
    together: { name: "\u4E00\u7DD2\u306B\u97F3\u697D\u3092\u8074\u304F", example: "\u540C\u671F\u518D\u751F\u3057\u306A\u304C\u3089\u66F2\u306E\u611F\u60F3\u3092\u8A71\u305B\u307E\u3059\u3002" },
    lyrics: { name: "\u6B4C\u8A5E\u3092\u898B\u306A\u304C\u3089\u8074\u304F", example: "\u4ECA\u6D41\u308C\u3066\u3044\u308B\u6B4C\u8A5E\u3092\u78BA\u8A8D\u3057\u306A\u304C\u3089\u4F1A\u8A71\u3002" },
    "request-song": { name: "\u66F2\u540D\u3067\u30EA\u30AF\u30A8\u30B9\u30C8\u518D\u751F", example: "\u8074\u304D\u305F\u3044\u66F2\u3092\u4F1D\u3048\u308B\u3060\u3051\u3067\u518D\u751F\u3057\u307E\u3059\u3002" },
    "read-aloud": { name: "\u30C6\u30AD\u30B9\u30C8\u3092\u8AAD\u307F\u4E0A\u3052\u308B (TTS)", example: "\u597D\u307F\u306E\u58F0\u3067\u8FD4\u7B54\u3092\u8074\u3051\u307E\u3059\u3002" },
    record: { name: "\u30BF\u30B9\u30AF\u30FB\u4E88\u5B9A\u3092\u8A18\u9332", example: "\u7DE0\u5207\u3084 ToDo \u3092\u30B5\u30C3\u3068\u30E1\u30E2\u3057\u307E\u3059\u3002" },
    remind: { name: "\u6642\u9593\u306B\u306A\u3063\u305F\u3089\u30EA\u30DE\u30A4\u30F3\u30C9", example: "\u6388\u696D\u524D\u3084\u6C34\u5206\u88DC\u7D66\u306E\u5408\u56F3\u3092\u304A\u77E5\u3089\u305B\u3002" },
    automate: { name: "\u6642\u523B\u3067\u8A2D\u5B9A\u3092\u81EA\u52D5\u5207\u66FF", example: "\u591C\u9593\u306B\u30E2\u30C7\u30EB\u5909\u66F4\u3084\u62E1\u5F35\u306E\u30AA\u30F3\u30AA\u30D5\u3092\u81EA\u52D5\u5316\u3002" },
    weather: { name: "\u4ECA\u65E5\u306E\u5929\u6C17\u3092\u30C1\u30A7\u30C3\u30AF", example: "\u51FA\u304B\u3051\u308B\u524D\u306B\u5098\u304C\u5FC5\u8981\u304B\u78BA\u8A8D\u3067\u304D\u307E\u3059\u3002" },
    tarot: { name: "\u30BF\u30ED\u30C3\u30C8\u3092\u5F15\u304F", example: "\u4ECA\u65E5\u306E1\u679A\u5F15\u304D\u3084\u30B9\u30D7\u30EC\u30C3\u30C9\u3067\u6C17\u5206\u8EE2\u63DB\u3002" },
    rpg: { name: "TRPG\u30FB\u30B9\u30C8\u30FC\u30EA\u30FC\u4F53\u9A13", example: "\u30C0\u30A4\u30B9\u3092\u632F\u3063\u3066\u7269\u8A9E\u3092\u4E00\u7DD2\u306B\u9032\u3081\u307E\u3059\u3002" },
    "game-buddy": { name: "\u30B2\u30FC\u30E0\u306E\u304A\u4F9B\u306B\u3059\u308B", example: "\u30D7\u30EC\u30A4\u4E2D\u306E\u30B2\u30FC\u30E0\u306B\u3064\u3044\u3066\u8A71\u3057\u305F\u308A\u5B9F\u6CC1\u3057\u305F\u308A\u3002" },
    "web-search": { name: "Web \u691C\u7D22\u3067\u8ABF\u3079\u308B", example: "\u6700\u65B0\u60C5\u5831\u3084\u51FA\u5178\u3092\u30AA\u30F3\u30E9\u30A4\u30F3\u3067\u8ABF\u67FB\u3057\u307E\u3059\u3002" },
    office: { name: "\u30ED\u30FC\u30AB\u30EB\u6587\u66F8\u3092\u6271\u3046", example: "\u30D5\u30A1\u30A4\u30EB\u8AAD\u307F\u8FBC\u307F\u30FB\u8868\u6574\u7406\u30FB\u8CC7\u6599\u4F5C\u6210\u3002" },
    model: { name: "\u5225\u306E AI \u30E2\u30C7\u30EB\u3092\u8A66\u3059", example: "\u4ED6\u793E\u30D7\u30ED\u30D0\u30A4\u30C0\u3084\u30ED\u30FC\u30AB\u30EB\u30E2\u30C7\u30EB\u3092\u63A5\u7D9A\u3002" },
    diagnose: { name: "\u8A3A\u65AD\u30FB\u72B6\u614B\u30C1\u30A7\u30C3\u30AF", example: "\u30ED\u30B0\u3084\u7A3C\u50CD\u72B6\u6CC1\u3092\u78BA\u8A8D\u3057\u3066\u554F\u984C\u3092\u7279\u5B9A\u3002" }
  },
  conditionBundles: {
    official_qq: "\u516C\u5F0FAPI / QR\u30ED\u30B0\u30A4\u30F3",
    onebot: "OneBot \u30D6\u30EA\u30C3\u30B8",
    chat_history: "\u5C65\u6B74\u691C\u7D22\u30FB\u8EE2\u9001\u5C55\u958B",
    voice_stt: "\u97F3\u58F0 / \u6587\u5B57\u8D77\u3053\u3057",
    confirm_send: "\u9001\u4FE1\u524D\u78BA\u8A8D",
    qzone_emoji: "QZone\u30FB\u30B9\u30BF\u30F3\u30D7"
  },
  plainFeatures: {
    "\u626B\u7801\u7ED1\u5B9A": "QR\u30ED\u30B0\u30A4\u30F3",
    "\u53D1\u9001\u524D\u786E\u8BA4": "\u9001\u4FE1\u524D\u78BA\u8A8D",
    "\u804A\u5929\u5386\u53F2": "\u5C65\u6B74\u691C\u7D22",
    "\u62C6\u89E3\u5D4C\u5957\u5408\u5E76\u8F6C\u53D1": "\u591A\u91CD\u8EE2\u9001\u5C55\u958B",
    "\u7FA4\u6D88\u606F\u6574\u7406": "\u30B0\u30EB\u30FC\u30D7\u8981\u7D04",
    "\u5408\u5E76\u8F6C\u53D1": "\u307E\u3068\u3081\u8EE2\u9001",
    "\u8BED\u97F3\u8F6C\u5199": "\u97F3\u58F0\u6587\u5B57\u8D77\u3053\u3057",
    "\u540C\u6B65\u542C\u6B4C": "\u4E00\u7DD2\u306B\u8074\u304F",
    "\u6B4C\u8BCD": "\u6B4C\u8A5E\u8868\u793A",
    "\u97F3\u4E50\u961F\u5217": "\u518D\u751F\u30AD\u30E5\u30FC",
    "\u5468\u671F\u63D0\u9192": "\u7E70\u308A\u8FD4\u3057\u901A\u77E5",
    "\u8BFE\u8868\u5BFC\u5165": "\u6642\u9593\u5272\u30A4\u30F3\u30DD\u30FC\u30C8",
    "\u65E5\u5386\u540C\u6B65": "\u30AB\u30EC\u30F3\u30C0\u30FC\u540C\u671F"
  }
};
var TABLES = { zh, "zh-Hant": zhHant, en, ja };
function getStrings(lang2) {
  return TABLES[resolveLang(lang2)];
}

// src/webui/i18n.ts
var EXTRA = {
  zh: {
    tabExplore: "\u63A2\u7D22",
    tabRankings: "\u699C\u5355",
    tabIdea: "\u67E5\u91CD",
    onlyCompatible: "\u4EC5\u517C\u5BB9",
    onlyCompatibleTip: "\u9690\u85CF\u660E\u786E\u6392\u9664\u4E86\u6240\u9009\u7CFB\u7EDF\u7684\u6269\u5C55\uFF1B\u672A\u58F0\u660E\u7CFB\u7EDF\u9650\u5236\u7684\u6269\u5C55\u6309\u5B98\u65B9\u89C4\u5219\u9ED8\u8BA4\u5168\u5E73\u53F0\u53EF\u7528",
    copyPackageId: "\u70B9\u51FB\u590D\u5236\u5305\u540D",
    copiedPackageId: (id) => `\u5DF2\u590D\u5236 ${id}`,
    installCheckingTitle: "\u6B63\u5728\u6821\u9A8C\u6269\u5C55",
    installBusyTitle: "\u6B63\u5728\u5B89\u88C5\u6269\u5C55",
    installBusyDesc: (name, version2) => `${name}@${version2}`,
    installSuccessToast: (name) => `\u5DF2\u5B89\u88C5 ${name}\uFF0C\u91CD\u542F\u540E\u751F\u6548`,
    downloadFailedToast: "\u4E0B\u8F7D\u5931\u8D25\uFF0C\u8BF7\u5C1D\u8BD5\u4ECE npm \u6E90\u76F4\u63A5\u4E0B\u8F7D",
    noCompatResults: "\u5F53\u524D\u7B5B\u9009\u6761\u4EF6\u4E0B\u6682\u65E0\u5339\u914D\u6269\u5C55\u3002",
    showAllSystems: "\u653E\u5F00\u7CFB\u7EDF\u7B5B\u9009",
    resetSearch: "\u91CD\u7F6E\u5168\u90E8\u7B5B\u9009",
    sceneHint: "\u5E38\u89C1\u573A\u666F",
    authorViewTitle: (author) => `${author} \u7684\u6269\u5C55`,
    zoomScreenshotTip: "\u70B9\u51FB\u67E5\u770B\u5927\u56FE",
    kindLabels: { world: "World", provider: "Provider", bot: "Bot" },
    categoryNames: {
      all: "\u5168\u89C8",
      fresh: "\u4E0A\u65B0",
      chat: "\u804A\u5929",
      media: "\u89C6\u542C",
      daily: "\u966A\u4F34",
      game: "\u6E38\u620F",
      creative: "\u521B\u4F5C",
      work: "\u6548\u7387",
      infra: "\u7CFB\u7EDF",
      memory: "\u8BB0\u5FC6"
    },
    osAllPlatforms: "\u672A\u9650\u5236\u5E73\u53F0",
    osOnlyPrefix: (names) => `\u4EC5 ${names}`,
    osExcludePrefix: (names) => `\u4E0D\u542B ${names}`,
    osIncompatibleTag: "\u4E0D\u517C\u5BB9\u5F53\u524D\u7CFB\u7EDF",
    officialTagLabels: {
      local: "\u672C\u5730\u8FD0\u884C",
      "requires-key": "\u9700\u5BC6\u94A5",
      "external-setup": "\u9700\u5916\u90E8\u670D\u52A1",
      "requires-extension": "\u9700\u524D\u7F6E\u6269\u5C55",
      "high-cost": "\u9AD8 Token",
      "sensitive-data": "\u8BFB\u9690\u79C1\u6570\u636E",
      "unofficial-api": "\u975E\u5B98\u65B9\u534F\u8BAE",
      unsafe: "\u9AD8\u6743\u9650",
      "injection-risk": "\u5916\u90E8\u6587\u672C\u98CE\u9669",
      experimental: "\u5B9E\u9A8C\u4E2D"
    },
    filterOfficial: "\u5B98\u65B9 / \u8BA4\u8BC1",
    metricDownloads: "\u8FD1\u6708\u4E0B\u8F7D",
    metricTools: "\u516C\u5F00\u5DE5\u5177",
    metricContext: "\u4E0A\u4E0B\u6587\u4F53\u91CF",
    metricPlatform: "\u5E73\u53F0\u652F\u6301",
    contextLight: "\u6781\u8F7B",
    contextMedium: "\u9002\u4E2D",
    contextHeavy: "\u8F83\u91CD",
    toolsCountValue: (n) => `${n} \u4E2A`,
    communityFeedback: "\u793E\u533A\u53CD\u9988",
    moreMetaAndReleases: "\u5305\u5143\u4FE1\u606F\u4E0E\u5386\u53F2\u7248\u672C",
    declaredToolsHeading: (n) => `\u516C\u5F00\u5DE5\u5177\u6E05\u5355\uFF08${n}\uFF09`,
    addToCompare: "\u52A0\u5165\u5BF9\u6BD4",
    inCompare: "\u5DF2\u9009\u5BF9\u6BD4",
    compareMaxToast: "\u4E00\u6B21\u6700\u591A\u5E76\u6392\u5BF9\u6BD4 4 \u4E2A\u6269\u5C55",
    compareNeedTwoToast: "\u81F3\u5C11\u9009\u62E9 2 \u4E2A\u6269\u5C55\u5373\u53EF\u5E76\u6392\u5BF9\u6BD4",
    compareTrayTitle: (n) => `\u5DF2\u9009 ${n} / 4`,
    compareAction: (n) => `\u5E76\u6392\u5BF9\u6BD4 (${n})`,
    compareClear: "\u6E05\u7A7A",
    compareDrawerTitle: "\u6A2A\u5411\u5E76\u6392\u5BF9\u6BD4",
    compareRowCategory: "\u5206\u7C7B\u5B9A\u4F4D",
    compareRowOs: "\u5E73\u53F0\u652F\u6301",
    compareRowDownloads: "\u8FD1\u6708\u4E0B\u8F7D",
    compareRowCommunity: "\u793E\u533A\u53CD\u9988",
    compareRowContext: "\u4E0A\u4E0B\u6587\u4E0E\u5DE5\u5177",
    compareRowTags: "\u5B98\u65B9\u6807\u7B7E\u4E0E\u63A5\u5165",
    compareRowUnique: "\u76F8\u5BF9\u5DEE\u5F02\u4EAE\u70B9",
    compareRowMeta: "\u4F5C\u8005\u4E0E\u66F4\u65B0",
    compareNoUnique: "\u6682\u65E0\u660E\u663E\u5DEE\u5F02\u7EBF\u7D22",
    ideaPlaceholder: "\u63CF\u8FF0\u4F60\u60F3\u505A\u7684\u6269\u5C55\u6784\u60F3\uFF08\u5982\u300C\u81EA\u52A8\u603B\u7ED3 QQ \u7FA4\u804A\u300D\u300C\u672C\u5730\u5929\u6C14\u63D0\u9192\u300D\u300CSteam \u6E38\u620F\u966A\u4F34\u300D\uFF09\u2026",
    ideaSubmit: "\u626B\u63CF\u91CD\u5408",
    ideaIntroTitle: "\u51C6\u5907\u5F00\u53D1\u6269\u5C55\uFF1F\u5148\u770B\u770B\u54EA\u4E9B\u529F\u80FD\u5DF2\u7ECF\u6709\u4EBA\u505A\u4E86",
    ideaIntroDesc: "\u63A2\u7D22\u5E2E\u4F60\u9009\u6269\u5C55\u3002\u8FD9\u91CC\u7ED9\u5F00\u53D1\u8005\u7528\uFF0C\u9010\u9879\u6BD4\u5BF9\u5DF2\u6709\u5DE5\u5177\u548C\u516C\u5F00\u58F0\u660E\uFF0C\u627E\u51FA\u8FD8\u9700\u6838\u5B9E\u7684\u529F\u80FD\u3002\u672A\u627E\u5230\u58F0\u660E\u4E5F\u53EF\u80FD\u662F\u8D44\u6599\u4E0D\u5168\u3002",
    ideaExamples: ["\u63D0\u9192\u559D\u6C34\u4E0E\u8BFE\u8868\u65E5\u7A0B", "\u4E00\u8D77\u542C\u7F51\u6613\u4E91\u5E76\u770B\u6B4C\u8BCD", "QQ \u7FA4\u6D88\u606F\u6574\u7406\u6458\u8981", "\u67E5\u5929\u6C14\u4E0E\u51FA\u884C\u5EFA\u8BAE"],
    ideaScannedMeta: (scanned, matched) => `\u5DF2\u626B\u63CF ${scanned} \u4E2A\u7D22\u5F15\u6269\u5C55 \xB7 \u547D\u4E2D ${matched} \u4E2A\u76F8\u5173\u9879`,
    ideaToolsPreview: (n) => `\u5DF2\u516C\u5F00 ${n} \u4E2A\u5DE5\u5177`,
    ideaNoToolsDeclared: "\u672A\u516C\u5F00\u5DE5\u5177\u58F0\u660E",
    ideaClearField: "\u5F53\u524D\u5E02\u573A\u672A\u68C0\u51FA\u76F4\u63A5\u91CD\u5408\u65B9\u6848\uFF0C\u5B58\u5728\u8F83\u9AD8\u5DEE\u5F02\u5316\u7A7A\u95F4\u3002",
    ideaMatchedTerms: "\u547D\u4E2D\u8BCD",
    sceneLabels: {
      "qq-chat": "QQ \u7FA4\u804A\u63A5\u5165",
      "qq-history": "\u627E\u56DE\u4E0E\u6574\u7406\u7FA4\u6D88\u606F",
      wechat: "\u5FAE\u4FE1\u5BF9\u8BDD",
      "listen-together": "\u4E00\u8D77\u542C\u6B4C",
      lyrics: "\u542C\u6B4C\u770B\u6B4C\u8BCD",
      tts: "\u8BED\u97F3\u5408\u6210\u6717\u8BFB",
      "diary-memory": "\u8BB0\u5FC6\u4E0E\u65E5\u8BB0",
      tarot: "\u5854\u7F57\u5360\u535C",
      "travel-pet": "\u684C\u5BA0\u751F\u6D3B\u966A\u4F34",
      rpg: "\u8DD1\u56E2\u4E0E\u684C\u6E38",
      "game-buddy": "\u6E38\u620F\u966A\u73A9\u52A9\u624B",
      "image-gen": "\u56FE\u50CF\u4E0E\u5185\u5BB9\u521B\u4F5C",
      "todo-remind": "\u65E5\u7A0B\u4E0E\u5B9A\u65F6\u63D0\u9192",
      "web-search": "\u8054\u7F51\u641C\u7D22\u6D4F\u89C8",
      office: "\u6587\u6863\u4E0E\u529E\u516C\u5904\u7406",
      weather: "\u5B9E\u65F6\u5929\u6C14\u9884\u62A5",
      "provider-model": "\u63A5\u5165\u66F4\u591A\u6A21\u578B\u6E90",
      diagnose: "\u8FD0\u884C\u8BCA\u65AD\u4E0E\u76D1\u63A7"
    },
    sortByDaily: "\u6BCF\u65E5\u8F6E\u6362",
    shuffleBrowse: "\u968F\u673A\u770B\u770B",
    sortByDownloads: "\u8FD1 30 \u5929\u4E0B\u8F7D",
    sortByVotes: "\u793E\u533A\u51C0\u597D\u8BC4",
    sortByUpdated: "\u6700\u8FD1\u66F4\u65B0",
    sortByName: "\u6309\u5305\u540D",
    sortByRelevance: "\u76F8\u5173\u5EA6\u4F18\u5148"
  },
  "zh-Hant": {
    tabExplore: "\u63A2\u7D22",
    tabRankings: "\u699C\u55AE",
    tabIdea: "\u67E5\u91CD",
    onlyCompatible: "\u50C5\u76F8\u5BB9",
    onlyCompatibleTip: "\u96B1\u85CF\u660E\u78BA\u6392\u9664\u4E86\u6240\u9078\u7CFB\u7D71\u7684\u64F4\u5C55\uFF1B\u672A\u5BA3\u544A\u7CFB\u7D71\u9650\u5236\u8005\u4F9D\u5B98\u65B9\u898F\u5247\u9810\u8A2D\u5168\u5E73\u53F0\u53EF\u7528",
    copyPackageId: "\u9EDE\u64CA\u8907\u88FD\u5957\u4EF6\u540D",
    copiedPackageId: (id) => `\u5DF2\u8907\u88FD ${id}`,
    installCheckingTitle: "\u6B63\u5728\u6821\u9A57\u64F4\u5C55",
    installBusyTitle: "\u6B63\u5728\u5B89\u88DD\u64F4\u5C55",
    installBusyDesc: (name, version2) => `${name}@${version2}`,
    installSuccessToast: (name) => `\u5DF2\u5B89\u88DD ${name}\uFF0C\u91CD\u555F\u5F8C\u751F\u6548`,
    downloadFailedToast: "\u4E0B\u8F09\u5931\u6557\uFF0C\u8ACB\u5617\u8A66\u5F9E npm \u76F4\u63A5\u4E0B\u8F09",
    noCompatResults: "\u76EE\u524D\u7BE9\u9078\u689D\u4EF6\u4E0B\u66AB\u7121\u76F8\u7B26\u64F4\u5C55\u3002",
    showAllSystems: "\u986F\u793A\u5168\u90E8\u7CFB\u7D71",
    resetSearch: "\u91CD\u8A2D\u5168\u90E8\u7BE9\u9078",
    sceneHint: "\u5E38\u898B\u5834\u666F",
    authorViewTitle: (author) => `${author} \u7684\u64F4\u5C55`,
    zoomScreenshotTip: "\u9EDE\u64CA\u6AA2\u8996\u5927\u5716",
    kindLabels: { world: "World", provider: "Provider", bot: "Bot" },
    categoryNames: {
      all: "\u5168\u89BD",
      fresh: "\u4E0A\u65B0",
      chat: "\u804A\u5929",
      media: "\u8996\u807D",
      daily: "\u966A\u4F34",
      game: "\u904A\u6232",
      creative: "\u5275\u4F5C",
      work: "\u6548\u7387",
      infra: "\u7CFB\u7D71",
      memory: "\u8A18\u61B6"
    },
    osAllPlatforms: "\u672A\u9650\u5236\u5E73\u53F0",
    osOnlyPrefix: (names) => `\u50C5 ${names}`,
    osExcludePrefix: (names) => `\u4E0D\u542B ${names}`,
    osIncompatibleTag: "\u4E0D\u76F8\u5BB9\u76EE\u524D\u7CFB\u7D71",
    officialTagLabels: {
      local: "\u672C\u6A5F\u57F7\u884C",
      "requires-key": "\u9700\u91D1\u9470",
      "external-setup": "\u9700\u5916\u90E8\u670D\u52D9",
      "requires-extension": "\u9700\u524D\u7F6E\u64F4\u5C55",
      "high-cost": "\u9AD8 Token",
      "sensitive-data": "\u8B80\u96B1\u79C1\u8CC7\u6599",
      "unofficial-api": "\u975E\u5B98\u65B9\u5354\u5B9A",
      unsafe: "\u9AD8\u6B0A\u9650",
      "injection-risk": "\u5916\u90E8\u6587\u5B57\u98A8\u96AA",
      experimental: "\u5BE6\u9A57\u4E2D"
    },
    filterOfficial: "\u5B98\u65B9 / \u8A8D\u8B49",
    metricDownloads: "\u8FD1\u6708\u4E0B\u8F09",
    metricTools: "\u516C\u958B\u5DE5\u5177",
    metricContext: "\u4E0A\u4E0B\u6587\u9AD4\u91CF",
    metricPlatform: "\u5E73\u53F0\u652F\u63F4",
    contextLight: "\u6975\u8F15",
    contextMedium: "\u9069\u4E2D",
    contextHeavy: "\u8F03\u91CD",
    toolsCountValue: (n) => `${n} \u500B`,
    communityFeedback: "\u793E\u7FA4\u56DE\u994B",
    moreMetaAndReleases: "\u5957\u4EF6\u8CC7\u8A0A\u8207\u6B77\u53F2\u7248\u672C",
    declaredToolsHeading: (n) => `\u516C\u958B\u5DE5\u5177\u6E05\u55AE\uFF08${n}\uFF09`,
    addToCompare: "\u52A0\u5165\u5C0D\u6BD4",
    inCompare: "\u5DF2\u9078\u5C0D\u6BD4",
    compareMaxToast: "\u4E00\u6B21\u6700\u591A\u4E26\u6392\u5C0D\u6BD4 4 \u500B\u64F4\u5C55",
    compareNeedTwoToast: "\u81F3\u5C11\u9078\u64C7 2 \u500B\u64F4\u5C55\u5373\u53EF\u4E26\u6392\u5C0D\u6BD4",
    compareTrayTitle: (n) => `\u5DF2\u9078 ${n} / 4`,
    compareAction: (n) => `\u4E26\u6392\u5C0D\u6BD4 (${n})`,
    compareClear: "\u6E05\u7A7A",
    compareDrawerTitle: "\u6A6B\u5411\u4E26\u6392\u5C0D\u6BD4",
    compareRowCategory: "\u5206\u985E\u5B9A\u4F4D",
    compareRowOs: "\u5E73\u53F0\u652F\u63F4",
    compareRowDownloads: "\u8FD1\u6708\u4E0B\u8F09",
    compareRowCommunity: "\u793E\u7FA4\u56DE\u994B",
    compareRowContext: "\u4E0A\u4E0B\u6587\u8207\u5DE5\u5177",
    compareRowTags: "\u5B98\u65B9\u6A19\u7C64\u8207\u63A5\u5165",
    compareRowUnique: "\u76F8\u5C0D\u5DEE\u7570\u4EAE\u9EDE",
    compareRowMeta: "\u4F5C\u8005\u8207\u66F4\u65B0",
    compareNoUnique: "\u66AB\u7121\u660E\u986F\u5DEE\u7570\u7DDA\u7D22",
    ideaPlaceholder: "\u63CF\u8FF0\u4F60\u60F3\u958B\u767C\u7684\u64F4\u5C55\u69CB\u60F3\uFF08\u5982\u300C\u7FA4\u804A\u6458\u8981\u300D\u300C\u672C\u6A5F\u5929\u6C23\u63D0\u9192\u300D\u300C\u904A\u6232\u966A\u73A9\u300D\uFF09\u2026",
    ideaSubmit: "\u6383\u63CF\u91CD\u5408",
    ideaIntroTitle: "\u958B\u767C\u524D\u5148\u6383\u4E00\u773C\u751F\u614B\u8986\u84CB",
    ideaIntroDesc: "\u8F38\u5165\u529F\u80FD\u60F3\u6CD5\uFF0C\u6BD4\u5C0D\u5E02\u5834\u73FE\u6709\u76F8\u4F3C\u64F4\u5C55\u8207\u5DF2\u516C\u958B\u7684\u5DE5\u5177\u5BA3\u544A\uFF0C\u5FEB\u901F\u627E\u51FA\u5DEE\u7570\u5316\u5207\u5165\u9EDE\u3002",
    ideaExamples: ["\u63D0\u9192\u559D\u6C34\u8207\u8AB2\u8868\u65E5\u7A0B", "\u4E00\u8D77\u807D\u6B4C\u4E26\u770B\u6B4C\u8A5E", "QQ \u7FA4\u8A0A\u606F\u6574\u7406\u6458\u8981", "\u67E5\u5929\u6C23\u8207\u51FA\u884C\u5EFA\u8B70"],
    ideaScannedMeta: (scanned, matched) => `\u5DF2\u6383\u63CF ${scanned} \u500B\u7D22\u5F15\u64F4\u5C55 \xB7 \u547D\u4E2D ${matched} \u500B\u76F8\u95DC\u9805`,
    ideaToolsPreview: (n) => `\u5DF2\u516C\u958B ${n} \u500B\u5DE5\u5177`,
    ideaNoToolsDeclared: "\u672A\u516C\u958B\u5DE5\u5177\u5BA3\u544A",
    ideaClearField: "\u76EE\u524D\u5E02\u5834\u672A\u6AA2\u51FA\u76F4\u63A5\u91CD\u5408\u65B9\u6848\uFF0C\u5177\u8F03\u9AD8\u5DEE\u7570\u5316\u7A7A\u9593\u3002",
    ideaMatchedTerms: "\u547D\u4E2D\u8A5E",
    sceneLabels: {
      "qq-chat": "QQ \u7FA4\u804A\u63A5\u5165",
      "qq-history": "\u627E\u56DE\u8207\u6574\u7406\u7FA4\u8A0A\u606F",
      wechat: "\u5FAE\u4FE1\u5C0D\u8A71",
      "listen-together": "\u4E00\u8D77\u807D\u6B4C",
      lyrics: "\u807D\u6B4C\u770B\u6B4C\u8A5E",
      tts: "\u8A9E\u97F3\u5408\u6210\u6717\u8B80",
      "diary-memory": "\u8A18\u61B6\u8207\u65E5\u8A18",
      tarot: "\u5854\u7F85\u5360\u535C",
      "travel-pet": "\u684C\u5BF5\u751F\u6D3B\u966A\u4F34",
      rpg: "\u8DD1\u5718\u8207\u684C\u904A",
      "game-buddy": "\u904A\u6232\u966A\u73A9\u52A9\u624B",
      "image-gen": "\u5716\u50CF\u8207\u5167\u5BB9\u5275\u4F5C",
      "todo-remind": "\u65E5\u7A0B\u8207\u5B9A\u6642\u63D0\u9192",
      "web-search": "\u806F\u7DB2\u641C\u5C0B\u700F\u89BD",
      office: "\u6587\u4EF6\u8207\u8FA6\u516C\u8655\u7406",
      weather: "\u5373\u6642\u5929\u6C23\u9810\u5831",
      "provider-model": "\u63A5\u5165\u66F4\u591A\u6A21\u578B\u6E90",
      diagnose: "\u57F7\u884C\u8A3A\u65B7\u8207\u76E3\u63A7"
    },
    sortByDaily: "\u6BCF\u65E5\u8F2A\u63DB",
    shuffleBrowse: "\u96A8\u6A5F\u770B\u770B",
    sortByDownloads: "\u8FD1 30 \u5929\u4E0B\u8F09",
    sortByVotes: "\u793E\u7FA4\u6DE8\u597D\u8A55",
    sortByUpdated: "\u6700\u8FD1\u66F4\u65B0",
    sortByName: "\u6309\u5957\u4EF6\u540D",
    sortByRelevance: "\u76F8\u95DC\u5EA6\u512A\u5148"
  },
  en: {
    tabExplore: "Explore",
    tabRankings: "Rankings",
    tabIdea: "Idea Radar",
    onlyCompatible: "Compatible",
    onlyCompatibleTip: "Hide packages that exclude the selected OS; undeclared OS defaults to all platforms per Cortico rules",
    copyPackageId: "Copy package name",
    copiedPackageId: (id) => `Copied ${id}`,
    installCheckingTitle: "Verifying extension",
    installBusyTitle: "Installing extension",
    installBusyDesc: (name, version2) => `${name}@${version2}`,
    installSuccessToast: (name) => `Installed ${name}. Restart to apply.`,
    downloadFailedToast: "Download failed. Try opening npm directly.",
    noCompatResults: "No extensions match the current filters.",
    showAllSystems: "Show all platforms",
    resetSearch: "Reset all filters",
    sceneHint: "Quick scenes",
    authorViewTitle: (author) => `Extensions by ${author}`,
    zoomScreenshotTip: "Click to zoom",
    kindLabels: { world: "World", provider: "Provider", bot: "Bot" },
    categoryNames: {
      all: "All",
      fresh: "New",
      chat: "Chat",
      media: "Media",
      daily: "Companion",
      game: "Games",
      creative: "Creative",
      work: "Productivity",
      infra: "System",
      memory: "Memory"
    },
    osAllPlatforms: "No OS restriction listed",
    osOnlyPrefix: (names) => `${names} only`,
    osExcludePrefix: (names) => `Excludes ${names}`,
    osIncompatibleTag: "Incompatible",
    officialTagLabels: {
      local: "Local",
      "requires-key": "API Key",
      "external-setup": "External Setup",
      "requires-extension": "Needs Extension",
      "high-cost": "High Token",
      "sensitive-data": "Sensitive Data",
      "unofficial-api": "Unofficial API",
      unsafe: "High Privilege",
      "injection-risk": "External Input Risk",
      experimental: "Experimental"
    },
    filterOfficial: "Official / Certified",
    metricDownloads: "Monthly Downloads",
    metricTools: "Declared Tools",
    metricContext: "Context Footprint",
    metricPlatform: "Platforms",
    contextLight: "Light",
    contextMedium: "Medium",
    contextHeavy: "Heavy",
    toolsCountValue: (n) => String(n),
    communityFeedback: "Community",
    moreMetaAndReleases: "Package metadata & release history",
    declaredToolsHeading: (n) => `Declared tools (${n})`,
    addToCompare: "Compare",
    inCompare: "Selected",
    compareMaxToast: "You can compare up to 4 extensions side-by-side",
    compareNeedTwoToast: "Select at least 2 extensions to compare",
    compareTrayTitle: (n) => `${n} / 4 selected`,
    compareAction: (n) => `Compare (${n})`,
    compareClear: "Clear",
    compareDrawerTitle: "Side-by-Side Comparison",
    compareRowCategory: "Category",
    compareRowOs: "Platforms",
    compareRowDownloads: "Monthly Downloads",
    compareRowCommunity: "Community",
    compareRowContext: "Context & Tools",
    compareRowTags: "Official Tags",
    compareRowUnique: "Distinct Claims",
    compareRowMeta: "Author & Updated",
    compareNoUnique: "No distinct claims extracted",
    ideaPlaceholder: 'Describe your extension idea (e.g. "weather umbrella alert", "QQ group digest", "music buddy")\u2026',
    ideaSubmit: "Check overlap",
    ideaIntroTitle: "Scan existing ecosystem coverage before building",
    ideaIntroDesc: "Enter an extension idea to inspect similar marketplace entries and their declared tools.",
    ideaExamples: ["calendar & timetable reminders", "listen to music with lyrics", "QQ group message digest", "daily weather forecast"],
    ideaScannedMeta: (scanned, matched) => `Scanned ${scanned} indexed packages \xB7 ${matched} related`,
    ideaToolsPreview: (n) => `${n} declared tools`,
    ideaNoToolsDeclared: "No declared tools",
    ideaClearField: "No direct overlap detected in the current snapshot \u2014 open space for differentiation.",
    ideaMatchedTerms: "Matched",
    sceneLabels: {
      "qq-chat": "QQ Group Bridge",
      "qq-history": "Group History & Digest",
      wechat: "WeChat Bridge",
      "listen-together": "Listen Together",
      lyrics: "Lyrics Companion",
      tts: "Text-to-Speech",
      "diary-memory": "Memory & Diary",
      tarot: "Tarot Reading",
      "travel-pet": "Companion Life",
      rpg: "Tabletop & RPG",
      "game-buddy": "Game Co-pilot",
      "image-gen": "Image & Creation",
      "todo-remind": "Calendar & Reminders",
      "web-search": "Web Search & Browser",
      office: "Docs & Office",
      weather: "Weather Forecast",
      "provider-model": "Model Providers",
      diagnose: "Diagnostics & Monitoring"
    },
    sortByDaily: "Daily Shuffle",
    shuffleBrowse: "Shuffle",
    sortByDownloads: "30-day Downloads",
    sortByVotes: "Net Upvotes",
    sortByUpdated: "Recently Updated",
    sortByName: "Package Name",
    sortByRelevance: "Relevance"
  },
  ja: {
    tabExplore: "\u63A2\u7D22",
    tabRankings: "\u30E9\u30F3\u30AD\u30F3\u30B0",
    tabIdea: "\u91CD\u8907\u30C1\u30A7\u30C3\u30AF",
    onlyCompatible: "\u4E92\u63DB\u306E\u307F",
    onlyCompatibleTip: "\u9078\u629E\u3057\u305F OS \u3092\u660E\u793A\u7684\u306B\u9664\u5916\u3059\u308B\u62E1\u5F35\u3092\u975E\u8868\u793A\u306B\u3057\u307E\u3059\uFF08\u672A\u6307\u5B9A\u306F\u5168 OS \u5BFE\u5FDC\uFF09",
    copyPackageId: "\u30D1\u30C3\u30B1\u30FC\u30B8\u540D\u3092\u30B3\u30D4\u30FC",
    copiedPackageId: (id) => `${id} \u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F`,
    installCheckingTitle: "\u62E1\u5F35\u3092\u78BA\u8A8D\u4E2D",
    installBusyTitle: "\u62E1\u5F35\u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u4E2D",
    installBusyDesc: (name, version2) => `${name}@${version2}`,
    installSuccessToast: (name) => `${name} \u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3057\u307E\u3057\u305F\u3002\u518D\u8D77\u52D5\u5F8C\u306B\u53CD\u6620\u3055\u308C\u307E\u3059`,
    downloadFailedToast: "\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002npm \u304B\u3089\u76F4\u63A5\u53D6\u5F97\u3057\u3066\u304F\u3060\u3055\u3044",
    noCompatResults: "\u73FE\u5728\u306E\u6761\u4EF6\u306B\u4E00\u81F4\u3059\u308B\u62E1\u5F35\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
    showAllSystems: "\u5168 OS \u3092\u8868\u793A",
    resetSearch: "\u6761\u4EF6\u3092\u30EA\u30BB\u30C3\u30C8",
    sceneHint: "\u5B9A\u756A\u30B7\u30FC\u30F3",
    authorViewTitle: (author) => `${author} \u306E\u62E1\u5F35`,
    zoomScreenshotTip: "\u30AF\u30EA\u30C3\u30AF\u3067\u62E1\u5927",
    kindLabels: { world: "World", provider: "Provider", bot: "Bot" },
    categoryNames: {
      all: "\u3059\u3079\u3066",
      fresh: "\u65B0\u7740",
      chat: "\u30C1\u30E3\u30C3\u30C8",
      media: "\u97F3\u697D\u30FB\u97F3\u58F0",
      daily: "\u65E5\u5E38\u30FB\u76F8\u68D2",
      game: "\u30B2\u30FC\u30E0",
      creative: "\u5275\u4F5C",
      work: "\u4ED5\u4E8B\u30FB\u52B9\u7387",
      infra: "\u30B7\u30B9\u30C6\u30E0",
      memory: "\u8A18\u61B6"
    },
    osAllPlatforms: "OS \u5236\u9650\u306E\u8A18\u8F09\u306A\u3057",
    osOnlyPrefix: (names) => `${names} \u9650\u5B9A`,
    osExcludePrefix: (names) => `${names} \u975E\u5BFE\u5FDC`,
    osIncompatibleTag: "\u975E\u5BFE\u5FDC OS",
    officialTagLabels: {
      local: "\u30ED\u30FC\u30AB\u30EB\u5B9F\u884C",
      "requires-key": "API \u30AD\u30FC\u5FC5\u8981",
      "external-setup": "\u5916\u90E8\u9023\u643A\u5FC5\u8981",
      "requires-extension": "\u524D\u63D0\u62E1\u5F35\u3042\u308A",
      "high-cost": "\u9AD8\u30C8\u30FC\u30AF\u30F3",
      "sensitive-data": "\u6A5F\u5BC6\u30C7\u30FC\u30BF\u8AAD\u53D6",
      "unofficial-api": "\u975E\u516C\u5F0F API",
      unsafe: "\u9AD8\u6A29\u9650\u64CD\u4F5C",
      "injection-risk": "\u5916\u90E8\u5165\u529B\u30EA\u30B9\u30AF",
      experimental: "\u5B9F\u9A13\u7684"
    },
    filterOfficial: "\u516C\u5F0F / \u8A8D\u8A3C",
    metricDownloads: "\u6708\u9593 DL",
    metricTools: "\u516C\u958B\u30C4\u30FC\u30EB",
    metricContext: "\u8CA0\u8377\u76EE\u5B89",
    metricPlatform: "\u5BFE\u5FDC OS",
    contextLight: "\u8EFD\u91CF",
    contextMedium: "\u6A19\u6E96",
    contextHeavy: "\u91CD\u3081",
    toolsCountValue: (n) => `${n} \u500B`,
    communityFeedback: "\u30B3\u30DF\u30E5\u30CB\u30C6\u30A3",
    moreMetaAndReleases: "\u30D1\u30C3\u30B1\u30FC\u30B8\u8A73\u7D30\u30FB\u30EA\u30EA\u30FC\u30B9\u5C65\u6B74",
    declaredToolsHeading: (n) => `\u516C\u958B\u30C4\u30FC\u30EB\u4E00\u89A7\uFF08${n}\uFF09`,
    addToCompare: "\u6BD4\u8F03\u306B\u8FFD\u52A0",
    inCompare: "\u6BD4\u8F03\u4E2D",
    compareMaxToast: "\u540C\u6642\u306B\u6BD4\u8F03\u3067\u304D\u308B\u306E\u306F\u6700\u5927 4 \u4EF6\u3067\u3059",
    compareNeedTwoToast: "\u6BD4\u8F03\u3059\u308B\u306B\u306F 2 \u4EF6\u4EE5\u4E0A\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044",
    compareTrayTitle: (n) => `${n} / 4 \u4EF6\u9078\u629E`,
    compareAction: (n) => `\u4E26\u3079\u3066\u6BD4\u8F03 (${n})`,
    compareClear: "\u30AF\u30EA\u30A2",
    compareDrawerTitle: "\u62E1\u5F35\u306E\u6A2A\u4E26\u3073\u6BD4\u8F03",
    compareRowCategory: "\u30AB\u30C6\u30B4\u30EA",
    compareRowOs: "\u5BFE\u5FDC OS",
    compareRowDownloads: "\u6708\u9593 DL",
    compareRowCommunity: "\u30B3\u30DF\u30E5\u30CB\u30C6\u30A3",
    compareRowContext: "\u8CA0\u8377\u3068\u30C4\u30FC\u30EB\u6570",
    compareRowTags: "\u516C\u5F0F\u30BF\u30B0\u30FB\u8981\u4EF6",
    compareRowUnique: "\u56FA\u6709\u306E\u7279\u5FB4",
    compareRowMeta: "\u4F5C\u8005\u30FB\u66F4\u65B0\u65E5",
    compareNoUnique: "\u76EE\u7ACB\u3063\u305F\u5DEE\u5206\u306A\u3057",
    ideaPlaceholder: "\u4F5C\u308A\u305F\u3044\u62E1\u5F35\u306E\u30A2\u30A4\u30C7\u30A2\u3092\u5165\u529B\uFF08\u4F8B:\u300C\u5929\u6C17\u901A\u77E5\u300D\u300C\u97F3\u697D\u3092\u4E00\u7DD2\u306B\u8074\u304F\u300D\u300C\u30C1\u30E3\u30C3\u30C8\u8981\u7D04\u300D\uFF09\u2026",
    ideaSubmit: "\u91CD\u8907\u3092\u8ABF\u67FB",
    ideaIntroTitle: "\u958B\u767A\u524D\u306B\u65E2\u5B58\u30A8\u30B3\u30B7\u30B9\u30C6\u30E0\u3092\u30B9\u30AD\u30E3\u30F3",
    ideaIntroDesc: "\u30A2\u30A4\u30C7\u30A2\u3092\u5165\u529B\u3059\u308B\u3068\u3001\u5E02\u5834\u306E\u985E\u4F3C\u62E1\u5F35\u3068\u516C\u958B\u30C4\u30FC\u30EB\u5BA3\u8A00\u3092\u4E00\u89A7\u3067\u78BA\u8A8D\u3067\u304D\u307E\u3059\u3002",
    ideaExamples: ["\u4E88\u5B9A\u3068\u30EA\u30DE\u30A4\u30F3\u30C0\u30FC", "\u6B4C\u8A5E\u4ED8\u304D\u3067\u4E00\u7DD2\u306B\u97F3\u697D\u3092\u8074\u304F", "\u30B0\u30EB\u30FC\u30D7\u30C1\u30E3\u30C3\u30C8\u8981\u7D04", "\u6BCE\u65E5\u306E\u5929\u6C17\u4E88\u5831"],
    ideaScannedMeta: (scanned, matched) => `${scanned} \u4EF6\u3092\u8D70\u67FB \xB7 ${matched} \u4EF6\u306E\u95A2\u9023\u5019\u88DC`,
    ideaToolsPreview: (n) => `\u516C\u958B\u30C4\u30FC\u30EB ${n} \u4EF6`,
    ideaNoToolsDeclared: "\u30C4\u30FC\u30EB\u5BA3\u8A00\u306A\u3057",
    ideaClearField: "\u76F4\u63A5\u91CD\u8907\u3059\u308B\u5019\u88DC\u306F\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3067\u3057\u305F\u3002\u5DEE\u5225\u5316\u306E\u4F59\u5730\u304C\u3042\u308A\u307E\u3059\u3002",
    ideaMatchedTerms: "\u4E00\u81F4\u8A9E",
    sceneLabels: {
      "qq-chat": "QQ \u30B0\u30EB\u30FC\u30D7\u9023\u643A",
      "qq-history": "\u5C65\u6B74\u691C\u7D22\u30FB\u8981\u7D04",
      wechat: "WeChat \u9023\u643A",
      "listen-together": "\u4E00\u7DD2\u306B\u8074\u304F",
      lyrics: "\u6B4C\u8A5E\u8868\u793A",
      tts: "\u97F3\u58F0\u5408\u6210 (TTS)",
      "diary-memory": "\u8A18\u61B6\u30FB\u65E5\u8A18",
      tarot: "\u30BF\u30ED\u30C3\u30C8\u5360\u3044",
      "travel-pet": "\u65E5\u5E38\u30D1\u30FC\u30C8\u30CA\u30FC",
      rpg: "TRPG\u30FB\u30DC\u30FC\u30C9\u30B2\u30FC\u30E0",
      "game-buddy": "\u30B2\u30FC\u30E0\u4F34\u8D70",
      "image-gen": "\u753B\u50CF\u30FB\u5275\u4F5C",
      "todo-remind": "\u4E88\u5B9A\u30FB\u30EA\u30DE\u30A4\u30F3\u30C0\u30FC",
      "web-search": "Web \u691C\u7D22\u30FB\u30D6\u30E9\u30A6\u30B6",
      office: "\u30C9\u30AD\u30E5\u30E1\u30F3\u30C8\u51E6\u7406",
      weather: "\u5929\u6C17\u4E88\u5831",
      "provider-model": "\u30E2\u30C7\u30EB\u8FFD\u52A0",
      diagnose: "\u8A3A\u65AD\u30FB\u76E3\u8996"
    },
    sortByDaily: "\u65E5\u66FF\u308F\u308A",
    shuffleBrowse: "\u30B7\u30E3\u30C3\u30D5\u30EB",
    sortByDownloads: "\u904E\u53BB30\u65E5\u9593\u306EDL",
    sortByVotes: "\u8CDB\u6210\u7968 \u2212 \u53CD\u5BFE\u7968",
    sortByUpdated: "\u66F4\u65B0\u304C\u65B0\u3057\u3044\u9806",
    sortByName: "\u540D\u524D\u9806",
    sortByRelevance: "\u95A2\u9023\u5EA6\u9806"
  }
};
function getPanelStrings(language) {
  const lang2 = resolveLang(language);
  const base = getStrings(lang2);
  return {
    ...base,
    ...EXTRA[lang2],
    searchPlaceholder: {
      zh: "\u8BF4\u8BF4\u4F60\u60F3\u505A\u4EC0\u4E48\uFF0C\u4E5F\u53EF\u4EE5\u641C\u6269\u5C55\u540D\u3001\u5305\u540D\u6216\u4F5C\u8005",
      "zh-Hant": "\u8AAA\u8AAA\u4F60\u60F3\u505A\u4EC0\u9EBC\uFF0C\u4E5F\u53EF\u4EE5\u641C\u64F4\u5145\u540D\u7A31\u3001\u5957\u4EF6\u540D\u7A31\u6216\u4F5C\u8005",
      en: "Describe a task or enter an extension, package ID or author\u2026",
      ja: "\u3084\u308A\u305F\u3044\u3053\u3068\u3084\u62E1\u5F35\u540D\u30FB\u30D1\u30C3\u30B1\u30FC\u30B8\u540D\u30FB\u4F5C\u8005\u3067\u691C\u7D22\u2026"
    }[lang2]
  };
}
function formatOsLabel(compat, s2) {
  if (!compat.restricted || !compat.included) return s2.osAllPlatforms;
  if (compat.excluded.length === 1 && compat.included.length === 2) {
    return s2.osExcludePrefix(s2.platforms[compat.excluded[0]]);
  }
  const names = compat.included.map((os) => s2.platforms[os]).join(" \xB7 ");
  return compat.included.length === 1 ? s2.osOnlyPrefix(names) : names;
}

// src/compass/memory.ts
function isMemoryExtension(item) {
  const identity = `${item.id} ${item.name}`;
  const named2 = /记忆|記憶|memor(?:y|ies)|\b(?:n?mem|memcore|memsearch|tina-mem)\b|海马体|脑区|鱼脑/i.test(identity);
  if (named2) return true;
  const tools = item.tools ?? [];
  return item.tags.includes("memory") && tools.some(
    (tool) => /\b(?:memory|mem|nmem|brain)_(?:save|search|read|write|delete|get|memory)\b/i.test(tool.name)
  );
}

// src/compass/classify.ts
var OFFICIAL_CATEGORY_TAGS = {
  chat: ["im", "qq"],
  game: ["game"],
  streaming: ["streaming"],
  companion: ["companion", "memory"],
  media: ["voice", "video"],
  creative: ["creative"],
  web: ["internet", "browser"],
  computer: ["computer-use", "apps", "real-world"],
  diagnostics: ["diagnostics"]
};
function classifyPackage(pkg) {
  if (isMemoryExtension(pkg)) return "memory";
  const tags = new Set(pkg.tags);
  const hasAny = (list) => list.some((tag) => tags.has(tag));
  const title = `${pkg.id.replace(/^.*?cortico-(?:world|bot|provider|persona)-/, "")} ${pkg.name}`.toLowerCase();
  if (pkg.kind === "provider" || pkg.kind === "bot" || hasAny(OFFICIAL_CATEGORY_TAGS.diagnostics) || tags.has("runtime") || /上下文瘦身|world\s*开关|\bshell\b/i.test(title)) {
    return "infra";
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.game)) return "game";
  if (hasAny(OFFICIAL_CATEGORY_TAGS.chat)) return "chat";
  if (/环游|旅行|鱼生|手账|日记|漂流瓶|纪念|塔罗|占卜|心情|情绪|live2d|装扮|换装|窥屏|看屏幕|看一眼屏幕|随手瞥一眼/.test(title)) {
    return "daily";
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.creative)) return "creative";
  if (/\b(?:browser|surfing)\b|浏览器|网上冲浪/i.test(title) && !/\b(?:bili|bilibili|douyin|video)\b|b站|抖音|视频|陪看/i.test(title)) {
    return "work";
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.media) || hasAny(OFFICIAL_CATEGORY_TAGS.streaming) || /\b(?:music|netease|spotify|audio|tts|asr|bili|listening)\b|听歌|点歌|音乐|听搭子|陪听|一起听|语音|音频|b站|直播|弹幕/i.test(title)) {
    return "media";
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.web) || hasAny(OFFICIAL_CATEGORY_TAGS.computer) || /\b(?:office|excel|doc|search|browser|weather|calendar|todo|schedule|notes?)\b|办公|文档|搜索|浏览|日程|课表|课程表|记事本|任务板|记账|提醒|天气/i.test(title)) {
    return "work";
  }
  if (hasAny(OFFICIAL_CATEGORY_TAGS.companion)) return "daily";
  if (pkg.section === "web_work") return "work";
  if (pkg.section === "infra") return "infra";
  if (pkg.section === "game") return "game";
  if (pkg.section === "chat") return "chat";
  if (pkg.section === "media") return "media";
  return "daily";
}

// src/webui/catalog-view.ts
var CATEGORY_ORDER = [
  "all",
  "fresh",
  "chat",
  "media",
  "daily",
  "game",
  "creative",
  "work",
  "infra",
  "memory"
];
var CATEGORY_META = {
  all: { icon: "compass", tone: "accent" },
  fresh: { icon: "sparkle", tone: "amber" },
  chat: { icon: "chat-circle-dots", tone: "cerulean" },
  media: { icon: "music-notes", tone: "lavender" },
  daily: { icon: "sun-horizon", tone: "sakura" },
  game: { icon: "game-controller", tone: "mint" },
  creative: { icon: "palette", tone: "coral" },
  work: { icon: "briefcase", tone: "indigo" },
  memory: { icon: "sparkle", tone: "teal" },
  infra: { icon: "gear-six", tone: "slate" }
};
var ALL_DESKTOP = ["win32", "darwin", "linux"];
function resolveOsCompat(item, platform) {
  if (item.implicitWinOnly) {
    return {
      allowed: platform === "unknown" || platform === "win32",
      restricted: true,
      included: ["win32"],
      excluded: ["darwin", "linux"]
    };
  }
  if (!item.os.length) {
    return {
      allowed: true,
      restricted: false,
      included: null,
      excluded: []
    };
  }
  const positives = item.os.filter((entry) => !entry.startsWith("!")).filter((entry) => entry === "win32" || entry === "darwin" || entry === "linux");
  const hasAny = item.os.includes("any");
  const excluded2 = item.os.filter((entry) => entry.startsWith("!")).map((entry) => entry.slice(1)).filter((entry) => entry === "win32" || entry === "darwin" || entry === "linux");
  const effective = hasAny || positives.length === 0 ? ALL_DESKTOP.filter((os) => !excluded2.includes(os)) : positives.filter((os) => !excluded2.includes(os));
  const coversAllDesktop = ALL_DESKTOP.every((os) => effective.includes(os));
  const allowed = platform === "unknown" || effective.includes(platform);
  return {
    allowed,
    restricted: !coversAllDesktop,
    included: coversAllDesktop ? null : effective,
    excluded: excluded2
  };
}
var OFFICIAL_TAG_SPEC = [
  // Show the most consequential conditions before convenience tags on compact cards.
  { id: "unsafe", severity: "danger", onCard: true },
  { id: "unofficial-api", severity: "warn", onCard: true },
  { id: "high-cost", severity: "warn", onCard: true },
  { id: "sensitive-data", severity: "warn", onCard: true },
  { id: "injection-risk", severity: "warn", onCard: true },
  { id: "requires-key", severity: "neutral", onCard: true },
  { id: "external-setup", severity: "neutral", onCard: true },
  { id: "requires-extension", severity: "neutral", onCard: false },
  { id: "local", severity: "ok", onCard: true },
  { id: "experimental", severity: "neutral", onCard: false }
];
function extractOfficialTags(pkg) {
  const set = new Set(pkg.tags);
  return OFFICIAL_TAG_SPEC.filter((spec) => set.has(spec.id));
}
function summarizeContext(pkg) {
  const { chars, tools } = pkg.context;
  if (chars === null || tools === null) {
    return { tier: pkg.tags.includes("high-cost") ? "heavy" : null, chars: null, tools: null };
  }
  const c = chars ?? 0;
  const t = tools ?? 0;
  if (pkg.tags.includes("high-cost") || c > 1500 || t > 10) {
    return { tier: "heavy", chars, tools };
  }
  if (c <= 300 && t <= 3) {
    return { tier: "light", chars, tools };
  }
  return { tier: "medium", chars, tools };
}
var CURATED_SCENES = [
  { id: "qq-chat", section: "chat", query: "QQ \u7FA4", guideCatId: "qq", guidePurposeId: "join" },
  { id: "qq-history", section: "chat", query: "\u7FA4\u6D88\u606F\u6574\u7406", guideCatId: "qq", guidePurposeId: "organize" },
  { id: "wechat", section: "chat", query: "\u5FAE\u4FE1", guideCatId: "qq", guidePurposeId: "wechat" },
  { id: "listen-together", section: "media", query: "\u4E00\u8D77\u542C\u6B4C", guideCatId: "music", guidePurposeId: "together" },
  { id: "lyrics", section: "media", query: "\u6B4C\u8BCD", guideCatId: "music", guidePurposeId: "lyrics" },
  { id: "tts", section: "media", query: "\u8BED\u97F3\u5408\u6210", guideCatId: "music", guidePurposeId: "read-aloud" },
  { id: "diary-memory", section: "daily", query: "\u8BB0\u5FC6 \u65E5\u8BB0" },
  { id: "tarot", section: "daily", query: "\u5854\u7F57", guideCatId: "schedule", guidePurposeId: "tarot" },
  { id: "travel-pet", section: "daily", query: "\u684C\u5BA0 \u966A\u4F34" },
  { id: "rpg", section: "game", query: "\u8DD1\u56E2 \u684C\u6E38", guideCatId: "game", guidePurposeId: "rpg" },
  { id: "game-buddy", section: "game", query: "\u6E38\u620F \u966A\u73A9", guideCatId: "game", guidePurposeId: "game-buddy" },
  { id: "image-gen", section: "creative", query: "\u751F\u56FE \u7ED8\u56FE \u521B\u4F5C" },
  { id: "todo-remind", section: "work", query: "\u65E5\u7A0B \u63D0\u9192", guideCatId: "schedule", guidePurposeId: "remind" },
  { id: "web-search", section: "work", query: "\u7F51\u9875\u641C\u7D22 \u6D4F\u89C8\u5668", guideCatId: "work", guidePurposeId: "web-search" },
  { id: "office", section: "work", query: "\u529E\u516C \u6587\u6863", guideCatId: "work", guidePurposeId: "office" },
  { id: "weather", section: "work", query: "\u5929\u6C14", guideCatId: "schedule", guidePurposeId: "weather" },
  { id: "provider-model", section: "infra", query: "\u6A21\u578B", guideCatId: "infra", guidePurposeId: "model" },
  { id: "diagnose", section: "infra", query: "\u8BCA\u65AD \u76D1\u63A7", guideCatId: "infra", guidePurposeId: "diagnose" }
];

// src/webui/helpers.ts
function authorOf(item) {
  return (item.metadata?.author ?? item.metadata?.maintainers?.[0] ?? "").trim();
}
function githubRepo(raw) {
  const match = (raw ?? "").replace(/^git\+/, "").match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?.]+)/i);
  return match ? `https://github.com/${match[1]}/${match[2].replace(/\.git$/i, "")}` : null;
}
function authorHomeUrl(author, items) {
  for (const item of items) {
    const repo = githubRepo(item.metadata?.repository);
    if (repo) return repo.split("/").slice(0, 4).join("/");
  }
  return /^[a-z0-9-]+$/i.test(author) ? `https://github.com/${author}` : null;
}
function conflictReportUrl(item, currentPlatform) {
  const repo = githubRepo(item.metadata?.repository);
  if (repo) {
    const title = `[\u53CD\u9988/\u51B2\u7A81] ${item.name} (${item.id}@${item.version})`;
    const body = [
      `- \u6269\u5C55\uFF1A\`${item.id}\` @ \`${item.version}\``,
      `- \u7CFB\u7EDF\uFF1A${platforms[currentPlatform]}`,
      "- \u95EE\u9898\u63CF\u8FF0\uFF08\u5982\u4E0E\u5176\u4ED6\u6269\u5C55\u540C\u65F6\u542F\u7528\u53D1\u751F\u51B2\u7A81\uFF0C\u8BF7\u6CE8\u660E\u53E6\u4E00\u6269\u5C55\u540D\u79F0\uFF09\uFF1A",
      ""
    ].join("\n");
    return `${repo}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
  }
  return item.sources.discussion ?? null;
}
function isSafeHttpsUrl(href) {
  if (!href) return false;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}
function isValidNpmArchive(archive) {
  if (!archive) return null;
  try {
    const url = new URL(archive);
    if (url.origin !== "https://registry.npmjs.org" || !url.pathname.endsWith(".tgz")) return null;
    return url;
  } catch {
    return null;
  }
}
function externalLink(ctx2, label, href, opts) {
  if (!isSafeHttpsUrl(href)) {
    return ctx2.ui.h("span", opts?.cls ?? "un-cmp-muted", label);
  }
  const doc = ctx2.root.ownerDocument;
  const a = ctx2.ui.h("a", opts?.cls ?? "un-cmp-link");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  if (opts?.title) a.title = opts.title;
  if (opts?.icon) a.append(svgIcon(doc, opts.icon, 14, "un-cmp-ico"));
  if (label) a.append(ctx2.ui.h("span", null, label));
  return a;
}
function createCompassServices(ctx2, getCatalog, getPlatform, getStrings2) {
  const installedKeys = /* @__PURE__ */ new Set();
  const activeObjectUrls = /* @__PURE__ */ new Set();
  let installing = false;
  ctx2.own({
    dispose() {
      for (const url of activeObjectUrls) {
        URL.revokeObjectURL(url);
      }
      activeObjectUrls.clear();
    }
  });
  return {
    canInstall: !ctx2.standalone,
    getCatalog,
    getPlatform,
    getStrings: getStrings2,
    isZh: () => {
      const lang2 = getStrings2().lang;
      return lang2 === "zh" || lang2 === "zh-Hant";
    },
    isInstalled: (id, version2) => installedKeys.has(`${id}@${version2}`),
    async loadReleases(id, signal2) {
      if (ctx2.standalone) {
        const history = await ctx2.invoke("snapshot", ["release-history.json"]);
        return history.packages[id] ?? [];
      }
      const response = await fetch(`/api/extensions/package?${new URLSearchParams({ name: id })}`, {
        signal: signal2,
        cache: "no-store",
        headers: { "x-cortico-language": ctx2.language }
      });
      if (!response.ok) throw new Error(`package ${response.status}`);
      const detail = await response.json();
      return detail.history.map((release) => ({
        version: release.version,
        date: release.date,
        archive: npmArchiveFor(id, release.version),
        os: release.version === detail.version ? detail.os ?? [] : [],
        contract: release.problems?.length ? "mismatch" : "matches",
        deprecated: release.version === detail.version ? detail.deprecated : void 0,
        prerelease: release.version.split("+")[0].includes("-")
      }));
    },
    async loadDiscussions(id, signal2) {
      if (ctx2.standalone) {
        const feed = await ctx2.invoke("snapshot", ["discussions.json"]);
        return feed.packages[id]?.comments ?? [];
      }
      const response = await fetch(`/api/extensions/comments?${new URLSearchParams({ name: id })}`, { signal: signal2, cache: "no-store" });
      if (!response.ok) throw new Error(`comments ${response.status}`);
      const data = await response.json();
      return data.comments;
    },
    async installPackage(item, version2, trigger) {
      if (ctx2.standalone) return false;
      const s2 = getStrings2();
      const catalog = getCatalog();
      const pkg = catalog?.packages.find((entry) => entry.id === item.id);
      const kind = pkg?.kind;
      if (!pkg || !isInstallableKind(kind) || !version2) return false;
      if (installing) {
        ctx2.ui.toast(s2.installWaitCurrent, "bad");
        return false;
      }
      const target = { name: item.id, version: version2, kind };
      const reqInit = {
        signal: ctx2.signal,
        credentials: "same-origin",
        headers: { "x-cortico-language": ctx2.language }
      };
      installing = true;
      const lock = ctx2.ui.disable(trigger);
      let busyHandle = null;
      try {
        busyHandle = ctx2.ui.busy(s2.installCheckingTitle, s2.installBusyDesc(target.name, target.version));
        await checkInstallTarget("", target, reqInit);
        busyHandle.dispose();
        busyHandle = null;
        if (ctx2.signal.aborted) return false;
        const zh2 = s2.lang === "zh" || s2.lang === "zh-Hant";
        const current = version2 === pkg.version;
        const notes = current ? [
          `${zh2 ? "\u5E73\u53F0\u58F0\u660E" : "Platform declaration"} \xB7 ${formatOsLabel(resolveOsCompat(pkg, getPlatform()), s2)}`,
          `${zh2 ? "\u63A5\u5165\u8981\u6C42" : "Setup"} \xB7 ${pkg.setup.map((requirement) => requirement.label).join(" / ") || (zh2 ? "\u76EE\u5F55\u672A\u8BB0\u5F55" : "Not recorded in the catalog")}`
        ] : [zh2 ? "\u6240\u9009\u5386\u53F2\u7248\u672C\u7684\u63A5\u5165\u8981\u6C42\u8BF7\u4EE5\u8BE5\u7248\u672C\u8BF4\u660E\u4E3A\u51C6\u3002" : "See the selected release notes for setup requirements."];
        const confirmed = await ctx2.ui.confirm({
          title: s2.installToCoo,
          body: [s2.installConfirmBody(target.name, target.version), ...notes].join("\n\n")
        });
        if (!confirmed || ctx2.signal.aborted) return false;
        busyHandle = ctx2.ui.busy(s2.installBusyTitle, s2.installBusyDesc(target.name, target.version));
        const ok = await installCheckedTarget("", target, reqInit);
        busyHandle.dispose();
        busyHandle = null;
        if (ctx2.signal.aborted) return false;
        if (ok) {
          installedKeys.add(`${target.name}@${target.version}`);
          ctx2.ui.toast(s2.installSuccessToast(item.name), "ok");
          return true;
        }
        ctx2.ui.toast(s2.installUnconfirmed, "bad");
        return false;
      } catch (err) {
        busyHandle?.dispose();
        if (!ctx2.signal.aborted) {
          const msg = err instanceof Error ? err.message : String(err);
          ctx2.ui.toast(s2.installFailed(msg), "bad");
        }
        return false;
      } finally {
        busyHandle?.dispose();
        lock.dispose();
        installing = false;
      }
    },
    async downloadArchive(archive, trigger) {
      const s2 = getStrings2();
      const url = isValidNpmArchive(archive);
      if (!url) {
        ctx2.ui.toast(s2.downloadUrlPending, "bad");
        return false;
      }
      const lock = ctx2.ui.disable(trigger);
      try {
        const res = await fetch(url.href, { credentials: "omit", signal: ctx2.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (ctx2.signal.aborted) return false;
        const objectUrl = URL.createObjectURL(blob);
        activeObjectUrls.add(objectUrl);
        const anchor = ctx2.ui.h("a");
        anchor.href = objectUrl;
        anchor.download = decodeURIComponent(url.pathname.split("/").at(-1) ?? "extension.tgz");
        anchor.click();
        ctx2.timeout(() => {
          URL.revokeObjectURL(objectUrl);
          activeObjectUrls.delete(objectUrl);
        }, 6e4);
        ctx2.ui.toast(s2.savedToBrowser, "ok");
        return true;
      } catch {
        if (!ctx2.signal.aborted) {
          ctx2.ui.toast(s2.downloadFailedToast, "bad");
        }
        return false;
      } finally {
        lock.dispose();
      }
    },
    async copyPackageId(id) {
      const s2 = getStrings2();
      try {
        await navigator.clipboard.writeText(id);
        if (!ctx2.signal.aborted) ctx2.ui.toast(s2.copiedPackageId(id), "ok");
      } catch {
        if (!ctx2.signal.aborted) ctx2.ui.drawer(s2.copyPackageId, id);
      }
    }
  };
}

// src/webui/package-icon.ts
function packageIcon(ctx2, box, item) {
  const label = item.name.trim().replace(/^cortico-(world|bot|provider)-/i, "");
  const mark = ctx2.ui.h("span", "un-cmp-mark", label.match(/^[a-z0-9]{1,2}/i)?.[0].toUpperCase() || Array.from(label)[0] || "\u2726");
  box.append(mark);
  if (!isSafeHttpsUrl(item.sources.icon)) return;
  const img = ctx2.ui.h("img", "un-cmp-ext-img");
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.classList.add("un-cmp-icon-pending");
  img.onload = () => {
    mark.remove();
    img.classList.remove("un-cmp-icon-pending");
    box.classList.add("has-img");
  };
  img.onerror = () => img.remove();
  box.append(img);
  img.src = item.sources.icon;
}

// src/webui/mission.ts
function missionView(ctx2, zh2, query, platform, groups, installed, picks, open) {
  const { h } = ctx2.ui;
  const panel = h("div", "un-cmp-mission");
  let mode = picks.size ? "custom" : "default";
  const draw = () => {
    const rows = mission(groups, platform, installed, picks);
    const count = rows.filter((r) => r.verified).length;
    const packages = new Map(rows.flatMap((r) => r.selected ? [[r.selected.item.id, r.selected.item]] : []));
    const top = h("div", "un-cmp-plan-head");
    top.append(h("strong", null, zh2 ? "\u4EFB\u52A1\u65B9\u6848" : "Task plan"), h("span", null, zh2 ? rows.length + " \u9879\u9700\u6C42 \xB7 " + count + " \u9879\u6709\u76F8\u5173\u58F0\u660E \xB7 " + packages.size + " \u4E2A\u5019\u9009\u5305" : count + " / " + rows.length + " with evidence \xB7 " + packages.size + " packages"));
    const controls = h("div", "un-cmp-plan-modes");
    for (const [key2, title] of [["default", zh2 ? ctx2.standalone ? "\u6309\u76F8\u5173\u6027" : "\u4F18\u5148\u5DF2\u6709" : "Default"], ["few", zh2 ? "\u5C3D\u91CF\u5C11\u88C5" : "Fewest additions"], ["light", zh2 ? "\u4F4E\u4E0A\u4E0B\u6587" : "Low context"]]) {
      const button = h("button", "un-cmp-scene-pill", title);
      button.type = "button";
      button.setAttribute("aria-pressed", String(key2 === mode));
      button.onclick = () => {
        mode = key2;
        picks.clear();
        if (key2 !== "default") for (const [term, id] of assemble(rows, key2, installed)) picks.set(term, id);
        draw();
        panel.querySelectorAll(".un-cmp-plan-modes button")[key2 === "default" ? 0 : key2 === "few" ? 1 : 2]?.focus({ preventScroll: true });
      };
      controls.append(button);
    }
    const costs = [...packages.values()].map(budget);
    const tokens = costs.reduce((sum, n) => sum + (n ?? 0), 0);
    const unknown = costs.filter((n) => n === null).length;
    const metric = h("span", null, (zh2 ? "\u5DE5\u5177\u4E0E\u63D0\u793A\u4F30\u7B97 " : "Tools + prompts \u2248 ") + tokens.toLocaleString() + " tokens" + (unknown ? " + " + unknown + (zh2 ? " \u4E2A\u5305\u672A\u77E5" : " unknown") : ""));
    controls.append(metric);
    const list = h("div", "un-cmp-plan-list");
    rows.forEach(({ term, possible, choices, selected, verified }, i) => {
      const row = h("div", "un-cmp-plan-step");
      row.dataset.uncertain = String(!verified);
      row.append(h("strong", null, String(i + 1).padStart(2, "0") + "\u3000" + term));
      if (!selected) {
        row.append(h("p", null, possible ? zh2 ? "\u4E0B\u65B9\u6709\u76F8\u5173\u6761\u76EE\uFF0C\u4F46\u672A\u67E5\u5230\u5145\u5206\u7684\u80FD\u529B\u58F0\u660E\u3002\u5148\u6838\u5B9E\u8FD9\u4E00\u6B65\u3002" : "Related results below lack enough evidence." : zh2 ? "\u6CA1\u6709\u5408\u9002\u7684\u5019\u9009\uFF0C\u8BF7\u786E\u8BA4\u7CFB\u7EDF\u3001\u7B5B\u9009\u6761\u4EF6\u6216\u6362\u4E2A\u8BF4\u6CD5\u3002" : "No suitable candidate. Check filters or rephrase."));
      } else {
        const p = selected.item;
        const select = h("select", "un-cmp-plan-choice");
        select.setAttribute("aria-label", (zh2 ? "\u66F4\u6362\u5019\u9009 \xB7 " : "Choose \xB7 ") + term);
        for (const { item } of choices) {
          const option = h("option", null, item.name === item.id ? item.id : item.name + " \xB7 " + item.id);
          option.value = item.id;
          select.append(option);
        }
        select.value = p.id;
        select.onchange = () => {
          mode = "custom";
          picks.set(term, select.value);
          draw();
          panel.querySelectorAll(".un-cmp-plan-step")[i]?.querySelector("select")?.focus({ preventScroll: true });
        };
        const evidence = selected.evidence[0];
        const status = installed.get(p.id);
        row.append(select);
        if (status) row.append(h("b", null, (zh2 ? "\u672C\u673A\u5DF2\u5B89\u88C5\uFF0C\u9700\u6838\u5BF9\u542F\u7528\u72B6\u6001 " : "Installed, check activation ") + status));
        row.append(h("p", null, verified && evidence ? selected.evidence.map((e) => e.label + " \xB7 " + e.source + "\u300C" + e.excerpt.slice(0, 72) + "\u300D").join(" / ") : (zh2 ? "\u5F85\u786E\u8BA4 \xB7 " : "Unverified \xB7 ") + (selected.missing.join("\u3001") || (zh2 ? "\u53EA\u6709\u540D\u79F0\u6216\u6587\u5B57\u7EBF\u7D22" : "Text match only"))));
        row.append(h("p", null, (zh2 ? "\u4F7F\u7528\u524D\u6838\u5BF9\u3000" : "Check\u3000") + (conditions(p).join("\u3001") || (zh2 ? "\u67E5\u770B\u4F5C\u8005\u7684\u63A5\u5165\u8BF4\u660E" : "Read setup instructions"))));
        row.append(ctx2.ui.button(zh2 ? "\u770B\u8BE6\u60C5" : "Details", { size: "sm", onClick: () => open(p) }));
      }
      list.append(row);
    });
    const footer = h("div", "un-cmp-plan-foot");
    footer.append(
      h("span", null, zh2 ? "\u5E02\u573A\u58F0\u660E\u4EC5\u4F9B\u53C2\u8003\u3002\u8BF7\u8BA9\u5927\u80A5\u9C7C\u68C0\u67E5\u5DF2\u6709\u5DE5\u5177\u548C\u7F3A\u53E3\uFF0C\u591A\u4E2A\u6269\u5C55\u80FD\u5426\u914D\u5408\u8FD8\u9700\u9A8C\u8BC1\u3002" : "Check available tools and interoperability with Coo."),
      ctx2.ui.copyButton(handoff(query, platforms[platform], rows), { size: "sm", label: zh2 ? "\u590D\u5236\u65B9\u6848\u53BB\u95EE Coo" : "Copy for Coo" })
    );
    const note = h("small", null, zh2 ? "\u53EA\u5408\u5E76\u6709\u58F0\u660E\u7684\u9700\u6C42\uFF0C\u540C\u4E00\u5305\u53EA\u8BA1\u4E00\u6B21\u3002\u4F4E\u4E0A\u4E0B\u6587\u4F18\u5148\u8D44\u6599\u5B8C\u6574\u7684\u5305\uFF0C\u4F30\u7B97\u4E0D\u4EE3\u8868\u5B9E\u9645\u8D39\u7528\u3002" : "Shared packages count once. Estimates prioritize known sizes and do not represent billing.");
    panel.replaceChildren(top, ...packages.size ? [controls, note] : [], list, footer);
  };
  draw();
  return panel;
}

// data/showcase.json
var showcase_default = {
  schema: 1,
  entries: [],
  hidden: []
};

// src/compass/showcase.ts
var MAX_FEED_BYTES = 256 * 1024;
var FEED_URL = "https://raw.githubusercontent.com/Moyuntong/cortico-world-compass/main/data/showcase.json";
var SUBMIT_URL = "https://github.com/Moyuntong/cortico-world-compass/issues/new";
var assets = "https://raw.githubusercontent.com/Pal-AI-Lab/cortico-extensions/main/assets/";
var safeId = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]{0,213}$/i;
var picture = /\.(?:png|jpe?g|webp)$/i;
var clip = /\.(?:mp4|webm)$/i;
function officialImages(pkg) {
  if (!safeId.test(pkg.id) || !Array.isArray(pkg.metadata?.screenshots)) return [];
  const folders = [pkg.id, encodeURIComponent(pkg.id)].map((name) => assets + name + "/");
  return [...new Set(pkg.metadata.screenshots.filter((url) => typeof url === "string" && folders.some((folder) => url.startsWith(folder) && /^screenshot-\d+\.(?:png|jpe?g|webp)$/i.test(url.slice(folder.length)))))].slice(0, 12);
}
function approvedMedia(raw, kind) {
  if (typeof raw !== "string" || raw.length > 500 || !/^https:\/\/[^\s\\?#]+$/.test(raw) || /\/\.{1,2}\//.test(raw)) return null;
  const path = raw.replace(
    /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/blob\//,
    "https://raw.githubusercontent.com/$1/"
  );
  if (!/^https:\/\/raw\.githubusercontent\.com\/[\w-]+\/[\w.-]+\/[0-9a-f]{40}\/(?:[\p{L}\d._-]+\/)*[\p{L}\d._-]+$/iu.test(path)) return null;
  return (kind === "image" ? picture : clip).test(path) ? path : null;
}
function videoUrl(input) {
  const media2 = approvedMedia(input, "video");
  if (media2) return media2;
  if (typeof input !== "string" || input.length > 500 || /[\s\\]/.test(input)) return null;
  const bili = input.match(/^https:\/\/(?:(?:www|m)\.)?bilibili\.com\/video\/(BV[\w]{10}|av\d{1,14})\/?(?:[?#].*)?$/);
  if (bili) return "https://www.bilibili.com/video/" + bili[1] + "/";
  const yt = input.match(/^https:\/\/(?:(?:(?:www|m)\.)?youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{11})\/?(?:[&#?].*)?$/);
  return yt ? "https://www.youtube.com/watch?v=" + yt[1] : null;
}
function object(input, keys) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((k) => !keys.includes(k))) {
    throw new Error("\u4E0D\u652F\u6301\u7684\u5B57\u6BB5\u6216\u683C\u5F0F / Invalid fields");
  }
  return input;
}
function field(input, max, label) {
  if (typeof input !== "string" || !input.trim() || input.length > max || /[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|https?:\/\//i.test(input)) {
    throw new Error(label + " \xB7 1\u2013" + max + " \u5B57\u7EAF\u6587\u672C / Plain text only");
  }
  return input.trim();
}
function packageId(input) {
  if (typeof input !== "string" || input.length > 214 || !safeId.test(input)) throw new Error("\u8BF7\u9009\u5E02\u573A\u91CC\u7684\u5B8C\u6574\u5305\u540D / Invalid package ID");
  return input;
}
function readSubmission(value) {
  const row = object(value, ["id", "headline", "summary", "images", "video"]);
  const id = packageId(row.id);
  const headline = field(row.headline, 36, "\u6807\u9898 / Headline");
  const summary = field(row.summary, 160, "\u7B80\u4ECB / Summary");
  if (!Array.isArray(row.images) || row.images.length > 5) throw new Error("\u6700\u591A 5 \u5F20\u8865\u5145\u56FE\u7247 / Up to 5 images");
  const images = row.images.map((url, i) => {
    const clean = approvedMedia(url, "image");
    if (!clean) throw new Error("\u56FE\u7247 " + (i + 1) + " \xB7 \u8BF7\u4F7F\u7528\u6309 Y \u56FA\u5B9A\u7248\u672C\u7684 GitHub \u56FE\u7247\u94FE\u63A5 / Use a GitHub permalink");
    return clean;
  });
  if (images.length !== new Set(images).size) throw new Error("\u56FE\u7247\u91CD\u590D / Duplicate images");
  if (row.video === void 0) return { id, headline, summary, images };
  const video = videoUrl(row.video);
  if (!video) throw new Error("\u89C6\u9891\u9700\u4F7F\u7528\u54D4\u54E9\u54D4\u54E9\u3001YouTube \u6216\u56FA\u5B9A\u7248\u672C\u7684 MP4 / WebM \u94FE\u63A5 / Invalid video");
  return { id, headline, summary, images, video };
}
function readShowcase(value) {
  const input = object(value, ["schema", "entries", "hidden"]);
  if (input.schema !== 1 || !Array.isArray(input.entries) || !Array.isArray(input.hidden) || input.entries.length > 500 || input.hidden.length > 1e3) throw new Error("\u65E0\u6548\u7684\u5C55\u793A\u6E05\u5355 / Invalid manifest");
  const entries = input.entries.map(readSubmission);
  const hidden = input.hidden.map(packageId);
  const ids = entries.map((e) => e.id).concat(hidden);
  if (new Set(ids).size !== ids.length) throw new Error("\u6BCF\u4E2A\u5305\u53EA\u80FD\u51FA\u73B0\u4E00\u6B21 / Duplicate package");
  if (new TextEncoder().encode(JSON.stringify(input, null, 2) + "\n").byteLength > MAX_FEED_BYTES) throw new Error("\u5C55\u793A\u6E05\u5355\u8D85\u8FC7 256 KiB");
  return { schema: 1, entries, hidden };
}
function requireListing(entry, packages) {
  const pkg = packages.find((p) => p.id === entry.id);
  if (!pkg || retired(pkg)) throw new Error(entry.id + " \xB7 \u672A\u6536\u5F55\u6216\u5DF2\u505C\u7528 / No active listing");
  if (!entry.images.length && !officialImages(pkg).length && !entry.video) throw new Error(entry.id + " \xB7 \u8BF7\u9644\u56FE\u7247\u6216\u89C6\u9891 / Media required");
  return pkg;
}
var packagedShowcase = readShowcase(showcase_default);
function exhibits(packages, manifest = packagedShowcase) {
  const approved = new Map(manifest.entries.map((entry) => [entry.id, entry]));
  const hidden = new Set(manifest.hidden);
  const result = [];
  for (const pkg of packages) {
    if (retired(pkg) || hidden.has(pkg.id)) continue;
    const submission = approved.get(pkg.id);
    const images = [.../* @__PURE__ */ new Set([...submission?.images ?? [], ...officialImages(pkg)])];
    if (!images.length && !submission?.video) continue;
    const intro = withoutSupportContacts(pkg.description).split(/\n+|(?<=[。！？])\s+/).map((line) => line.replace(/\s+/g, " ").trim()).find((line) => line.length >= 8 && !/https?:|加群|交流群|\d{7,}|^#/.test(line));
    result.push({ pkg, submission, images, summary: submission?.summary ?? intro ?? pkg.name });
  }
  return result;
}
async function fetchShowcase(signal2, fetcher = fetch) {
  const init = {
    signal: AbortSignal.any([signal2, AbortSignal.timeout(6500)]),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-cache",
    redirect: "error"
  };
  const res = await fetcher(FEED_URL, init);
  if (!res.ok || !res.body || Number(res.headers.get("content-length")) > MAX_FEED_BYTES) throw new Error("\u5C55\u793A\u6E05\u5355\u4E0D\u53EF\u7528");
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "", bytes = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > MAX_FEED_BYTES) throw new Error("\u5C55\u793A\u6E05\u5355\u8D85\u8FC7 256 KiB");
      text += decoder.decode(value, { stream: true });
    }
    return readShowcase(JSON.parse(text + decoder.decode()));
  } finally {
    await reader.cancel().catch(() => {
    });
  }
}

// src/webui/showcase-copy.ts
function showcaseCopy(lang2) {
  const t = (zh2, hant, en2, ja2) => lang2 === "zh" ? zh2 : lang2 === "zh-Hant" ? hant : lang2 === "ja" ? ja2 : en2;
  return {
    title: t("\u53D1\u73B0", "\u767C\u73FE", "Discover", "\u767A\u898B"),
    submit: t("\u4F5C\u8005\u6295\u7A3F", "\u4F5C\u8005\u6295\u7A3F", "Submit a story", "\u4F5C\u8005\u6295\u7A3F"),
    search: t("\u5728\u53D1\u73B0\u9875\u641C\u6269\u5C55\u3001\u4F5C\u8005\u6216\u5C55\u793A\u5185\u5BB9", "\u5728\u767C\u73FE\u9801\u641C\u5C0B\u64F4\u5145\u3001\u4F5C\u8005\u6216\u5C55\u793A\u5167\u5BB9", "Search Discover by name, creator or story", "\u4F5C\u54C1\u30FB\u4F5C\u8005\u30FB\u7D39\u4ECB\u3092\u691C\u7D22"),
    count: (n) => t(n + " \u4E2A\u6269\u5C55\u53EF\u9884\u89C8", n + " \u500B\u64F4\u5145\u53EF\u9810\u89BD", n + " visual listings", "\u753B\u50CF\u30FB\u52D5\u753B\u4ED8\u304D\u306E\u62E1\u5F35 " + n + " \u4EF6"),
    market: t("\u5E02\u573A\u622A\u56FE", "\u5E02\u5834\u622A\u5716", "Marketplace", "\u30DE\u30FC\u30B1\u30C3\u30C8\u753B\u50CF"),
    creator: t("\u4F5C\u8005\u81EA\u8350", "\u4F5C\u8005\u81EA\u85A6", "By the creator", "\u4F5C\u8005\u306B\u3088\u308B\u7D39\u4ECB"),
    open: t("\u67E5\u770B\u6269\u5C55", "\u67E5\u770B\u64F4\u5145", "View extension", "\u62E1\u5F35\u3092\u898B\u308B"),
    all: t("\u5168\u90E8\u4F5C\u54C1", "\u6240\u6709\u4F5C\u54C1", "All stories", "\u3059\u3079\u3066"),
    more: t("\u66F4\u591A\u4F5C\u54C1", "\u66F4\u591A\u4F5C\u54C1", "More to explore", "\u307B\u304B\u306E\u4F5C\u54C1"),
    load: t("\u52A0\u8F7D\u66F4\u591A", "\u8F09\u5165\u66F4\u591A", "Show more", "\u3082\u3063\u3068\u898B\u308B"),
    allTypes: t("\u5168\u90E8\u5206\u7C7B", "\u6240\u6709\u5206\u985E", "All categories", "\u5168\u30AB\u30C6\u30B4\u30EA\u30FC"),
    videos: t("\u6709\u89C6\u9891", "\u6709\u5F71\u7247", "With video", "\u52D5\u753B\u3042\u308A"),
    video: t("\u6F14\u793A\u89C6\u9891", "\u793A\u7BC4\u5F71\u7247", "Video demo", "\u30C7\u30E2\u52D5\u753B"),
    view: t("\u67E5\u770B\u5927\u56FE", "\u67E5\u770B\u5927\u5716", "View gallery", "\u62E1\u5927\u3059\u308B"),
    photo: (n) => t(n + " \u5F20\u56FE", n + " \u5F35\u5716", n === 1 ? "1 image" : n + " images", "\u753B\u50CF " + n + " \u679A"),
    unavailable: t("\u56FE\u7247\u6682\u4E0D\u53EF\u7528", "\u5716\u7247\u66AB\u6642\u7121\u6CD5\u4F7F\u7528", "Image unavailable", "\u753B\u50CF\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093"),
    previous: t("\u4E0A\u4E00\u4E2A\u4F5C\u54C1", "\u4E0A\u4E00\u500B\u4F5C\u54C1", "Previous story", "\u524D\u306E\u4F5C\u54C1"),
    next: t("\u4E0B\u4E00\u4E2A\u4F5C\u54C1", "\u4E0B\u4E00\u500B\u4F5C\u54C1", "Next story", "\u6B21\u306E\u4F5C\u54C1"),
    prevImage: t("\u4E0A\u4E00\u5F20", "\u4E0A\u4E00\u5F35", "Previous image", "\u524D\u306E\u753B\u50CF"),
    nextImage: t("\u4E0B\u4E00\u5F20", "\u4E0B\u4E00\u5F35", "Next image", "\u6B21\u306E\u753B\u50CF"),
    close: t("\u5173\u95ED", "\u95DC\u9589", "Close", "\u9589\u3058\u308B"),
    play: t("\u64AD\u653E\u89C6\u9891", "\u64AD\u653E\u5F71\u7247", "Play video", "\u52D5\u753B\u3092\u518D\u751F"),
    external: t("\u5728\u65B0\u9875\u9762\u89C2\u770B", "\u5728\u65B0\u9801\u9762\u89C0\u770B", "Watch in a new tab", "\u65B0\u3057\u3044\u30BF\u30D6\u3067\u518D\u751F"),
    videoError: t("\u6B64\u5904\u65E0\u6CD5\u64AD\u653E\uFF0C\u53EF\u6253\u5F00\u539F\u89C6\u9891\u3002", "\u6B64\u8655\u7121\u6CD5\u64AD\u653E\uFF0C\u53EF\u958B\u555F\u539F\u5F71\u7247\u3002", "Playback unavailable. Open the video directly.", "\u5143\u52D5\u753B\u3092\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002"),
    noContent: t("\u6CA1\u6709\u7B26\u5408\u6761\u4EF6\u7684\u4F5C\u54C1\uFF0C\u8BD5\u8BD5\u5176\u4ED6\u5173\u952E\u8BCD\u6216\u8C03\u6574\u4E0A\u65B9\u7B5B\u9009\u3002", "\u6C92\u6709\u7B26\u5408\u689D\u4EF6\u7684\u4F5C\u54C1\uFF0C\u8ACB\u8ABF\u6574\u641C\u5C0B\u6216\u7BE9\u9078\u3002", "No matching stories. Try another search or filter.", "\u6761\u4EF6\u306B\u5408\u3046\u4F5C\u54C1\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u691C\u7D22\u3084\u7D5E\u308A\u8FBC\u307F\u3092\u5909\u66F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002"),
    source: t("\u5E02\u573A\u622A\u56FE\u81EA\u52A8\u6536\u5F55\uFF0C\u4F5C\u8005\u6295\u7A3F\u7ECF\u6307\u5357\u9488\u5BA1\u6838\u540E\u5C55\u793A\u3002\u5C55\u793A\u987A\u5E8F\u4E0E\u4E0B\u8F7D\u699C\u65E0\u5173\u3002", "\u5E02\u5834\u622A\u5716\u81EA\u52D5\u6536\u9304\uFF0C\u4F5C\u8005\u6295\u7A3F\u7D93\u5BE9\u6838\u5F8C\u5C55\u793A\u3002\u5C55\u793A\u9806\u5E8F\u8207\u4E0B\u8F09\u699C\u7121\u95DC\u3002", "Marketplace screenshots are automatic. Creator stories are reviewed separately from download charts.", "\u30DE\u30FC\u30B1\u30C3\u30C8\u753B\u50CF\u306F\u81EA\u52D5\u63B2\u8F09\u3002\u4F5C\u8005\u6295\u7A3F\u306F\u5BE9\u67FB\u5236\u3067\u3001\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u9806\u4F4D\u306B\u306F\u5F71\u97FF\u3057\u307E\u305B\u3093\u3002"),
    offline: t("\u6682\u672A\u540C\u6B65\uFF0C\u6CBF\u7528\u53EF\u7528\u6E05\u5355", "\u66AB\u672A\u540C\u6B65\uFF0C\u6CBF\u7528\u53EF\u7528\u6E05\u55AE", "Offline \xB7 using the last available edition", "\u524D\u56DE\u306E\u4E00\u89A7\u3092\u8868\u793A\u4E2D"),
    preview: t("\u9884\u89C8\u6295\u7A3F", "\u9810\u89BD\u6295\u7A3F", "Preview submission", "\u6295\u7A3F\u3092\u30D7\u30EC\u30D3\u30E5\u30FC"),
    fieldPackage: t("\u9009\u62E9\u4F60\u7684\u6269\u5C55", "\u9078\u64C7\u4F60\u7684\u64F4\u5145", "Choose your extension", "\u81EA\u5206\u306E\u62E1\u5F35\u3092\u9078\u629E"),
    hintPackage: t("\u8F93\u5165\u540D\u79F0\u6216\u5305\u540D\u7B5B\u9009", "\u8F38\u5165\u540D\u7A31\u6216\u5957\u4EF6\u540D\u7A31", "Filter by name or package ID", "\u540D\u524D\u307E\u305F\u306F\u30D1\u30C3\u30B1\u30FC\u30B8\u540D\u3067\u691C\u7D22"),
    headline: t("\u4E00\u53E5\u8BDD\u6807\u9898", "\u4E00\u53E5\u8A71\u6A19\u984C", "Headline", "\u898B\u51FA\u3057"),
    summary: t("\u4ECB\u7ECD\u4E00\u4E2A\u771F\u5B9E\u4F7F\u7528\u573A\u666F", "\u4ECB\u7D39\u4E00\u500B\u5BE6\u969B\u4F7F\u7528\u60C5\u5883", "Describe a real use case", "\u5B9F\u969B\u306E\u4F7F\u3044\u65B9"),
    images: t("\u8865\u5145\u56FE\u7247 \xB7 \u6BCF\u884C\u4E00\u6761\uFF0C\u6700\u591A 5 \u5F20", "\u88DC\u5145\u5716\u7247 \xB7 \u6BCF\u884C\u4E00\u689D\uFF0C\u6700\u591A 5 \u5F35", "Extra images \xB7 up to 5, one link per line", "\u8FFD\u52A0\u753B\u50CF \xB7 1 \u884C\u306B 1 \u4EF6\u3001\u6700\u5927 5 \u679A"),
    url: t("\u6F14\u793A\u89C6\u9891 \xB7 \u53EF\u9009", "\u793A\u7BC4\u5F71\u7247 \xB7 \u9078\u586B", "Video \xB7 optional", "\u30C7\u30E2\u52D5\u753B \xB7 \u4EFB\u610F"),
    media: t("\u5DF2\u6709\u5E02\u573A\u622A\u56FE\u4F1A\u81EA\u52A8\u6CBF\u7528\u3002\u56FE\u7247\u548C MP4 / WebM \u8BF7\u5728 GitHub \u6587\u4EF6\u9875\u6309 Y \u540E\u590D\u5236\u5730\u5740\u3002\u4E5F\u652F\u6301\u54D4\u54E9\u54D4\u54E9\u548C YouTube \u7684\u89C6\u9891\u9875\u3002", "\u5E02\u5834\u622A\u5716\u6703\u6CBF\u7528\u3002\u5728 GitHub \u6A94\u6848\u9801\u6309 Y \u4E26\u8907\u88FD\u5716\u7247\u6216\u5F71\u7247\u7DB2\u5740\u3002\u4E5F\u63A5\u53D7\u55F6\u54E9\u55F6\u54E9\u548C YouTube\u3002", "Existing screenshots are included. For images and MP4 / WebM, press Y on the GitHub file page and copy its permalink. Bilibili and YouTube links also work.", "\u65E2\u5B58\u306E\u753B\u50CF\u3092\u5229\u7528\u3067\u304D\u307E\u3059\u3002GitHub \u3067\u30D5\u30A1\u30A4\u30EB\u3092\u958B\u304D Y \u3092\u62BC\u3057\u3066\u753B\u50CF\u30FB\u52D5\u753B\u306E URL \u3092\u30B3\u30D4\u30FC\u3002Bilibili \u3068 YouTube \u3082\u5BFE\u5FDC\u3002"),
    review: t("\u8BF7\u53EA\u63D0\u4EA4\u6709\u6743\u5C55\u793A\u7684\u7D20\u6750\uFF0C\u906E\u4F4F\u5BC6\u94A5\u3001\u804A\u5929\u8BB0\u5F55\u7B49\u9690\u79C1\u3002\u9884\u89C8\u4E0D\u4F1A\u53D1\u5E03\u3002\u590D\u5236\u6295\u7A3F\u540E\uFF0C\u5230 GitHub \u516C\u5F00\u8BAE\u9898\u7C98\u8D34\uFF0C\u7B49\u5F85\u7EF4\u62A4\u8005\u5BA1\u6838\u3002", "\u8ACB\u78BA\u8A8D\u7D20\u6750\u6388\u6B0A\u4E26\u906E\u4F4F\u500B\u8CC7\u3002\u9810\u89BD\u4E0D\u6703\u767C\u5E03\u3002\u8907\u88FD\u5F8C\u8CBC\u5230 GitHub \u516C\u958B\u8B70\u984C\uFF0C\u7B49\u5F85\u5BE9\u6838\u3002", "Use media you can share and remove private data. Preview stays local. Copy your draft to a public GitHub issue for review.", "\u516C\u958B\u3067\u304D\u308B\u7D20\u6750\u3060\u3051\u3092\u4F7F\u7528\u3057\u3001\u500B\u4EBA\u60C5\u5831\u3092\u96A0\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u30D7\u30EC\u30D3\u30E5\u30FC\u5F8C\u306B GitHub \u306E\u516C\u958B Issue \u306B\u8CBC\u308A\u4ED8\u3051\u3066\u5BE9\u67FB\u3092\u4F9D\u983C\u3067\u304D\u307E\u3059\u3002"),
    copy: t("\u590D\u5236\u6295\u7A3F", "\u8907\u88FD\u6295\u7A3F", "Copy submission", "\u6295\u7A3F\u3092\u30B3\u30D4\u30FC"),
    issue: t("\u53BB GitHub \u6295\u7A3F", "\u524D\u5F80 GitHub \u6295\u7A3F", "Open GitHub issue", "GitHub \u306B\u6295\u7A3F"),
    draft: t("\u4EC5\u672C\u5730\u9884\u89C8", "\u50C5\u672C\u6A5F\u9810\u89BD", "Local draft", "\u30ED\u30FC\u30AB\u30EB\u30D7\u30EC\u30D3\u30E5\u30FC")
  };
}

// src/webui/showcase-media.ts
var embedded = /* @__PURE__ */ new WeakMap();
function pictureSrc(ctx2, url) {
  if (ctx2.standalone !== "file") return url;
  const doc = ctx2.root.ownerDocument;
  let cache3 = embedded.get(doc);
  if (!cache3) {
    cache3 = JSON.parse(doc.getElementById("compass-media")?.textContent ?? "{}");
    embedded.set(doc, cache3);
  }
  const src = cache3[url];
  return src && /^data:image\/(?:png|jpeg|webp);base64,/i.test(src) ? src : null;
}
function photo(ctx2, url, name, copy2, eager = false) {
  const frame = ctx2.ui.h("span", "un-cmp-photo");
  const src = pictureSrc(ctx2, url);
  const unavailable = () => frame.replaceChildren(ctx2.ui.h("span", "un-cmp-photo-error", copy2.unavailable));
  if (src) {
    const img = ctx2.ui.h("img");
    img.alt = name;
    img.referrerPolicy = "no-referrer";
    img.loading = eager ? "eager" : "lazy";
    img.decoding = "async";
    img.addEventListener("error", unavailable, { once: true });
    img.addEventListener("load", () => {
      if (!frame.closest(".un-cmp-visual") || !img.naturalHeight) return;
      const ratio = img.naturalWidth / img.naturalHeight;
      if (ratio >= 1.5 && ratio <= 2.2) frame.classList.add("is-landscape");
      else {
        const backdrop = img.cloneNode(false);
        backdrop.className = "un-cmp-photo-halo";
        backdrop.alt = "";
        backdrop.setAttribute("aria-hidden", "true");
        frame.prepend(backdrop);
      }
    }, { once: true });
    img.src = src;
    frame.append(img);
  } else unavailable();
  return frame;
}
function viewer(ctx2, copy2, title) {
  const doc = ctx2.root.ownerDocument;
  const dialog = doc.createElement("dialog");
  dialog.className = "un-cmp-viewer";
  dialog.setAttribute("aria-label", title);
  const head = ctx2.ui.h("div", "un-cmp-viewer-head");
  const counter = ctx2.ui.h("span", "un-cmp-frame-index");
  counter.setAttribute("aria-live", "polite");
  const close = ctx2.ui.h("button", "un-cmp-frame-action");
  close.type = "button";
  close.setAttribute("aria-label", copy2.close);
  close.append(svgIcon(doc, "x-circle", 28));
  const canvas = ctx2.ui.h("div", "un-cmp-frame");
  head.append(ctx2.ui.h("strong", null, title), counter, close);
  dialog.append(head, canvas);
  const teardown = new AbortController();
  function dispose() {
    if (teardown.signal.aborted) return;
    teardown.abort();
    const video = dialog.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  close.addEventListener("click", dispose);
  dialog.addEventListener("close", dispose);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dispose();
  });
  ctx2.signal.addEventListener("abort", dispose, { once: true, signal: teardown.signal });
  ctx2.root.append(dialog);
  dialog.showModal();
  return { dialog, canvas, counter, signal: teardown.signal };
}
function openPhotos(ctx2, copy2, name, images, index = 0) {
  if (ctx2.signal.aborted || !images.length) return;
  const { dialog, canvas, counter } = viewer(ctx2, copy2, name);
  const slide = (delta) => {
    index = (index + delta + images.length) % images.length;
    canvas.replaceChildren(photo(ctx2, images[index], name + " " + (index + 1), copy2, true));
    counter.textContent = index + 1 + " / " + images.length;
  };
  slide(0);
  if (images.length === 1) return;
  for (const d of [-1, 1]) {
    const button = ctx2.ui.h("button", "un-cmp-frame-action " + (d < 0 ? "is-prev" : "is-next"));
    button.type = "button";
    button.setAttribute("aria-label", d < 0 ? copy2.prevImage : copy2.nextImage);
    button.append(svgIcon(ctx2.root.ownerDocument, d < 0 ? "caret-left" : "caret-right", 26));
    button.addEventListener("click", () => slide(d));
    dialog.append(button);
  }
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      slide(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  let start;
  canvas.addEventListener("touchstart", (e) => {
    start = e.touches.length === 1 ? e.touches[0].clientX : void 0;
  }, { passive: true });
  canvas.addEventListener("touchend", (e) => {
    if (start === void 0 || !e.changedTouches.length) return;
    const delta = start - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 65) slide(Math.sign(delta));
    start = void 0;
  }, { passive: true });
}
function videoAction(ctx2, copy2, name, url) {
  const doc = ctx2.root.ownerDocument;
  const cls = "un-cmp-film-action";
  if (!approvedMedia(url, "video")) return externalLink(
    ctx2,
    copy2.video + " \xB7 " + new URL(url).hostname.replace(/^www\./, ""),
    url,
    { cls, icon: "arrow-square-out", title: copy2.external }
  );
  const button = ctx2.ui.h("button", cls, "\u25B6  " + copy2.play);
  button.type = "button";
  button.addEventListener("click", () => {
    if (ctx2.signal.aborted) return;
    const { dialog, canvas, signal: signal2 } = viewer(ctx2, copy2, name);
    const link = externalLink(ctx2, copy2.external, url, { cls, icon: "arrow-square-out" });
    const error = ctx2.ui.h("p", "un-cmp-play-error", copy2.videoError);
    error.hidden = true;
    dialog.append(error, link);
    const video = doc.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = "none";
    video.addEventListener("error", () => {
      if (!signal2.aborted) error.hidden = false;
    }, { signal: signal2 });
    doc.addEventListener("visibilitychange", () => {
      if (doc.hidden) video.pause();
    }, { signal: signal2 });
    canvas.append(video);
    video.src = url;
    void video.play().catch(() => {
      if (!signal2.aborted && video.error) error.hidden = false;
    });
  });
  return button;
}

// src/webui/showcase-submit.ts
function submitStory(ctx2, s2, catalog) {
  const { h } = ctx2.ui;
  const list = catalog.filter((p) => !retired(p)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const form = h("div", "un-cmp-drawer un-cmp-submit");
  const finder = h("input");
  finder.type = "search";
  finder.placeholder = s2.hintPackage;
  finder.setAttribute("aria-label", s2.hintPackage);
  const select = h("select");
  select.setAttribute("aria-label", s2.fieldPackage);
  const description = h("p", "un-cmp-muted");
  function info() {
    const pkg = list.find((p) => p.id === select.value);
    const number = pkg && exhibits([pkg], { schema: 1, entries: [], hidden: [] })[0]?.images.length;
    description.textContent = pkg ? pkg.id + (number ? " \xB7 " + s2.market + " " + number : "") : "";
  }
  function filter() {
    const needle = key(finder.value);
    const matches = list.filter((p) => key(p.name + " " + p.id).includes(needle));
    const placeholder = h("option", null, s2.fieldPackage);
    placeholder.value = "";
    select.replaceChildren(placeholder);
    for (const pkg of matches) {
      const option = h("option", null, pkg.name + " \xB7 " + pkg.id);
      option.value = pkg.id;
      select.append(option);
    }
    if (matches.length === 1) select.value = matches[0].id;
    else if (matches.some((pkg) => pkg.id === needle)) select.value = needle;
    info();
  }
  filter();
  finder.addEventListener("input", filter);
  select.addEventListener("change", info);
  const field2 = (text, control) => {
    const label = h("label");
    label.append(h("span", null, text), control);
    return label;
  };
  const headline = h("input");
  headline.maxLength = 36;
  const summary = h("textarea");
  summary.rows = 3;
  summary.maxLength = 160;
  const images = h("textarea");
  images.rows = 2;
  images.maxLength = 2600;
  images.placeholder = "https://github.com/\u2026/blob/\u2026/cover.webp";
  const video = h("input");
  video.type = "url";
  video.maxLength = 500;
  video.placeholder = "https://www.bilibili.com/video/\u2026";
  const result = h("div", "un-cmp-draft");
  result.setAttribute("aria-live", "polite");
  const action = ctx2.ui.button(s2.preview, { onClick: () => {
    result.replaceChildren();
    try {
      const entry = readSubmission({
        id: select.value,
        headline: headline.value,
        summary: summary.value,
        images: images.value.split(/\r?\n/).map((url) => url.trim()).filter(Boolean),
        ...video.value.trim() ? { video: video.value.trim() } : {}
      });
      const pkg = requireListing(entry, list);
      const preview = exhibits([pkg], { schema: 1, entries: [entry], hidden: [] })[0];
      const badge = h("strong", null, s2.draft + " \xB7 " + pkg.name);
      result.append(badge);
      if (preview.images.length) {
        const view = h("button", "un-cmp-visual");
        view.type = "button";
        view.setAttribute("aria-label", s2.view);
        view.append(photo(ctx2, preview.images[0], pkg.name, s2, true), h("span", "un-cmp-photo-count", s2.photo(preview.images.length)));
        view.addEventListener("click", () => openPhotos(ctx2, s2, pkg.name, preview.images));
        result.append(view);
        if (ctx2.standalone === "file") for (const [i, url] of entry.images.entries()) {
          if (!pictureSrc(ctx2, url)) result.append(externalLink(
            ctx2,
            s2.view + " " + (i + 1) + " \xB7 GitHub",
            url,
            { icon: "arrow-square-out" }
          ));
        }
      }
      result.append(h("strong", "un-cmp-draft-title", entry.headline), h("p", null, entry.summary));
      if (entry.video) result.append(videoAction(ctx2, s2, pkg.name, entry.video));
      const actions = h("div", "un-cmp-story-actions");
      const payload = JSON.stringify(entry, null, 2);
      actions.append(
        ctx2.ui.copyButton(payload, { label: s2.copy }),
        externalLink(ctx2, s2.issue, SUBMIT_URL + "?title=" + encodeURIComponent("[\u53D1\u73B0\u6295\u7A3F] " + pkg.id), { icon: "arrow-square-out", cls: "un-cmp-link-pill" })
      );
      const manual = h("details");
      manual.append(h("summary", null, "JSON"), h("pre", null, payload));
      result.append(actions, manual);
    } catch (error) {
      result.append(h("p", "un-cmp-form-error", error instanceof Error ? error.message : String(error)));
    }
    result.scrollIntoView({ block: "nearest" });
  } });
  form.append(
    h("p", "un-cmp-muted", s2.review),
    field2(s2.fieldPackage, finder),
    select,
    description,
    field2(s2.headline + " \xB7 36", headline),
    field2(s2.summary + " \xB7 160", summary),
    h("p", "un-cmp-muted", s2.media),
    field2(s2.images, images),
    field2(s2.url, video),
    action,
    result
  );
  for (const event of ["input", "change"]) form.addEventListener(event, () => result.replaceChildren());
  ctx2.ui.drawer(s2.submit, form);
}

// src/webui/showcase.ts
function createDiscover(ctx2, actions) {
  const strings = getPanelStrings(ctx2.language);
  const copy2 = showcaseCopy(strings.lang);
  const doc = ctx2.root.ownerDocument;
  const { h } = ctx2.ui;
  let feed = packagedShowcase;
  let nextFetch = 0, unavailable = false, initialized = ctx2.standalone === "file";
  let current = "", filter = "", query = "", visible = 9;
  function refresh() {
    if (ctx2.standalone === "file" || Date.now() < nextFetch) return;
    nextFetch = Date.now() + 36e5;
    void fetchShowcase(ctx2.signal).then((next) => {
      if (ctx2.signal.aborted) return;
      const changed = !initialized || unavailable || JSON.stringify(next) !== JSON.stringify(feed);
      initialized = true;
      feed = next;
      unavailable = false;
      if (changed) actions.redraw();
    }).catch(() => {
      if (ctx2.signal.aborted) return;
      initialized = true;
      nextFetch = Date.now() + 3e5;
      if (!unavailable) {
        unavailable = true;
        actions.redraw();
      }
    });
  }
  function button(cls, label, click) {
    const node = h("button", cls, label);
    node.type = "button";
    node.addEventListener("click", click);
    return node;
  }
  const category = (pkg) => strings.categoryNames[classifyPackage(pkg)];
  function visual(row, large) {
    const { pkg, images, submission } = row;
    if (!images.length && submission?.video) {
      const panel = h("div", "un-cmp-visual is-film");
      panel.append(svgIcon(doc, "sparkle", 50), h("strong", null, pkg.name), videoAction(ctx2, copy2, pkg.name, submission.video));
      return panel;
    }
    const el = button("un-cmp-visual", "", () => openPhotos(ctx2, copy2, pkg.name, images));
    el.setAttribute("aria-label", copy2.view + " \xB7 " + pkg.name);
    el.append(photo(ctx2, images[0], pkg.name, copy2, large));
    const count = h("span", "un-cmp-photo-count", copy2.photo(images.length));
    count.prepend(svgIcon(doc, "stack", 15));
    el.append(count);
    return el;
  }
  function story(row, large) {
    const { pkg, submission } = row;
    const card = h("article", large ? "un-cmp-story is-lead" : "un-cmp-story");
    card.dataset.pkg = pkg.id;
    const text = h("div", "un-cmp-story-copy");
    const overline = h("div", "un-cmp-kicker");
    overline.append(h("span", null, submission ? copy2.creator : copy2.market), h("span", null, category(pkg)));
    const title = button("un-cmp-story-title", submission?.headline ?? pkg.name, () => actions.open(pkg));
    const byline = h("div", "un-cmp-byline", [submission && pkg.name, authorOf(pkg), "v" + pkg.version].filter(Boolean).join("  \xB7  "));
    const summary = h("p", "un-cmp-story-intro", row.summary);
    const controls = h("div", "un-cmp-story-actions");
    controls.append(button("un-cmp-story-open", copy2.open, () => actions.open(pkg)));
    if (submission?.video && row.images.length) controls.append(videoAction(ctx2, copy2, pkg.name, submission.video));
    controls.append(actions.bookmarks(pkg));
    text.append(overline, title, byline, summary, controls);
    card.append(visual(row, large), text);
    return card;
  }
  function render(target, pool, catalog) {
    refresh();
    if (!initialized) {
      target.append(ctx2.ui.placeholder(strings.loadingSnapshot));
      return;
    }
    const needle = key(query);
    const rows = exhibits(pool, feed).filter(({ pkg, submission, summary }) => !needle || key([pkg.id, pkg.name, authorOf(pkg), submission?.headline ?? "", summary].join(" ")).includes(needle));
    const top = h("div", "un-cmp-showcase-top");
    const label = h("div", "un-cmp-showcase-label");
    label.append(h("h2", null, copy2.title), h("span", "un-cmp-muted", copy2.count(rows.length)));
    const submit = button("un-cmp-submit-link", copy2.submit, () => submitStory(ctx2, copy2, catalog));
    submit.prepend(svgIcon(doc, "sparkle", 16));
    top.append(label, submit);
    const page = h("div", "un-cmp-showcase");
    page.append(top);
    target.append(page);
    if (!rows.length) {
      page.append(ctx2.ui.placeholder(copy2.noContent));
    } else {
      let renderGrid2 = function() {
        const matches = rows.filter(({ pkg, submission }) => filter === "$video" ? !!submission?.video : filter === "$creator" ? !!submission : filter ? filter === classifyPackage(pkg) : pkg.id !== current);
        matches.sort((a, b) => Number(!!b.submission) - Number(!!a.submission) || (b.pkg.metadata?.published ?? "").localeCompare(a.pkg.metadata?.published ?? "") || a.pkg.id.localeCompare(b.pkg.id));
        hero.hidden = !!filter;
        heading.textContent = filter ? copy2.all : copy2.more;
        sub.hidden = rows.length < 2 && !filter;
        grid.replaceChildren(...matches.slice(0, visible).map((row) => story(row, false)));
        grid.hidden = !matches.length;
        more.hidden = matches.length <= visible;
      }, slide2 = function(step) {
        const active = Math.max(0, leads.findIndex((r) => r.pkg.id === current));
        const i = (active + step + leads.length) % leads.length;
        current = leads[i].pkg.id;
        frame.replaceChildren(story(leads[i], true));
        position.textContent = i + 1 + " / " + leads.length;
        renderGrid2();
      };
      var renderGrid = renderGrid2, slide = slide2;
      const leads = [...rows].sort((a, b) => Number(!!b.submission) - Number(!!a.submission) || b.images.length - a.images.length || a.pkg.id.localeCompare(b.pkg.id));
      const choices = /* @__PURE__ */ new Map([["", copy2.allTypes]]);
      if (rows.some((r) => r.submission)) choices.set("$creator", copy2.creator);
      if (rows.some((r) => r.submission?.video)) choices.set("$video", copy2.videos);
      for (const { pkg } of rows) choices.set(classifyPackage(pkg), category(pkg));
      if (!choices.has(filter)) filter = "";
      const sub = h("div", "un-cmp-showcase-top is-small");
      const heading = h("h3");
      const select = h("select", "un-cmp-showcase-type");
      select.setAttribute("aria-label", copy2.allTypes);
      for (const [value, name] of choices) {
        const option = h("option", null, name);
        option.value = value;
        select.append(option);
      }
      select.value = filter;
      const hero = h("section", "un-cmp-feature");
      const frame = h("div", "un-cmp-feature-slide");
      frame.setAttribute("aria-live", "polite");
      const nav = h("div", "un-cmp-feature-nav");
      const position = h("span", "un-cmp-frame-index");
      const grid = h("div", "un-cmp-story-grid");
      const more = button("un-cmp-show-more", copy2.load, () => {
        const start = visible;
        visible += 9;
        renderGrid2();
        grid.children[start]?.querySelector("button")?.focus({ preventScroll: true });
      });
      if (leads.length > 1) {
        for (const d of [-1, 1]) {
          const arrow = button("un-cmp-story-arrow", "", () => slide2(d));
          arrow.setAttribute("aria-label", d < 0 ? copy2.previous : copy2.next);
          arrow.append(svgIcon(doc, d < 0 ? "caret-left" : "caret-right", 17));
          nav.append(arrow);
          if (d < 0) nav.append(position);
        }
        hero.addEventListener("keydown", (e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            slide2(e.key === "ArrowLeft" ? -1 : 1);
            nav.querySelector("button")?.focus({ preventScroll: true });
          }
        });
      }
      select.addEventListener("change", () => {
        filter = select.value;
        visible = 9;
        renderGrid2();
      });
      hero.append(frame, nav);
      sub.append(heading, select);
      page.append(hero, sub, grid, more);
      slide2(0);
    }
    const source = h("p", "un-cmp-muted un-cmp-story-source", copy2.source);
    if (unavailable) source.append(h("span", null, " \xB7 " + copy2.offline));
    page.append(source);
  }
  return {
    copy: copy2,
    render,
    get query() {
      return query;
    },
    get feed() {
      return feed;
    },
    search(text) {
      query = text;
      filter = "";
      current = "";
      visible = 9;
    }
  };
}

// src/compass/library.ts
var namePattern = /^(?:@[a-z0-9][a-z0-9_.-]*\/)?[a-z0-9][a-z0-9_.-]*$/i;
var versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/i;
var isName = (id) => typeof id === "string" && id.length <= 214 && namePattern.test(id);
var isVersion = (v) => typeof v === "string" && v.length <= 128 && versionPattern.test(v);
function newerStable(version2, baseline) {
  if (!isVersion(version2) || !isVersion(baseline)) return false;
  const current = versionPattern.exec(version2);
  const previous = versionPattern.exec(baseline);
  if (current[4]) return false;
  for (let i = 1; i <= 3; i++) {
    if (current[i] !== previous[i]) return BigInt(current[i]) > BigInt(previous[i]);
  }
  return Boolean(previous[4]);
}
function readLibrary(value) {
  const favorites = Array.isArray(value?.favorites) ? [...new Set(value.favorites.filter(isName))] : [];
  const following = /* @__PURE__ */ new Map();
  for (const row of Array.isArray(value?.following) ? value.following : []) {
    if (isName(row?.id) && isVersion(row.version)) following.set(row.id, { id: row.id, version: row.version });
  }
  return { favorites, following: [...following.values()], notifyFollowed: value?.notifyFollowed !== false };
}
function editLibrary(previous, change) {
  if (!change || typeof change !== "object") throw new Error("\u65E0\u6548\u7684\u6536\u85CF\u64CD\u4F5C");
  const { action, id, value, version: version2 } = change;
  if (typeof value !== "boolean") throw new Error("\u65E0\u6548\u7684\u6536\u85CF\u72B6\u6001");
  const next = readLibrary(previous);
  if (action === "notify") return { ...next, notifyFollowed: value };
  if (!isName(id)) throw new Error("\u65E0\u6548\u7684\u5305\u540D");
  if (action === "favorite") {
    next.favorites = next.favorites.filter((name) => name !== id);
    if (value) next.favorites.unshift(id);
  } else if (action === "follow" || action === "read") {
    const existing = next.following.find((f) => f.id === id);
    if (action === "follow" && !value) next.following = next.following.filter((f) => f.id !== id);
    else if (!isVersion(version2)) throw new Error("\u65E0\u6548\u7684\u7248\u672C");
    else if (action === "follow" && !existing) next.following.unshift({ id, version: version2 });
    else if (action === "read" && existing && newerStable(version2, existing.version)) existing.version = version2;
  } else throw new Error("\u672A\u77E5\u7684\u6536\u85CF\u64CD\u4F5C");
  return next;
}
function changedFollow(library, pkg) {
  const baseline = library.following.find((f) => f.id === pkg.id)?.version;
  return baseline && newerStable(pkg.version, baseline) ? baseline : void 0;
}
function libraryShelves(library, catalog) {
  const favorites = library.favorites;
  const following = library.following.map((f) => f.id);
  const changes = library.following.flatMap(({ id, version: version2 }) => {
    const current = catalog.get(id);
    return current && newerStable(current.version, version2) ? [id] : [];
  });
  return { all: [.../* @__PURE__ */ new Set([...changes, ...following, ...favorites])], favorites, following, changes };
}

// src/webui/library.ts
function libraryCopy(lang2) {
  const t = (zh2, hant, en2, ja2) => lang2 === "zh" ? zh2 : lang2 === "zh-Hant" ? hant : lang2 === "ja" ? ja2 : en2;
  return {
    all: t("\u5168\u90E8", "\u5168\u90E8", "All", "\u3059\u3079\u3066"),
    emptyAll: t("\u8FD8\u6CA1\u6709\u6536\u85CF\u6216\u5173\u6CE8", "\u9084\u6C92\u6709\u6536\u85CF\u6216\u95DC\u6CE8", "Your library is empty", "\u307E\u3060\u767B\u9332\u304C\u3042\u308A\u307E\u305B\u3093"),
    start: t("\u70B9\u661F\u6807\u7559\u7740\u4EE5\u540E\u770B\uFF0C\u70B9\u94C3\u94DB\u8DDF\u8E2A\u65B0\u7248\u3002\u53EA\u70B9\u94C3\u94DB\u4E5F\u4F1A\u6536\u5728\u8FD9\u91CC\u3002", "\u9EDE\u661F\u865F\u7559\u5F85\u7A0D\u5F8C\u67E5\u770B\uFF0C\u9EDE\u9234\u943A\u8FFD\u8E64\u65B0\u7248\u3002\u53EA\u9EDE\u9234\u943A\u4E5F\u6703\u6536\u5728\u9019\u88E1\u3002", "Star a package to save it or use the bell to follow updates. Either one adds it here.", "\u661F\u3067\u4FDD\u5B58\u3001\u30D9\u30EB\u3067\u66F4\u65B0\u3092\u30D5\u30A9\u30ED\u30FC\u3002\u3069\u3061\u3089\u3082\u3053\u3053\u306B\u8868\u793A\u3055\u308C\u307E\u3059\u3002"),
    noMatch: t("\u8FD9\u4EFD\u6E05\u5355\u91CC\u6CA1\u6709\u5339\u914D\u7684\u6269\u5C55", "\u9019\u4EFD\u6E05\u55AE\u88E1\u6C92\u6709\u7B26\u5408\u7684\u64F4\u5145", "No matches in this list", "\u3053\u306E\u30EA\u30B9\u30C8\u306B\u4E00\u81F4\u3059\u308B\u9805\u76EE\u306F\u3042\u308A\u307E\u305B\u3093"),
    mine: t("\u6211\u7684", "\u6211\u7684", "Library", "\u30DE\u30A4\u30EA\u30B9\u30C8"),
    favorites: t("\u6536\u85CF", "\u6536\u85CF", "Saved", "\u304A\u6C17\u306B\u5165\u308A"),
    following: t("\u5173\u6CE8", "\u95DC\u6CE8", "Following", "\u30D5\u30A9\u30ED\u30FC\u4E2D"),
    changes: t("\u6709\u66F4\u65B0", "\u6709\u66F4\u65B0", "Updates", "\u66F4\u65B0\u3042\u308A"),
    save: t("\u6536\u85CF", "\u6536\u85CF", "Save", "\u4FDD\u5B58"),
    saved: t("\u5DF2\u6536\u85CF", "\u5DF2\u6536\u85CF", "Saved", "\u4FDD\u5B58\u6E08\u307F"),
    follow: t("\u5173\u6CE8", "\u95DC\u6CE8", "Follow", "\u30D5\u30A9\u30ED\u30FC"),
    followed: t("\u5DF2\u5173\u6CE8", "\u5DF2\u95DC\u6CE8", "Following", "\u30D5\u30A9\u30ED\u30FC\u4E2D"),
    unsave: t("\u53D6\u6D88\u6536\u85CF", "\u53D6\u6D88\u6536\u85CF", "Remove from saved", "\u4FDD\u5B58\u3092\u89E3\u9664"),
    unfollow: t("\u53D6\u6D88\u5173\u6CE8", "\u53D6\u6D88\u95DC\u6CE8", "Unfollow", "\u30D5\u30A9\u30ED\u30FC\u3092\u89E3\u9664"),
    read: t("\u6807\u4E3A\u5DF2\u8BFB", "\u6A19\u70BA\u5DF2\u8B80", "Mark seen", "\u65E2\u8AAD\u306B\u3059\u308B"),
    search: t("\u641C\u7D22\u6211\u7684\u6269\u5C55\u6216\u4F5C\u8005", "\u641C\u5C0B\u6211\u7684\u64F4\u5145\u6216\u4F5C\u8005", "Find a package or author in my library", "\u30DE\u30A4\u30EA\u30B9\u30C8\u3092\u691C\u7D22"),
    notify: t("\u8BA9 Coo \u5728\u804A\u5929\u4E2D\u63D0\u9192\u5173\u6CE8\u66F4\u65B0", "\u8B93 Coo \u5728\u804A\u5929\u4E2D\u63D0\u9192\u95DC\u6CE8\u66F4\u65B0", "Tell Coo about updates to followed packages", "\u30D5\u30A9\u30ED\u30FC\u4E2D\u306E\u66F4\u65B0\u3092\u4F1A\u8A71\u3067\u901A\u77E5"),
    host: t("\u53D6\u6D88\u5173\u6CE8\u53EF\u505C\u6B62\u8DDF\u8E2A\u5355\u4E2A\u6269\u5C55\u3002\u5DF2\u5B89\u88C5\u6269\u5C55\u7684\u63D0\u9192\u5355\u72EC\u8BBE\u7F6E\u3002", "\u53D6\u6D88\u95DC\u6CE8\u53EF\u505C\u6B62\u8FFD\u8E64\u55AE\u4E00\u64F4\u5145\u3002\u5DF2\u5B89\u88DD\u64F4\u5145\u7684\u63D0\u9192\u7368\u7ACB\u8A2D\u5B9A\u3002", "Unfollow to stop tracking a package. Installed package alerts have separate settings.", "\u500B\u5225\u306B\u30D5\u30A9\u30ED\u30FC\u3092\u89E3\u9664\u3067\u304D\u307E\u3059\u3002\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u6E08\u307F\u62E1\u5F35\u306E\u901A\u77E5\u306F\u5225\u8A2D\u5B9A\u3067\u3059\u3002"),
    web: t("\u4FDD\u5B58\u5728\u6B64\u6D4F\u89C8\u5668\u3002\u5237\u65B0\u5E02\u573A\u67E5\u770B\u65B0\u7248\uFF0C\u804A\u5929\u63D0\u9192\u8BF7\u5728 Coo \u91CC\u5F00\u542F\u3002", "\u5132\u5B58\u5728\u6B64\u700F\u89BD\u5668\u3002\u91CD\u65B0\u6574\u7406\u5E02\u5834\u67E5\u770B\u65B0\u7248\uFF0C\u804A\u5929\u63D0\u9192\u8ACB\u5728 Coo \u88E1\u958B\u555F\u3002", "Saved in this browser. Refresh the market for new versions. Enable chat reminders in Coo.", "\u3053\u306E\u30D6\u30E9\u30A6\u30B6\u30FC\u306B\u4FDD\u5B58\u3002\u5E02\u5834\u3092\u66F4\u65B0\u3059\u308B\u3068\u65B0\u7248\u3092\u78BA\u8A8D\u3067\u304D\u307E\u3059\u3002\u30C1\u30E3\u30C3\u30C8\u901A\u77E5\u306F Coo \u5185\u3067\u8A2D\u5B9A\u3057\u307E\u3059\u3002"),
    empty: t("\u6682\u65E0\u6536\u85CF\u3002\u70B9\u5361\u7247\u4E0A\u7684\u661F\u6807\uFF0C\u7559\u5230\u4EE5\u540E\u518D\u770B\u3002", "\u5C1A\u7121\u6536\u85CF\u3002\u9EDE\u5361\u7247\u4E0A\u7684\u661F\u865F\u4EE5\u6536\u85CF\u3002", "Nothing saved yet. Select the star on a card to save it.", "\u30AB\u30FC\u30C9\u306E\u661F\u3092\u62BC\u3059\u3068\u3053\u3053\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002"),
    emptyFollow: t("\u8FD8\u6CA1\u6709\u5173\u6CE8\u3002\u70B9\u5361\u7247\u4E0A\u7684\u94C3\u94DB\uFF0C\u8DDF\u8E2A\u65B0\u7248\u672C\u3002", "\u5C1A\u672A\u95DC\u6CE8\u3002\u9EDE\u5361\u7247\u4E0A\u7684\u9234\u943A\u4EE5\u8FFD\u8E64\u66F4\u65B0\u3002", "Select the bell on a card to follow new versions.", "\u30AB\u30FC\u30C9\u306E\u30D9\u30EB\u3067\u66F4\u65B0\u3092\u30D5\u30A9\u30ED\u30FC\u3067\u304D\u307E\u3059\u3002"),
    emptyChanges: t("\u5173\u6CE8\u7684\u6269\u5C55\u6682\u65E0\u672A\u8BFB\u66F4\u65B0\u3002", "\u95DC\u6CE8\u7684\u64F4\u5145\u66AB\u7121\u672A\u8B80\u66F4\u65B0\u3002", "No unseen stable releases.", "\u672A\u8AAD\u306E\u66F4\u65B0\u306F\u3042\u308A\u307E\u305B\u3093\u3002"),
    absent: t("\u5F53\u524D\u76EE\u5F55\u672A\u6536\u5F55", "\u76EE\u524D\u76EE\u9304\u672A\u6536\u9304", "Not in this catalog", "\u73FE\u5728\u306E\u4E00\u89A7\u306B\u3042\u308A\u307E\u305B\u3093"),
    failed: t("\u65E0\u6CD5\u4FDD\u5B58\uFF0C\u8BF7\u91CD\u8BD5\u3002", "\u7121\u6CD5\u5132\u5B58\uFF0C\u8ACB\u91CD\u8A66\u3002", "Could not save. Please retry.", "\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\u3067\u3057\u305F\u3002"),
    unavailable: t("\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u6536\u85CF\u4E0E\u5173\u6CE8\u3002", "\u66AB\u6642\u7121\u6CD5\u8B80\u53D6\u6536\u85CF\u8207\u95DC\u6CE8\u3002", "Library unavailable.", "\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3067\u3057\u305F\u3002"),
    curator: t("\u4F5C\u8005\u63A8\u8350", "\u4F5C\u8005\u63A8\u85A6", "Editor\u2019s picks", "\u4F5C\u8005\u306E\u304A\u3059\u3059\u3081"),
    light: t("\u8F7B\u91CF\u699C", "\u8F15\u91CF\u699C", "Lightweight", "\u8EFD\u91CF\u30E9\u30F3\u30AD\u30F3\u30B0"),
    emptyPicks: t("\u7B2C\u4E00\u671F\u63A8\u8350\u6B63\u5728\u51C6\u5907\u4E2D", "\u7B2C\u4E00\u671F\u63A8\u85A6\u6B63\u5728\u6E96\u5099\u4E2D", "The first selection is on its way", "\u521D\u56DE\u306E\u304A\u3059\u3059\u3081\u3092\u6E96\u5099\u4E2D\u3067\u3059"),
    picksRule: t("\u6307\u5357\u9488\u4F5C\u8005\u624B\u52A8\u9009\u53D6\u5E76\u6392\u5E8F\uFF0C\u4E0D\u5F71\u54CD\u641C\u7D22\u548C\u4E0B\u8F7D\u699C\u3002", "\u6307\u5357\u91DD\u4F5C\u8005\u624B\u52D5\u9078\u53D6\u4E26\u6392\u5E8F\uFF0C\u4E0D\u5F71\u97FF\u641C\u5C0B\u548C\u4E0B\u8F09\u699C\u3002", "Handpicked by the Compass author. Search and download rankings are independent.", "\u4F5C\u8005\u304C\u9078\u3093\u3060\u9806\u3067\u3059\u3002\u691C\u7D22\u3084\u30C0\u30A6\u30F3\u30ED\u30FC\u30C9\u306E\u9806\u4F4D\u306B\u306F\u5F71\u97FF\u3057\u307E\u305B\u3093\u3002"),
    lightRule: t("\u6309\u5DE5\u5177\u5B9A\u4E49\u548C\u73AF\u5883\u63D0\u793A\u8BCD\u7684\u5B98\u65B9\u4F30\u7B97\u603B\u91CF\u4ECE\u5C11\u5230\u591A\u3002\u4EC5\u542B\u6709\u5DE5\u5177\u3001\u4E24\u9879\u4F30\u7B97\u9F50\u5168\u4E14\u672A\u6807\u9AD8\u6D88\u8017\u7684 World\u3002\u5B9E\u9645\u8D39\u7528\u53D6\u51B3\u4E8E\u6A21\u578B\u548C\u4F7F\u7528\u65B9\u5F0F\u3002", "\u6309\u5DE5\u5177\u5B9A\u7FA9\u548C\u74B0\u5883\u63D0\u793A\u8A5E\u7684\u4F30\u7B97\u7E3D\u91CF\u6392\u5E8F\u3002\u50C5\u542B\u8CC7\u6599\u9F4A\u5168\u4E14\u672A\u6A19\u9AD8\u6D88\u8017\u7684\u5DE5\u5177\u578B World\u3002", "Worlds with tools, both token estimates and no high-cost tag. Sorted by tool + environment prompt tokens. Actual billing varies.", "\u30C4\u30FC\u30EB\u5B9A\u7FA9\u3068\u74B0\u5883\u30D7\u30ED\u30F3\u30D7\u30C8\u306E\u63A8\u5B9A\u30C8\u30FC\u30AF\u30F3\u5408\u8A08\u9806\u3002\u4E21\u65B9\u306E\u5024\u304C\u3042\u308B\u30C4\u30FC\u30EB\u4ED8\u304D World \u304C\u5BFE\u8C61\u3002\u9AD8\u30B3\u30B9\u30C8\u30BF\u30B0\u306F\u9664\u5916\u3002")
  };
}
var outlines = {
  all: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  changes: "M20.5 9a9 9 0 1 0 .1 5M20.5 3v6h-6M12 7v5l3 2",
  favorite: "M12 3 15 9 21.6 10 16.8 14.7 18 21 12 17.9 6 21 7.2 14.7 2.4 10 9 9Z",
  follow: "M5.5 10a6.5 6.5 0 0 1 13 0c0 5 2.4 5 2.4 7H3.1c0-2 2.4-2 2.4-7ZM10 20a2.4 2.4 0 0 0 4 0"
};
function createLibraryUI(ctx2, lang2, onChange) {
  const s2 = libraryCopy(lang2);
  let state = readLibrary();
  let loaded = false;
  let error = false;
  let serial = Promise.resolve();
  function load() {
    serial = serial.then(async () => {
      try {
        const next = readLibrary(await ctx2.invoke("library"));
        if (loaded && !error && JSON.stringify(next) === JSON.stringify(state)) return;
        state = next;
        loaded = true;
        error = false;
      } catch {
        error = true;
      }
      if (!ctx2.signal.aborted) onChange();
    });
    return serial;
  }
  function edit(change) {
    serial = serial.then(async () => {
      if (ctx2.signal.aborted) return;
      try {
        state = readLibrary(await ctx2.invoke("change-library", [change]));
        error = false;
      } catch {
        ctx2.ui.toast(s2.failed, "bad");
      }
      if (!ctx2.signal.aborted) onChange();
    });
    return serial;
  }
  function sync(container) {
    for (const button of container.querySelectorAll("button[data-bookmark]")) {
      const id = button.dataset.id;
      const save = button.dataset.bookmark === "favorite";
      const active = save ? state.favorites.includes(id) : state.following.some((f) => f.id === id);
      const label = save ? active ? s2.unsave : s2.save : active ? s2.unfollow : s2.follow;
      button.disabled = !loaded || error;
      button.title = error ? s2.unavailable : label;
      button.setAttribute("aria-label", label + " \xB7 " + button.dataset.name);
      button.setAttribute("aria-pressed", String(active));
      const caption = button.querySelector("span");
      if (caption) caption.textContent = button.dataset.manage ? label : save ? active ? s2.saved : s2.save : active ? s2.followed : s2.follow;
    }
  }
  function icon(key2) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = ctx2.root.ownerDocument.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = ctx2.root.ownerDocument.createElementNS(ns, "path");
    path.setAttribute("d", outlines[key2]);
    svg.append(path);
    return svg;
  }
  function controls(item, compact = false, manage = false) {
    const group = ctx2.ui.h("div", "un-cmp-bookmarks");
    for (const action of ["favorite", "follow"]) {
      const button = ctx2.ui.h("button", "un-cmp-bookmark");
      button.type = "button";
      button.dataset.bookmark = action;
      button.dataset.id = item.id;
      button.dataset.name = item.name;
      button.append(icon(action));
      if (manage) button.dataset.manage = "true";
      if (!compact) button.append(ctx2.ui.h("span"));
      button.addEventListener("click", () => {
        button.disabled = true;
        void edit({ action, id: item.id, version: item.version, value: button.getAttribute("aria-pressed") !== "true" });
      });
      group.append(button);
    }
    sync(group);
    return group;
  }
  function changes(pkg) {
    const baseline = changedFollow(state, pkg);
    if (!baseline) return null;
    const row = ctx2.ui.h("div", "un-cmp-change");
    row.append(
      ctx2.ui.h("span", null, baseline + " \u2192 " + pkg.version),
      ctx2.ui.button(s2.read, { size: "sm", onClick: () => void edit({ id: pkg.id, version: pkg.version, action: "read", value: true }) })
    );
    return row;
  }
  return {
    get state() {
      return state;
    },
    get error() {
      return error;
    },
    get loaded() {
      return loaded;
    },
    load,
    edit,
    sync,
    icon,
    controls,
    changes,
    s: s2
  };
}

// src/compass/names.ts
function listingTitles(item) {
  return [...new Set([item.displayName, ...Object.values(item.locales ?? {}).map((x) => x?.displayName)].filter((s2) => typeof s2 === "string" && !!s2.trim() && s2.length <= 160))];
}
function buildNames(items) {
  const aliases = /* @__PURE__ */ new Map();
  const ids = /* @__PURE__ */ new Map();
  for (const p of items) {
    ids.set(key(p.id), p);
    const slug = p.id.split("/").at(-1).replace(/^(?:cortico|coopani|coopanion|coo)-(?:world|provider|bot|persona)-/i, "");
    const spellings = [p.id, p.name, ...p.titles ?? []];
    if (/[-_]|^.{5,}$/.test(slug)) spellings.push(slug);
    for (const s2 of spellings) {
      const k = normalized(s2);
      if (!k) continue;
      if (!aliases.has(k)) aliases.set(k, /* @__PURE__ */ new Set());
      aliases.get(k).add(p);
    }
  }
  return { ids, aliases };
}
var cache = /* @__PURE__ */ new WeakMap();
var english = /^[a-z]{3,}(?: [a-z]{3,})+$/;
function near(a, b) {
  if (a.length !== b.length || !english.test(b)) return false;
  let differences = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++differences > 1) return false;
  return differences === 1;
}
var leading2 = /^(?:(?:请问|请|麻烦|再|你|能不能|能|可以|帮我|给我|我想|想要)\s*){0,6}(?:查找|搜索|找找|查查|搜搜|找|查|搜|有没有|看看)(?:一下|下)?\s*/u;
var marker = /^(?:(?:我记得|我听说|听朋友说|听说|好像|是|市场里|有|一个|一款|个|款|扩展|插件|名字|名)\s*){0,8}叫\s*/u;
var ending = /(?:到底)?(?:是哪个(?:扩展|插件)?|是什么(?:扩展|插件)?|在哪(?:里)?(?:找|搜)?|怎么搜|有吗|还在吗|能用吗|可以用吗|怎么样|市场里有吗)(?:呀|啊|呢|吗)?$/u;
var polite = /^(?:(?:你|能不能|能|可以|请|帮我|给我|麻烦|再|市场里|市场上|市场|现在|还|一下)\s*){0,6}(?:有吗|有没有|找到吗|能用吗|看看|看一下|找找|找一下|查下|查查|查一下|搜搜|搜一下|是哪个|在哪搜|怎么搜|介绍一下)(?:吗|呢|呀|啊|呗)?$/u;
var stripQuotes = (s2) => s2.trim().replace(/^[「“"《‘'](.+)[」”"》’']$/u, "$1").trim();
function resolveName(items, q) {
  let ix = cache.get(items);
  if (!ix) cache.set(items, ix = buildNames(items));
  const raw = key(q);
  const found = (name, set, approximate = false) => ({
    item: set.size === 1 ? [...set][0] : void 0,
    approximate,
    name,
    explicit: true,
    ambiguous: set.size > 1,
    alternatives: !approximate && set.size > 1 ? [...set] : []
  });
  const unknown = (name) => ({ item: void 0, approximate: false, name, explicit: true, ambiguous: false, alternatives: [] });
  function exact(s2) {
    const id = ix.ids.get(s2);
    if (id) return found(s2, /* @__PURE__ */ new Set([id]));
    const set = ix.aliases.get(normalized(s2));
    if (set) return found(s2, set);
  }
  const direct = exact(raw);
  if (direct) return direct;
  if (!raw || /^(?:不要|不用|不是|不想|排除|别)/u.test(raw)) return;
  const plain = raw.replace(/[。！？?!]+$/u, "").trim();
  const body = plain.replace(leading2, "").replace(/^(?:please\s+)?(?:find|look up|search for)\s+(?:the\s+)?/, "");
  const marked = marker.test(body);
  const core = body.replace(marker, "").replace(/^能用(.+?)吗$/u, "$1");
  const tail = core.replace(ending, "").trim();
  const explicit = marked || ending.test(core) || /(?:这个|这款|那个)(?:插件|扩展)(?:吗|吧|呀|呗)?$/u.test(core);
  const possible = /* @__PURE__ */ new Set();
  for (const value of [plain, core, tail, tail.replace(/[吗吧呀呢呗啊]$/u, "")]) {
    const short = value.replace(/(?:这个|这款|那个|的)?(?:插件|扩展)(?:吗|吧|呀|呗)?$|\s+(?:extension|plugin)$/u, "").trim();
    for (const v of [value, short, ...marked ? [short.replace(/的$/u, "")] : []]) {
      possible.add(stripQuotes(v));
      possible.add(stripQuotes(v.replace(/^(?:一个|一款|个)\s*/u, "")));
    }
  }
  if (marked) for (const name of [...possible]) possible.add(stripQuotes(name.replace(/^[做作]\s*/u, "")));
  for (const name of possible) {
    const hit = exact(name);
    if (hit) return hit;
    if (isPackageId(name)) return unknown(name);
  }
  const close = /* @__PURE__ */ new Set();
  for (const name of possible) {
    const needle = normalized(name);
    if (!english.test(needle) || needle.length < 9 || /^(?:cortico|coopani|coopanion|coo) (?:world|bot|provider|persona) /.test(needle)) continue;
    for (const [s2, set] of ix.aliases) if (near(needle, s2)) for (const p of set) close.add(p);
  }
  if (close.size) return found(core, close, true);
  if (explicit && (marked || !/(?:能|可以|支持|用来|帮我|用于|的|同时|以及)/u.test(tail))) return unknown(core);
}
function namedQuery(items, q) {
  if (/[，,。；;]/u.test(q)) {
    const subject3 = q.replace(/[，,。；;][^，,。；;]+$/u, (chunk) => polite.test(key(chunk.slice(1)).replace(/[。！？?!]+$/u, "")) ? "" : chunk);
    const full = resolveName(items, subject3);
    if (full && !full.approximate && (full.item || full.ambiguous)) return { ...full, subject: subject3, prefix: "", constraints: [] };
  }
  const parts = q.split(/[，,。；;]+/u).map((s2) => s2.trim()).filter(Boolean);
  const first = parts.shift();
  if (!first) return;
  const platform = /^(?:我用|我在用|系统是|我的是|在)?\s*(?:mac(?:os)?|linux|windows|win32|苹果电脑)(?:上)?$/i;
  const prefix = platform.test(first) && parts.length ? first : "";
  const subject2 = prefix ? parts.shift() : first;
  const constraints = parts.filter((x) => !polite.test(key(x).replace(/[。！？?!]+$/u, "")));
  if (!constraints.every((x) => platform.test(x) || /^(?:必须|仅限|不要|不允许|只要|只用|只能|支持|不能|不需要|不想|排除|不用|无需|别推荐|好像是|似乎是|应该是|大概是)/u.test(x))) return;
  const match = resolveName(items, subject2);
  if (match) return { ...match, subject: subject2, prefix, constraints };
}

// src/compass/official.ts
var marketTimeout = (force) => force ? 45e3 : 1e4;
var MARKET = "https://raw.githubusercontent.com/Pal-AI-Lab/cortico-extensions/main";
async function readOfficialCatalog(base, signal2, fetcher = fetch, now = /* @__PURE__ */ new Date()) {
  const read = async (file) => {
    const init = { signal: signal2, credentials: "omit", cache: "no-store" };
    const response = await fetcher(MARKET + "/" + file, init);
    if (!response.ok) throw new Error("market HTTP " + response.status);
    return await response.json();
  };
  const [index, catalog] = await Promise.all([read("index.json"), read("catalog.json")]);
  if (index?.schema !== 1 || catalog?.schema !== 1 || !index.tags || !index.official || !catalog.packages) {
    throw new Error("\u4E0D\u652F\u6301\u7684\u5E02\u573A\u76EE\u5F55");
  }
  const hits = [];
  const entries = Object.entries(catalog.packages);
  for (const [name, item] of entries) {
    if (Object.hasOwn(index.blocked?.packages ?? {}, name)) continue;
    const publishers = item.publisher ? [item.publisher] : item.maintainers ?? [];
    if (publishers.some((author) => Object.hasOwn(index.blocked?.publishers ?? {}, author))) continue;
    const kind = item.kind;
    if (kind !== "world" && kind !== "provider" && kind !== "bot") continue;
    if (!npmArchiveFor(name, item.version) || name.length > 214 || item.version.length > 128) throw new Error("\u65E0\u6548\u7684\u5E02\u573A\u6761\u76EE");
    const zh2 = item.locales?.zh;
    const override = index.overrides?.[name];
    const tags = [.../* @__PURE__ */ new Set([
      ...(item.declaredTags ?? []).filter((t) => index.tags[t] && index.tags[t].style !== "official"),
      ...(item.keywords ?? []).filter((t) => index.tags[t] && !index.tags[t].style),
      ...(catalog.sticky?.[name] ?? []).filter((t) => index.tags[t]?.style === "warning"),
      ...(override?.addTags ?? []).filter((t) => index.tags[t])
    ])].filter((t) => !override?.removeTags?.includes(t));
    const repository = item.links?.repository?.replace(/^git\+/, "").toLowerCase();
    hits.push({
      name,
      kind,
      tags,
      version: item.version,
      displayName: zh2?.displayName ?? item.displayName,
      description: zh2?.description ?? item.description ?? item.locales?.en?.description ?? "",
      os: item.os,
      author: item.author,
      maintainers: item.maintainers,
      publisher: item.publisher,
      keywords: item.keywords,
      created: item.created,
      date: item.published,
      summary: item.summary,
      official: !!item.maintainers?.some((m) => index.official.maintainers.includes(m)) && index.official.githubOwners.some((o) => repository?.startsWith("https://github.com/" + o.toLowerCase() + "/")),
      certified: index.certified?.includes(name),
      supersededBy: override?.supersededBy,
      links: item.links ?? {},
      license: item.license,
      installed: false,
      dependents: 0,
      downloads: item.downloads ?? {},
      icon: item.icon && MARKET + "/" + item.icon,
      screenshots: item.screenshots?.map((path) => MARKET + "/" + path),
      rating: item.discussion && { ...item.discussion, discussion: item.discussion.url },
      changelog: item.changelog
    });
  }
  if (!hits.length) throw new Error("\u5E02\u573A\u76EE\u5F55\u4E3A\u7A7A");
  const result = mergeLiveMarket([{ hits, index: { tags: {}, newDays: index.newDays } }], base, now);
  result.source = "official";
  result.universe = entries.length;
  for (const pkg of result.packages) {
    pkg.score.window = null;
    const listing = catalog.packages[pkg.id];
    pkg.titles = listingTitles(listing);
    if (listing.deprecated && !pkg.signals.some((s2) => s2.label === "\u5DF2\u5F03\u7528")) {
      pkg.signals.push({ label: "\u5DF2\u5F03\u7528", evidence: String(listing.deprecated), penalty: 0 });
    }
    const note = index.overrides?.[pkg.id]?.note;
    if (note && !pkg.signals.some((s2) => s2.label === "\u5E02\u573A\u5907\u6CE8")) {
      pkg.signals.push({ label: "\u5E02\u573A\u5907\u6CE8", evidence: typeof note === "string" ? note : note.zh ?? note.en ?? "", penalty: 0 });
    }
  }
  return result;
}

// src/compass/rankings.ts
function latestWindow(items) {
  for (const item of items) {
    if (item.score.window) return item.score.window;
  }
  return null;
}
function isRisingCandidate(item, catalog) {
  const now = Date.parse(catalog.generatedAt);
  return item.fresh.some(({ date, reason }) => {
    if (/首个.*正式版/.test(reason)) return false;
    const age = now - Date.parse(date);
    return age >= 0 && age <= (catalog.officialNewDays ?? 14) * 864e5;
  });
}
function buildRanking(catalog, id, options, limit = 50) {
  const eligible2 = catalog.packages.filter(
    (item) => !options.compatibleOnly || compatibility(item, options.platform).allowed
  );
  const window2 = latestWindow(eligible2) ?? latestWindow(catalog.packages);
  const officialNewDays = catalog.officialNewDays ?? 14;
  if (id === "hot") {
    const sorted2 = eligible2.filter((item) => Number.isSafeInteger(item.score.downloads) && (item.score.downloads ?? 0) > 0).sort((a, b) => (b.score.downloads ?? 0) - (a.score.downloads ?? 0) || a.id.localeCompare(b.id)).slice(0, limit);
    return {
      id,
      window: window2,
      officialNewDays,
      entries: sorted2.map((item, index) => {
        const published = item.metadata?.published ?? item.metadata?.created;
        return {
          ...receipt(item, options.platform),
          rank: index + 1,
          metricValue: item.score.downloads ?? 0,
          freshNote: published ? `${published.slice(5, 10)} \u53D1\u5E03` : void 0
        };
      })
    };
  }
  const risingMetric = (item) => item.score.weekly ?? 0;
  const sorted = eligible2.filter((item) => isRisingCandidate(item, catalog) && Number.isSafeInteger(risingMetric(item)) && risingMetric(item) > 0).sort((a, b) => risingMetric(b) - risingMetric(a) || a.id.localeCompare(b.id)).slice(0, limit);
  return {
    id,
    window: window2 ? { start: new Date(Date.parse(window2.end) - 6 * 864e5).toISOString().slice(0, 10), end: window2.end } : null,
    officialNewDays,
    entries: sorted.map((item, index) => {
      const latestFresh = item.fresh.slice().sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0];
      const releaseDate = latestFresh?.date ?? item.metadata?.published ?? item.metadata?.created;
      return {
        ...receipt(item, options.platform),
        rank: index + 1,
        metricValue: risingMetric(item),
        freshNote: releaseDate ? `${releaseDate.slice(5, 10)} \u53D1\u5E03` : void 0
      };
    })
  };
}
function matchRankingCandidates(candidates, query) {
  const normalize = (text) => text.normalize("NFKC").toLowerCase();
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return candidates.filter((pkg) => {
    const fields = [pkg.name, pkg.id, pkg.metadata?.author, ...pkg.metadata?.maintainers ?? []].filter((field2) => Boolean(field2)).map(normalize);
    return terms.every((term) => fields.some((field2) => field2.includes(term)));
  });
}

// src/compass/ranking-issue.ts
var RANKING_INTERVAL_MS = 6 * 60 * 6e4;
var RANKING_RETRY_MS = 5 * 6e4;
function observed(counts, id) {
  return counts && Object.hasOwn(counts, id) && validCount(counts[id]) ? counts[id] : null;
}
function assemble2(catalog, board, now, primary, alternative, preview, force = false) {
  const month = board === "hot";
  const date = (time) => new Date(time).toISOString().slice(0, 10);
  const snapshot = catalog.source !== "host";
  const sameDay = catalog.generatedAt.slice(0, 10) === date(now);
  const rows = catalog.packages.filter((pkg) => month || isRisingCandidate(pkg, catalog));
  const metric = (pkg) => {
    const count = month ? pkg.score.downloads : pkg.score.weekly;
    return (snapshot || sameDay) && validCount(count) ? count : null;
  };
  const feeds = [
    { source: "downloads", get: (pkg) => observed(primary, pkg.id) },
    ...!force ? [{ source: "catalog", get: metric }] : [],
    { source: "registry", get: (pkg) => observed(alternative, pkg.id) }
  ];
  const best = feeds.map((feed) => ({ ...feed, coverage: rows.filter((pkg) => feed.get(pkg) !== null).length })).sort((a, b) => b.coverage - a.coverage)[0];
  const window2 = best.source === "downloads" ? {
    start: date(now - (month ? 30 : 7) * 864e5),
    end: date(now - 864e5)
  } : null;
  const packages = rows.map((pkg) => ({
    ...pkg,
    ...!preview ? { tools: null, events: null } : {},
    score: { ...pkg.score, ...month ? { downloads: best.get(pkg) } : { weekly: best.get(pkg) }, window: window2 }
  }));
  const issue = {
    catalog: { ...catalog, packages },
    source: best.source,
    publishedAt: best.source === "catalog" ? Date.parse(catalog.generatedAt) : now
  };
  return { issue, complete: catalog.packages.length > 0 && best.coverage === rows.length };
}
function prepareRankingPreview(catalog, board, now, primary = {}, alternative) {
  return assemble2(catalog, board, now, primary, alternative, true).issue;
}
function prepareRankingIssue(catalog, board, now, primary, alternative, force = false) {
  const { issue, complete } = assemble2(catalog, board, now, primary, alternative, false, force);
  return complete ? issue : null;
}
function rankingDue(now, attempt, issue) {
  if (attempt && now >= attempt && now - attempt < RANKING_RETRY_MS) return false;
  return !issue || new Date(issue.publishedAt).toISOString().slice(0, 10) !== new Date(now).toISOString().slice(0, 10) || issue.publishedAt > now || now - issue.publishedAt >= RANKING_INTERVAL_MS;
}
function checkedRanking(catalog, board, now, points, rolling) {
  return prepareRankingIssue(catalog, board, now, points, rolling, true);
}
function previewOrder(id) {
  const metric = (item) => (id === "hot" ? item.score.downloads : item.score.weekly) ?? -1;
  return (a, b) => metric(b) - metric(a) || a.id.localeCompare(b.id);
}

// src/webui/memory-warning.ts
var copy = {
  zh: ["\u67E5\u770B\u8BB0\u5FC6\u7C7B\u6269\u5C55", "\u7B2C\u4E09\u65B9\u8BB0\u5FC6\u6269\u5C55\u7684\u5B9E\u73B0\u548C\u9A8C\u8BC1\u7A0B\u5EA6\u5404\u4E0D\u76F8\u540C\uFF0C\u516C\u5F00\u8BF4\u660E\u4E0D\u8DB3\u4EE5\u5224\u65AD\u5B83\u4EEC\u80FD\u5426\u6539\u5584\u8BB0\u5FC6\u6548\u679C\u3002\u5EFA\u8BAE\u5148\u4F7F\u7528 Coo \u81EA\u5E26\u8BB0\u5FC6\u3002\u786E\u6709\u9700\u8981\u65F6\uFF0C\u4E00\u6B21\u53EA\u8BD5\u7528\u4E00\u4E2A\u8BB0\u5FC6\u6269\u5C55\uFF0C\u907F\u514D\u591A\u4E2A\u6269\u5C55\u540C\u65F6\u8BFB\u5199\u6216\u91CD\u590D\u6CE8\u5165\u8BB0\u5FC6\u3002\u542F\u7528\u524D\u8BF7\u786E\u8BA4\u6570\u636E\u5B58\u653E\u4F4D\u7F6E\u548C\u505C\u7528\u540E\u7684\u5904\u7406\u65B9\u5F0F\u3002", "\u67E5\u770B\u8BB0\u5FC6\u7C7B\u7ED3\u679C"],
  "zh-Hant": ["\u67E5\u770B\u8A18\u61B6\u985E\u64F4\u5145", "\u7B2C\u4E09\u65B9\u8A18\u61B6\u64F4\u5145\u7684\u5BE6\u4F5C\u8207\u9A57\u8B49\u7A0B\u5EA6\u5404\u4E0D\u76F8\u540C\uFF0C\u516C\u958B\u8AAA\u660E\u4E0D\u8DB3\u4EE5\u5224\u65B7\u5B83\u5011\u80FD\u5426\u6539\u5584\u8A18\u61B6\u6548\u679C\u3002\u5EFA\u8B70\u5148\u4F7F\u7528 Coo \u5167\u5EFA\u8A18\u61B6\u3002\u78BA\u6709\u9700\u8981\u6642\uFF0C\u4E00\u6B21\u53EA\u8A66\u7528\u4E00\u500B\uFF0C\u907F\u514D\u591A\u500B\u64F4\u5145\u540C\u6642\u8B80\u5BEB\u6216\u91CD\u8907\u6CE8\u5165\u8A18\u61B6\u3002\u555F\u7528\u524D\u8ACB\u78BA\u8A8D\u8CC7\u6599\u5B58\u653E\u4F4D\u7F6E\u53CA\u505C\u7528\u5F8C\u7684\u8655\u7406\u65B9\u5F0F\u3002", "\u67E5\u770B\u8A18\u61B6\u985E\u7D50\u679C"],
  en: ["Review memory extensions", "Third-party memory extensions vary in how they work and how thoroughly they have been evaluated. Public descriptions alone cannot establish better memory performance. Start with Coo\u2019s built-in memory. If you need more, try one extension at a time to avoid overlapping writes or duplicated context, and check where it stores data and what happens when disabled.", "Show memory results"],
  ja: ["\u8A18\u61B6\u62E1\u5F35\u6A5F\u80FD\u3092\u78BA\u8A8D", "\u30B5\u30FC\u30C9\u30D1\u30FC\u30C6\u30A3\u30FC\u306E\u8A18\u61B6\u62E1\u5F35\u6A5F\u80FD\u306F\u5B9F\u88C5\u3084\u691C\u8A3C\u306E\u7A0B\u5EA6\u304C\u7570\u306A\u308A\u307E\u3059\u3002\u516C\u958B\u8AAC\u660E\u3060\u3051\u3067\u306F\u8A18\u61B6\u6027\u80FD\u306E\u5411\u4E0A\u306F\u5224\u65AD\u3067\u304D\u307E\u305B\u3093\u3002\u307E\u305A Coo \u306E\u5185\u8535\u8A18\u61B6\u3092\u4F7F\u3044\u3001\u5FC5\u8981\u306A\u3089\u4E00\u5EA6\u306B\u4E00\u3064\u3060\u3051\u8A66\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u8907\u6570\u306E\u6A5F\u80FD\u306B\u3088\u308B\u66F8\u304D\u8FBC\u307F\u3084\u30B3\u30F3\u30C6\u30AD\u30B9\u30C8\u306E\u91CD\u8907\u306B\u6CE8\u610F\u3057\u3001\u4FDD\u5B58\u5148\u3068\u7121\u52B9\u5316\u5F8C\u306E\u30C7\u30FC\u30BF\u306E\u6271\u3044\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002", "\u8A18\u61B6\u306E\u691C\u7D22\u7D50\u679C\u3092\u8868\u793A"]
};
function memoryCandidateNote(ctx2, language) {
  const [, body] = copy[language];
  const titles = {
    zh: "\u8BB0\u5FC6\u7C7B\u6269\u5C55 \xB7 \u8BD5\u7528\u63D0\u793A",
    "zh-Hant": "\u8A18\u61B6\u985E\u64F4\u5145 \xB7 \u8A66\u7528\u63D0\u793A",
    en: "Memory extension \xB7 before trying",
    ja: "\u8A18\u61B6\u62E1\u5F35\u6A5F\u80FD\u3092\u8A66\u3059\u524D\u306B"
  };
  const note = ctx2.ui.h("details", "un-cmp-memory-candidate");
  note.append(ctx2.ui.h("summary", null, titles[language]), ctx2.ui.h("p", null, body));
  note.addEventListener("click", (ev) => ev.stopPropagation(), { signal: ctx2.signal });
  return note;
}
function memoryWarning(ctx2, language, rerender) {
  const [title, body, show] = copy[language];
  const banner = ctx2.ui.h("div", "un-cmp-memory-warning");
  banner.hidden = true;
  let state = "new";
  async function ask() {
    if (state === "asking" || state === "allowed" || ctx2.signal.aborted) return;
    state = "asking";
    const accepted = await ctx2.ui.confirm({ title, body }).catch(() => false);
    if (ctx2.signal.aborted) return;
    state = accepted ? "allowed" : "deferred";
    rerender();
  }
  banner.append(ctx2.ui.h("p", null, body), ctx2.ui.button(show, {
    size: "sm",
    onClick: () => {
      state = "allowed";
      rerender();
    }
  }));
  return {
    banner,
    reset() {
      banner.hidden = true;
    },
    reenter() {
      if (state !== "asking") state = "new";
    },
    visible(rows, isMemory) {
      if (!rows.some(isMemory)) return rows;
      if (state === "new") void ask();
      if (state === "deferred") banner.hidden = false;
      return state === "allowed" ? rows : rows.filter((row) => !isMemory(row));
    }
  };
}

// src/webui/idea.ts
function renderIdeaResults(ctx2, s2, root2, catalog, query, platform, actions) {
  const zh2 = s2.lang === "zh" || s2.lang === "zh-Hant";
  const label = (cn, en2) => zh2 ? cn : en2;
  const result = checkIdea(catalog, query, platform, Infinity, actions.editedRequirements);
  const { ui } = ctx2;
  const verdict = ui.h("div", "un-cmp-verdict");
  const stamp = new Date(result.asOf).toLocaleString(s2.locale);
  verdict.append(ui.h("strong", null, s2.ideaScannedMeta(result.scanned, result.matched)));
  if (result.requirements.length) {
    const supported = result.candidates.filter((candidate) => candidate.covered.length > 0).length;
    verdict.append(ui.h("p", "un-cmp-muted", label(
      `${supported} \u9879\u6709\u80FD\u529B\u4F9D\u636E \xB7 ${result.matched - supported} \u9879\u4EC5\u6587\u5B57\u76F8\u5173`,
      `${supported} with capability evidence \xB7 ${result.matched - supported} text-only matches`
    )));
  }
  if (result.requirements.length) verdict.append(ui.h(
    "p",
    null,
    label("\u672C\u6B21\u5DF2\u6838\u5BF9\u7684\u80FD\u529B\uFF1A", "Capabilities checked in this scan: ") + result.requirements.join(" \xB7 ")
  ));
  if (result.uncovered.length) verdict.append(ui.h(
    "p",
    null,
    label("\u5F53\u524D\u8D44\u6599\u672A\u627E\u5230\u58F0\u660E\uFF1A", "No declarations found for: ") + result.uncovered.join(" \xB7 ")
  ));
  if (!result.overview) {
    verdict.append(ui.h("p", "un-cmp-muted", label(
      "\u8F93\u5165\u4E2D\u7684\u5176\u4ED6\u8981\u6C42\u53EF\u624B\u52A8\u8865\u5230\u6838\u5BF9\u9879\u91CC\u3002",
      "Add any other requirements to the checklist."
    )));
    const edit = ui.h("details", "un-cmp-fold un-cmp-idea-edit");
    edit.append(ui.h("summary", null, label("\u4FEE\u6539\u8981\u6838\u5BF9\u7684\u80FD\u529B", "Edit capabilities to check")));
    const input = ui.h("textarea");
    input.rows = 3;
    input.maxLength = 500;
    input.setAttribute("aria-label", label("\u6BCF\u884C\u4E00\u9879\u80FD\u529B", "One capability per line"));
    input.placeholder = label("\u6BCF\u884C\u4E00\u9879\u80FD\u529B\uFF0C\u4F8B\u5982\u300C\u5BFC\u51FA\u5230\u98DE\u4E66\u300D", "One capability per line, e.g. Export to Lark");
    input.value = result.requirements.join("\n");
    const save = ui.button(label("\u6309\u8FD9\u4E9B\u80FD\u529B\u91CD\u67E5", "Check these capabilities"), {
      size: "sm",
      variant: "primary",
      onClick: () => actions.onEditRequirements([...new Set(input.value.split(/\n|[；;]/).map((line) => line.trim()).filter(Boolean))].slice(0, 12))
    });
    const restore = ui.button(label("\u6062\u590D\u81EA\u52A8\u8BC6\u522B", "Restore automatic detection"), {
      size: "sm",
      onClick: () => actions.onEditRequirements(void 0)
    });
    const controls = ui.h("div", "un-cmp-idea-edit-actions");
    controls.append(save, restore);
    const editor = ui.h("div", "un-cmp-idea-edit-body");
    editor.append(input, controls);
    edit.append(editor);
    verdict.append(edit);
  }
  verdict.append(ui.h("p", "un-cmp-muted un-cmp-idea-source", label(
    `\u76EE\u5F55\u65F6\u95F4 ${stamp} \xB7 ${result.coverage.details} \u9879\u5177\u5907\u53EF\u67E5\u5DE5\u5177\u58F0\u660E \xB7 \u5019\u9009\u6807\u6CE8\u6240\u9009\u7CFB\u7EDF`,
    `Catalog fetched ${stamp} \xB7 ${result.coverage.details} packages with published tools \xB7 platform support shown`
  )));
  root2.append(verdict);
  const appendPage = (parent, candidates) => {
    const list = ui.h("div", actions.cardClass);
    let shown = 0;
    const status = ui.h("span", "un-cmp-muted");
    status.setAttribute("role", "status");
    const more = ui.button(label("\u67E5\u770B\u66F4\u591A", "Show more"), { size: "sm", onClick: () => next() });
    function next() {
      const batch = candidates.slice(shown, shown + 6);
      list.append(...batch.map(actions.renderCard));
      shown += batch.length;
      status.textContent = label(`\u5DF2\u5C55\u793A ${shown} / ${candidates.length}`, `Showing ${shown} / ${candidates.length}`);
      more.hidden = shown >= candidates.length;
    }
    parent.append(list, status, more);
    next();
  };
  const branch = (parent, title, candidates, open = false) => {
    if (!candidates.length) return;
    const details = ui.h("details", "un-cmp-idea-branch");
    details.append(ui.h("summary", null, `${title} \xB7 ${candidates.length}`));
    const populate = () => {
      if (details.open && details.childElementCount === 1) appendPage(details, candidates);
    };
    details.addEventListener("toggle", populate, { signal: ctx2.signal });
    details.open = open;
    parent.append(details);
    populate();
  };
  if (!result.candidates.length) {
    root2.append(ui.placeholder(label("\u5F53\u524D\u5E02\u573A\u8D44\u6599\u672A\u627E\u5230\u76F8\u5173\u5019\u9009\u3002", "No related packages found in the available market data.")));
    return;
  }
  if (result.overview) {
    const tree = ui.h("section", "un-cmp-idea-tree");
    tree.append(ui.h("h3", null, "QQ"));
    const byId = new Map(result.candidates.map((candidate) => [candidate.id, candidate]));
    const assigned = /* @__PURE__ */ new Set();
    for (const group of qqPurposeGroups(catalog.packages.filter((pkg) => byId.has(pkg.id)))) {
      const candidates = group.packages.map((pkg) => byId.get(pkg.id));
      for (const candidate of candidates) assigned.add(candidate.id);
      branch(tree, zh2 ? group.title : group.titleEn, candidates);
    }
    branch(tree, label("\u5176\u4ED6\u6587\u5B57\u5339\u914D", "Other text matches"), result.candidates.filter((candidate) => !assigned.has(candidate.id)));
    root2.append(tree);
  } else if (result.requirements.length) {
    branch(root2, label("\u5DF2\u8BC6\u522B\u80FD\u529B\u5747\u6709\u58F0\u660E", "All recognized capabilities declared"), result.candidates.filter((x) => !x.missing.length), true);
    branch(root2, label("\u90E8\u5206\u80FD\u529B\u6709\u58F0\u660E", "Some recognized capabilities declared"), result.candidates.filter((x) => x.missing.length && x.covered.length), true);
    branch(root2, label("\u6587\u5B57\u76F8\u5173\uFF0C\u80FD\u529B\u5F85\u6838\u5B9E", "Related text, capabilities unverified"), result.candidates.filter((x) => !x.covered.length));
  } else {
    appendPage(root2, result.candidates);
  }
}

// src/compass/guide.ts
var guide = [
  { id: "qq", title: "\u{1F4AC} \u804A\u5929", section: "chat", curatedSection: "chat", purposes: [
    {
      id: "join",
      name: "\u5728 QQ \u7FA4\u91CC\u4E00\u8D77\u804A\u5929",
      example: "\u8BA9 Coopanion \u5728\u7FA4\u91CC\u770B\u6D88\u606F\u3001\u56DE\u6D88\u606F\u3002",
      pattern: /QQ|OneBot|NapCat|SnowLuma/i,
      conditions: ["QQ \u5B98\u65B9\u673A\u5668\u4EBA\u63A5\u53E3", "OneBot \u6865\u63A5", "\u53D1\u9001\u524D\u786E\u8BA4"],
      qqRole: "bridge"
    },
    {
      id: "organize",
      name: "\u5E2E\u6211\u627E\u56DE\u7FA4\u91CC\u7684\u6D88\u606F",
      example: "\u627E\u5386\u53F2\u6D88\u606F\uFF0C\u6216\u628A\u4E00\u957F\u4E32\u8F6C\u53D1\u7FFB\u5F00\u770B\u3002",
      pattern: /群消息摘要|群消息整理|合并转发|forward_by_id|qqd_add|(?:read|grep)_history|聊天历史|历史查找/i,
      conditions: ["\u804A\u5929\u5386\u53F2", "\u7FA4\u6D88\u606F\u6574\u7406", "\u5408\u5E76\u8F6C\u53D1"],
      qqRole: "specialist"
    },
    {
      id: "voice",
      name: "\u628A\u7FA4\u8BED\u97F3\u53D8\u6210\u6587\u5B57",
      example: "\u6536\u5230\u8BED\u97F3\u65F6\uFF0C\u4E5F\u80FD\u77E5\u9053\u5BF9\u65B9\u8BF4\u4E86\u4EC0\u4E48\u3002",
      pattern: /语音转写|语音识别|qq_audio_transcribe|voice_studio_transcribe|transcribe QQ/i,
      conditions: ["\u8BED\u97F3\u8F6C\u5199", "\u672C\u5730\u8FD0\u884C"],
      qqRole: "specialist"
    },
    {
      id: "wechat",
      name: "\u5728\u5FAE\u4FE1\u91CC\u4E00\u8D77\u804A",
      example: "\u60F3\u628A\u65E5\u5E38\u5BF9\u8BDD\u63A5\u5230\u5FAE\u4FE1\u3002",
      pattern: /微信|WeChat|Weixin/i,
      conditions: ["\u53D1\u9001\u524D\u786E\u8BA4", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["chat"],
      officialTags: ["im"]
    }
  ] },
  { id: "music", title: "\u{1F3B5} \u89C6\u542C", section: "media", curatedSection: "media", purposes: [
    {
      id: "together",
      name: "\u627E\u4E2A\u4E00\u8D77\u542C\u6B4C\u7684\u642D\u5B50",
      example: "\u653E\u6B4C\u65F6\u804A\u804A\u8FD9\u9996\u6B4C\uFF0C\u6216\u4E00\u8D77\u8DDF\u7740\u542C\u3002",
      pattern: /一起听|同步播放|听搭子|音乐搭子|陪听|music_listen|music_now|listen together/i,
      conditions: ["\u540C\u6B65\u542C\u6B4C", "\u97F3\u4E50\u961F\u5217", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["media"]
    },
    {
      id: "lyrics",
      name: "\u542C\u6B4C\u65F6\u60F3\u770B\u6B4C\u8BCD",
      example: "\u770B\u770B\u73B0\u5728\u5531\u5230\u54EA\u53E5\uFF0C\u4E5F\u80FD\u804A\u804A\u6B4C\u8BCD\u3002",
      pattern: /歌词|(?:^|_)lyrics\b/i,
      conditions: ["\u6B4C\u8BCD", "\u540C\u6B65\u542C\u6B4C", "\u97F3\u4E50\u961F\u5217"],
      sections: ["media"]
    },
    {
      id: "request-song",
      name: "\u8BF4\u4E2A\u6B4C\u540D\uFF0C\u5B83\u5E2E\u6211\u653E",
      example: "\u8BF4\u51FA\u60F3\u542C\u7684\u6B4C\uFF0C\u9002\u5408\u60F3\u5C11\u52A8\u9F20\u6807\u7684\u4EBA\u3002",
      pattern: /帮.{0,8}点歌|说歌名就(?:搜|直接放歌)|查歌、点歌|音乐队列|点歌队列|music_queue|netease_play/i,
      conditions: ["\u97F3\u4E50\u961F\u5217", "\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42"],
      sections: ["media"]
    },
    {
      id: "read-aloud",
      name: "\u628A\u6587\u5B57\u5FF5\u51FA\u6765",
      example: "\u7528\u66F4\u559C\u6B22\u7684\u58F0\u97F3\u542C\u5B83\u8BF4\u8BDD\u3002",
      pattern: /语音合成|文字转语音|文本转语音|\bTTS\b|gpt-?sovits|cosyvoice|edge-?tts|气泡朗读|流式语音播报|(?:语音|音色).{0,24}(?:本机合成|本地合成|合成|朗读|说出|播报)|本机合成|(?:sovits|voice_studio|tts)_speak|say a line aloud/i,
      conditions: ["\u8BED\u97F3\u5408\u6210", "\u672C\u5730\u8FD0\u884C", "\u63A5\u5165\u8981\u6C42"],
      sections: ["media"],
      officialTags: ["voice"],
      excludeSections: ["game", "memory", "infra"]
    }
  ] },
  { id: "schedule", title: "\u{1F33F} \u966A\u4F34", section: "daily", curatedSection: "daily", purposes: [
    {
      id: "record",
      name: "\u5E2E\u6211\u8BB0\u4E2A\u5F85\u529E",
      example: "\u6BD4\u5982\u8BB0\u4E0B\u660E\u5929\u8981\u4EA4\u7684\u4E1C\u897F\u3002",
      pattern: /记录(?:待办|日程)|待办事项|日程(?:与便签|管理)|管理日程|日历(?:提醒|同步)|calendar_(?:create|add)|todo_(?:add|create)/i,
      conditions: ["\u65E5\u5386\u540C\u6B65", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["work", "daily"]
    },
    {
      id: "remind",
      name: "\u5230\u70B9\u63D0\u9192\u6211",
      example: "\u6BD4\u5982\u4E0A\u8BFE\u524D\u3001\u559D\u6C34\u65F6\u63D0\u9192\u4E00\u53E5\u3002",
      pattern: /日程提醒|定时提醒|周期提醒|循环提醒|重复提醒|提醒事项|日历提醒|课表导入|导入课表|课程表|timetable_import|reminder_(?:add|create)|\bcalendar\b|\breminder\b/i,
      conditions: ["\u5468\u671F\u63D0\u9192", "\u8BFE\u8868\u5BFC\u5165", "\u65E5\u5386\u540C\u6B65"],
      sections: ["work", "daily"]
    },
    {
      id: "automate",
      name: "\u5230\u70B9\u5E2E\u6211\u5207\u6362\u8BBE\u7F6E",
      example: "\u6BD4\u5982\u665A\u4E0A\u81EA\u52A8\u6362\u4E2A\u6A21\u578B\u3001\u5173\u6389\u63D2\u4EF6\u3002",
      pattern: /按时刻自动切换模型|定时切换模型|切换模型[与和]上下文|启停应用|定时.{0,10}(?:开启|关闭)(?:插件|应用)/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"],
      sections: ["infra", "work", "daily"]
    },
    {
      id: "weather",
      name: "\u770B\u770B\u4ECA\u5929\u8981\u4E0D\u8981\u5E26\u4F1E",
      example: "\u770B\u770B\u5F53\u5730\u5929\u6C14\uFF0C\u51FA\u95E8\u524D\u5FC3\u91CC\u6709\u6570\u3002",
      pattern: /天气预报|查询天气|实时天气|weather_forecast|weather_now|\bweather\b/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["work", "daily"]
    },
    {
      id: "tarot",
      name: "\u4E00\u8D77\u62BD\u5F20\u724C",
      example: "\u8BD5\u8BD5\u6BCF\u65E5\u4E00\u62BD\uFF0C\u6216\u7528\u724C\u9635\u6574\u7406\u601D\u8DEF\u3002",
      pattern: /塔罗|每日一抽|tarot_draw|\btarot\b/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"],
      sections: ["daily"]
    }
  ] },
  { id: "game", title: "\u{1F3AE} \u6E38\u620F", section: "game", curatedSection: "game", purposes: [
    {
      id: "rpg",
      name: "\u4E00\u8D77\u73A9\u6545\u4E8B\u6216\u8DD1\u56E2",
      example: "\u4E00\u8D77\u63A2\u7D22\u6545\u4E8B\uFF0C\u63B7\u9AB0\u51B3\u5B9A\u63A5\u4E0B\u6765\u53D1\u751F\u4EC0\u4E48\u3002",
      pattern: /跑团|桌游|掷骰|骰子|\b(?:RPG|TRPG|DnD|CoC)\b|文字冒险|剧本杀|角色扮演|地下城/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["game"],
      officialTags: ["game"]
    },
    {
      id: "game-buddy",
      name: "\u73A9\u6E38\u620F\u65F6\u8BA9\u5B83\u966A\u6211",
      example: "\u804A\u804A\u6B63\u5728\u73A9\u7684\u6E38\u620F\uFF0C\u6216\u8BF7\u5B83\u5E2E\u5FD9\u770B\u770B\u5C40\u52BF\u3002",
      pattern: /陪玩|游戏助手|一起玩|对局|游戏陪伴|副驾|联机|minecraft|我的世界|telemetry|战绩/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u4E0A\u4E0B\u6587\u5F00\u9500"],
      sections: ["game"],
      officialTags: ["game"]
    }
  ] },
  { id: "work", title: "\u{1F6E0}\uFE0F \u6548\u7387", section: "web_work", curatedSection: "work", purposes: [
    {
      id: "web-search",
      name: "\u5E2E\u6211\u4E0A\u7F51\u627E\u8D44\u6599",
      example: "\u9047\u5230\u95EE\u9898\u65F6\uFF0C\u5E2E\u6211\u641C\u7F51\u9875\u6216\u627E\u6765\u6E90\u3002",
      pattern: /网页搜索|上网搜索|搜索引擎|联网搜索|联网问答|web_search|websearch/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"],
      sections: ["work"],
      officialTags: ["internet", "browser"],
      excludeSections: ["game", "media", "chat"]
    },
    {
      id: "office",
      name: "\u5E2E\u6211\u5904\u7406\u6587\u6863",
      example: "\u8BFB\u6587\u4EF6\u3001\u6574\u7406\u8868\u683C\u6216\u751F\u6210\u529E\u516C\u6587\u6863\u3002",
      pattern: /办公文档|电子表格|文档处理|本地文档|文档|表格|笔记|知识库|\b(?:excel|docx|xlsx|pptx|pdf|markdown|notion|obsidian|office)\b/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42"],
      sections: ["work"],
      officialTags: ["apps", "computer-use"],
      excludeSections: ["game", "chat", "media"]
    }
  ] },
  { id: "infra", title: "\u2699\uFE0F \u7CFB\u7EDF", section: "infra", curatedSection: "infra", purposes: [
    {
      id: "model",
      name: "\u8BD5\u8BD5\u522B\u7684 AI \u6A21\u578B",
      example: "\u8FDE\u63A5\u53E6\u4E00\u5BB6\u6A21\u578B\u670D\u52A1\uFF0C\u6216\u8BD5\u8BD5\u7535\u8111\u4E0A\u7684\u6A21\u578B\u3002",
      pattern: /模型|供应商|\b(?:model|provider)\b|OpenRouter|Ollama/i,
      conditions: ["\u672C\u5730\u8FD0\u884C", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"],
      sections: ["infra"]
    },
    {
      id: "diagnose",
      name: "\u770B\u770B\u54EA\u91CC\u51FA\u4E86\u95EE\u9898",
      example: "\u9047\u5230\u5F02\u5E38\u65F6\u67E5\u770B\u65E5\u5FD7\u3001\u68C0\u67E5\u8FD0\u884C\u72B6\u6001\u3002",
      pattern: /诊断|监控|体检|运行状态|用量|余额|计费|token计数|diagnostic/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u4E0A\u4E0B\u6587\u5F00\u9500"],
      sections: ["infra"],
      officialTags: ["diagnostics"]
    }
  ] }
];
function isNonTtsMedia(item, curated2) {
  const titleAndKw = [item.id, item.name, ...item.metadata?.keywords ?? []].join(" ");
  const hasExplicitTtsIdentity = /\b(?:tts|gpt-?sovits|cosyvoice|edge-?tts)\b|语音合成|文字转语音|文本转语音|气泡朗读|语音播报|语音全能|语音助手|小嗓子|艾莲语音/i.test(titleAndKw) || (item.tools ?? []).some((t) => /(?:^|_)(?:speak|tts|say_aloud)\b/i.test(t.name));
  if (curated2 === "chat" && !hasExplicitTtsIdentity) return true;
  if (/\b(?:asr|stt|speech-recognition)\b|语音识别|转写/i.test(titleAndKw) && !hasExplicitTtsIdentity) return true;
  if (/\b(?:rvc|voice-conversion|diffsinger|singing|netease|spotify|danmaku|live-comments)\b|唱歌|变声|陪听|听歌|弹幕|直播互动/i.test(titleAndKw) && !hasExplicitTtsIdentity) return true;
  return false;
}
function findByPurpose(catalog, categoryId, purposeId, options) {
  const category = guide.find((entry) => entry.id === categoryId);
  const purpose = category?.purposes.find((entry) => entry.id === purposeId);
  if (!category || !purpose) return null;
  const allowedSections = purpose.sections ?? [category.curatedSection];
  const entries = catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const curated2 = classifyPackage(item);
    const role = qqRole(item);
    const description = withoutSupportContacts(item.description);
    const keywords = (item.metadata?.keywords ?? []).join(" ");
    const toolText = (item.tools ?? []).map((tool) => `${tool.name} ${tool.description}`).join(" ");
    const declared = [item.name, item.id, keywords, description, toolText].join(" ");
    if (purpose.qqRole) {
      if (!role || purpose.qqRole === "bridge" && role === "QQ \u4E13\u9879\u80FD\u529B") return [];
    } else {
      if (purpose.excludeSections?.includes(curated2)) return [];
      const inSection = allowedSections.includes(curated2) || Boolean(purpose.officialTags?.some((tag) => item.tags.includes(tag)));
      if (!inSection) return [];
    }
    if (purpose.excludePattern?.test(declared)) return [];
    if (purposeId === "read-aloud" && isNonTtsMedia(item, curated2)) return [];
    const match = categoryId === "infra" && purposeId === "model" && item.kind === "provider" ? "provider" : declared.match(purpose.pattern)?.[0];
    if (!match) return [];
    return [{ item, match }];
  }).sort((a, b) => a.item.id.localeCompare(b.item.id));
  return { purpose, entries };
}

// src/compass/purposes.ts
var domains = [
  {
    id: "voice",
    title: "\u8BED\u97F3",
    titleEn: "Voice",
    query: /^(?:语音|音频|voice|audio)$/i,
    topics: ["\u8BED\u97F3\u5408\u6210", "\u8BED\u97F3\u8BC6\u522B"],
    tags: ["voice"],
    capabilities: ["\u8BED\u97F3\u8F6C\u5199", "\u8BED\u97F3\u5408\u6210", "\u8BED\u97F3\u901A\u8BDD"]
  },
  {
    id: "video",
    title: "\u89C6\u9891\u4E0E\u966A\u770B",
    titleEn: "Video",
    query: /^(?:视频|直播|b\s*站|哔哩哔哩|bilibili|video)$/i,
    topics: ["B\u7AD9", "\u76F4\u64AD\u4E0E\u89C6\u9891"],
    tags: ["video", "streaming"],
    capabilities: ["\u89C6\u9891\u966A\u770B"]
  },
  {
    id: "music",
    title: "\u97F3\u4E50",
    titleEn: "Music",
    query: /^(?:音乐|听歌|music)$/i,
    topics: ["\u97F3\u4E50\u70B9\u6B4C"],
    capabilities: ["\u540C\u6B65\u542C\u6B4C", "\u6B4C\u8BCD", "\u97F3\u4E50\u961F\u5217", "\u672C\u5730\u97F3\u6E90"]
  },
  {
    id: "web",
    title: "\u7F51\u9875\u4E0E\u6D4F\u89C8",
    titleEn: "Web and browsing",
    query: /^(?:网页|浏览器|联网|上网|搜索|browser)$/i,
    topics: ["\u641C\u7D22\u4E0E\u6D4F\u89C8\u5668"],
    capabilities: ["\u7F51\u9875\u641C\u7D22", "\u6D4F\u89C8\u7F51\u9875"]
  },
  {
    id: "creative",
    title: "\u521B\u4F5C",
    titleEn: "Creative",
    query: /^(?:创作|绘图|图片|生图|creative)$/i,
    topics: ["\u56FE\u50CF\u521B\u4F5C"],
    tags: ["creative"],
    capabilities: ["\u56FE\u50CF\u751F\u6210"]
  },
  {
    id: "chat",
    title: "\u804A\u5929\u4E0E\u793E\u4EA4",
    titleEn: "Chat and social",
    query: /^(?:聊天|社交|聊天平台|chat)$/i,
    sections: ["chat"],
    capabilities: ["QQ \u7FA4\u804A\u63A5\u5165", "QQ \u7FA4\u6D88\u606F\u6574\u7406", "QQ \u804A\u5929\u5386\u53F2", "\u5408\u5E76\u8F6C\u53D1", "\u4E3B\u52A8\u53D1\u8D77\u5BF9\u8BDD"]
  },
  {
    id: "game",
    title: "\u6E38\u620F",
    titleEn: "Games",
    query: /^(?:游戏|陪玩|game|gaming)$/i,
    sections: ["game"],
    tags: ["game"],
    capabilities: ["\u8DD1\u56E2\u4E0E\u684C\u6E38", "\u6E38\u620F\u966A\u4F34\u4E0E\u52A9\u624B"]
  },
  {
    id: "media",
    title: "\u89C6\u542C",
    titleEn: "Media",
    query: /^(?:视听|影音|media)$/i,
    sections: ["media"],
    capabilities: ["\u8BED\u97F3\u8F6C\u5199", "\u8BED\u97F3\u5408\u6210", "\u89C6\u9891\u966A\u770B", "\u540C\u6B65\u542C\u6B4C", "\u97F3\u4E50\u961F\u5217", "\u6B4C\u8BCD"]
  },
  {
    id: "daily",
    title: "\u966A\u4F34\u4E0E\u751F\u6D3B",
    titleEn: "Companions and daily life",
    query: /^(?:陪伴|生活|桌宠|daily|companion)$/i,
    sections: ["daily"],
    capabilities: ["\u65E5\u7A0B\u63D0\u9192", "\u65E5\u7A0B\u7BA1\u7406", "\u65E5\u5386\u540C\u6B65", "\u8BB0\u5FC6\u7BA1\u7406", "\u5929\u6C14\u67E5\u8BE2", "\u5854\u7F57\u5360\u535C"]
  },
  {
    id: "work",
    title: "\u6548\u7387\u4E0E\u529E\u516C",
    titleEn: "Productivity",
    query: /^(?:效率|办公|work|productivity)$/i,
    sections: ["web_work"],
    capabilities: ["\u7F51\u9875\u641C\u7D22", "\u6D4F\u89C8\u7F51\u9875", "\u56FE\u50CF\u751F\u6210", "\u65E5\u7A0B\u7BA1\u7406", "\u6587\u6863\u4E0E\u8868\u683C"]
  },
  {
    id: "infra",
    title: "\u6A21\u578B\u4E0E\u7CFB\u7EDF",
    titleEn: "Models and system",
    query: /^(?:系统|模型|模型源|模型接入|provider|system)$/i,
    sections: ["infra"],
    capabilities: ["\u6A21\u578B\u4F9B\u5E94\u5546", "\u4E0A\u4E0B\u6587\u7BA1\u7406", "\u8FD0\u884C\u8BCA\u65AD"]
  }
];
var purposeCache = /* @__PURE__ */ new WeakMap();
function purposeFacts(pkg) {
  const cached = purposeCache.get(pkg);
  if (cached) return cached;
  const facts = /* @__PURE__ */ new Set([
    ...discoveryEvidence(pkg).map((feature) => feature.label),
    ...comparisonEvidence(pkg).features.map((feature) => feature.label)
  ]);
  if (pkg.kind === "provider") facts.add("\u6A21\u578B\u4F9B\u5E94\u5546");
  purposeCache.set(pkg, facts);
  return facts;
}
function domainIncludes(domain, pkg, facts) {
  if (domain.id === "web") return pkg.group === "\u641C\u7D22\u4E0E\u6D4F\u89C8\u5668" || domain.capabilities.some((capability) => facts.has(capability));
  return Boolean(domain.sections?.includes(pkg.section) || domain.tags?.some((tag) => pkg.tags.includes(tag)) || domain.topics?.some((topic) => pkg.group === topic || pkg.topics.includes(topic) && (pkg.section === "media" || pkg.section === "web_work")) || domain.capabilities.some((capability) => facts.has(capability)));
}
function catalogPurposeGroups(packages, query) {
  const domain = domains.find((entry) => entry.query.test(query.trim().normalize("NFKC")));
  if (!domain) return null;
  const groups = /* @__PURE__ */ new Map();
  for (const pkg of packages) {
    const facts = purposeFacts(pkg);
    if (!domainIncludes(domain, pkg, facts)) continue;
    const declared = domain.capabilities.find((name) => facts.has(name));
    const topic = topics.find(([name, section]) => name === pkg.group && (domain.topics?.includes(name) || domain.sections?.includes(section)))?.[0];
    const primary = declared ?? topic;
    const key2 = primary || "\u7528\u9014\u5F85\u6838\u5B9E";
    const group = groups.get(key2) ?? [];
    group.push(pkg);
    groups.set(key2, group);
  }
  if (groups.size < 2) return null;
  return [...groups].sort(([a, ax], [b, bx]) => Number(a === "\u7528\u9014\u5F85\u6838\u5B9E") - Number(b === "\u7528\u9014\u5F85\u6838\u5B9E") || bx.length - ax.length || a.localeCompare(b)).map(([title, packages2], index) => ({ id: `purpose-${index}`, title, titleEn: title === "\u7528\u9014\u5F85\u6838\u5B9E" ? "Purpose unverified" : title, packages: packages2 }));
}
function sharedPurpose(packages) {
  if (packages.length < 2) return null;
  const facts = packages.map(purposeFacts);
  const domain = domains.find((entry) => packages.every((pkg, index) => domainIncludes(entry, pkg, facts[index])) && entry.capabilities.some((capability) => facts.some((values) => values.has(capability))));
  if (!domain) return null;
  const rows = domain.capabilities.filter((capability) => facts.some((values) => values.has(capability)));
  return { title: domain.title, titleEn: domain.titleEn, rows };
}

// src/web/translate.ts
var browser = globalThis;
var cache2 = /* @__PURE__ */ new Map([
  [
    "Cortico World: QQ group and private chats through a OneBot v11 forward WebSocket, with a draft-and-confirm gate on replies",
    "Cortico World\uFF1A\u901A\u8FC7 OneBot v11 \u6B63\u5411 WebSocket \u63A5\u5165 QQ \u7FA4\u804A\u548C\u79C1\u804A\u3002\u56DE\u590D\u5148\u751F\u6210\u8349\u7A3F\uFF0C\u518D\u7ECF\u786E\u8BA4\u53D1\u9001\u3002"
  ],
  ["draft-and-confirm", "\u5148\u8D77\u8349\uFF0C\u518D\u786E\u8BA4"]
]);
var translators = /* @__PURE__ */ new Map();
var pending = /* @__PURE__ */ new Map();
var detector;
var queue = Promise.resolve();
var pair = (sourceLanguage) => ({ sourceLanguage, targetLanguage: "zh" });
var canEnableTranslation = !!browser.Translator;
var pendingLanguages = /* @__PURE__ */ new Set();
var enableListeners = /* @__PURE__ */ new Set();
function notify() {
  for (const listener of enableListeners) listener();
}
async function languageOf(text, hint) {
  if (hint && !/^zh(?:-|$)/i.test(hint)) return hint;
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(text)) return "ja";
  if (/\p{Script=Hangul}/u.test(text)) return "ko";
  if (browser.LanguageDetector) {
    detector ??= browser.LanguageDetector.availability().then((state) => state === "available" ? browser.LanguageDetector.create() : null).catch(() => null);
    try {
      const hits = await (await detector)?.detect(text.slice(0, 1e3));
      const top = hits?.[0];
      if (top && top.detectedLanguage !== "und" && top.confidence >= 0.6) return top.detectedLanguage;
    } catch {
    }
  }
  if (/\p{Script=Han}/u.test(text)) return "zh";
  return /^[\x00-\x7f]+$/.test(text) ? "en" : "";
}
async function getTranslator(language) {
  const api = browser.Translator;
  if (!api) return null;
  if (!translators.has(language)) {
    translators.set(language, api.availability(pair(language)).then((state) => {
      if (state === "available") return api.create(pair(language));
      if (state === "downloadable" || state === "downloading") {
        pendingLanguages.add(language);
        notify();
      }
      return null;
    }).catch(() => null));
  }
  return translators.get(language);
}
function translateToChinese(text, hint) {
  if (cache2.has(text)) return Promise.resolve(cache2.get(text));
  if (!browser.Translator || !/\p{Letter}/u.test(text) || /^[\w./@-]+$/.test(text.trim())) return Promise.resolve(null);
  const key2 = (hint ?? "") + "\n" + text;
  const existing = pending.get(key2);
  if (existing) return existing;
  const task = (async () => {
    const language = await languageOf(text, hint);
    if (!language || /^zh(?:-|$)/i.test(language)) return null;
    const engine = await getTranslator(language);
    if (!engine) return null;
    const work = queue.then(async () => {
      const translated = await engine.translate(text);
      if (!/\p{Script=Han}/u.test(translated) || translated === text) return null;
      cache2.set(text, translated);
      return translated;
    }).catch(() => null);
    queue = work.then(() => void 0);
    return work;
  })().catch(() => null);
  pending.set(key2, task);
  void task.finally(() => pending.delete(key2));
  return task;
}

// src/webui/theme.ts
function parseRgbChannels(raw) {
  const s2 = raw.trim();
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s2);
  if (hex) {
    const h = hex[1].length === 3 ? hex[1].split("").map((c) => c + c).join("") : hex[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)\s*[, ]\s*(\d+(?:\.\d+)?)/.exec(s2);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  return null;
}
function relativeLuminance([r, g, b]) {
  const lin = (v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.722 * lin(b);
}
function syncHostAccentContrast(doc, target) {
  const win = doc.defaultView;
  if (!win) return;
  const accent = win.getComputedStyle(doc.documentElement).getPropertyValue("--accent");
  const rgb = parseRgbChannels(accent);
  target.style.setProperty(
    "--un-cmp-on-accent",
    rgb && relativeLuminance(rgb) > 0.44 ? "var(--on-accent, #111820)" : "#ffffff"
  );
}
function observeHostTheme(doc, targets, ctx2) {
  const apply = () => {
    for (const el of targets()) syncHostAccentContrast(doc, el);
  };
  apply();
  if (typeof MutationObserver === "undefined") return;
  const observer = new MutationObserver(apply);
  observer.observe(doc.documentElement, {
    attributes: true,
    attributeFilter: ["data-color-mode", "data-theme-scheme", "style"]
  });
  ctx2.own({ dispose: () => observer.disconnect() });
}

// src/webui/compare.ts
var SVG_NS2 = "http://www.w3.org/2000/svg";
function createRelativeBarSvg(doc, value, max) {
  const svg = doc.createElementNS(SVG_NS2, "svg");
  svg.setAttribute("viewBox", "0 0 110 7");
  svg.setAttribute("width", "110");
  svg.setAttribute("height", "7");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "un-cmp-rel-bar");
  const track = doc.createElementNS(SVG_NS2, "rect");
  track.setAttribute("x", "0");
  track.setAttribute("y", "0");
  track.setAttribute("width", "110");
  track.setAttribute("height", "7");
  track.setAttribute("rx", "3.5");
  track.setAttribute("fill", "var(--sheet-3)");
  svg.append(track);
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  if (ratio > 0) {
    const fill = doc.createElementNS(SVG_NS2, "rect");
    fill.setAttribute("x", "0");
    fill.setAttribute("y", "0");
    fill.setAttribute("width", String(Math.max(5, Math.round(ratio * 110))));
    fill.setAttribute("height", "7");
    fill.setAttribute("rx", "3.5");
    fill.setAttribute("fill", "var(--accent)");
    svg.append(fill);
  }
  return svg;
}
function openCompareDrawer(ctx2, services, packages, callbacks) {
  const doc = ctx2.root.ownerDocument;
  const s2 = services.getStrings();
  const platform = services.getPlatform();
  const formatNum = new Intl.NumberFormat(s2.locale);
  const drawerAc = new AbortController();
  ctx2.signal.addEventListener("abort", () => drawerAc.abort(), { once: true, signal: drawerAc.signal });
  const signal2 = drawerAc.signal;
  const compared = compareCandidates([...packages], platform);
  const byId = new Map(compared.map((entry) => [entry.id, entry]));
  const maxDownloads = Math.max(0, ...packages.map((p) => p.score.downloads ?? 0));
  const wrap = ctx2.ui.h("div", "un-cmp-drawer un-cmp-compare-drawer");
  syncHostAccentContrast(doc, wrap);
  let handle = null;
  const close = () => {
    drawerAc.abort();
    handle?.dispose();
  };
  const scrollWrap = ctx2.ui.h("div", "un-cmp-matrix-scroll");
  const table = ctx2.ui.h("table", "un-cmp-matrix");
  const thead = ctx2.ui.h("thead");
  const headRow = ctx2.ui.h("tr");
  headRow.append(ctx2.ui.h("th", "un-cmp-matrix-corner", ""));
  for (const pkg of packages) {
    const th = ctx2.ui.h("th", "un-cmp-matrix-colhead");
    const colCard = ctx2.ui.h("div", "un-cmp-matrix-pkg");
    const top = ctx2.ui.h("div", "un-cmp-matrix-pkg-top");
    const iconBox = ctx2.ui.h("div", "un-cmp-matrix-icon");
    const sec = classifyPackage(pkg);
    iconBox.dataset.tone = CATEGORY_META[sec].tone;
    packageIcon(ctx2, iconBox, pkg);
    const nameWrap = ctx2.ui.h("div", "un-cmp-matrix-namewrap");
    const nameBtn = ctx2.ui.h("button", "un-cmp-matrix-name", pkg.name);
    nameBtn.type = "button";
    nameBtn.addEventListener("click", () => {
      close();
      callbacks.onOpenDetail(byId.get(pkg.id) ?? receipt(pkg, platform));
    }, { signal: signal2 });
    nameWrap.append(nameBtn, ctx2.ui.h("code", "un-cmp-ver un-cmp-num", `v${pkg.version}`));
    const rmBtn = ctx2.ui.h("button", "un-cmp-matrix-rm");
    rmBtn.type = "button";
    rmBtn.title = s2.compareClear;
    rmBtn.setAttribute("aria-label", `${s2.compareClear} ${pkg.name}`);
    rmBtn.append(svgIcon(doc, "x-circle", 14));
    rmBtn.addEventListener("click", () => {
      callbacks.onRemoveFromCompare(pkg.id);
      close();
    }, { signal: signal2 });
    top.append(iconBox, nameWrap, rmBtn);
    colCard.append(top);
    const acts = ctx2.ui.h("div", "un-cmp-matrix-acts");
    if (services.canInstall && isInstallableKind(pkg.kind)) {
      const done = services.isInstalled(pkg.id, pkg.version);
      const instBtn = ctx2.ui.button(done ? s2.installedLabel : s2.installToCoo, {
        variant: "primary",
        size: "sm",
        onClick: async () => {
          const entry = byId.get(pkg.id) ?? receipt(pkg, platform);
          const ok = await services.installPackage(entry, pkg.version, instBtn);
          if (ok && !signal2.aborted) {
            instBtn.textContent = s2.installedLabel;
            instBtn.disabled = true;
            callbacks.onInstalledChange();
          }
        }
      });
      if (done) instBtn.disabled = true;
      acts.append(instBtn);
    }
    colCard.append(acts);
    th.append(colCard);
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);
  const tbody = ctx2.ui.h("tbody");
  const addMatrixRow = (label2, renderCell) => {
    const tr = ctx2.ui.h("tr");
    tr.append(ctx2.ui.h("th", "un-cmp-matrix-rowhead", label2));
    for (const pkg of packages) {
      const td = ctx2.ui.h("td", "un-cmp-matrix-cell");
      td.append(renderCell(pkg));
      tr.append(td);
    }
    tbody.append(tr);
  };
  const zh2 = s2.lang === "zh" || s2.lang === "zh-Hant";
  const label = (chinese, english2) => zh2 ? chinese : english2;
  const purpose = callbacks.mode === "purpose" ? sharedPurpose(packages) : null;
  const qqRows = [
    ["QQ \u7FA4\u804A\u63A5\u5165", "QQ group chat"],
    ["\u8BED\u97F3\u8F6C\u5199", "Transcription"],
    ["QQ \u7FA4\u6D88\u606F\u6574\u7406", "Message organization"],
    ["QQ \u804A\u5929\u5386\u53F2", "Chat history"],
    ["QQ \u5408\u5E76\u8F6C\u53D1", "Merged forwards"]
  ];
  const rows = callbacks.mode === "qq" ? qqRows : purpose?.rows.map((name) => [name, name]) ?? [];
  if (rows.length) {
    const evidence = new Map(packages.map((pkg) => [pkg.id, callbacks.mode === "qq" ? new Set(discoveryEvidence(pkg).map((feature) => feature.label)) : purposeFacts(pkg)]));
    for (const [name, en2] of rows) {
      addMatrixRow(label(name, en2), (pkg) => {
        const declared = evidence.get(pkg.id)?.has(name);
        return ctx2.ui.h(
          "span",
          declared ? "un-cmp-sem-pill is-ok" : "un-cmp-muted",
          declared ? label("\u6709\u516C\u5F00\u58F0\u660E", "Declared") : label("\u672A\u627E\u5230\u58F0\u660E", "No declaration found")
        );
      });
    }
  }
  addMatrixRow(label("\u63A5\u5165\u8981\u6C42", "Setup requirements"), (pkg) => {
    const requirements = pkg.setup.map((item) => item.label);
    return ctx2.ui.h(
      "span",
      requirements.length ? null : "un-cmp-muted",
      requirements.length ? requirements.join(" \xB7 ") : label("\u672A\u627E\u5230\u63A5\u5165\u8BF4\u660E", "No setup notes found")
    );
  });
  addMatrixRow(s2.compareRowCategory, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-stack");
    const sec = classifyPackage(pkg);
    const meta = CATEGORY_META[sec];
    const pill = ctx2.ui.h("span", "un-cmp-tone-pill");
    pill.dataset.tone = meta.tone;
    pill.append(svgIcon(doc, meta.icon, 13), ctx2.ui.h("span", null, s2.categoryNames[sec]));
    cell.append(pill);
    if (pkg.score.official) cell.append(ctx2.ui.pill(s2.officialPill, "on"));
    if (pkg.score.certified) cell.append(ctx2.ui.pill(s2.certifiedPill, "on"));
    return cell;
  });
  addMatrixRow(s2.compareRowOs, (pkg) => {
    const compat = resolveOsCompat(pkg, platform);
    const lbl = formatOsLabel(compat, s2);
    if (!compat.allowed) {
      return ctx2.ui.h("span", "un-cmp-sem-pill is-danger", `${s2.osIncompatibleTag} \xB7 ${lbl}`);
    }
    return ctx2.ui.h("span", compat.restricted ? "un-cmp-sem-pill is-warn" : "un-cmp-sem-pill is-ok", lbl);
  });
  addMatrixRow(s2.compareRowDownloads, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-col");
    const dl = pkg.score.downloads;
    cell.append(ctx2.ui.h("strong", "un-cmp-num", dl != null ? formatNum.format(dl) : "\u2014"));
    if (dl != null && maxDownloads > 0) {
      cell.append(createRelativeBarSvg(doc, dl, maxDownloads));
    }
    return cell;
  });
  addMatrixRow(s2.compareRowCommunity, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-num un-cmp-muted", s2.votesMeta(pkg.score.up, pkg.score.down, pkg.metadata?.comments ?? 0));
    return cell;
  });
  addMatrixRow(s2.compareRowContext, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-col");
    const fp = summarizeContext(pkg);
    const tierText = fp.tier === "light" ? s2.contextLight : fp.tier === "medium" ? s2.contextMedium : fp.tier === "heavy" ? s2.contextHeavy : "\u2014";
    const toneCls = fp.tier === "light" ? "is-ok" : fp.tier === "heavy" ? "is-warn" : "";
    const line = ctx2.ui.h("div", "un-cmp-cell-stack");
    line.append(ctx2.ui.h("span", `un-cmp-sem-pill ${toneCls}`.trim(), tierText));
    if (fp.tools != null) {
      line.append(ctx2.ui.h("span", "un-cmp-muted un-cmp-num", s2.toolsCountValue(fp.tools)));
    }
    cell.append(line);
    return cell;
  });
  addMatrixRow(s2.compareRowTags, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-stack");
    const tags = extractOfficialTags(pkg);
    if (!tags.length) {
      cell.append(ctx2.ui.h("span", "un-cmp-muted", "\u2014"));
      return cell;
    }
    for (const tag of tags) {
      const cls = tag.severity === "ok" ? "is-ok" : tag.severity === "warn" ? "is-warn" : tag.severity === "danger" ? "is-danger" : "";
      cell.append(ctx2.ui.h("span", `un-cmp-sem-pill ${cls}`.trim(), s2.officialTagLabels[tag.id] ?? tag.id));
    }
    return cell;
  });
  if (compared.some((entry) => entry.relative?.features.length)) addMatrixRow(s2.compareRowUnique, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-stack");
    const entry = byId.get(pkg.id);
    const feats = entry?.relative?.features ?? [];
    if (!feats.length) {
      cell.append(ctx2.ui.h("span", "un-cmp-muted", label("\u672A\u68C0\u51FA\u76F8\u5BF9\u5DEE\u5F02", "No distinct capability found")));
      return cell;
    }
    for (const feat of feats.slice(0, 4)) {
      cell.append(ctx2.ui.chip(s2.plainFeatures[feat.label] ?? feat.label, "accent"));
    }
    return cell;
  });
  addMatrixRow(s2.compareRowMeta, (pkg) => {
    const cell = ctx2.ui.h("div", "un-cmp-cell-col un-cmp-muted un-cmp-num");
    const author = authorOf(pkg) || "\u2014";
    const updated = pkg.metadata?.published?.slice(0, 10) ?? "\u2014";
    cell.append(ctx2.ui.h("span", null, author), ctx2.ui.h("span", null, updated));
    return cell;
  });
  table.append(tbody);
  scrollWrap.append(table);
  wrap.append(
    ctx2.ui.h("p", "un-cmp-muted", rows.length ? label(
      "\u5148\u770B\u7528\u9014\u80FD\u529B\uFF0C\u518D\u770B\u5E73\u53F0\u548C\u63A5\u5165\u8981\u6C42\u3002\u672A\u627E\u5230\u58F0\u660E\u8868\u793A\u76EE\u5F55\u8D44\u6599\u4E0D\u8DB3\u3002",
      "Compare declared capabilities first, then platform and setup details."
    ) : label("\u5E76\u6392\u67E5\u770B\u6240\u9009\u6269\u5C55\u7684\u5E73\u53F0\u3001\u63A5\u5165\u8981\u6C42\u3001\u7528\u91CF\u548C\u793E\u533A\u4FE1\u606F\u3002", "Compare platform, setup, usage, and community information.")),
    scrollWrap
  );
  const title = callbacks.mode === "qq" ? label("QQ \u7528\u9014\u5BF9\u6BD4", "Compare QQ capabilities") : purpose ? label(`${purpose.title}\u7528\u9014\u5BF9\u6BD4`, `Compare ${purpose.titleEn} capabilities`) : s2.compareDrawerTitle;
  handle = ctx2.ui.drawer(title, wrap);
  return { handle, rootEl: wrap };
}

// src/webui/detail.ts
function openExtensionDrawer(ctx2, services, item, callbacks) {
  const doc = ctx2.root.ownerDocument;
  const s2 = services.getStrings();
  const isZh = services.isZh();
  const catalog = services.getCatalog();
  const platform = services.getPlatform();
  const rawPkg = catalog?.packages.find((p) => p.id === item.id);
  const formatNum = new Intl.NumberFormat(s2.locale);
  const drawerAc = new AbortController();
  ctx2.signal.addEventListener("abort", () => drawerAc.abort(), { once: true, signal: drawerAc.signal });
  const signal2 = drawerAc.signal;
  const wrap = ctx2.ui.h("div", "un-cmp-drawer");
  syncHostAccentContrast(doc, wrap);
  let drawerHandle = null;
  const closeDrawer = () => {
    drawerAc.abort();
    drawerHandle?.dispose();
  };
  const sec = rawPkg ? classifyPackage(rawPkg) : "daily";
  const secMeta = CATEGORY_META[sec];
  const osCompat = rawPkg ? resolveOsCompat(rawPkg, platform) : { allowed: item.compatibility.allowed, restricted: !item.compatibility.allowed, included: null, excluded: [] };
  const osText = formatOsLabel(osCompat, s2);
  const contextFp = rawPkg ? summarizeContext(rawPkg) : { tier: null, chars: item.context.chars, tools: item.context.tools };
  const heroRow = ctx2.ui.h("div", "un-cmp-drawer-head");
  const iconBox = ctx2.ui.h("div", "un-cmp-drawer-icon");
  iconBox.dataset.tone = secMeta.tone;
  iconBox.setAttribute("aria-hidden", "true");
  packageIcon(ctx2, iconBox, item);
  const ident = ctx2.ui.h("div", "un-cmp-drawer-ident");
  const idRow = ctx2.ui.h("div", "un-cmp-drawer-idrow");
  idRow.append(
    ctx2.ui.h("code", "un-cmp-pkg-code un-cmp-num", `${item.id}@${item.version}`),
    ctx2.ui.copyButton(item.id, { size: "sm", okText: s2.copiedPackageId(item.id) })
  );
  const catPill = ctx2.ui.h("span", "un-cmp-tone-pill");
  catPill.dataset.tone = secMeta.tone;
  catPill.append(svgIcon(doc, secMeta.icon, 12), ctx2.ui.h("span", null, s2.categoryNames[sec]));
  idRow.append(catPill);
  if (rawPkg?.kind) idRow.append(ctx2.ui.pill(s2.kindLabels[rawPkg.kind] ?? rawPkg.kind, "plain"));
  if (item.score.official) idRow.append(ctx2.ui.pill(s2.officialPill, "on"));
  if (item.score.certified) idRow.append(ctx2.ui.pill(s2.certifiedPill, "on"));
  ident.append(idRow);
  const actionRow = ctx2.ui.h("div", "un-cmp-drawer-actions");
  const deprecated = item.signals.some((sg) => sg.label === "\u5DF2\u5F03\u7528");
  const replacementSig = item.signals.find((sg) => sg.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
  const replacementPkg = replacementSig && catalog?.packages.find((p) => p.id === replacementSig.evidence && p.id !== item.id);
  if (deprecated || replacementSig) {
    if (replacementPkg) {
      const repBtn = ctx2.ui.button(s2.viewReplacement, {
        variant: "primary",
        size: "sm",
        onClick: () => {
          closeDrawer();
          callbacks.onOpenExtension(receipt(replacementPkg, platform));
        }
      });
      repBtn.title = replacementPkg.name;
      actionRow.append(repBtn);
    }
  } else if (services.canInstall && isInstallableKind(rawPkg?.kind)) {
    const alreadyInstalled = services.isInstalled(item.id, item.version);
    const installBtn = ctx2.ui.button(alreadyInstalled ? s2.installedLabel : s2.installToCoo, {
      variant: "primary",
      size: "sm",
      onClick: async () => {
        const ok = await services.installPackage(item, item.version, installBtn);
        if (ok && !signal2.aborted) {
          installBtn.textContent = s2.installedLabel;
          installBtn.disabled = true;
          callbacks.onInstalledChange();
        }
      }
    });
    if (alreadyInstalled) installBtn.disabled = true;
    actionRow.append(installBtn);
  }
  actionRow.append(callbacks.libraryControls(item));
  if (rawPkg) {
    const compareBtn = ctx2.ui.button("", { size: "sm" });
    compareBtn.classList.add("un-cmp-drawer-cmp-btn");
    const syncCmpBtn = () => {
      const selected = callbacks.isInCompare(item.id);
      compareBtn.classList.toggle("is-active", selected);
      compareBtn.replaceChildren(
        svgIcon(doc, selected ? "check" : "scales", 14),
        ctx2.ui.h("span", null, selected ? s2.inCompare : s2.addToCompare)
      );
    };
    syncCmpBtn();
    compareBtn.addEventListener("click", () => {
      callbacks.onToggleCompare(item.id);
      syncCmpBtn();
    }, { signal: signal2 });
    actionRow.append(compareBtn);
  }
  const extLinks = ctx2.ui.h("div", "un-cmp-drawer-links");
  extLinks.append(
    externalLink(ctx2, "npm", item.sources.npm, { cls: "un-cmp-link-pill", icon: "arrow-square-out" }),
    externalLink(ctx2, s2.linkOfficialDescribe, item.sources.market, { cls: "un-cmp-link-pill", icon: "arrow-square-out" })
  );
  if (item.metadata?.repository && isSafeHttpsUrl(item.metadata.repository)) {
    extLinks.append(externalLink(ctx2, s2.sourceRepoLink, item.metadata.repository, { cls: "un-cmp-link-pill", icon: "arrow-square-out" }));
  }
  if (item.sources.changelog) {
    extLinks.append(externalLink(ctx2, s2.linkChangelog, item.sources.changelog, { cls: "un-cmp-link-pill", icon: "arrow-square-out" }));
  }
  const reportHref = conflictReportUrl(item, platform);
  if (reportHref) {
    extLinks.append(externalLink(ctx2, s2.reportIssue, reportHref, { cls: "un-cmp-link-pill", icon: "warning" }));
  }
  ident.append(actionRow, extLinks);
  heroRow.append(iconBox, ident);
  wrap.append(heroRow);
  const factGrid = ctx2.ui.h("div", "un-cmp-fact-grid");
  const addFact = (label, value, tone) => {
    const tile = ctx2.ui.h("div", "un-cmp-fact-tile");
    tile.append(
      ctx2.ui.h("div", "un-cmp-fact-k", label),
      ctx2.ui.h("div", `un-cmp-fact-v un-cmp-num${tone ? ` is-${tone}` : ""}`, value)
    );
    factGrid.append(tile);
  };
  addFact(
    s2.metricDownloads,
    item.score.downloads != null ? formatNum.format(item.score.downloads) : "\u2014",
    (item.score.downloads ?? 0) > 0 ? "accent" : void 0
  );
  addFact(
    s2.metricTools,
    contextFp.tools != null ? s2.toolsCountValue(contextFp.tools) : "\u2014"
  );
  addFact(
    s2.metricContext,
    contextFp.tier === "light" ? s2.contextLight : contextFp.tier === "medium" ? s2.contextMedium : contextFp.tier === "heavy" ? s2.contextHeavy : "\u2014",
    contextFp.tier === "light" ? "ok" : contextFp.tier === "heavy" ? "warn" : void 0
  );
  addFact(
    s2.metricPlatform,
    osText,
    !osCompat.allowed ? "danger" : osCompat.restricted ? "warn" : "ok"
  );
  wrap.append(factGrid);
  const { toolTokens, envPromptTokens } = rawPkg?.context ?? {};
  if (toolTokens != null && envPromptTokens != null) {
    wrap.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u5B98\u65B9\u4F30\u7B97 \xB7 \u5DE5\u5177\u5B9A\u4E49 " + toolTokens + " + \u73AF\u5883\u63D0\u793A\u8BCD " + envPromptTokens + " \u2248 " + (toolTokens + envPromptTokens) + " tokens\u3002\u5B9E\u9645\u7528\u91CF\u7531\u5BBF\u4E3B\u548C\u6A21\u578B\u51B3\u5B9A\u3002" : "Estimated \xB7 Tools " + toolTokens + " + environment prompt " + envPromptTokens + " \u2248 " + (toolTokens + envPromptTokens) + " tokens. Actual use varies."));
  }
  const k = rawPkg?.knowledge;
  if (k && k.version === item.version) {
    const details = ctx2.ui.h("details", "un-cmp-desc");
    details.append(ctx2.ui.h("summary", "", isZh ? "\u80FD\u529B\u4F9D\u636E\u4E0E\u4F7F\u7528\u524D\u63D0" : "Capabilities and prerequisites"));
    const note = (text) => details.append(ctx2.ui.h("p", "un-cmp-muted", text));
    if (rawPkg?.sync && !rawPkg.sync.detail) note(isZh ? "\u5F53\u524D\u7248\u672C\u8BE6\u60C5\u6682\u672A\u6838\u5B9E\uFF0C\u6307\u5357\u9488\u4F1A\u81EA\u52A8\u91CD\u8BD5\u3002" : "Version details pending. Compass will retry automatically.");
    if (rawPkg?.sync && !rawPkg.sync.docs) note(isZh ? "\u5C1A\u672A\u6838\u5BF9\u5230\u540C\u7248 README\uFF0C\u5DF2\u4FDD\u7559\u5176\u4ED6\u53EF\u7528\u8D44\u6599\u3002" : "No matching README yet. Other verified sources are retained.");
    if (!k.actions.length && k.overview) note((isZh ? "\u5E02\u573A\u7B80\u4ECB \xB7 " : "Listing \xB7 ") + k.overview);
    if (k.state === "declared" && !k.actions.length) note(isZh ? "\u5DE5\u5177\u58F0\u660E\u8F83\u957F\uFF0C\u8BF7\u67E5\u9605\u5B8C\u6574\u8BF4\u660E\u3002" : "See full tool declarations.");
    if (k.state !== "declared") note(k.state === "empty" ? isZh ? "\u8BE5\u7248\u6CA1\u6709\u58F0\u660E\u5DE5\u5177\uFF0C\u4ECD\u53EF\u80FD\u901A\u8FC7\u4E8B\u4EF6\u6216\u754C\u9762\u5DE5\u4F5C\u3002" : "No declared tools. Events or UI may still apply." : isZh ? "\u5DE5\u5177\u58F0\u660E\u5C1A\u672A\u53D6\u5F97\u3002" : "Tool declarations unavailable.");
    for (const a of k.actions) note(a.tool + " \xB7 " + a.text);
    if (rawPkg?.events?.length) note((isZh ? "\u58F0\u660E\u4E8B\u4EF6 \xB7 " : "Events \xB7 ") + rawPkg.events.slice(0, 5).join(" / "));
    for (const hint of k.hints) note((isZh ? "README \u7EBF\u7D22\uFF0C\u7248\u672C\u5F85\u6838\u5B9E" : "Unverified README hint") + " L" + hint.line + " \xB7 " + hint.text);
    note(isZh ? "\u4F5C\u8005\u58F0\u660E\u4E0D\u80FD\u8BC1\u660E\u5F53\u524D\u5DF2\u542F\u7528\u6216\u80FD\u81EA\u52A8\u8054\u52A8\u3002" : "Declarations do not verify activation or interoperability.");
    wrap.append(details);
  }
  const subInfo = ctx2.ui.h("div", "un-cmp-drawer-subinfo");
  const authorName = authorOf(item);
  if (authorName) {
    const authorBtn = ctx2.ui.h("button", "un-cmp-author-btn");
    authorBtn.type = "button";
    authorBtn.append(svgIcon(doc, "user", 13), ctx2.ui.h("span", null, authorName));
    authorBtn.addEventListener("click", () => {
      closeDrawer();
      callbacks.onOpenAuthor(authorName);
    }, { signal: signal2 });
    subInfo.append(authorBtn);
  }
  const pubDate = item.metadata?.published?.slice(0, 10);
  if (pubDate) subInfo.append(ctx2.ui.h("span", "un-cmp-muted un-cmp-num", `${s2.fieldPublished} ${pubDate}`));
  if (item.score.up + item.score.down > 0 || (item.metadata?.comments ?? 0) > 0) {
    subInfo.append(ctx2.ui.h("span", "un-cmp-muted un-cmp-num", s2.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? 0)));
  }
  if (subInfo.children.length > 0) wrap.append(subInfo);
  const alertsWrap = ctx2.ui.h("div", "un-cmp-drawer-alerts");
  if (deprecated || replacementSig) {
    const line = ctx2.ui.h("div", "un-cmp-alert is-danger");
    line.append(
      svgIcon(doc, "warning", 15, "un-cmp-ico"),
      ctx2.ui.h("span", null, (deprecated ? s2.deprecatedPill : s2.supersededPill) + (replacementSig ? ` \xB7 ${s2.replacementPrefix(replacementSig.evidence)}` : ""))
    );
    alertsWrap.append(line);
  }
  if (!osCompat.allowed) {
    const line = ctx2.ui.h("div", "un-cmp-alert is-danger");
    line.append(svgIcon(doc, "warning", 15, "un-cmp-ico"), ctx2.ui.h("span", null, `${s2.osIncompatibleTag} \xB7 ${osText}`));
    alertsWrap.append(line);
  }
  for (const sg of item.signals) {
    if (sg.label === "\u5DF2\u5F03\u7528" || sg.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3") continue;
    const row = ctx2.ui.h("div", sg.penalty ? "un-cmp-alert is-danger" : "un-cmp-alert is-info");
    if (sg.penalty) row.append(svgIcon(doc, "warning", 15, "un-cmp-ico"));
    row.append(ctx2.ui.h("span", null, `${sg.label} \xB7 ${sg.evidence}`));
    alertsWrap.append(row);
  }
  if (alertsWrap.children.length > 0) wrap.append(alertsWrap);
  const officialTags = rawPkg ? extractOfficialTags(rawPkg) : [];
  if (officialTags.length > 0) {
    const tagRow = ctx2.ui.h("div", "un-cmp-chip-row");
    for (const tag of officialTags) {
      const cls = tag.severity === "ok" ? "is-ok" : tag.severity === "warn" ? "is-warn" : tag.severity === "danger" ? "is-danger" : "";
      tagRow.append(ctx2.ui.h("span", `un-cmp-sem-pill ${cls}`.trim(), s2.officialTagLabels[tag.id] ?? tag.id));
    }
    wrap.append(tagRow);
  }
  if (item.description) {
    const descBox = ctx2.ui.h("div", "un-cmp-drawer-desc");
    descBox.append(ctx2.ui.h("p", "un-cmp-desc-body", item.description));
    if (isZh && !item.descriptionLanguage?.startsWith("zh")) {
      void translateToChinese(item.description, item.descriptionLanguage).then((translated) => {
        if (signal2.aborted || !translated) return;
        descBox.replaceChildren(
          ctx2.ui.h("div", "un-cmp-desc-note", s2.zhTranslationLabel),
          ctx2.ui.h("p", "un-cmp-desc-body", translated)
        );
        const orig = ctx2.ui.h("details", "un-cmp-inline-fold");
        orig.append(ctx2.ui.h("summary", null, s2.viewOriginal), ctx2.ui.h("p", "un-cmp-desc-body is-orig", item.description));
        descBox.append(orig);
      });
    }
    wrap.append(descBox);
  }
  const exhibit = rawPkg ? exhibits([rawPkg], callbacks.showcase)[0] : void 0;
  const media2 = showcaseCopy(s2.lang);
  if (exhibit?.submission) {
    const { headline, summary, video } = exhibit.submission;
    wrap.append(ctx2.ui.section(media2.creator, headline), ctx2.ui.h("p", "un-cmp-desc-body", summary));
    if (video) wrap.append(videoAction(ctx2, media2, item.name, video));
  }
  const screenshots = exhibit?.images ?? [];
  if (screenshots.length > 0) {
    wrap.append(ctx2.ui.section(s2.screenshotsHeading, s2.zoomScreenshotTip));
    const gallery = ctx2.ui.h("div", "un-cmp-gallery");
    for (const [index, original] of screenshots.entries()) {
      const src = pictureSrc(ctx2, original);
      if (!src) continue;
      const btn = ctx2.ui.h("button", "un-cmp-shot-btn");
      btn.type = "button";
      btn.title = s2.zoomScreenshotTip;
      btn.setAttribute("aria-label", s2.screenshotAlt(item.name));
      const img = ctx2.ui.h("img", "un-cmp-shot-img");
      img.src = src;
      img.referrerPolicy = "no-referrer";
      img.alt = s2.screenshotAlt(item.name);
      img.loading = "lazy";
      img.addEventListener("error", () => btn.remove(), { once: true, signal: signal2 });
      btn.addEventListener("click", () => openPhotos(ctx2, media2, item.name, screenshots, index), { signal: signal2 });
      btn.append(img);
      gallery.append(btn);
    }
    wrap.append(gallery);
  }
  const declaredTools = rawPkg?.tools ?? [];
  if (declaredTools.length > 0) {
    const toolsFold = ctx2.ui.h("details", "un-cmp-fold");
    toolsFold.append(ctx2.ui.h("summary", null, s2.declaredToolsHeading(declaredTools.length)));
    const toolsBody = ctx2.ui.h("div", "un-cmp-fold-body un-cmp-tools-list");
    for (const t of declaredTools) {
      const row = ctx2.ui.h("div", "un-cmp-tool-row");
      row.append(
        ctx2.ui.h("code", "un-cmp-tool-tag", t.name),
        ctx2.ui.h("span", "un-cmp-muted", t.description)
      );
      toolsBody.append(row);
    }
    toolsFold.append(toolsBody);
    wrap.append(toolsFold);
  }
  wrap.append(buildDiscussionFold(ctx2, services, item, signal2));
  wrap.append(buildMetaAndReleasesFold(ctx2, services, item, rawPkg, osText, signal2, callbacks));
  drawerHandle = ctx2.ui.drawer(item.name, wrap);
  const dialog = wrap.closest('[role="dialog"]');
  if (dialog?.parentElement) {
    const observer = new MutationObserver(() => {
      if (dialog.isConnected) return;
      drawerAc.abort();
      if (!ctx2.signal.aborted) callbacks.onDismiss?.();
    });
    observer.observe(dialog.parentElement, { childList: true });
    signal2.addEventListener("abort", () => observer.disconnect(), { once: true });
  }
  return { handle: { dispose: closeDrawer }, rootEl: wrap };
}
function buildMetaAndReleasesFold(ctx2, services, item, rawPkg, osText, signal2, callbacks) {
  const s2 = services.getStrings();
  const platform = services.getPlatform();
  const installable = services.canInstall && isInstallableKind(rawPkg?.kind);
  const meta = item.metadata;
  const fold = ctx2.ui.h("details", "un-cmp-fold");
  fold.append(ctx2.ui.h("summary", null, s2.moreMetaAndReleases));
  const body = ctx2.ui.h("div", "un-cmp-fold-body");
  const kvRows = [
    { k: s2.fieldVersion, v: item.version },
    { k: s2.fieldSystem, v: osText },
    { k: s2.fieldPublished, v: meta?.published?.slice(0, 10) ?? "\u2014" },
    { k: s2.fieldCreated, v: meta?.created?.slice(0, 10) ?? "\u2014" },
    { k: s2.fieldLicense, v: meta?.license ?? "\u2014" },
    { k: s2.fieldUnpackedSize, v: meta?.bytes != null ? ctx2.ui.fmt.bytes(meta.bytes) : "\u2014" },
    { k: s2.fieldNode, v: meta?.node ?? "\u2014" },
    { k: s2.fieldMaintainers, v: meta?.maintainers?.join(s2.listSeparator) || "\u2014" },
    { k: s2.fieldDependencies, v: meta?.dependencies ? meta.dependencies.join(s2.listSeparator) || s2.noneValue : "\u2014" }
  ];
  body.append(ctx2.ui.kv(kvRows));
  if (isValidNpmArchive(item.sources.archive)) {
    const dlBar = ctx2.ui.h("div", "un-cmp-drawer-actions");
    const dlBtn = ctx2.ui.button(s2.downloadExtension, {
      size: "sm",
      onClick: () => {
        void services.downloadArchive(item.sources.archive, dlBtn);
      }
    });
    dlBar.append(dlBtn);
    body.append(dlBar);
  }
  const relWrap = ctx2.ui.h("div", "un-cmp-rel-section");
  body.append(relWrap);
  fold.append(body);
  let loaded = false;
  let reqSeq = 0;
  const renderRelease = (rel) => {
    const row = ctx2.ui.h("div", "un-cmp-release-row");
    const info = ctx2.ui.h("div", "un-cmp-release-info");
    const top = ctx2.ui.h("div", "un-cmp-release-top");
    top.append(
      ctx2.ui.h("code", "un-cmp-num", rel.version),
      ctx2.ui.h("span", "un-cmp-muted un-cmp-num", rel.date?.slice(0, 10) ?? s2.releaseDatePending)
    );
    if (rel.version === item.version) top.append(ctx2.ui.pill(s2.currentIndexedVersion, "on"));
    if (rel.prerelease) top.append(ctx2.ui.pill(s2.prereleaseTag, "off"));
    const sys = resolveOsCompat({ os: rel.os, implicitWinOnly: false }, platform);
    const contract = rel.contract === "matches" ? s2.contractMatches : rel.contract === "mismatch" ? s2.contractMismatch : s2.contractPending;
    const platformLabel = rel.version === item.version ? formatOsLabel(sys, s2) : services.isZh() ? "\u8BE5\u7248\u672C\u5E73\u53F0\u5F85\u6838\u5B9E" : "Platform unverified for this version";
    info.append(top, ctx2.ui.h("div", "un-cmp-muted", `${platformLabel} \xB7 ${contract}`));
    if (rel.deprecated) info.append(ctx2.ui.h("div", "un-cmp-alert is-danger", s2.npmDeprecatedPrefix(rel.deprecated)));
    row.append(info);
    const blocked = Boolean(rel.deprecated) || rel.contract === "mismatch" || rel.version === item.version && item.signals.some((sg) => sg.label === "\u5DF2\u5F03\u7528" || sg.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
    if (!blocked) {
      const acts = ctx2.ui.h("div", "un-cmp-release-acts");
      if (installable) {
        const done = services.isInstalled(item.id, rel.version);
        const btn = ctx2.ui.button(done ? s2.installedLabel : s2.installToCoo, {
          size: "sm",
          onClick: async () => {
            const ok = await services.installPackage(item, rel.version, btn);
            if (ok && !signal2.aborted) {
              btn.textContent = s2.installedLabel;
              btn.disabled = true;
              callbacks.onInstalledChange();
            }
          }
        });
        if (done) btn.disabled = true;
        acts.append(btn);
      }
      if (isValidNpmArchive(rel.archive)) {
        const dlBtn = ctx2.ui.button(s2.downloadThisVersion, {
          size: "sm",
          onClick: () => {
            void services.downloadArchive(rel.archive, dlBtn);
          }
        });
        acts.append(dlBtn);
      }
      if (acts.children.length > 0) row.append(acts);
    }
    return row;
  };
  fold.addEventListener("toggle", async () => {
    if (!fold.open || loaded) return;
    loaded = true;
    const seq = ++reqSeq;
    relWrap.replaceChildren(ctx2.ui.section(s2.releaseHistoryHeading), ctx2.ui.placeholder(s2.loadingReleases));
    try {
      const releases = await services.loadReleases(item.id, signal2);
      if (signal2.aborted || seq !== reqSeq) return;
      relWrap.replaceChildren(ctx2.ui.section(s2.releaseHistoryHeading, s2.releasesTotalNote(releases.length)));
      if (ctx2.standalone) relWrap.append(ctx2.ui.h("p", "un-cmp-muted", services.isZh() ? "\u5185\u7F6E\u5386\u53F2\u5FEB\u7167\uFF0C\u53EF\u80FD\u4E0D\u542B\u6700\u65B0\u7248\u672C\u3002" : "Bundled history may not include the latest release."));
      if (!releases.length) {
        relWrap.append(ctx2.ui.placeholder(s2.noReleasesInSnapshot));
        return;
      }
      let offset = 0;
      const moreBtn = ctx2.ui.button("", { size: "sm" });
      const appendBatch = () => {
        moreBtn.remove();
        relWrap.append(...releases.slice(offset, offset + 10).map(renderRelease));
        offset += 10;
        if (offset < releases.length) {
          moreBtn.textContent = s2.moreReleases(releases.length - offset);
          relWrap.append(moreBtn);
        }
      };
      moreBtn.addEventListener("click", appendBatch, { signal: signal2 });
      appendBatch();
    } catch {
      if (signal2.aborted || seq !== reqSeq) return;
      loaded = false;
      relWrap.replaceChildren(ctx2.ui.section(s2.releaseHistoryHeading), ctx2.ui.msgline(s2.releasesLoadFailed, true));
    }
  }, { signal: signal2 });
  return fold;
}
function buildDiscussionFold(ctx2, services, item, signal2) {
  const s2 = services.getStrings();
  const fold = ctx2.ui.h("details", "un-cmp-fold");
  const metaText = s2.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? 0);
  fold.append(ctx2.ui.h("summary", null, `${s2.discussionHeading} \xB7 ${metaText}`));
  const body = ctx2.ui.h("div", "un-cmp-fold-body");
  fold.append(body);
  let loaded = false;
  let reqSeq = 0;
  const renderComment = (comment, reply = false) => {
    const row = ctx2.ui.h("article", reply ? "un-cmp-comment is-reply" : "un-cmp-comment");
    const head = ctx2.ui.h("div", "un-cmp-comment-head");
    const author = comment.author?.trim();
    if (author && /^[a-z0-9-]+$/i.test(author)) {
      head.append(externalLink(ctx2, author, `https://github.com/${author}`, { cls: "un-cmp-inline-link" }));
    } else {
      head.append(ctx2.ui.h("strong", null, author || s2.deletedGithubUser));
    }
    if (comment.createdAt) {
      const dt = new Date(comment.createdAt);
      if (!Number.isNaN(dt.getTime())) {
        const timeEl = ctx2.ui.h("time", "un-cmp-muted un-cmp-num", dt.toLocaleString(s2.locale, { dateStyle: "medium", timeStyle: "short" }));
        timeEl.dateTime = comment.createdAt;
        head.append(timeEl);
      }
    }
    row.append(head, ctx2.ui.h("p", "un-cmp-comment-body", comment.body));
    if (!reply && comment.replies?.length) {
      const repliesFold = ctx2.ui.h("details", "un-cmp-inline-fold");
      repliesFold.append(
        ctx2.ui.h("summary", null, s2.repliesSummary(comment.replies.length)),
        ...comment.replies.map((entry) => renderComment(entry, true))
      );
      row.append(repliesFold);
    }
    return row;
  };
  const loadComments = async () => {
    const seq = ++reqSeq;
    body.replaceChildren();
    if (item.sources.discussion) {
      body.append(externalLink(ctx2, s2.openGithubDiscussion, item.sources.discussion, { cls: "un-cmp-link-pill", icon: "arrow-square-out" }));
    }
    const feed = ctx2.ui.h("div", "un-cmp-comment-feed");
    feed.append(ctx2.ui.placeholder(s2.loadingComments));
    body.append(feed);
    try {
      const comments = await services.loadDiscussions(item.id, signal2);
      if (signal2.aborted || seq !== reqSeq) return;
      if (!comments.length) {
        feed.replaceChildren(ctx2.ui.placeholder(s2.noCommentBody));
        return;
      }
      feed.replaceChildren(ctx2.ui.h("div", "un-cmp-muted un-cmp-num", ctx2.standalone ? services.isZh() ? "\u5185\u7F6E\u8BA8\u8BBA\u5FEB\u7167" : "Bundled discussion snapshot" : s2.liveCommentsLabel((/* @__PURE__ */ new Date()).toLocaleString(s2.locale))));
      let offset = 0;
      const moreBtn = ctx2.ui.button("", { size: "sm" });
      const appendBatch = () => {
        moreBtn.remove();
        feed.append(...comments.slice(offset, offset + 5).map((c) => renderComment(c)));
        offset += 5;
        if (offset < comments.length) {
          moreBtn.textContent = s2.moreComments(comments.length - offset);
          feed.append(moreBtn);
        }
      };
      moreBtn.addEventListener("click", appendBatch, { signal: signal2 });
      appendBatch();
    } catch {
      if (signal2.aborted || seq !== reqSeq) return;
      loaded = false;
      const retryBtn = ctx2.ui.button(s2.retryComments, {
        size: "sm",
        onClick: () => {
          loaded = true;
          void loadComments();
        }
      });
      feed.replaceChildren(ctx2.ui.msgline(s2.commentsLoadFailed, true), retryBtn);
    }
  };
  fold.addEventListener("toggle", () => {
    if (!fold.open || loaded) return;
    loaded = true;
    void loadComments();
  }, { signal: signal2 });
  return fold;
}

// src/webui/client.ts
var isDownloadBoard = (board) => board === "hot" || board === "rising";
var SVG_NS3 = "http://www.w3.org/2000/svg";
var PAGE_SIZE_OPTIONS = [12, 24, 36, 60];
var MAX_COMPARE = 4;
function dailyRotationHash(day, id) {
  let hash = 2166136261;
  for (const ch of day + id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}
function clampPageSize(raw) {
  const n = Number(raw);
  return PAGE_SIZE_OPTIONS.includes(n) ? n : 24;
}
function createCompassWatermark(doc) {
  const svg = doc.createElementNS(SVG_NS3, "svg");
  svg.setAttribute("viewBox", "0 0 180 180");
  svg.setAttribute("width", "180");
  svg.setAttribute("height", "180");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "un-cmp-deck-ornament");
  const els = [
    ["circle", { cx: "126", cy: "54", r: "78", "stroke-width": "1", "stroke-dasharray": "3 5" }],
    ["circle", { cx: "126", cy: "54", r: "52", "stroke-width": "1" }],
    ["circle", { cx: "126", cy: "54", r: "24", "stroke-width": "1", opacity: "0.7" }],
    ["path", { d: "M126 6 L133 47 L174 54 L133 61 L126 102 L119 61 L78 54 L119 47 Z", "stroke-width": "1.1" }]
  ];
  for (const [tag, attrs] of els) {
    const node = doc.createElementNS(SVG_NS3, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    svg.append(node);
  }
  return svg;
}
function mountCompass(ctx2) {
  const doc = ctx2.root.ownerDocument;
  const signal2 = ctx2.signal;
  const s2 = getPanelStrings(ctx2.language);
  const formatNum = new Intl.NumberFormat(s2.locale);
  const isZh = s2.lang === "zh" || s2.lang === "zh-Hant";
  let catalog = null;
  let pkgById = /* @__PURE__ */ new Map();
  const issues = ctx2.memo.get(`ranking-issues-v3:${s2.lang}`, {});
  const attempts = {};
  const refreshingIssues = /* @__PURE__ */ new Set();
  const rankingPreviews = {};
  let hostPlatform = detectPlatform(navigator.userAgent);
  let selectedPlatform = ctx2.memo.get("platform", hostPlatform);
  let platformChosen = !!ctx2.memo.get("platform", "");
  let compatibleOnly = ctx2.memo.get("compatibleOnly", true);
  let layoutMode = ctx2.memo.get("layout", "grid") === "list" ? "list" : "grid";
  let pageSize = clampPageSize(ctx2.memo.get("pageSize", 24));
  let browseOrder = ctx2.memo.get("browseOrder", "daily");
  let shuffleSeed;
  let matchOrder = "relevance";
  let officialOnly = false;
  let activeTab = "explore";
  let activeRanking = "hot";
  const rankingQueries = { hot: "", rising: "", picks: "", light: "" };
  let shelf = "all";
  let libraryQuery = "";
  let activeCategory = "all";
  let activeSceneId = "";
  let submittedQuery = "";
  let nextMissCheck = 0;
  const picks = /* @__PURE__ */ new Map();
  const installed = /* @__PURE__ */ new Map();
  let submittedIdea = "";
  let editedIdeaRequirements;
  let selectedAuthor = "";
  let currentPageIdx = 0;
  const compareIds = [];
  let returnFromAuthor = null;
  let activeDrawerHandle = null;
  let activeDrawerRoot = null;
  let refreshing = false;
  const marketStatus = ctx2.ui.h("span", "un-cmp-muted");
  marketStatus.setAttribute("role", "status");
  const services = createCompassServices(
    ctx2,
    () => catalog,
    () => selectedPlatform,
    () => s2
  );
  const root2 = ctx2.ui.h("div", "un-cmp-root");
  root2.dataset.layout = layoutMode;
  ctx2.root.replaceChildren(root2);
  observeHostTheme(doc, () => activeDrawerRoot ? [root2, activeDrawerRoot] : [root2], ctx2);
  const deck = ctx2.ui.h("section", "un-cmp-deck");
  deck.append(createCompassWatermark(doc));
  const deckTop = ctx2.ui.h("div", "un-cmp-deck-top");
  const deckBrand = ctx2.ui.h("div", "un-cmp-deck-brand");
  const crest = ctx2.ui.h("div", "un-cmp-crest");
  crest.setAttribute("aria-hidden", "true");
  crest.append(svgIcon(doc, "compass", 19));
  const books = createLibraryUI(ctx2, s2.lang, () => {
    if (activeTab === "library") renderAll();
    books.sync(root2);
    if (activeDrawerRoot) books.sync(activeDrawerRoot);
    updateBadge();
  });
  doc.defaultView?.addEventListener("focus", () => {
    if (activeTab === "library") void books.load();
  }, { signal: signal2 });
  const ls = books.s;
  const discover = createDiscover(ctx2, {
    open: (pkg) => openDrawerFor(receipt(pkg, selectedPlatform)),
    bookmarks: (pkg) => books.controls(pkg, true),
    redraw: () => {
      if (activeTab === "discover") renderContentOnly();
    }
  });
  const modeSeg = ctx2.ui.segmented(
    [
      { value: "explore", label: s2.tabExplore },
      { value: "discover", label: discover.copy.title },
      { value: "rankings", label: s2.tabRankings },
      { value: "library", label: ls.mine },
      { value: "idea", label: s2.tabIdea }
    ],
    {
      size: "sm",
      value: activeTab,
      onSelect: (val) => {
        activeTab = val === "discover" || val === "rankings" || val === "idea" || val === "library" ? val : "explore";
        if (activeTab === "library") {
          shelf = "all";
          libraryQuery = "";
          void books.load();
        }
        if (activeTab === "rankings") void refreshRankings();
        selectedAuthor = "";
        returnFromAuthor = null;
        currentPageIdx = 0;
        syncSearchBarMode();
        renderAll();
      }
    }
  );
  const badge = ctx2.ui.h("button", "un-cmp-change-count");
  badge.type = "button";
  badge.hidden = true;
  badge.addEventListener("click", () => {
    activeTab = "library";
    modeSeg.setValue(activeTab);
    shelf = "changes";
    libraryQuery = "";
    currentPageIdx = 0;
    selectedAuthor = "";
    returnFromAuthor = null;
    syncSearchBarMode();
    renderAll();
  }, { signal: signal2 });
  function updateBadge() {
    const count = libraryShelves(books.state, pkgById).changes.length;
    badge.hidden = !count;
    badge.textContent = ls.changes + " " + count;
  }
  deckBrand.append(crest, modeSeg.el, badge);
  const deckEnv = ctx2.ui.h("div", "un-cmp-controls");
  const platformSelect = ctx2.ui.select({
    cls: "un-cmp-select-sm",
    value: selectedPlatform,
    options: Object.keys(platforms).map((key2) => ({
      value: key2,
      label: s2.platforms[key2]
    })),
    onChange: (val) => {
      platformChosen = true;
      selectedPlatform = val;
      ctx2.memo.set("platform", selectedPlatform);
      currentPageIdx = 0;
      renderAll();
    }
  });
  platformSelect.title = s2.platformLabel;
  platformSelect.setAttribute("aria-label", s2.platformLabel);
  const compatCheck = ctx2.ui.checkbox(s2.onlyCompatible, {
    checked: compatibleOnly,
    title: s2.onlyCompatibleTip,
    onChange: (checked) => {
      compatibleOnly = checked;
      ctx2.memo.set("compatibleOnly", checked);
      currentPageIdx = 0;
      renderAll();
    }
  });
  const layoutSwitch = ctx2.ui.h("div", "un-cmp-layout-switch");
  layoutSwitch.setAttribute("role", "group");
  layoutSwitch.setAttribute("aria-label", s2.layoutLabel);
  const gridBtn = ctx2.ui.h("button", "un-cmp-layout-btn");
  gridBtn.type = "button";
  gridBtn.title = s2.layoutGrid;
  gridBtn.setAttribute("aria-label", s2.layoutGrid);
  gridBtn.append(svgIcon(doc, "squares-four", 15));
  const listBtn = ctx2.ui.h("button", "un-cmp-layout-btn");
  listBtn.type = "button";
  listBtn.title = s2.layoutList;
  listBtn.setAttribute("aria-label", s2.layoutList);
  listBtn.append(svgIcon(doc, "list-bullets", 15));
  const syncLayoutButtons = () => {
    root2.dataset.layout = layoutMode;
    gridBtn.setAttribute("aria-pressed", String(layoutMode === "grid"));
    listBtn.setAttribute("aria-pressed", String(layoutMode === "list"));
  };
  gridBtn.addEventListener("click", () => {
    if (layoutMode === "grid") return;
    layoutMode = "grid";
    ctx2.memo.set("layout", layoutMode);
    syncLayoutButtons();
  }, { signal: signal2 });
  listBtn.addEventListener("click", () => {
    if (layoutMode === "list") return;
    layoutMode = "list";
    ctx2.memo.set("layout", layoutMode);
    syncLayoutButtons();
  }, { signal: signal2 });
  syncLayoutButtons();
  layoutSwitch.append(gridBtn, listBtn);
  const officialFilter = ctx2.ui.h("button", "un-cmp-qfilter-pill", s2.filterOfficial);
  officialFilter.type = "button";
  officialFilter.addEventListener("click", () => {
    officialOnly = !officialOnly;
    currentPageIdx = 0;
    renderAll();
  }, { signal: signal2 });
  deckEnv.append(platformSelect, compatCheck.el, officialFilter, layoutSwitch);
  const refreshMarket = ctx2.ui.button(isZh ? "\u5237\u65B0\u5E02\u573A" : "Refresh market", {
    size: "sm",
    onClick: () => {
      void loadInitial(true).then(() => refreshRankings());
    }
  });
  if (ctx2.standalone !== "file") deckEnv.append(refreshMarket);
  deckTop.append(deckBrand, deckEnv);
  const searchCapsule = ctx2.ui.h("div", "un-cmp-spotlight");
  const searchIconSlot = ctx2.ui.h("span", "un-cmp-spotlight-ico");
  searchIconSlot.setAttribute("aria-hidden", "true");
  const clearBtn = ctx2.ui.h("button", "un-cmp-clear-btn");
  clearBtn.type = "button";
  clearBtn.hidden = true;
  clearBtn.title = s2.searchClearLabel;
  clearBtn.setAttribute("aria-label", s2.searchClearLabel);
  clearBtn.append(svgIcon(doc, "x-circle", 16));
  const submitPrimaryInput = (raw) => {
    const text = raw.trim();
    selectedAuthor = "";
    returnFromAuthor = null;
    currentPageIdx = 0;
    if (activeTab === "idea") {
      if (text !== submittedIdea) editedIdeaRequirements = void 0;
      submittedIdea = text;
      renderAll();
      return;
    }
    if (activeTab === "discover") {
      discover.search(text);
      renderAll();
      return;
    }
    if (activeTab === "library") {
      libraryQuery = text;
      renderAll();
      return;
    }
    if (activeTab === "rankings") {
      rankingQueries[activeRanking] = text;
      renderAll();
      return;
    }
    activeTab = "explore";
    modeSeg.setValue("explore");
    activeSceneId = "";
    matchOrder = "relevance";
    if (submittedQuery !== text) picks.clear();
    submittedQuery = text;
    if (text) activeCategory = "all";
    const target = catalog && queryPlatform(catalog, text);
    if (target && target !== "unknown") {
      platformChosen = true;
      selectedPlatform = target;
      platformSelect.value = target;
    }
    syncSearchBarMode();
    renderAll();
    if (text && ctx2.standalone !== "file" && !refreshing && Date.now() >= nextMissCheck && contentArea.querySelector(".un-cmp-empty")) {
      nextMissCheck = Date.now() + 6e4;
      void loadInitial(true);
    }
  };
  const searchInput = ctx2.ui.input({
    type: "search",
    cls: "un-cmp-spotlight-input",
    placeholder: s2.searchPlaceholder,
    onInput: (val) => {
      clearBtn.hidden = !val;
      if (!val) {
        if (activeTab === "idea" && submittedIdea) {
          submittedIdea = "";
          editedIdeaRequirements = void 0;
          renderAll();
        } else if (activeTab === "rankings" && rankingQueries[activeRanking]) {
          rankingQueries[activeRanking] = "";
          currentPageIdx = 0;
          renderAll();
        } else if (activeTab === "discover" && discover.query) {
          discover.search("");
          renderAll();
        } else if (activeTab === "library" && libraryQuery) {
          libraryQuery = "";
          currentPageIdx = 0;
          renderAll();
        } else if (activeTab === "explore" && submittedQuery) {
          submittedQuery = "";
          currentPageIdx = 0;
          renderAll();
        }
      }
    },
    onCommit: (val) => submitPrimaryInput(val)
  });
  searchInput.maxLength = 1e3;
  searchInput.setAttribute("aria-label", s2.searchInputLabel);
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.hidden = true;
    if (activeTab === "idea") {
      submittedIdea = "";
      editedIdeaRequirements = void 0;
    } else if (activeTab === "discover") {
      discover.search("");
    } else if (activeTab === "library") {
      libraryQuery = "";
      currentPageIdx = 0;
    } else if (activeTab === "rankings") {
      rankingQueries[activeRanking] = "";
      currentPageIdx = 0;
    } else {
      submittedQuery = "";
      currentPageIdx = 0;
    }
    renderAll();
    searchInput.focus({ preventScroll: true });
  }, { signal: signal2 });
  const searchSubmitBtn = ctx2.ui.button(s2.searchSubmit, {
    variant: "primary",
    size: "sm",
    onClick: () => submitPrimaryInput(searchInput.value)
  });
  searchSubmitBtn.classList.add("un-cmp-spotlight-btn");
  const syncSearchBarMode = () => {
    if (activeTab === "idea") {
      searchIconSlot.replaceChildren(svgIcon(doc, "lightbulb-filament", 17));
      searchInput.placeholder = s2.ideaPlaceholder;
      searchInput.value = submittedIdea;
      searchSubmitBtn.textContent = s2.ideaSubmit;
    } else {
      searchIconSlot.replaceChildren(svgIcon(doc, "magnifying-glass", 17));
      searchInput.placeholder = activeTab === "discover" ? discover.copy.search : activeTab === "library" ? ls.search : activeTab === "rankings" ? isZh ? "\u641C\u7D22\u5F53\u524D\u699C\u5355\u7684\u6269\u5C55\u3001\u5305\u540D\u6216\u4F5C\u8005" : "Search the current ranking by extension, package, or author" : s2.searchPlaceholder;
      searchInput.value = activeTab === "discover" ? discover.query : activeTab === "library" ? libraryQuery : activeTab === "rankings" ? rankingQueries[activeRanking] : submittedQuery;
      searchSubmitBtn.textContent = s2.searchSubmit;
    }
    clearBtn.hidden = !searchInput.value;
    layoutSwitch.hidden = activeTab === "idea" || activeTab === "discover";
  };
  syncSearchBarMode();
  searchCapsule.append(searchIconSlot, searchInput, clearBtn, searchSubmitBtn);
  const categoryBar = ctx2.ui.h("nav", "un-cmp-cats");
  categoryBar.setAttribute("aria-label", s2.chooseSectionAria);
  const sceneBar = ctx2.ui.h("div", "un-cmp-scenes");
  sceneBar.hidden = true;
  officialFilter.setAttribute("aria-pressed", "false");
  const rankingBar = ctx2.ui.h("nav", "un-cmp-cats");
  rankingBar.hidden = true;
  rankingBar.setAttribute("aria-label", s2.tabRankings);
  const rankingTabs = ["hot", "rising", "picks", "light"].map((id) => {
    const button = ctx2.ui.h("button", "un-cmp-cat-pill", id === "picks" ? ls.curator : id === "light" ? ls.light : id === "hot" ? s2.rankingHotTab : s2.rankingRisingTab);
    button.type = "button";
    button.dataset.tone = "accent";
    button.addEventListener("click", () => {
      activeRanking = id;
      currentPageIdx = 0;
      syncSearchBarMode();
      renderAll();
    }, { signal: signal2 });
    rankingBar.append(button);
    return { id, button };
  });
  const rankingActions = ctx2.ui.h("div", "un-cmp-ranking-actions");
  rankingActions.hidden = true;
  const refreshRanking = ctx2.ui.h("button", "un-cmp-qfilter-pill", isZh ? "\u5237\u65B0\u5F53\u524D\u699C\u5355" : "Refresh this ranking");
  refreshRanking.type = "button";
  refreshRanking.addEventListener("click", async () => {
    const board = activeRanking;
    if (!isDownloadBoard(board) || refreshingIssues.size || refreshing || refreshRanking.disabled) return;
    refreshRanking.disabled = true;
    try {
      if (!catalog || !marketComplete || board === "rising" && !freshIndex) await loadInitial(true);
      await refreshRankings(board);
    } finally {
      if (!signal2.aborted) refreshRanking.disabled = false;
    }
  }, { signal: signal2 });
  rankingActions.append(refreshRanking);
  const shelfBar = ctx2.ui.h("nav", "un-cmp-shelves");
  shelfBar.setAttribute("aria-label", ls.mine);
  shelfBar.hidden = true;
  const examples = ctx2.ui.h("div", "un-cmp-examples");
  examples.hidden = true;
  for (const text of isZh ? ["\u63A5\u5165\u5FAE\u4FE1\u548C QQ", "QQ \u7FA4\u804A\u548C\u8BED\u97F3\u8F6C\u5199", "\u542C\u6B4C\u548C\u67E5\u5929\u6C14"] : ["WeChat and QQ", "Speech to text", "Weather"]) {
    const sample = ctx2.ui.h("button", "un-cmp-scene-pill", text);
    sample.type = "button";
    sample.addEventListener("click", () => submitPrimaryInput(text), { signal: signal2 });
    examples.append(sample);
  }
  const goal = ctx2.ui.h("div", "un-cmp-goal");
  goal.append(
    ctx2.ui.h("strong", null, isZh ? "\u60F3\u8BA9\u5927\u80A5\u9C7C\u505A\u4EC0\u4E48\uFF1F" : "What should Coo do?"),
    ctx2.ui.h("span", null, isZh ? "\u8BF4\u51FA\u76EE\u6807\uFF0C\u770B\u770B\u8981\u7528\u54EA\u4E9B\u6269\u5C55\u3001\u8FD8\u7F3A\u4EC0\u4E48\u3002\u4E5F\u53EF\u4EE5\u76F4\u63A5\u5728\u804A\u5929\u91CC\u95EE Coo\u3002" : "Build a task plan or ask Coo in chat.")
  );
  goal.hidden = true;
  deck.append(deckTop, goal, searchCapsule, examples, categoryBar, rankingBar, rankingActions, shelfBar, sceneBar, marketStatus);
  const subBar = ctx2.ui.h("div", "un-cmp-subbar");
  subBar.hidden = true;
  const metaBar = ctx2.ui.h("div", "un-cmp-metabar");
  metaBar.hidden = true;
  const contentArea = ctx2.ui.h("div", "un-cmp-content");
  contentArea.append(ctx2.ui.placeholder(s2.loadingSnapshot));
  const compareTray = ctx2.ui.h("div", "un-cmp-compare-tray");
  compareTray.hidden = true;
  const memoryGate = memoryWarning(ctx2, s2.lang, () => renderAll());
  const isMemoryId = (id) => {
    const pkg = pkgById.get(id);
    return pkg ? isMemoryExtension(pkg) : false;
  };
  const updateSettings = ctx2.ui.h("details", "un-cmp-update-settings");
  updateSettings.append(ctx2.ui.h("summary", null, isZh ? "\u66F4\u65B0\u63D0\u9192\u8BBE\u7F6E" : "Update reminder settings"));
  updateSettings.addEventListener("toggle", async () => {
    if (!updateSettings.open || updateSettings.childElementCount > 1) return;
    const message = ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u540C\u4E00\u6269\u5C55\u7684\u540C\u4E00\u65B0\u7248\u672C\u53EA\u63D0\u9192\u4E00\u6B21\u3002" : "Each new version is announced once per extension.");
    updateSettings.append(message);
    try {
      let saved = await ctx2.invoke("notify-updates");
      if (signal2.aborted) return;
      const interval = ctx2.ui.h("input");
      interval.type = "number";
      interval.min = "1";
      interval.max = "168";
      interval.step = "1";
      interval.required = true;
      interval.value = String(saved.hours);
      const intervalLabel = ctx2.ui.h("label", "un-cmp-update-interval", isZh ? "\u68C0\u67E5\u95F4\u9694\uFF08\u5C0F\u65F6\uFF09" : "Check interval (hours)");
      intervalLabel.append(interval);
      const control = ctx2.ui.checkbox(isZh ? "\u63D0\u9192\u5DF2\u5B89\u88C5\u6269\u5C55\u66F4\u65B0" : "Installed package notifications", {
        checked: saved.enabled,
        onChange: (checked) => {
          void save(checked, saved.hours);
        }
      });
      const saveButton = ctx2.ui.button(isZh ? "\u4FDD\u5B58\u95F4\u9694" : "Save interval", {
        size: "sm",
        onClick: () => {
          if (!interval.value || !interval.reportValidity()) return;
          void save(saved.enabled, interval.valueAsNumber);
        }
      });
      async function save(enabled, hours) {
        control.input.disabled = interval.disabled = saveButton.disabled = true;
        try {
          saved = await ctx2.invoke("set-notify-updates", [enabled, hours]);
          ctx2.ui.toast(isZh ? "\u5DF2\u4FDD\u5B58" : "Saved", "ok");
        } catch {
          ctx2.ui.toast(isZh ? "\u4FDD\u5B58\u5931\u8D25" : "Could not save setting", "bad");
        } finally {
          control.setChecked(saved.enabled);
          interval.value = String(saved.hours);
          control.input.disabled = interval.disabled = saveButton.disabled = false;
        }
      }
      const settingsRow = ctx2.ui.h("div", "un-cmp-update-controls");
      const intervalRow = ctx2.ui.h("div", "un-cmp-update-frequency");
      intervalRow.append(intervalLabel, saveButton);
      settingsRow.append(control.el, intervalRow);
      updateSettings.append(settingsRow);
    } catch {
      message.textContent = isZh ? "\u65E0\u6CD5\u8BFB\u53D6\u63D0\u9192\u8BBE\u7F6E\uFF0C\u6298\u53E0\u540E\u5C55\u5F00\u91CD\u8BD5\u3002" : "Could not load the setting. Collapse and reopen to retry.";
      updateSettings.addEventListener("toggle", () => {
        if (!updateSettings.open) message.remove();
      }, { once: true, signal: signal2 });
    }
  }, { signal: signal2 });
  root2.append(deck, subBar, metaBar, memoryGate.banner, contentArea);
  if (!ctx2.standalone) root2.append(updateSettings);
  root2.append(compareTray);
  const isInCompare = (pkgId) => compareIds.includes(pkgId);
  const toggleCompare = (pkgId) => {
    const idx = compareIds.indexOf(pkgId);
    if (idx !== -1) {
      compareIds.splice(idx, 1);
      renderCompareTray();
      syncCompareButtons();
      return false;
    }
    if (compareIds.length >= MAX_COMPARE) {
      ctx2.ui.toast(s2.compareMaxToast, "bad");
      return false;
    }
    compareIds.push(pkgId);
    renderCompareTray();
    syncCompareButtons();
    return true;
  };
  const syncCompareButtons = () => {
    for (const btn of root2.querySelectorAll(".un-cmp-cmp-toggle[data-pkg-id]")) {
      const id = btn.dataset.pkgId ?? "";
      const active = isInCompare(id);
      btn.setAttribute("aria-pressed", String(active));
      btn.title = active ? s2.inCompare : s2.addToCompare;
      btn.setAttribute("aria-label", active ? s2.inCompare : s2.addToCompare);
      btn.replaceChildren(svgIcon(doc, active ? "check" : "scales", 14));
    }
  };
  const openMatrixCompare = (mode = "overview") => {
    if (compareIds.length < 2) {
      ctx2.ui.toast(s2.compareNeedTwoToast, "bad");
      return;
    }
    const items = compareIds.map((id) => pkgById.get(id)).filter((p) => Boolean(p));
    if (items.length < 2) return;
    activeDrawerHandle?.dispose();
    const { handle, rootEl } = openCompareDrawer(ctx2, services, items, {
      mode,
      onOpenDetail: (entry) => openDrawerFor(entry, () => openMatrixCompare(mode)),
      onRemoveFromCompare: (id) => {
        const idx = compareIds.indexOf(id);
        if (idx !== -1) compareIds.splice(idx, 1);
        renderCompareTray();
        syncCompareButtons();
      },
      onInstalledChange: () => renderContentOnly()
    });
    activeDrawerHandle = handle;
    activeDrawerRoot = rootEl;
  };
  function renderCompareTray() {
    if (compareIds.length === 0) {
      compareTray.hidden = true;
      compareTray.replaceChildren();
      return;
    }
    compareTray.hidden = false;
    compareTray.replaceChildren();
    const left = ctx2.ui.h("div", "un-cmp-tray-items");
    const lead = ctx2.ui.h("span", "un-cmp-tray-lead un-cmp-num");
    lead.append(svgIcon(doc, "scales", 15), ctx2.ui.h("span", null, s2.compareTrayTitle(compareIds.length)));
    left.append(lead);
    for (const id of compareIds) {
      const pkg = pkgById.get(id);
      if (!pkg) continue;
      const chip = ctx2.ui.h("span", "un-cmp-tray-chip");
      chip.append(ctx2.ui.h("span", "un-cmp-tray-name", pkg.name));
      const rm = ctx2.ui.h("button", "un-cmp-tray-rm");
      rm.type = "button";
      rm.setAttribute("aria-label", `${s2.compareClear} ${pkg.name}`);
      rm.append(svgIcon(doc, "x-circle", 13));
      rm.addEventListener("click", () => {
        toggleCompare(id);
      }, { signal: signal2 });
      chip.append(rm);
      left.append(chip);
    }
    const right = ctx2.ui.h("div", "un-cmp-tray-acts");
    const clearAll = ctx2.ui.button(s2.compareClear, {
      size: "sm",
      onClick: () => {
        compareIds.length = 0;
        renderCompareTray();
        syncCompareButtons();
      }
    });
    const goBtn = ctx2.ui.button(s2.compareAction(compareIds.length), {
      variant: "primary",
      size: "sm",
      onClick: () => openMatrixCompare()
    });
    goBtn.disabled = compareIds.length < 2;
    right.append(clearAll, goBtn);
    const selected = compareIds.map((id) => pkgById.get(id)).filter((pkg) => Boolean(pkg));
    const qqSelected = qqPurposeGroups(selected).reduce((sum, group) => sum + group.packages.length, 0);
    if (qqSelected >= 2) {
      right.append(ctx2.ui.button(isZh ? "\u5BF9\u6BD4 QQ \u7528\u9014" : "Compare QQ capabilities", {
        size: "sm",
        onClick: () => openMatrixCompare("qq")
      }));
    } else {
      const purpose = sharedPurpose(selected);
      if (purpose) right.append(ctx2.ui.button(isZh ? `\u5BF9\u6BD4${purpose.title}\u7528\u9014` : `Compare ${purpose.titleEn} capabilities`, {
        size: "sm",
        onClick: () => openMatrixCompare("purpose")
      }));
    }
    compareTray.append(left, right);
  }
  const openDrawerFor = (item, onDismiss) => {
    activeDrawerHandle?.dispose();
    const { handle, rootEl } = openExtensionDrawer(ctx2, services, item, {
      onOpenExtension: (next) => openDrawerFor(next, onDismiss),
      onDismiss,
      onOpenAuthor: (author) => openAuthorView(author),
      onToggleCompare: (pkgId) => toggleCompare(pkgId),
      isInCompare,
      libraryControls: (item2) => books.controls(item2),
      showcase: discover.feed,
      onInstalledChange: () => renderContentOnly()
    });
    activeDrawerHandle = handle;
    activeDrawerRoot = rootEl;
  };
  const openAuthorView = (author) => {
    if (!author || author === selectedAuthor) return;
    if (!returnFromAuthor) {
      returnFromAuthor = {
        activeTab,
        activeRanking,
        activeCategory,
        activeSceneId,
        submittedQuery,
        submittedIdea,
        selectedAuthor,
        matchOrder,
        pageIdx: currentPageIdx
      };
    }
    activeTab = "explore";
    modeSeg.setValue("explore");
    selectedAuthor = author;
    submittedQuery = "";
    matchOrder = "relevance";
    currentPageIdx = 0;
    syncSearchBarMode();
    renderAll();
  };
  const resetAllFilters = () => {
    activeTab = "explore";
    modeSeg.setValue("explore");
    activeCategory = "all";
    activeSceneId = "";
    submittedQuery = "";
    selectedAuthor = "";
    returnFromAuthor = null;
    matchOrder = "relevance";
    currentPageIdx = 0;
    officialOnly = false;
    syncSearchBarMode();
    renderAll();
  };
  const goBackFromAuthor = () => {
    if (!returnFromAuthor) {
      resetAllFilters();
      return;
    }
    const prev = returnFromAuthor;
    returnFromAuthor = null;
    activeTab = prev.activeTab;
    modeSeg.setValue(prev.activeTab);
    activeRanking = prev.activeRanking;
    activeCategory = prev.activeCategory;
    activeSceneId = prev.activeSceneId;
    submittedQuery = prev.submittedQuery;
    submittedIdea = prev.submittedIdea;
    selectedAuthor = prev.selectedAuthor;
    matchOrder = prev.matchOrder;
    currentPageIdx = prev.pageIdx;
    syncSearchBarMode();
    renderAll();
  };
  const getOsEligiblePackages = () => {
    if (!catalog) return [];
    if (!compatibleOnly) return catalog.packages;
    return catalog.packages.filter((pkg) => resolveOsCompat(pkg, selectedPlatform).allowed);
  };
  const getFilteredPackages = () => getOsEligiblePackages().filter(
    (pkg) => !officialOnly || pkg.score.official || pkg.score.certified
  );
  function makePageSizeSelect() {
    const sel = ctx2.ui.select({
      cls: "un-cmp-select-sm",
      value: String(pageSize),
      options: PAGE_SIZE_OPTIONS.map((v) => ({ value: String(v), label: `${v} / ${s2.perPage}` })),
      onChange: (val) => {
        pageSize = clampPageSize(val);
        ctx2.memo.set("pageSize", pageSize);
        currentPageIdx = 0;
        renderContentOnly();
      }
    });
    sel.setAttribute("aria-label", s2.perPage);
    return sel;
  }
  function makeBrowseSortSelect() {
    const sel = ctx2.ui.select({
      cls: "un-cmp-select-sm",
      value: shuffleSeed ? "" : browseOrder,
      options: [
        ...shuffleSeed ? [{ value: "", label: s2.shuffleBrowse }] : [],
        { value: "daily", label: s2.sortByDaily },
        { value: "downloads", label: s2.sortByDownloads },
        { value: "votes", label: s2.sortByVotes },
        { value: "updated", label: s2.sortByUpdated },
        { value: "name", label: s2.sortByName }
      ],
      onChange: (val) => {
        if (!val) return;
        shuffleSeed = void 0;
        browseOrder = val;
        ctx2.memo.set("browseOrder", browseOrder);
        currentPageIdx = 0;
        renderContentOnly();
      }
    });
    sel.setAttribute("aria-label", s2.orderLabel);
    return sel;
  }
  function makeMatchSortSelect() {
    const sel = ctx2.ui.select({
      cls: "un-cmp-select-sm",
      value: matchOrder,
      options: [
        { value: "relevance", label: s2.sortByRelevance },
        { value: "downloads", label: s2.sortByDownloads },
        { value: "votes", label: s2.sortByVotes },
        { value: "updated", label: s2.sortByUpdated }
      ],
      onChange: (val) => {
        matchOrder = val;
        currentPageIdx = 0;
        renderContentOnly();
      }
    });
    sel.setAttribute("aria-label", s2.sortLabel);
    return sel;
  }
  function buildPager(total, page, size, onPage) {
    const pages = Math.max(1, Math.ceil(total / size));
    const bar = ctx2.ui.h("div", "un-cmp-pager");
    if (pages <= 1) {
      bar.hidden = true;
      return bar;
    }
    const from = page * size + 1;
    const to = Math.min(total, (page + 1) * size);
    const info = ctx2.ui.h("span", "un-cmp-muted un-cmp-num", s2.pagerShown(from, to, total));
    const navWrap = ctx2.ui.h("div", "un-cmp-pager-nav");
    const prevBtn = ctx2.ui.button("", { size: "sm", onClick: () => onPage(page - 1) });
    prevBtn.classList.add("un-cmp-pager-btn");
    prevBtn.disabled = page <= 0;
    prevBtn.title = s2.prevPage;
    prevBtn.setAttribute("aria-label", s2.prevPage);
    prevBtn.append(svgIcon(doc, "caret-left", 14), ctx2.ui.h("span", null, s2.prevPage));
    const curLabel = ctx2.ui.h("span", "un-cmp-pager-cur un-cmp-num", s2.pageOf(page + 1, pages));
    const nextBtn = ctx2.ui.button("", { size: "sm", onClick: () => onPage(page + 1) });
    nextBtn.classList.add("un-cmp-pager-btn");
    nextBtn.disabled = page >= pages - 1;
    nextBtn.title = s2.nextPage;
    nextBtn.setAttribute("aria-label", s2.nextPage);
    nextBtn.append(ctx2.ui.h("span", null, s2.nextPage), svgIcon(doc, "caret-right", 14));
    navWrap.append(prevBtn, curLabel, nextBtn);
    bar.append(info, navWrap);
    return bar;
  }
  function buildCard(item, showCategoryDot = false, forIdea = false) {
    const rawPkg = pkgById.get(item.id);
    const sec = rawPkg ? classifyPackage(rawPkg) : "daily";
    const secMeta = CATEGORY_META[sec];
    const osCompat = rawPkg ? resolveOsCompat(rawPkg, selectedPlatform) : { allowed: true, restricted: false, included: null, excluded: [] };
    const ctxFp = rawPkg ? summarizeContext(rawPkg) : { tier: null, chars: item.context.chars, tools: item.context.tools };
    const card = ctx2.ui.h("article", "un-cmp-card");
    card.dataset.package = item.id;
    card.dataset.tone = secMeta.tone;
    card.addEventListener("click", (ev) => {
      if (ev.defaultPrevented || !(ev.target instanceof Element)) return;
      if (ev.target.closest("a, button, summary, input, select, textarea, label")) return;
      if (doc.getSelection()?.toString()) return;
      openDrawerFor(item);
    }, { signal: signal2 });
    if (item.rank !== void 0) {
      const rankEl = ctx2.ui.h("span", "un-cmp-rank un-cmp-num", String(item.rank));
      if (item.rank <= 3) rankEl.dataset.top = String(item.rank);
      rankEl.setAttribute("aria-label", s2.rankBadgeAria(item.rank));
      card.append(rankEl);
    }
    const iconWrap = ctx2.ui.h("div", "un-cmp-card-icon");
    iconWrap.dataset.tone = secMeta.tone;
    iconWrap.setAttribute("aria-hidden", "true");
    packageIcon(ctx2, iconWrap, item);
    const body = ctx2.ui.h("div", "un-cmp-card-body");
    const headRow = ctx2.ui.h("div", "un-cmp-card-head");
    const titleGroup = ctx2.ui.h("div", "un-cmp-card-titlegroup");
    const titleBtn = ctx2.ui.h("button", "un-cmp-card-title", item.name);
    titleBtn.type = "button";
    titleBtn.setAttribute("aria-haspopup", "dialog");
    titleBtn.addEventListener("click", () => openDrawerFor(item), { signal: signal2 });
    titleGroup.append(titleBtn, ctx2.ui.h("span", "un-cmp-ver un-cmp-num", `v${item.version}`));
    if (showCategoryDot) {
      const dot = ctx2.ui.h("span", "un-cmp-cat-dot");
      dot.dataset.tone = secMeta.tone;
      dot.title = s2.categoryNames[sec];
      titleGroup.append(dot);
    }
    headRow.append(titleGroup);
    const headRight = ctx2.ui.h("div", "un-cmp-card-head-right");
    if (item.metricMain) {
      const metric = ctx2.ui.h("div", "un-cmp-metric un-cmp-num");
      metric.append(ctx2.ui.h("strong", null, item.metricMain));
      if (item.metricSub) metric.append(ctx2.ui.h("span", "un-cmp-muted", item.metricSub));
      headRight.append(metric);
    }
    if (rawPkg) {
      const inCmp = isInCompare(item.id);
      const cmpBtn = ctx2.ui.h("button", "un-cmp-cmp-toggle");
      cmpBtn.type = "button";
      cmpBtn.dataset.pkgId = item.id;
      cmpBtn.setAttribute("aria-pressed", String(inCmp));
      cmpBtn.title = inCmp ? s2.inCompare : s2.addToCompare;
      cmpBtn.setAttribute("aria-label", inCmp ? s2.inCompare : s2.addToCompare);
      cmpBtn.append(svgIcon(doc, inCmp ? "check" : "scales", 14));
      cmpBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleCompare(item.id);
      }, { signal: signal2 });
      headRight.append(cmpBtn);
    }
    headRow.append(headRight);
    body.append(headRow);
    if (item.curatorNote) body.append(ctx2.ui.h("p", "un-cmp-curator-note", item.curatorNote));
    const update = books.changes(item);
    if (update && activeTab === "library") body.append(update);
    if (item.description) {
      const descEl = ctx2.ui.h("p", "un-cmp-card-desc", item.description);
      body.append(descEl);
      if (isZh && !item.descriptionLanguage?.startsWith("zh")) {
        void translateToChinese(item.description, item.descriptionLanguage).then((translated) => {
          if (signal2.aborted || !translated) return;
          descEl.textContent = translated;
        });
      }
    }
    const chips = [];
    for (const feature of item.searchEvidence ?? []) {
      const pill = ctx2.ui.h("span", "un-cmp-sem-pill is-ok", feature.label);
      pill.title = feature.source + " \xB7 " + feature.excerpt;
      chips.push(pill);
    }
    if (item.searchMissing?.length) {
      const labels = item.searchMissing.join(" / ");
      chips.push(ctx2.ui.h("span", "un-cmp-sem-pill is-warn", isZh ? labels + "\u5F85\u6838\u5B9E" : "Unverified: " + labels));
    }
    const deprecated = item.signals.some((sg) => sg.label === "\u5DF2\u5F03\u7528");
    const replacementSig = item.signals.find((sg) => sg.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
    if (deprecated || replacementSig) {
      chips.push(ctx2.ui.h("span", "un-cmp-sem-pill is-danger", deprecated ? s2.deprecatedPill : s2.supersededPill));
    }
    if (!osCompat.allowed) {
      chips.push(ctx2.ui.h("span", "un-cmp-sem-pill is-danger", s2.osIncompatibleTag));
    } else if (osCompat.restricted) {
      chips.push(ctx2.ui.h("span", "un-cmp-sem-pill is-warn", formatOsLabel(osCompat, s2)));
    }
    if (item.score.official) {
      const seal = ctx2.ui.h("span", "un-cmp-sem-pill is-ok");
      seal.append(svgIcon(doc, "seal-check", 12), ctx2.ui.h("span", null, s2.officialPill));
      chips.push(seal);
    } else if (item.score.certified) {
      const seal = ctx2.ui.h("span", "un-cmp-sem-pill is-ok");
      seal.append(svgIcon(doc, "seal-check", 12), ctx2.ui.h("span", null, s2.certifiedPill));
      chips.push(seal);
    }
    if (rawPkg) {
      const cardTags = extractOfficialTags(rawPkg).filter((t) => t.onCard).slice(0, 2);
      for (const tag of cardTags) {
        const cls = tag.severity === "ok" ? "is-ok" : tag.severity === "warn" ? "is-warn" : tag.severity === "danger" ? "is-danger" : "";
        chips.push(ctx2.ui.h("span", `un-cmp-sem-pill ${cls}`.trim(), s2.officialTagLabels[tag.id] ?? tag.id));
      }
    }
    if (chips.length > 0) {
      const tagRow = ctx2.ui.h("div", "un-cmp-card-tags");
      const priority = (chip) => chip.classList.contains("is-danger") ? 2 : chip.classList.contains("is-warn") ? 1 : 0;
      tagRow.append(...chips.sort((a, b) => priority(b) - priority(a)).slice(0, 4));
      body.append(tagRow);
    }
    const foot = ctx2.ui.h("div", "un-cmp-card-foot");
    const footLeft = ctx2.ui.h("div", "un-cmp-foot-meta");
    const pkgBtn = ctx2.ui.h("button", "un-cmp-pkg-copy un-cmp-num");
    pkgBtn.type = "button";
    pkgBtn.title = s2.copyPackageId + " \xB7 " + item.id;
    pkgBtn.setAttribute("aria-label", pkgBtn.title);
    pkgBtn.append(ctx2.ui.h("span", null, item.id), svgIcon(doc, "copy", 12, "un-cmp-copy-ico"));
    pkgBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      void services.copyPackageId(item.id);
    }, { signal: signal2 });
    foot.append(pkgBtn);
    const author = authorOf(item);
    if (author) {
      const authorBtn = ctx2.ui.h("button", "un-cmp-author-btn");
      authorBtn.type = "button";
      authorBtn.title = isZh ? `\u67E5\u770B ${author} \u7684\u6269\u5C55` : `Browse extensions by ${author}`;
      authorBtn.append(svgIcon(doc, "user", 12), ctx2.ui.h("span", null, author));
      authorBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        openAuthorView(author);
      }, { signal: signal2 });
      footLeft.append(authorBtn);
    }
    if (!item.metricMain && (item.score.downloads ?? 0) > 0) {
      const dlMeta = ctx2.ui.h("span", "un-cmp-stat-mini un-cmp-num");
      dlMeta.title = s2.metricDownloads;
      dlMeta.append(svgIcon(doc, "download-simple", 12), ctx2.ui.h("span", null, ctx2.ui.fmt.count(item.score.downloads)));
      footLeft.append(dlMeta);
    }
    if ((ctxFp.tools ?? 0) > 0) {
      const toolMeta = ctx2.ui.h("span", "un-cmp-stat-mini un-cmp-num");
      toolMeta.title = s2.metricTools;
      toolMeta.append(svgIcon(doc, "stack", 12), ctx2.ui.h("span", null, String(ctxFp.tools)));
      footLeft.append(toolMeta);
    }
    if (item.score.up > 0) {
      const upMeta = ctx2.ui.h("span", "un-cmp-stat-mini un-cmp-num");
      upMeta.title = s2.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? 0);
      upMeta.append(svgIcon(doc, "thumbs-up", 12), ctx2.ui.h("span", null, String(item.score.up)));
      footLeft.append(upMeta);
    }
    const footRight = ctx2.ui.h("div", "un-cmp-foot-acts");
    const inLibrary = activeTab === "library";
    footRight.append(books.controls(item, !inLibrary, inLibrary));
    if (deprecated || replacementSig) {
      const replacementPkg = replacementSig && catalog?.packages.find((p) => p.id === replacementSig.evidence && p.id !== item.id);
      if (replacementPkg) {
        const repBtn = ctx2.ui.button(s2.viewReplacement, {
          size: "sm",
          onClick: (ev) => {
            ev.stopPropagation();
            openDrawerFor(receipt(replacementPkg, selectedPlatform));
          }
        });
        footRight.append(repBtn);
      }
    } else if (services.canInstall && isInstallableKind(rawPkg?.kind)) {
      const done = services.isInstalled(item.id, item.version);
      const actBtn = ctx2.ui.h("button", done ? "un-cmp-act-icon is-done" : "un-cmp-act-icon");
      actBtn.type = "button";
      actBtn.disabled = done;
      actBtn.title = done ? s2.installedLabel : s2.installToCooTitle;
      actBtn.setAttribute("aria-label", done ? s2.installedLabel : s2.installToCoo);
      actBtn.append(svgIcon(doc, done ? "check" : "download-simple", 15));
      actBtn.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        const ok = await services.installPackage(item, item.version, actBtn);
        if (ok && !signal2.aborted) {
          actBtn.classList.add("is-done");
          actBtn.disabled = true;
          actBtn.title = s2.installedLabel;
          actBtn.setAttribute("aria-label", s2.installedLabel);
          actBtn.replaceChildren(svgIcon(doc, "check", 15));
        }
      }, { signal: signal2 });
      footRight.append(actBtn);
    } else if (isValidNpmArchive(item.sources.archive)) {
      const dlBtn = ctx2.ui.h("button", "un-cmp-act-icon");
      dlBtn.type = "button";
      dlBtn.title = s2.downloadExtension;
      dlBtn.setAttribute("aria-label", s2.downloadExtension);
      dlBtn.append(svgIcon(doc, "download-simple", 15));
      dlBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        void services.downloadArchive(item.sources.archive, dlBtn);
      }, { signal: signal2 });
      footRight.append(dlBtn);
    }
    foot.append(footLeft, footRight);
    if (forIdea && isMemoryId(item.id)) body.append(memoryCandidateNote(ctx2, s2.lang));
    body.append(foot);
    card.append(iconWrap, body);
    return card;
  }
  function renderEntryList(entries, parent, showCategoryDot = false, useGlobalPage = false) {
    if (activeTab === "explore" && (submittedQuery || activeCategory === "memory")) {
      entries = memoryGate.visible(entries, (entry) => isMemoryId(entry.id));
    }
    const grid = ctx2.ui.h("div", activeTab === "rankings" ? "un-cmp-grid un-cmp-ranking-grid" : "un-cmp-grid");
    const pagerSlot = ctx2.ui.h("div");
    let localPage = useGlobalPage ? currentPageIdx : 0;
    const paint = () => {
      const pages = Math.max(1, Math.ceil(entries.length / pageSize));
      if (localPage >= pages) localPage = pages - 1;
      if (useGlobalPage) currentPageIdx = localPage;
      const slice = entries.slice(localPage * pageSize, (localPage + 1) * pageSize);
      grid.replaceChildren(...slice.map((entry) => buildCard(entry, showCategoryDot)));
      pagerSlot.replaceChildren(
        buildPager(entries.length, localPage, pageSize, (next) => {
          localPage = next;
          if (useGlobalPage) currentPageIdx = next;
          paint();
          (useGlobalPage ? root2 : parent).scrollIntoView({ block: "start", behavior: "auto" });
        })
      );
    };
    paint();
    parent.append(grid, pagerSlot);
  }
  function renderCategoryBar() {
    const showCats = activeTab === "explore" && !selectedAuthor && !submittedQuery;
    categoryBar.hidden = !showCats;
    if (!showCats) {
      sceneBar.hidden = true;
      return;
    }
    const eligible2 = getFilteredPackages();
    const counts = {
      all: eligible2.length,
      fresh: eligible2.filter((p) => isFresh(p)).length,
      chat: 0,
      media: 0,
      daily: 0,
      game: 0,
      creative: 0,
      work: 0,
      infra: 0,
      memory: 0
    };
    for (const pkg of eligible2) {
      counts[classifyPackage(pkg)] += 1;
    }
    categoryBar.replaceChildren();
    for (const key2 of CATEGORY_ORDER) {
      const meta = CATEGORY_META[key2];
      const btn = ctx2.ui.h("button", "un-cmp-cat-pill");
      btn.type = "button";
      btn.dataset.tone = meta.tone;
      btn.setAttribute("aria-pressed", String(activeCategory === key2));
      btn.append(
        svgIcon(doc, meta.icon, 14, "un-cmp-ico"),
        ctx2.ui.h("span", null, s2.categoryNames[key2])
      );
      if (catalog) {
        btn.append(ctx2.ui.h("span", "un-cmp-cat-count un-cmp-num", String(counts[key2])));
      }
      btn.addEventListener("click", () => {
        if (key2 === "memory") memoryGate.reenter();
        activeCategory = key2;
        shuffleSeed = void 0;
        activeSceneId = "";
        currentPageIdx = 0;
        renderAll();
      }, { signal: signal2 });
      categoryBar.append(btn);
    }
    const scenes = CURATED_SCENES.filter((sc) => sc.section === activeCategory);
    if (!scenes.length) {
      sceneBar.hidden = true;
      sceneBar.replaceChildren();
      return;
    }
    sceneBar.hidden = false;
    sceneBar.replaceChildren(ctx2.ui.h("span", "un-cmp-scene-lbl", s2.sceneHint));
    const listWrap = ctx2.ui.h("div", "un-cmp-scene-list");
    for (const sc of scenes) {
      const btn = ctx2.ui.h("button", "un-cmp-scene-pill", s2.sceneLabels[sc.id] ?? sc.query);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(activeSceneId === sc.id));
      btn.addEventListener("click", () => {
        activeSceneId = activeSceneId === sc.id ? "" : sc.id;
        matchOrder = "relevance";
        currentPageIdx = 0;
        renderAll();
      }, { signal: signal2 });
      listWrap.append(btn);
    }
    sceneBar.append(listWrap);
  }
  function renderSubBar(opts) {
    if (!opts) {
      subBar.hidden = true;
      subBar.replaceChildren();
      return;
    }
    subBar.hidden = false;
    subBar.replaceChildren();
    const backBtn = ctx2.ui.button("", { size: "sm", onClick: opts.onBack });
    backBtn.classList.add("un-cmp-back-btn");
    backBtn.append(svgIcon(doc, "arrow-left", 14), ctx2.ui.h("span", null, opts.backLabel.replace(/^←\s*/, "")));
    const head = ctx2.ui.h("div", "un-cmp-sub-head");
    head.append(ctx2.ui.h("div", "un-cmp-sub-title", opts.title));
    if (opts.desc) head.append(ctx2.ui.h("div", "un-cmp-desc", opts.desc));
    subBar.append(backBtn, head);
    if (opts.action) subBar.append(opts.action);
  }
  function renderMetaBar(leftNodes, rightNodes) {
    metaBar.hidden = false;
    metaBar.replaceChildren();
    const left = ctx2.ui.h("div", "un-cmp-meta-left");
    left.append(...leftNodes);
    const right = ctx2.ui.h("div", "un-cmp-meta-right");
    right.append(...rightNodes);
    metaBar.append(left, right);
  }
  function sortPackages(items) {
    const seed = shuffleSeed ?? (/* @__PURE__ */ new Date()).toLocaleDateString("sv-SE");
    const order = shuffleSeed ? "daily" : browseOrder;
    return items.slice().sort((a, b) => {
      if (order === "downloads") return (b.score.downloads ?? -1) - (a.score.downloads ?? -1) || a.id.localeCompare(b.id);
      if (order === "votes") return b.score.up - b.score.down - (a.score.up - a.score.down) || a.id.localeCompare(b.id);
      if (order === "updated") {
        const ta = Date.parse(a.metadata?.published ?? a.metadata?.created ?? "") || 0;
        const tb = Date.parse(b.metadata?.published ?? b.metadata?.created ?? "") || 0;
        return tb - ta || a.id.localeCompare(b.id);
      }
      if (order === "name") return a.id.localeCompare(b.id);
      return Number(retired(a)) - Number(retired(b)) || dailyRotationHash(seed, a.id) - dailyRotationHash(seed, b.id) || a.id.localeCompare(b.id);
    });
  }
  function sortMatchedEntries(entries) {
    const ordered = [...entries];
    if (matchOrder === "downloads") {
      ordered.sort((a, b) => (b.score.downloads ?? -1) - (a.score.downloads ?? -1));
    } else if (matchOrder === "votes") {
      ordered.sort((a, b) => b.score.up - b.score.down - (a.score.up - a.score.down));
    } else if (matchOrder === "updated") {
      ordered.sort((a, b) => {
        const ta = Date.parse(a.metadata?.published ?? a.metadata?.created ?? "") || 0;
        const tb = Date.parse(b.metadata?.published ?? b.metadata?.created ?? "") || 0;
        return tb - ta;
      });
    }
    return ordered;
  }
  function askCoo(text) {
    const prompt = isZh ? "\u8BF7\u7528\u6269\u5C55\u6307\u5357\u9488\u67E5\u627E\u4E0B\u9762\u7684\u9700\u6C42\u3002\u5148\u628A\u53E3\u8BED\u6216\u522B\u79F0\u8FD8\u539F\u6210\u5E38\u7528\u540D\u79F0\uFF0C\u518D\u6309\u9700\u6C42\u5217\u51FA\u6269\u5C55\u540D\u3001\u5E02\u573A\u91CC\u53EF\u641C\u7684\u5B8C\u6574\u5305\u540D\u548C\u9650\u5236\u3002\u6CA1\u6709\u660E\u786E\u5339\u914D\u8BF7\u8BF4\u660E\u3002\n" + text : "Use Extension Compass to interpret nicknames and list each matching extension and its exact marketplace package ID. Flag any gaps.\n" + text;
    return ctx2.ui.copyButton(prompt, { label: isZh ? "\u590D\u5236\u95EE\u9898\u53BB\u95EE Coo" : "Copy question for Coo", size: "sm" });
  }
  function renderEmptyWithRecovery(message) {
    const box = ctx2.ui.h("div", "un-cmp-empty");
    if (submittedQuery && !freshIndex) message += isZh ? " \xB7 \u5F53\u524D\u76EE\u5F55\u53EF\u80FD\u5DF2\u8FC7\u671F\uFF0C\u672A\u547D\u4E2D\u4E0D\u4EE3\u8868\u5E02\u573A\u6CA1\u6709\u3002" : " \xB7 This catalog may be outdated. New listings may be missing.";
    box.append(ctx2.ui.placeholder(message));
    const acts = ctx2.ui.h("div", "un-cmp-empty-acts");
    if (compatibleOnly) {
      acts.append(ctx2.ui.button(s2.showAllSystems, {
        size: "sm",
        onClick: () => {
          compatibleOnly = false;
          compatCheck.setChecked(false);
          ctx2.memo.set("compatibleOnly", false);
          currentPageIdx = 0;
          renderAll();
        }
      }));
    }
    if (submittedQuery || activeSceneId || activeCategory !== "all" || selectedAuthor || officialOnly) {
      acts.append(ctx2.ui.button(s2.resetSearch, { size: "sm", onClick: resetAllFilters }));
    }
    if (activeTab === "explore" && submittedQuery) acts.append(askCoo(submittedQuery));
    if (acts.children.length > 0) box.append(acts);
    contentArea.replaceChildren(box);
  }
  function renderIdeaRadar() {
    if (!catalog) return;
    renderSubBar(null);
    metaBar.hidden = true;
    contentArea.replaceChildren();
    if (!submittedIdea) {
      const intro = ctx2.ui.h("div", "un-cmp-idea-intro");
      const head = ctx2.ui.h("div", "un-cmp-idea-intro-head");
      const ico = ctx2.ui.h("div", "un-cmp-idea-ico");
      ico.append(svgIcon(doc, "lightbulb-filament", 22));
      const copy2 = ctx2.ui.h("div", "un-cmp-idea-copy");
      copy2.append(
        ctx2.ui.h("h3", "un-cmp-idea-title", s2.ideaIntroTitle),
        ctx2.ui.h("p", "un-cmp-desc", s2.ideaIntroDesc)
      );
      head.append(ico, copy2);
      const samples = ctx2.ui.h("div", "un-cmp-idea-samples");
      for (const ex of s2.ideaExamples) {
        const chip = ctx2.ui.h("button", "un-cmp-scene-pill", ex);
        chip.type = "button";
        chip.addEventListener("click", () => {
          searchInput.value = ex;
          clearBtn.hidden = false;
          submitPrimaryInput(ex);
        }, { signal: signal2 });
        samples.append(chip);
      }
      intro.append(head, samples);
      contentArea.append(intro);
      return;
    }
    renderIdeaResults(ctx2, s2, contentArea, catalog, submittedIdea, selectedPlatform, {
      cardClass: "un-cmp-grid",
      editedRequirements: editedIdeaRequirements,
      onEditRequirements: (requirements) => {
        editedIdeaRequirements = requirements;
        renderContentOnly();
      },
      renderCard: (candidate) => buildCard({ ...candidate, searchEvidence: candidate.covered, searchMissing: candidate.missing }, true, true)
    });
  }
  function renderLibrary() {
    renderSubBar(null);
    const state = books.state;
    const ids = libraryShelves(state, pkgById);
    const symbols = { all: "all", favorites: "favorite", following: "follow", changes: "changes" };
    shelfBar.replaceChildren();
    for (const key2 of Object.keys(symbols)) {
      const tab = ctx2.ui.h("button", "un-cmp-shelf");
      tab.type = "button";
      tab.dataset.shelf = key2;
      tab.append(
        books.icon(symbols[key2]),
        ctx2.ui.h("span", null, ls[key2]),
        ctx2.ui.h("strong", "un-cmp-num", String(ids[key2].length))
      );
      tab.setAttribute("aria-pressed", String(key2 === shelf));
      tab.addEventListener("click", () => {
        shelf = key2;
        currentPageIdx = 0;
        renderAll();
        shelfBar.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      });
      shelfBar.append(tab);
    }
    metaBar.hidden = true;
    metaBar.replaceChildren();
    if (books.error) {
      contentArea.append(
        ctx2.ui.placeholder(ls.unavailable),
        ctx2.ui.button(isZh ? "\u91CD\u8BD5" : "Retry", { onClick: () => void books.load() })
      );
      return;
    }
    if (!books.loaded) {
      contentArea.append(ctx2.ui.placeholder(s2.loadingSnapshot));
      return;
    }
    const host = ctx2.standalone !== "web" && ctx2.standalone !== "file";
    const info = ctx2.ui.h("div", "un-cmp-library-info");
    if (host) {
      const control = ctx2.ui.checkbox(ls.notify, {
        checked: state.notifyFollowed,
        onChange: (value) => {
          control.input.disabled = true;
          void books.edit({ action: "notify", value });
        }
      });
      info.append(control.el);
    }
    info.append(ctx2.ui.h("span", "un-cmp-muted", host ? ls.host : ls.web));
    const selected = ids[shelf];
    renderMetaBar([info], selected.length > 12 ? [makePageSizeSelect()] : []);
    if (!selected.length) {
      const box = ctx2.ui.h("div", "un-cmp-library-empty");
      const title = { all: ls.emptyAll, favorites: ls.empty, following: ls.emptyFollow, changes: ls.emptyChanges };
      box.append(books.icon(symbols[shelf]), ctx2.ui.h("strong", null, title[shelf]));
      if (shelf === "all") box.append(ctx2.ui.h("span", "un-cmp-muted", ls.start));
      box.append(ctx2.ui.button(s2.tabExplore, { size: "sm", onClick: resetAllFilters }));
      contentArea.append(box);
      return;
    }
    const available = selected.flatMap((id) => pkgById.get(id) ?? []);
    const visible = matchRankingCandidates(available, libraryQuery);
    const missing = selected.filter((id) => !pkgById.has(id) && id.toLowerCase().includes(libraryQuery.trim().toLowerCase()));
    if (!visible.length && !missing.length) {
      const reset = () => {
        libraryQuery = "";
        currentPageIdx = 0;
        syncSearchBarMode();
        renderAll();
      };
      contentArea.append(ctx2.ui.placeholder(ls.noMatch), ctx2.ui.button(s2.resetSearch, { size: "sm", onClick: reset }));
      return;
    }
    renderEntryList(visible.map((pkg) => receipt(pkg, selectedPlatform)), contentArea, true, true);
    for (const id of missing) {
      const line = ctx2.ui.h("div", "un-cmp-change");
      line.append(ctx2.ui.h("span", null, id + " \xB7 " + ls.absent));
      for (const action of ["follow", "favorite"]) {
        const saved = action === "favorite";
        if (!(saved ? ids.favorites : ids.following).includes(id)) continue;
        line.append(ctx2.ui.button(saved ? ls.unsave : ls.unfollow, {
          size: "sm",
          onClick: () => void books.edit({ id, action, value: false })
        }));
      }
      contentArea.append(line);
    }
  }
  function renderContentOnly() {
    if (!catalog && activeTab !== "rankings") return;
    memoryGate.reset();
    contentArea.replaceChildren();
    if (activeTab === "discover" && catalog) {
      renderSubBar(null);
      metaBar.replaceChildren();
      metaBar.hidden = true;
      discover.render(contentArea, getFilteredPackages(), catalog.packages);
      return;
    }
    if (activeTab === "idea") {
      renderIdeaRadar();
      return;
    }
    if (activeTab === "library") {
      renderLibrary();
      return;
    }
    if (activeTab === "rankings") {
      renderSubBar(null);
      renderMetaBar([], [makePageSizeSelect()]);
      const query = rankingQueries[activeRanking];
      const matches = (packages2) => query ? new Set(matchRankingCandidates(packages2, query).map((pkg) => pkg.id)) : void 0;
      const renderMiss = () => {
        const row = ctx2.ui.h("div", "un-cmp-empty-acts");
        row.append(ctx2.ui.h("span", "un-cmp-muted", isZh ? "\u5F53\u524D\u699C\u5355\u6CA1\u6709\u76F8\u5173\u7ED3\u679C\uFF0C\u53EF\u4EE5\u53BB\u5168\u5E02\u573A\u641C\u7D22\u3002" : "No match in this ranking. Search the full market instead."));
        row.append(ctx2.ui.button(isZh ? "\u5728\u5168\u5E02\u573A\u641C\u7D22" : "Search the full market", {
          size: "sm",
          onClick: () => {
            activeTab = "explore";
            submitPrimaryInput(query);
          }
        }));
        contentArea.append(row);
      };
      if (!isDownloadBoard(activeRanking)) {
        const pool = getFilteredPackages();
        const picks2 = activeRanking === "picks";
        const rows = picks2 ? curated(pool).map(({ pkg, rank: rank2, reason }) => ({ ...receipt(pkg, selectedPlatform), rank: rank2, curatorNote: reason })) : lightest(pool).map(({ pkg, rank: rank2, tokens }) => ({
          ...receipt(pkg, selectedPlatform),
          rank: rank2,
          metricMain: "\u2248 " + formatNum.format(tokens) + " tokens"
        }));
        const ids = matches(pool);
        const visible2 = ids ? rows.filter((row) => ids.has(row.id)) : rows;
        contentArea.append(ctx2.ui.h("p", "un-cmp-desc un-cmp-rule", picks2 ? ls.picksRule : ls.lightRule));
        if (picks2 && !authorPicks.length) {
          const empty = ctx2.ui.h("div", "un-cmp-curator-empty");
          empty.append(svgIcon(doc, "compass", 28), ctx2.ui.h("strong", null, ls.emptyPicks));
          contentArea.append(empty);
        } else if (!visible2.length && query) renderMiss();
        else if (!visible2.length) contentArea.append(ctx2.ui.placeholder(s2.rankingEmpty));
        else renderEntryList(visible2, contentArea, true, true);
        return;
      }
      const issue = issues[activeRanking];
      if (!issue) {
        const preview = rankingPreviews[activeRanking] ?? (catalog ? prepareRankingPreview(catalog, activeRanking, Date.now()) : null);
        if (!preview) {
          contentArea.append(ctx2.ui.placeholder(isZh ? "\u5E02\u573A\u76EE\u5F55\u5C1A\u672A\u5C31\u7EEA\uFF0C\u6682\u65F6\u65E0\u6CD5\u663E\u793A\u5019\u9009\u3002" : "The market catalog is unavailable. No candidates can be shown yet."));
          return;
        }
        const rising = activeRanking === "rising";
        const candidates = preview.catalog.packages.filter(
          (pkg) => (!compatibleOnly || resolveOsCompat(pkg, selectedPlatform).allowed) && (!officialOnly || pkg.score.official || pkg.score.certified)
        );
        candidates.sort(previewOrder(activeRanking));
        const countOf = (pkg) => rising ? pkg.score.weekly : pkg.score.downloads;
        const observed2 = candidates.filter((pkg) => countOf(pkg) !== null);
        const fetching = refreshingIssues.has(activeRanking);
        const note = fetching ? isZh ? "\u6B63\u5728\u8865\u53D6\u4E0B\u8F7D\u7EDF\u8BA1\u3002" : "Fetching download statistics." : rising && !freshIndex ? isZh ? "\u5B98\u65B9\u9996\u53D1\u7D22\u5F15\u5C1A\u672A\u53D6\u9F50\u3002" : "The official first-release index is incomplete." : isZh ? "\u5B8C\u6574\u699C\u5355\u5C1A\u672A\u5C31\u7EEA\u3002" : "The complete ranking is not ready.";
        contentArea.append(
          ctx2.ui.h("p", "un-cmp-muted", note),
          ctx2.ui.h("p", "un-cmp-muted", isZh ? `\u5F53\u524D\u5019\u9009 ${candidates.length} \u9879 \xB7 \u53D6\u5F97\u4E0B\u8F7D\u7EDF\u8BA1 ${observed2.length} \u9879 \xB7 \u6309\u5DF2\u77E5\u4E0B\u8F7D\u91CF\u9884\u89C8\uFF0C\u7F3A\u6570\u7F6E\u540E\uFF0C\u4E0D\u6807\u540D\u6B21` : `${candidates.length} candidates \xB7 ${observed2.length} with download data \xB7 unranked preview`)
        );
        if (preview.source === "registry") contentArea.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u9884\u89C8\u6570\u636E\u6765\u6E90\uFF1Anpm \u641C\u7D22\u7684\u6EDA\u52A8\u4E0B\u8F7D\u7EDF\u8BA1\u3002" : "Preview source: rolling download counts from npm search."));
        if (!candidates.length) {
          if (query) {
            renderMiss();
            return;
          }
          contentArea.append(ctx2.ui.placeholder(isZh ? "\u5F53\u524D\u8D44\u6599\u548C\u7B5B\u9009\u6761\u4EF6\u4E0B\u6682\u65E0\u53EF\u5C55\u793A\u7684\u5019\u9009\u3002" : "No candidates match the available data and filters."));
          return;
        }
        const matchingIds2 = matches(candidates);
        const visible2 = matchingIds2 ? candidates.filter((pkg) => matchingIds2.has(pkg.id)) : candidates;
        if (!visible2.length && query) {
          renderMiss();
          return;
        }
        renderEntryList(visible2.map((pkg) => {
          const count = countOf(pkg);
          return { ...receipt(pkg, selectedPlatform), metricMain: count === null ? isZh ? "\u4E0B\u8F7D\u7EDF\u8BA1\u6682\u7F3A" : "Download data unavailable" : rising ? isZh ? `\u8FD1 7 \u65E5 ${s2.downloadsUnit(formatNum.format(count))}` : `${s2.downloadsUnit(formatNum.format(count))} in 7 days` : s2.downloadsUnit(formatNum.format(count)) };
        }), contentArea, true, true);
        return;
      }
      const packages = issue.catalog.packages.flatMap((row) => {
        const current = pkgById.get(row.id);
        if (!current) return [];
        return [{ ...current, fresh: row.fresh, score: {
          ...current.score,
          window: row.score.window,
          downloads: activeRanking === "hot" ? row.score.downloads : current.score.downloads,
          weekly: activeRanking === "rising" ? row.score.weekly : current.score.weekly
        } }];
      }).filter(
        (pkg) => (!compatibleOnly || resolveOsCompat(pkg, selectedPlatform).allowed) && (!officialOnly || pkg.score.official || pkg.score.certified)
      );
      const board = buildRanking({ ...issue.catalog, packages }, activeRanking, { platform: selectedPlatform, compatibleOnly: false }, query ? Infinity : 60);
      const matchingIds = matches(packages);
      const visible = matchingIds ? board.entries.filter((item) => matchingIds.has(item.id)) : board.entries;
      const windowText = board.window ? `${board.window.start} ~ ${board.window.end}` : "";
      const ruleNote = activeRanking === "hot" ? s2.rankingHotRule(windowText) : isZh ? `\u8FD1 ${board.officialNewDays} \u65E5\u9996\u53D1 \xB7 \u6309\u8FD1 7 \u65E5 npm \u4E0B\u8F7D\u91CF\u6392\u5E8F` : `First released in the last ${board.officialNewDays} days \xB7 ranked by 7-day npm downloads`;
      const updated = new Date(issue.publishedAt).toLocaleString(s2.locale);
      contentArea.append(
        ctx2.ui.h("p", "un-cmp-desc un-cmp-rule", ruleNote),
        ctx2.ui.h("p", "un-cmp-muted", issue.source === "catalog" ? isZh ? "\u5B98\u65B9\u76EE\u5F55\u4E0B\u8F7D\u5FEB\u7167 \xB7 \u8BFB\u53D6\u4E8E " + updated : "Official catalog snapshot \xB7 read " + updated : isZh ? "\u699C\u5355\u66F4\u65B0\u4E8E " + updated + " \xB7 \u6BCF 6 \u5C0F\u65F6\u68C0\u67E5\u4E00\u6B21" : "Ranking updated " + updated + " \xB7 checked every 6 hours")
      );
      if (issue.source === "registry") contentArea.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u6570\u636E\u6765\u6E90\uFF1Anpm \u5B9E\u65F6\u641C\u7D22\u7684\u6EDA\u52A8\u4E0B\u8F7D\u7EDF\u8BA1\u3002" : "Source: rolling download counts from live npm search."));
      if ((attempts[activeRanking] ?? 0) > issue.publishedAt && !refreshingIssues.has(activeRanking)) {
        contentArea.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u672C\u8F6E\u7EDF\u8BA1\u672A\u53D6\u9F50\uFF0C\u4ECD\u663E\u793A\u4E0A\u4E00\u6B21\u5B8C\u6574\u699C\u5355\u3002" : "This update was incomplete. Showing the last complete ranking."));
      }
      const ranks = new Set(visible.map((item) => item.id));
      const withoutRank = matchingIds ? packages.filter((pkg) => matchingIds.has(pkg.id) && !ranks.has(pkg.id)) : [];
      if (!visible.length && !withoutRank.length) {
        if (query) renderMiss();
        else contentArea.append(ctx2.ui.placeholder(s2.rankingEmpty));
        return;
      }
      const entries = visible.map((item) => ({
        ...item,
        metricMain: activeRanking === "hot" ? s2.downloadsUnit(formatNum.format(item.score.downloads ?? 0)) : isZh ? `\u8FD1 7 \u65E5 ${s2.downloadsUnit(formatNum.format(item.metricValue))}` : `${s2.downloadsUnit(formatNum.format(item.metricValue))} in 7 days`
      }));
      if (withoutRank.length) entries.push(...withoutRank.map((pkg) => ({
        ...receipt(pkg, selectedPlatform),
        metricMain: isZh ? "\u7EDF\u8BA1\u671F\u5185 0 \u6B21\u4E0B\u8F7D \xB7 \u672A\u4E0A\u699C" : "0 downloads in the period \xB7 not ranked"
      })));
      renderEntryList(entries, contentArea, true, true);
      return;
    }
    if (!catalog) return;
    const filteredPool = getFilteredPackages();
    const filteredCatalog = { ...catalog, packages: filteredPool };
    if (selectedAuthor) {
      const targetLower = selectedAuthor.toLowerCase();
      const matched = filteredPool.filter(
        (pkg) => authorOf(pkg).toLowerCase() === targetLower || pkg.metadata?.maintainers?.some((m) => m.toLowerCase() === targetLower)
      );
      const profileHref = authorHomeUrl(selectedAuthor, matched);
      renderSubBar({
        backLabel: returnFromAuthor ? s2.backPrevious : s2.backHome,
        onBack: goBackFromAuthor,
        title: s2.authorViewTitle(selectedAuthor),
        desc: s2.sectionPageSub(matched.length),
        action: profileHref ? externalLink(ctx2, s2.authorProfile, profileHref, { cls: "un-cmp-link-pill", icon: "arrow-square-out" }) : null
      });
      renderMetaBar([], [makeMatchSortSelect(), makePageSizeSelect()]);
      if (!matched.length) {
        renderEmptyWithRecovery(s2.noCompatResults);
        return;
      }
      renderEntryList(sortMatchedEntries(compareCandidates(matched, selectedPlatform)), contentArea, true, true);
      return;
    }
    if (submittedQuery) {
      const plan = planNeeds(catalog, submittedQuery);
      const { needs, omitted } = plan;
      const filters = searchRestrictions(submittedQuery).map((rule) => rule.label);
      const qqOverview = needs.length === 1 && !filters.length && !wantsLight(submittedQuery) && /^(?:qq(?:\s*群(?:聊)?)?|onebot|napcat)$/i.test(needs[0].term);
      const purposeGroups = qqOverview ? qqPurposeGroups(filteredCatalog.packages).filter((group) => group.packages.length) : catalogPurposeGroups(filteredCatalog.packages, submittedQuery);
      if (purposeGroups) {
        const groups2 = purposeGroups;
        const total2 = new Set(groups2.flatMap((group) => group.packages.map((pkg) => pkg.id))).size;
        renderSubBar({
          backLabel: s2.backHome,
          onBack: resetAllFilters,
          title: s2.searchPageTitle(submittedQuery),
          desc: s2.searchPageSub(total2)
        });
        renderMetaBar([], [makePageSizeSelect()]);
        if (!total2) renderEmptyWithRecovery(s2.noResults);
        else contentArea.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u4E0B\u65B9\u6309\u4E3B\u8981\u7528\u9014\u5206\u7EC4\uFF0C\u70B9\u5F00\u67E5\u770B\u5168\u90E8\u3002\u5361\u7247\u4E0A\u7684\u5929\u5E73\u53EF\u52A0\u5165\u5BF9\u6BD4\u3002" : "Expand a purpose below. Select the scales on a card to compare extensions."));
        const exactName = submittedQuery.trim().normalize("NFKC").toLowerCase();
        const direct = searchCatalogGroups(filteredCatalog, submittedQuery, { platform: selectedPlatform, compatibleOnly: false }, plan)[0]?.hits.filter((hit) => !retired(hit.item)).filter((hit) => hit.item.name.normalize("NFKC").toLowerCase() === exactName || qqOverview && hit.evidence.length).slice(0, 3) ?? [];
        if (direct.length) {
          contentArea.append(ctx2.ui.section(isZh ? "\u4F18\u5148\u67E5\u770B" : "Top matches"));
          renderEntryList(direct.map(({ item, evidence }) => ({ ...receipt(item, selectedPlatform), searchEvidence: evidence })), contentArea, true);
        }
        for (const group of groups2) {
          const details = ctx2.ui.h("details", "un-cmp-need-group un-cmp-qq-purpose");
          const label = isZh ? group.title : group.titleEn;
          details.append(ctx2.ui.h("summary", null, `${label} \xB7 ${group.packages.length}`));
          details.addEventListener("toggle", () => {
            if (!details.open || details.childElementCount > 1) return;
            const packages = group.packages.slice().sort((a, b) => a.name.localeCompare(b.name, s2.locale) || a.id.localeCompare(b.id));
            const entries = compareCandidates(packages, selectedPlatform).map((entry) => ({
              ...entry,
              searchEvidence: discoveryEvidence(pkgById.get(entry.id)).filter((feature) => !qqOverview || feature.label.startsWith("QQ") || group.id === "voice" && feature.label === "\u8BED\u97F3\u8F6C\u5199")
            }));
            renderEntryList(entries, details, true);
          }, { signal: signal2 });
          contentArea.append(details);
        }
        return;
      }
      const named2 = namedQuery(catalog.packages, submittedQuery);
      const targets = named2?.item ? [named2.item] : named2?.alternatives ?? [];
      const groups = searchCatalogGroups(
        filteredCatalog,
        submittedQuery,
        { platform: selectedPlatform, compatibleOnly: false },
        targets.length ? { needs: targets.map((p) => ({ query: submittedQuery, term: p.id })), omitted: 0 } : plan
      );
      if (named2 && !targets.length) for (const group of groups) group.hits = [];
      const total = new Set(groups.flatMap((group) => group.hits.map((hit) => hit.item.id))).size;
      renderSubBar({
        backLabel: s2.backHome,
        onBack: resetAllFilters,
        title: s2.searchPageTitle(submittedQuery),
        desc: s2.searchPageSub(total)
      });
      if (named2?.ambiguous && total) contentArea.append(ctx2.ui.h(
        "p",
        "un-cmp-muted",
        isZh ? "\u540D\u79F0\u76F8\u540C\uFF0C\u8BF7\u6838\u5BF9\u5B8C\u6574\u5305\u540D\u3002" : "Multiple listings share this name. Check their package IDs."
      ));
      if (named2?.approximate && total) contentArea.append(ctx2.ui.h(
        "p",
        "un-cmp-muted",
        isZh ? "\u8FD1\u4F3C\u540D\u79F0\uFF0C\u8BF7\u6838\u5BF9\u5B8C\u6574\u5305\u540D\u3002" : "Similar name. Check the full package ID."
      ));
      const grouped = groups.length > 1;
      const tasks = taskGroups(groups);
      if (grouped || tasks.some((g) => g.hits.some((hit) => hit.evidence.length))) {
        contentArea.append(missionView(
          ctx2,
          isZh,
          submittedQuery,
          selectedPlatform,
          tasks,
          installed,
          picks,
          (p) => openDrawerFor(receipt(p, selectedPlatform))
        ));
      }
      const shortcuts = ctx2.ui.h("nav", "un-cmp-needs-nav");
      shortcuts.setAttribute("aria-label", isZh ? "\u8DF3\u5230\u5BF9\u5E94\u9700\u6C42" : "Jump to a need");
      renderMetaBar(grouped ? [shortcuts] : [], [makeMatchSortSelect(), makePageSizeSelect()]);
      if (filters.length) contentArea.append(ctx2.ui.h("p", "un-cmp-muted", filters.join(" \xB7 ")));
      if (omitted) contentArea.append(ctx2.ui.h("p", "un-cmp-muted", isZh ? "\u4E00\u6B21\u6700\u591A\u67E5\u770B 8 \u9879\u9700\u6C42\uFF0C\u8FD8\u6709 " + omitted + " \u9879\u8BF7\u5206\u5F00\u641C\u7D22\u3002" : "Up to 8 needs per search. Search the remaining " + omitted + " separately."));
      if (!total && groups.length <= 1) {
        renderEmptyWithRecovery(filters.length ? filters.join(" \xB7 ") + " \xB7 " + s2.noResults : s2.noResults);
        return;
      }
      for (const group of groups) {
        const parent = grouped ? ctx2.ui.h("section", "un-cmp-need-group") : contentArea;
        const heading = ctx2.ui.h("div", "un-cmp-need-heading");
        if (grouped) {
          parent.tabIndex = -1;
          const label = group.term;
          heading.append(
            ctx2.ui.h("strong", null, label),
            ctx2.ui.h("span", "un-cmp-muted", s2.sectionPageSub(group.hits.length))
          );
          parent.append(heading);
          const jump = ctx2.ui.h("button", "un-cmp-scene-pill", label + " \xB7 " + group.hits.length);
          jump.type = "button";
          jump.addEventListener("click", () => {
            parent.focus({ preventScroll: true });
            parent.scrollIntoView({ block: "start" });
          });
          shortcuts.append(jump);
        }
        const fallbackGame = group.hits[0]?.fallbackGame;
        if (fallbackGame) parent.append(ctx2.ui.placeholder(isZh ? `\u672A\u627E\u5230\u660E\u786E\u63D0\u53CA\u300C${fallbackGame}\u300D\u7684\u6269\u5C55\uFF0C\u4EE5\u4E0B\u662F\u5176\u4ED6\u6E38\u620F\u76F8\u5173\u6269\u5C55\u3002` : `No extension explicitly mentions \u201C${fallbackGame}\u201D. Related game extensions are shown below.`));
        const entries = compareCandidates(group.hits.map((hit) => hit.item), selectedPlatform);
        if (entries.length) {
          const sorted2 = sortMatchedEntries(entries.map((entry, index) => ({
            ...entry,
            searchEvidence: group.hits[index].evidence,
            searchMissing: group.hits[index].missing
          })));
          if (!grouped || sorted2.length <= 3) renderEntryList(sorted2, parent, true, !grouped);
          else {
            const list = ctx2.ui.h("div", "un-cmp-need-group");
            renderEntryList(sorted2.slice(0, 3), list, true);
            const showAll = ctx2.ui.button((isZh ? "\u67E5\u770B\u5168\u90E8 " : "Show all ") + sorted2.length, { size: "sm", onClick: () => {
              showAll.remove();
              list.replaceChildren();
              renderEntryList(sorted2, list, true);
            } });
            heading.append(showAll);
            parent.append(list);
          }
        } else {
          parent.append(ctx2.ui.placeholder(s2.noResults), askCoo(submittedQuery));
          if (compatibleOnly || officialOnly) parent.append(ctx2.ui.button(isZh ? "\u653E\u5BBD\u5E73\u53F0\u548C\u8BA4\u8BC1\u7B5B\u9009" : "Clear platform and certification filters", { size: "sm", onClick: () => {
            officialOnly = false;
            compatibleOnly = false;
            compatCheck.setChecked(false);
            renderAll();
          } }));
        }
        if (grouped) contentArea.append(parent);
      }
      return;
    }
    if (activeSceneId) {
      const sc = CURATED_SCENES.find((x) => x.id === activeSceneId);
      renderSubBar(null);
      let hits = [];
      if (sc?.guideCatId && sc.guidePurposeId) {
        const byPurpose = findByPurpose(filteredCatalog, sc.guideCatId, sc.guidePurposeId, {
          platform: selectedPlatform,
          compatibleOnly: false
        });
        hits = byPurpose ? byPurpose.entries.map((e) => e.item) : [];
      }
      if (!hits.length && sc) {
        hits = searchCatalog(filteredCatalog, sc.query, { platform: selectedPlatform, compatibleOnly: false });
      }
      const sceneLabel = sc ? s2.sceneLabels[sc.id] ?? sc.query : "";
      renderMetaBar(
        [ctx2.ui.h("span", "un-cmp-muted un-cmp-num", `${sceneLabel} \xB7 ${s2.sectionPageSub(hits.length)}`)],
        [makeMatchSortSelect(), makePageSizeSelect()]
      );
      if (!hits.length) {
        renderEmptyWithRecovery(s2.noCompatResults);
        return;
      }
      renderEntryList(sortMatchedEntries(compareCandidates(hits, selectedPlatform)), contentArea, false, true);
      return;
    }
    renderSubBar(null);
    if (activeCategory === "all" && isZh) {
      const example = "QQ \u7FA4\u804A\u548C\u8BED\u97F3\u8F6C\u5199";
      const groups = searchCatalogGroups(filteredCatalog, example, { platform: selectedPlatform, compatibleOnly: true });
      const rows = mission(groups, selectedPlatform, installed, /* @__PURE__ */ new Map());
      if (rows.length === 2 && rows.every((row) => row.verified)) {
        const preview = ctx2.ui.h("div", "un-cmp-plan-preview");
        const text = ctx2.ui.h("div");
        text.append(ctx2.ui.h("small", null, "\u8BD5\u7B97\u4E00\u4EF6\u4E8B"), ctx2.ui.h("strong", null, "\u6211\u60F3\u628A QQ \u7FA4\u91CC\u7684\u8BED\u97F3\u8F6C\u6210\u6587\u5B57"));
        preview.append(text);
        for (const mode of ["few", "light"]) {
          const bundle = new Set(assemble(rows, mode, installed).values());
          const costs = [...bundle].map((id) => budget(pkgById.get(id)));
          const tokens = costs.includes(null) ? "\u4F30\u7B97\u4E0D\u5168" : "\u7EA6 " + formatNum.format(costs.reduce((a, b) => a + (b ?? 0), 0)) + " tokens";
          const metric = ctx2.ui.h("div");
          metric.append(ctx2.ui.h("small", null, mode === "few" ? "\u5C3D\u91CF\u5C11\u88C5" : "\u4F4E\u4E0A\u4E0B\u6587"), ctx2.ui.h("strong", null, bundle.size + " \u4E2A\u5305 \xB7 " + tokens));
          preview.append(metric);
        }
        preview.append(ctx2.ui.button("\u770B\u770B\u600E\u4E48\u642D", { size: "sm", onClick: () => submitPrimaryInput(example) }));
        contentArea.append(preview);
      }
    }
    const updatedDate = new Date(catalog.generatedAt);
    if (activeCategory === "fresh") {
      const dateOf = (pkg) => Math.max(...pkg.fresh.map((f) => Date.parse(f.date)));
      const freshItems = filteredPool.filter((pkg) => isFresh(pkg)).sort((a, b) => dateOf(b) - dateOf(a) || a.id.localeCompare(b.id));
      renderMetaBar(
        [ctx2.ui.h("span", "un-cmp-muted un-cmp-num", `${s2.sectionPageSub(freshItems.length)} \xB7 ${s2.freshSub}`)],
        [makePageSizeSelect()]
      );
      if (!freshItems.length) {
        renderEmptyWithRecovery(s2.emptySection);
        return;
      }
      renderEntryList(freshItems.map((p) => receipt(p, selectedPlatform)), contentArea, true, true);
      return;
    }
    const scoped = activeCategory === "all" ? filteredPool : filteredPool.filter((pkg) => classifyPackage(pkg) === activeCategory);
    const sorted = sortPackages(scoped);
    const statusText = activeCategory === "all" ? s2.sectionPageSub(sorted.length) : `${s2.categoryNames[activeCategory]} \xB7 ${s2.sectionPageSub(sorted.length)}`;
    const statusEl = ctx2.ui.h("span", "un-cmp-muted un-cmp-num", statusText);
    statusEl.title = updatedDate.toLocaleString(s2.locale);
    const shuffle = ctx2.ui.button(s2.shuffleBrowse, {
      size: "sm",
      onClick: () => {
        shuffleSeed = Math.random().toString(36).slice(2);
        currentPageIdx = 0;
        renderContentOnly();
      }
    });
    renderMetaBar([statusEl], [makeBrowseSortSelect(), shuffle, makePageSizeSelect()]);
    if (!sorted.length) {
      renderEmptyWithRecovery(s2.noCompatResults);
      return;
    }
    renderEntryList(
      sorted.map((p) => receipt(p, selectedPlatform)),
      contentArea,
      activeCategory === "all",
      true
    );
  }
  function renderAll() {
    const library = activeTab === "library";
    root2.classList.toggle("un-cmp-library", library);
    compatCheck.el.hidden = library;
    officialFilter.hidden = library || activeTab === "idea";
    officialFilter.setAttribute("aria-pressed", String(officialOnly));
    rankingBar.hidden = activeTab !== "rankings";
    rankingActions.hidden = rankingBar.hidden || !isDownloadBoard(activeRanking) || !!ctx2.standalone;
    examples.hidden = activeTab !== "explore" || !!selectedAuthor || !!submittedQuery || activeCategory !== "all";
    goal.hidden = examples.hidden;
    shelfBar.hidden = activeTab !== "library";
    updateBadge();
    for (const { id, button } of rankingTabs) button.setAttribute("aria-pressed", String(id === activeRanking));
    renderCategoryBar();
    renderContentOnly();
    renderCompareTray();
  }
  const snapshot = () => ctx2.invoke("snapshot", ["enhanced-catalog.json"]).catch(() => null);
  const bundled = ctx2.standalone ? snapshot() : ctx2.invoke("market-view", ["peek"]).then((view) => view.catalog).catch(snapshot);
  const detected = ctx2.invoke("platform").catch(() => hostPlatform);
  let freshIndex = false;
  let marketComplete = false;
  const adopt = (next) => {
    catalog = next;
    pkgById = new Map(next.packages.map((pkg) => [pkg.id, pkg]));
    for (let i = compareIds.length - 1; i >= 0; i--) if (!pkgById.has(compareIds[i])) compareIds.splice(i, 1);
    for (const id of ["hot", "rising"]) {
      delete rankingPreviews[id];
      if (ctx2.standalone && next.source !== "host") {
        const saved = prepareRankingIssue(next, id, Date.now(), {});
        if (saved && (!issues[id] || saved.publishedAt > issues[id].publishedAt)) issues[id] = saved;
      }
    }
    updateBadge();
  };
  const loadInitial = async (force = false) => {
    if (refreshing || signal2.aborted) return;
    if (books.loaded && force) void books.load();
    refreshing = true;
    refreshMarket.disabled = true;
    if (force || !catalog) marketStatus.textContent = isZh ? "\u6B63\u5728\u8BFB\u53D6\u5E02\u573A\u2026" : "Reading marketplace\u2026";
    try {
      if (ctx2.standalone) {
        const base = await bundled;
        if (!base) throw new Error("snapshot");
        if (ctx2.standalone === "file") {
          if (signal2.aborted) return;
          adopt(base);
          marketStatus.textContent = (isZh ? "\u672C\u5730\u9884\u89C8 \xB7 " : "Local preview \xB7 ") + s2.sectionPageSub(base.packages.length) + " \xB7 " + new Date(base.generatedAt).toLocaleString(s2.locale);
          renderAll();
          return;
        }
        const latest = await readOfficialCatalog(base, AbortSignal.any([signal2, AbortSignal.timeout(marketTimeout(force))]));
        if (signal2.aborted) return;
        adopt(latest);
        freshIndex = true;
        marketStatus.textContent = (isZh ? "\u5B98\u65B9\u76EE\u5F55 \xB7 " : "Official catalog \xB7 ") + s2.sectionPageSub(latest.packages.length) + " \xB7 " + new Date(latest.generatedAt).toLocaleString(s2.locale);
        if (activeTab !== "idea" || !submittedIdea) renderAll();
        return;
      }
      const view = await ctx2.invoke(
        "market-view",
        [force ? "force" : "check", catalog?.revision ?? catalog?.generatedAt]
      );
      if (signal2.aborted) return;
      if (view.catalog) adopt(view.catalog);
      if (!catalog) throw new Error("empty catalog");
      freshIndex = view.fresh;
      marketComplete = view.fresh;
      const timestamp = new Date(catalog.generatedAt).toLocaleString(s2.locale);
      marketStatus.textContent = (isZh ? freshIndex ? "\u5E02\u573A\u6838\u9A8C\u4E8E " : "\u6CBF\u7528\u4E0A\u6B21\u76EE\u5F55 \xB7 " : freshIndex ? "Verified " : "Saved catalog \xB7 ") + timestamp + " \xB7 " + s2.sectionPageSub(catalog.packages.length);
      if (!view.catalog) return;
      if (activeTab !== "idea" || !submittedIdea || !contentArea.querySelector(".un-cmp-verdict")) renderAll();
    } catch {
      if (signal2.aborted) return;
      marketComplete = freshIndex = false;
      if (!catalog) {
        const fallback = await bundled;
        if (signal2.aborted) return;
        if (fallback) {
          adopt(fallback);
          renderAll();
        }
      }
      marketStatus.textContent = catalog ? isZh ? `\u5E02\u573A\u672A\u53D6\u9F50 \xB7 \u6CBF\u7528 ${new Date(catalog.generatedAt).toLocaleString(s2.locale)} \u7684\u5B8C\u6574\u76EE\u5F55` : `Market refresh incomplete \xB7 using the complete catalog from ${new Date(catalog.generatedAt).toLocaleString(s2.locale)}` : isZh ? "\u5E02\u573A\u76EE\u5F55\u6682\u672A\u53D6\u9F50\uFF0C\u8BF7\u70B9\u300C\u5237\u65B0\u5E02\u573A\u300D\u91CD\u8BD5\u3002" : "Market catalog incomplete. Select Refresh market to retry.";
      if (!catalog) {
        if (activeTab === "rankings") renderContentOnly();
        else contentArea.replaceChildren(ctx2.ui.placeholder(marketStatus.textContent));
      }
    } finally {
      refreshing = false;
      if (!signal2.aborted) refreshMarket.disabled = false;
    }
  };
  async function refreshRankings(manual) {
    const source = catalog;
    if (ctx2.standalone || !source || !marketComplete || signal2.aborted || refreshing || refreshingIssues.size) return;
    const now = Date.now();
    const indexComplete = freshIndex;
    const due = manual ? [manual] : ["hot", "rising"].filter((id) => rankingDue(now, attempts[id], issues[id]) && (id === "hot" || indexComplete || !issues.rising));
    let fallback;
    if (!due.length) return;
    refreshRanking.disabled = true;
    await Promise.all(due.map(async (id) => {
      attempts[id] = now;
      refreshingIssues.add(id);
      if (activeTab === "rankings") renderContentOnly();
      try {
        const window2 = id === "hot" ? "month" : "week";
        const missing = source.packages.filter((pkg) => id === "hot" || isRisingCandidate(pkg, source)).map((pkg) => pkg.id);
        const counts = /* @__PURE__ */ Object.create(null);
        for (let i = 0; i < missing.length && !signal2.aborted; i += 1e3) {
          const result = await ctx2.invoke("ranking-downloads", [missing.slice(i, i + 1e3), window2, true]).catch(() => null);
          if (result?.counts) Object.assign(counts, result.counts);
          if (result?.rateLimited) break;
        }
        if (signal2.aborted || source !== catalog || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) !== new Date(now).toISOString().slice(0, 10)) return;
        const canPublish = id === "hot" || indexComplete;
        let issue = canPublish ? checkedRanking(source, id, now, counts) : null;
        if (!issue) {
          fallback ??= ctx2.invoke("registry-ranking").catch(() => null);
          const alternate = await fallback;
          if (signal2.aborted) return;
          if (source !== catalog || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10) !== new Date(now).toISOString().slice(0, 10)) return;
          if (canPublish) issue = checkedRanking(source, id, now, counts, alternate?.[window2]);
          if (!issue) rankingPreviews[id] = prepareRankingPreview(source, id, now, counts, alternate?.[window2]);
        }
        if (issue) {
          issues[id] = issue;
          ctx2.memo.set(`ranking-issues-v3:${s2.lang}`, issues);
        }
      } finally {
        if (source !== catalog || new Date(now).toISOString().slice(0, 10) !== (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)) delete attempts[id];
        refreshingIssues.delete(id);
        if (!signal2.aborted && !refreshingIssues.size) refreshRanking.disabled = false;
        if (!signal2.aborted && activeTab === "rankings") renderContentOnly();
      }
    }));
  }
  const marketTimer = doc.defaultView?.setInterval(() => {
    if (ctx2.standalone && ctx2.standalone !== "file" && doc.visibilityState === "visible") void loadInitial();
  }, 30 * 6e4);
  doc.addEventListener("visibilitychange", () => {
    if (!ctx2.standalone && doc.visibilityState === "visible") void loadInitial().then(() => refreshRankings());
  }, { signal: signal2 });
  const rankingTimer = doc.defaultView?.setInterval(() => {
    if (doc.visibilityState !== "visible" || ctx2.standalone) return;
    if (!ctx2.standalone) void loadInitial().then(() => refreshRankings());
    else void refreshRankings();
  }, 6e4);
  signal2.addEventListener("abort", () => {
    doc.defaultView?.clearInterval(marketTimer);
    doc.defaultView?.clearInterval(rankingTimer);
  }, { once: true });
  if (!ctx2.standalone) void fetch("/api/extensions", { signal: signal2, cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((data) => {
    if (signal2.aborted || !Array.isArray(data?.extensions)) return;
    for (const item of data.extensions) {
      if (item?.state !== "removed" && typeof item?.name === "string" && typeof item.installedVersion === "string")
        installed.set(item.name, item.installedVersion);
    }
    if (activeTab === "explore" && !selectedAuthor && catalog) renderContentOnly();
  }).catch(() => {
  });
  void books.load();
  if (catalog) renderAll();
  void detected.then((platform) => {
    if (signal2.aborted || platformChosen || selectedPlatform === platform) return;
    selectedPlatform = hostPlatform = platform;
    platformSelect.value = platform;
    if (catalog) renderAll();
  });
  void bundled.then((base) => {
    if (!base || catalog || signal2.aborted) return;
    adopt(base);
    marketStatus.textContent = (isZh ? "\u6B63\u5728\u5237\u65B0 \xB7 \u672C\u5730\u76EE\u5F55 " : "Refreshing \xB7 saved catalog ") + new Date(base.generatedAt).toLocaleString(s2.locale);
    renderAll();
  });
  void loadInitial().then(() => refreshRankings());
}

// src/web/client.ts
var files = /* @__PURE__ */ new Set(["enhanced-catalog.json", "release-history.json", "discussions.json"]);
var storageKey = "compass:library:v1";
var version = new URL(import.meta.url).search;
function createBrowserContext(root2, language, signal2) {
  const session = location.hostname === "127.0.0.1" && /^#overlay=([\da-f-]{36})$/i.exec(location.hash)?.[1];
  const embedded2 = document.getElementById("snapshot-enhanced-catalog.json") !== null;
  const s2 = getStrings(language);
  const memory = /* @__PURE__ */ new Map();
  const requests = /* @__PURE__ */ new Map();
  function own(item) {
    if (signal2.aborted) item.dispose();
    else signal2.addEventListener("abort", () => item.dispose(), { once: true });
    return item;
  }
  function timeout(fn, ms) {
    const dispose = () => {
      clearTimeout(timer);
      signal2.removeEventListener("abort", dispose);
    };
    const timer = window.setTimeout(() => {
      dispose();
      if (!signal2.aborted) fn();
    }, ms);
    signal2.addEventListener("abort", dispose, { once: true });
    return { dispose };
  }
  async function invoke(method, args = []) {
    if (method === "platform") return detectPlatform(navigator.userAgent);
    if (method === "snapshot") {
      const file = String(args[0]);
      if (!files.has(file)) throw new Error("Unknown snapshot");
      let data = requests.get(file);
      if (embedded2 && !data) {
        data = Promise.resolve(JSON.parse(document.getElementById("snapshot-" + file)?.textContent ?? ""));
        requests.set(file, data);
      }
      if (!data) {
        data = fetch("./" + file + version, { signal: signal2 }).then(async (res) => {
          if (!res.ok) throw new Error(String(res.status));
          return res.json();
        }).catch((error) => {
          requests.delete(file);
          throw error;
        });
        requests.set(file, data);
      }
      return await data;
    }
    if (method !== "library" && method !== "change-library") throw new Error("Host only");
    if (session) {
      const result = await fetch("./library", {
        method: "POST",
        signal: signal2,
        headers: { "Content-Type": "application/json", "x-compass-session": session },
        body: JSON.stringify(method === "library" ? null : args[0])
      });
      if (!result.ok) throw new Error(String(result.status));
      return await result.json();
    }
    const library = readLibrary(JSON.parse(localStorage.getItem(storageKey) ?? "null"));
    if (method === "library") return library;
    const next = editLibrary(library, args[0]);
    localStorage.setItem(storageKey, JSON.stringify(next));
    return next;
  }
  const h = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  };
  function field2(el, opts) {
    el.className = ("field " + (opts.cls ?? "")).trim();
    if (opts.value !== void 0) el.value = opts.value;
    el.disabled = !!opts.disabled;
    el.addEventListener(el.tagName === "SELECT" ? "change" : "input", (e) => {
      if (!(e instanceof InputEvent) || !e.isComposing) opts.onInput?.(el.value);
    });
    el.addEventListener("compositionend", () => opts.onInput?.(el.value));
    el.addEventListener("change", () => opts.onChange?.(el.value));
    el.addEventListener("keydown", (event) => {
      if (event instanceof KeyboardEvent && event.key === "Enter" && !event.isComposing) opts.onCommit?.(el.value);
    });
    return el;
  }
  let liveToast;
  const ui = {
    h,
    button(label, opts = {}) {
      const button = h("button", ["btn", opts.variant, opts.size].filter(Boolean).join(" "), label);
      button.type = "button";
      if (opts.onClick) button.addEventListener("click", opts.onClick);
      return button;
    },
    input(opts = {}) {
      const input = h("input");
      input.type = opts.type ?? "text";
      input.placeholder = opts.placeholder ?? "";
      return field2(input, opts);
    },
    select(opts = {}) {
      const el = h("select");
      for (const item of opts.options ?? []) {
        const { label, value } = typeof item === "string" ? { value: item, label: item } : item;
        el.add(new Option(label ?? value, value));
      }
      return field2(el, opts);
    },
    checkbox(label, opts = {}) {
      const el = h("label", "check");
      const input = h("input");
      input.type = "checkbox";
      input.checked = !!opts.checked;
      input.disabled = !!opts.disabled;
      el.title = opts.title ?? "";
      el.append(input, label);
      input.addEventListener("change", () => opts.onChange?.(input.checked));
      return { el, input, get checked() {
        return input.checked;
      }, setChecked(value) {
        input.checked = value;
      } };
    },
    segmented(items, opts = {}) {
      const el = h("div", "segwrap " + (opts.size ?? ""));
      let current = "";
      function setValue(value) {
        current = value;
        for (const btn of el.querySelectorAll("button")) {
          btn.classList.toggle("active", btn.value === current);
          btn.setAttribute("aria-pressed", String(btn.value === current));
        }
      }
      for (const item of items) {
        const { label, value } = typeof item === "string" ? { value: item, label: item } : item;
        const button = h("button", "seg", label ?? value);
        button.type = "button";
        button.value = value;
        button.addEventListener("click", () => {
          if (current === value) return;
          setValue(value);
          opts.onSelect?.(value);
        });
        el.append(button);
      }
      setValue(opts.value ?? "");
      return { el, get value() {
        return current;
      }, setValue };
    },
    section(title, description) {
      const section = h("div", "section");
      section.append(h("strong", null, title));
      if (description) section.append(h("span", null, description));
      return section;
    },
    placeholder: (text) => h("div", "placeholder", text),
    chip: (text, tone) => h("span", "chip " + (tone ?? ""), text),
    pill: (text, tone) => h("span", "pill " + (tone ?? ""), text),
    msgline: (text, bad) => h("div", bad ? "msgline bad" : "msgline", text),
    kv(rows) {
      const table = h("table", "kv");
      for (const { k, v } of rows) {
        const row = table.insertRow();
        row.append(h("th", null, k));
        row.insertCell().append(v instanceof HTMLElement ? v : String(v ?? "\u2014"));
      }
      return table;
    },
    fmt: {
      count: (n) => n == null ? "\u2014" : n.toLocaleString(s2.locale),
      bytes: (n) => n == null ? "\u2014" : n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : n >= 1024 ? (n / 1024).toFixed(1) + " KB" : n + " B"
    },
    toast(text, tone) {
      liveToast?.dispose();
      const el = h("div", "toast " + (tone ?? ""), text);
      el.setAttribute("role", "status");
      (document.querySelector("dialog[open]:last-of-type") ?? document.body).append(el);
      const dispose = () => {
        el.remove();
        signal2.removeEventListener("abort", dispose);
      };
      signal2.addEventListener("abort", dispose, { once: true });
      timeout(dispose, 2700);
      return liveToast = { dispose };
    },
    drawer(title, body) {
      const dialog = h("dialog", "drawer");
      dialog.setAttribute("role", "dialog");
      dialog.setAttribute("aria-label", title || s2.brandName);
      const header2 = h("div", "drawer-title");
      const dispose = () => {
        if (dialog.open) dialog.close();
        dialog.remove();
        signal2.removeEventListener("abort", dispose);
      };
      header2.append(h("strong", null, title), ui.button(s2.closeModal, { size: "sm", onClick: dispose }));
      dialog.append(header2, typeof body === "string" ? h("pre", "mono", body) : body);
      dialog.addEventListener("close", dispose, { once: true });
      dialog.addEventListener("click", (event) => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dispose();
      });
      if (!signal2.aborted) {
        signal2.addEventListener("abort", dispose, { once: true });
        document.body.append(dialog);
        dialog.showModal();
      }
      return { dispose };
    },
    lightbox(src, alt = "") {
      const img = h("img", "zoom");
      img.alt = alt;
      img.src = src;
      const handle = ui.drawer(alt, img);
      img.addEventListener("click", handle.dispose);
      return handle;
    },
    copyButton(text, opts = {}) {
      const label = opts.label ?? (language.startsWith("zh") ? "\u590D\u5236" : "Copy");
      return ui.button(label, { variant: opts.variant, size: opts.size ?? "sm", async onClick() {
        const content = typeof text === "string" ? text : text();
        try {
          await navigator.clipboard.writeText(content);
          ui.toast(opts.okText ?? (language.startsWith("zh") ? "\u5DF2\u590D\u5236" : "Copied"));
        } catch {
          ui.drawer(label, content);
        }
      } });
    },
    disable(...els) {
      const prior = /* @__PURE__ */ new Map();
      for (const el of els) if (el && !prior.has(el)) {
        prior.set(el, el.disabled);
        el.disabled = true;
      }
      return { dispose() {
        for (const [el, value] of prior) el.disabled = value;
        prior.clear();
      } };
    },
    confirm: async (opts) => !signal2.aborted && window.confirm([opts.title, opts.body].filter(Boolean).join("\n")),
    busy: (title, text) => ui.drawer(title, text ?? "")
  };
  return {
    root: root2,
    language,
    signal: signal2,
    ui,
    timeout,
    own,
    invoke,
    standalone: session ? "overlay" : embedded2 ? "file" : "web",
    memo: {
      get(key2, fallback) {
        if (memory.has(key2)) return memory.get(key2);
        try {
          return JSON.parse(localStorage.getItem("compass:" + key2) ?? "null") ?? fallback;
        } catch {
          return fallback;
        }
      },
      set(key2, value) {
        memory.set(key2, value);
        if (key2.startsWith("complete-market") || key2.startsWith("ranking-")) return;
        try {
          localStorage.setItem("compass:" + key2, JSON.stringify(value));
        } catch {
        }
      }
    }
  };
}

// src/web/standalone.ts
var root = document.querySelector("main");
var controller = new AbortController();
var signal = controller.signal;
var media = matchMedia("(prefers-color-scheme: dark)");
var theme = () => {
  document.documentElement.dataset.colorMode = media.matches ? "dark" : "light";
};
media.addEventListener("change", theme, { signal });
theme();
var preferred = new URLSearchParams(location.search).get("lang");
try {
  preferred ??= localStorage.getItem(LANG_STORAGE_KEY);
} catch {
}
var lang = resolveLang(preferred);
var s = getStrings(lang);
document.documentElement.lang = s.htmlLang;
document.title = s.pageTitle;
var ctx = createBrowserContext(root, lang, signal);
var desktop = window;
var windowsBridge = location.hostname === "127.0.0.1" && /^#overlay=[\da-f-]{36}$/i.test(location.hash) ? desktop.chrome?.webview : void 0;
var native = desktop.webkit?.messageHandlers?.compass ?? windowsBridge;
var header = document.querySelector("header");
var choose = ctx.ui.select({ options: LANG_OPTIONS, value: lang, onChange(value) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, value);
  } catch {
  }
  const url = new URL(location.href);
  url.searchParams.set("lang", value);
  location.replace(url);
} });
choose.setAttribute("aria-label", s.langLabel);
header.append(ctx.ui.h("h1", null, s.brandName), ctx.ui.h("span", "subhead", s.brandSub), choose);
if (native) {
  const close = () => native.postMessage("close");
  const closeButton = ctx.ui.button(s.closeModal, { size: "sm", onClick: close });
  closeButton.classList.add("native-close");
  header.append(closeButton);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && !e.defaultPrevented && !(e.target instanceof HTMLInputElement)) close();
  }, { signal });
}
var official = ctx.ui.h("a", null, s.footerOfficialIndex);
official.href = "https://github.com/Pal-AI-Lab/cortico-extensions";
official.target = "_blank";
official.rel = "noopener noreferrer";
document.querySelector("footer").append(official);
window.addEventListener("pagehide", (event) => {
  if (!event.persisted) controller.abort();
});
try {
  mountCompass(ctx);
  if (native) void ctx.invoke("snapshot", ["enhanced-catalog.json"]).then(() => native.postMessage("ready")).catch(() => {
  });
} catch {
  root.replaceChildren(ctx.ui.placeholder(s.snapshotFailed));
}

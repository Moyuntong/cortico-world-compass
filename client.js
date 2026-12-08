// src/compass/themes.ts
var themes = {
  whale: "DeepSeek \xB7 \u9CB8\u9C7C\u5A18",
  cat: "Gemini \xB7 \u732B\u732B",
  lady: "Claude \xB7 \u5927\u5C0F\u59D0",
  dragon: "GPT \xB7 \u9F99\u5A18"
};
var isTheme = (value) => typeof value === "string" && Object.hasOwn(themes, value);

// src/compass/evidence.ts
var qqTopic = "QQ \u7FA4\u4E0E OneBot";
function withoutSupportContacts(text) {
  return text.replace(/(?:反馈|联系|交流群|交流|讨论|支持)[：:\s]*(?:QQ\s*群|群)[：:\s]*\d{5,}/gi, "").replace(/QQ\s*(?:交流|反馈|讨论)?群[：:\s]*\d{5,}/gi, "");
}
var discoveryRules = [
  ["QQ \u7FA4\u804A\u63A5\u5165", /(?:接入|连接|接任意|通过)\s*(?:QQ\s*群|QQ\s*官方机器人|OneBot\s*v?11)|连接\s*(?:NapCat|SnowLuma)|QQ\s*群(?:聊)?[^。\n]{0,20}(?:收发|接收|发送)消息|QQ group and private chats through|\b(?:qqbot|qqofficial)_send_message\b|\bonebot_call\b/i],
  ["\u8BED\u97F3\u8F6C\u5199", /语音转写|语音识别|(?:语音|音频)(?:转成|转为|转)文字|把(?:群)?语音变成文字|speech[ -]to[ -]text|(?:audio|voice|speech)[_a-z]*_transcribe|transcribe[_ ](?:qq|audio)/i],
  ["\u65E5\u7A0B\u7BA1\u7406", /记录(?:待办|日程)|管理日程|日程(?:管理|与便签)|待办事项|calendar_(?:create|add)|todo_(?:add|create)|日历(?:提醒|同步)/i],
  ["\u65E5\u7A0B\u63D0\u9192", /日程提醒|定时提醒|周期提醒|循环提醒|重复提醒|课表导入|导入课表|timetable_import|reminder_(?:add|create)/i]
];
function discoveryEvidence(item) {
  const description = withoutSupportContacts(item.description);
  const tools = item.tools ?? [];
  return discoveryRules.flatMap(([label, pattern]) => {
    const tool = tools.find((tool2) => pattern.test(tool2.name));
    if (tool) return [{ label, excerpt: tool.name, source: "\u5DE5\u5177\u58F0\u660E" }];
    const excerpt = description.split(/[。；;，,\n]/).filter((line) => !/不支持|尚未支持|(?:不能|不会|无法|仅计划)(?:接入|连接|转写|识别)|does not support|not supported/i.test(line)).map((line) => line.match(pattern)?.[0]).find(Boolean);
    return excerpt ? [{ label, excerpt, source: "\u4F5C\u8005\u7B80\u4ECB" }] : [];
  });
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
  return { features: [...discoveryEvidence(item), ...features], tools };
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
  ["\u8BED\u97F3\u8BC6\u522B", "media", /\basr\b|语音识别|语音转|语音变成文字|音频转文字|听写|音频输入|speech.to.text/i],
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
function detectPlatform(value) {
  if (/android|iphone|ipad/i.test(value)) return "unknown";
  if (/darwin|macintosh|macos|mac os|\bmac\b/i.test(value)) return "darwin";
  if (/windows|win32|\bwin\b/i.test(value)) return "win32";
  if (/linux|x11/i.test(value)) return "linux";
  return "unknown";
}
function compatibility(item, platform) {
  if (platform === "unknown") return { allowed: true, note: "\u5F53\u524D\u7CFB\u7EDF\u672A\u8BC6\u522B\uFF0C\u8BF7\u624B\u52A8\u9009\u62E9" };
  if (item.implicitWinOnly && !item.os.length) return {
    allowed: platform === "win32",
    note: "\u4EC5 Windows \u7684\u6587\u5B57\u7EBF\u7D22 \xB7 " + item.osEvidence
  };
  if (!item.os.length) return { allowed: true, note: "\u672A\u58F0\u660E\u7CFB\u7EDF\u9650\u5236\uFF0C\u517C\u5BB9\u6027\u5F85\u6838\u5B9E" };
  const positives = item.os.filter((os) => !os.startsWith("!"));
  const allowed = !item.os.includes("!" + platform) && (!positives.length || positives.includes("any") || positives.includes(platform));
  const status = !allowed ? "\u7CFB\u7EDF\u58F0\u660E\u6392\u9664 " : positives.length ? "\u7CFB\u7EDF\u58F0\u660E\u652F\u6301 " : "\u7CFB\u7EDF\u58F0\u660E\u672A\u6392\u9664 ";
  return { allowed, note: status + platforms[platform] + " \xB7 " + item.os.join(", ") };
}
function isFresh(item, now = Date.now()) {
  return item.fresh.some(({ date }) => {
    const age = now - Date.parse(date);
    return age >= 0 && age <= 14 * 864e5;
  });
}
var deprecated = (item) => item.signals.some((signal) => signal.label === "\u5DF2\u5F03\u7528");
var normalized = (value) => value.toLowerCase().replace(/[_-]+/g, " ").trim();
function words(query) {
  const clean = query.replace(/我想做一个|我想找一个|我想要|我想做|开发一个|扩展|插件|最好|可以|希望|请推荐/g, " ");
  return [...new Set(normalized(clean).match(/[a-z\d]{2,}|[\p{Script=Han}]{2,}/gu) ?? [])].slice(0, 24);
}
function rank(catalog, query, options, group, preferLight = false, filterRisk = true) {
  const terms = words(query);
  const needle = normalized(query);
  return catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed || filterRisk && deprecated(item)) return [];
    const identity = normalized(item.id + " " + item.name);
    const toolText = normalized((item.tools ?? []).map((tool) => tool.name + " " + tool.description).join(" "));
    const source = normalized(item.description);
    const hits = terms.filter((term) => identity.includes(term) || source.includes(term) || toolText.includes(term));
    const topic = !!group && item.topics.includes(group);
    const direct = needle === normalized(item.id) || needle === normalized(item.name);
    if (!topic && !hits.length && !direct) return [];
    const scopeMismatch = group === "QQ \u7FA4\u4E0E OneBot" && item.section !== "chat";
    const relevance = (direct ? 100 : 0) + (item.group === group && group ? 28 : topic ? 4 : 0) - (scopeMismatch ? 16 : 0) + hits.reduce((sum, word) => sum + (identity.includes(word) ? 5 : toolText.includes(word) ? 3 : 2), 0);
    const light = preferLight ? item.context.label === "\u4E0A\u4E0B\u6587\u6781\u8F7B" ? 9 : item.context.label === "\u9002\u4E2D" ? 5 : 0 : 0;
    return [{ item, hits, topic, relevance, light }];
  }).sort((a, b) => b.relevance + b.light - a.relevance - a.light || a.item.id.localeCompare(b.item.id));
}
function declaredSetup(item) {
  const extra = [
    ["QQ \u673A\u5668\u4EBA\u8D26\u53F7", /(?:需要|需准备) QQ 机器人账号[^。\n]{0,30}/i],
    ["OneBot v11 \u670D\u52A1", /(?:通过|接任意|对接|连接)\s*(?:任意\s*)?OneBot\s*v11[^，。\n]{0,42}|through (?:an? )?OneBot v11[^,.;\n]{0,42}/i]
  ];
  return [...item.setup, ...extra.flatMap(([label, pattern]) => {
    const evidence = item.description.match(pattern)?.[0];
    return evidence ? [{ label, evidence }] : [];
  })];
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
    setup: declaredSetup(item),
    score: item.score,
    signals: item.signals,
    sources: item.sources
  };
}
function recommend(catalog, query, options) {
  const platform = detectPlatform(query);
  const target = { ...options, platform: platform === "unknown" ? options.platform : platform };
  const light = /省.*token|少.*token|别.*费.*token|轻量|上下文.*轻|low.token/i.test(query);
  const clauses = query.split(/[，,。；;、\n]+|还想|还能|以及|并且/).map((x) => x.trim()).filter(Boolean);
  const matched = topics.filter(([topic, , regex]) => clauses.some((clause) => regex.test(clause) && (topic !== "\u804A\u5929\u5E73\u53F0" || !/群聊/.test(clause) || !/qq|onebot|napcat/i.test(clause) || /telegram|discord|飞书|钉钉|kook|matrix|astrbot/i.test(clause))));
  const needs = matched.map(([topic, section, regex]) => ({
    query: clauses.find((clause) => regex.test(clause))?.match(regex)?.[0] ?? topic,
    topic,
    section: sections[section]
  }));
  for (const clause of clauses) {
    if (matched.some(([, , regex]) => regex.test(clause))) continue;
    if (detectPlatform(clause) !== "unknown" || /token|上下文|轻量/i.test(clause)) continue;
    needs.push({ query: clause, topic: "", section: "" });
  }
  const transcription = /语音转写|语音识别|(?:语音|音频).{0,5}(?:文字|文本)|听写|speech[ -]to[ -]text|\basr\b/i;
  const qqVoice = clauses.some((clause) => /qq|onebot|napcat/i.test(clause) && transcription.test(clause));
  if (qqVoice) {
    const index = needs.findIndex((need) => need.topic === qqTopic);
    if (index >= 0) needs.splice(index, 1, { query: "", topic: "QQ \u7FA4\u8BED\u97F3\u8F6C\u5199", section: sections.chat });
    const voice = needs.findIndex((need) => need.topic === "\u8BED\u97F3\u8BC6\u522B");
    if (voice >= 0 && !clauses.some((clause) => transcription.test(clause) && !/qq|onebot|napcat/i.test(clause))) needs.splice(voice, 1);
  }
  return {
    asOf: catalog.generatedAt,
    platform: platforms[target.platform],
    compatibleOnly: target.compatibleOnly,
    preferLight: light,
    needs: needs.map((need) => {
      const capabilities = {
        [qqTopic]: ["QQ \u7FA4\u804A\u63A5\u5165"],
        "QQ \u7FA4\u8BED\u97F3\u8F6C\u5199": ["QQ \u7FA4\u804A\u63A5\u5165", "\u8BED\u97F3\u8F6C\u5199"],
        "\u8BED\u97F3\u8BC6\u522B": ["\u8BED\u97F3\u8F6C\u5199"],
        "\u65E5\u7A0B\u4E0E\u63D0\u9192": /提醒|闹钟/i.test(need.query) ? ["\u65E5\u7A0B\u63D0\u9192"] : ["\u65E5\u7A0B\u7BA1\u7406"]
      }[need.topic];
      const hits = capabilities ? catalog.packages.flatMap((item) => {
        if (deprecated(item) || target.compatibleOnly && !compatibility(item, target.platform).allowed) return [];
        const evidence = discoveryEvidence(item).filter((feature) => capabilities.includes(feature.label));
        const role = qqRole(item);
        if (!evidence.length) {
          return need.topic === qqTopic && role === "QQ \u4E13\u9879\u80FD\u529B" ? [{ item, lane: role, matched: ["QQ \u4E13\u9879\u80FD\u529B \xB7 \u7FA4\u804A\u63A5\u5165\u5F85\u6838\u5B9E"], relevance: 0 }] : [];
        }
        const qqTranscription = capabilities.length > 1 && !!role && evidence.some((feature) => feature.label === "\u8BED\u97F3\u8F6C\u5199");
        const lane = capabilities.length === 1 ? role && need.topic === qqTopic ? role : need.topic : evidence.length === capabilities.length ? "\u540C\u65F6\u58F0\u660E QQ \u63A5\u5165\u548C\u8F6C\u5199" : qqTranscription ? "QQ \u8F6C\u5199\u7EBF\u7D22 \xB7 \u6838\u5BF9\u5BBF\u4E3B\u4F9D\u8D56" : evidence[0].label + " \xB7 \u90E8\u5206\u5339\u914D";
        return [{
          item,
          lane,
          matched: evidence.map((feature) => feature.label + " \xB7 " + feature.source + " \xB7 " + feature.excerpt),
          relevance: evidence.length * 2 + Number(qqTranscription)
        }];
      }) : rank(catalog, need.query, target, need.topic, false, false).filter((result) => !need.topic || result.item.group === need.topic || result.item.topics.includes(need.topic) && result.hits.length > 0 && topics.find(([topic]) => topic === need.topic)?.[2].test(result.item.name + " " + result.item.id)).map(({ item, hits: hits2, relevance }) => ({ item, lane: need.topic || "\u5173\u952E\u8BCD\u5339\u914D", matched: hits2.length ? hits2 : [need.topic], relevance }));
      hits.sort((a, b) => {
        if (capabilities && a.relevance !== b.relevance) return b.relevance - a.relevance;
        if (light && a.item.context.label !== b.item.context.label) {
          const weight = (item) => item.context.label === "\u4E0A\u4E0B\u6587\u6781\u8F7B" ? 0 : item.context.label === "\u9002\u4E2D" ? 1 : item.context.chars === null ? 3 : 2;
          const difference = weight(a.item) - weight(b.item);
          if (difference) return difference;
        }
        return Number(compatibility(b.item, target.platform).allowed) - Number(compatibility(a.item, target.platform).allowed) || b.relevance - a.relevance || (b.item.score.downloads ?? -1) - (a.item.score.downloads ?? -1) || a.item.id.localeCompare(b.item.id);
      });
      const lanes = /* @__PURE__ */ new Map();
      for (const { item, lane, matched: matched2 } of hits) {
        const bucket = lanes.get(lane) ?? { lane, candidates: [] };
        bucket.candidates.push({ ...receipt(item, target.platform), matched: matched2 });
        lanes.set(lane, bucket);
      }
      const laneOrder = ["\u540C\u65F6\u58F0\u660E QQ \u63A5\u5165\u548C\u8F6C\u5199", "QQ \u8F6C\u5199\u7EBF\u7D22 \xB7 \u6838\u5BF9\u5BBF\u4E3B\u4F9D\u8D56", "QQ \u7FA4\u804A\u63A5\u5165 \xB7 \u90E8\u5206\u5339\u914D", "\u8BED\u97F3\u8F6C\u5199 \xB7 \u90E8\u5206\u5339\u914D", "QQ \u5B98\u65B9\u63A5\u53E3", "QQ \u673A\u5668\u4EBA\u63A5\u5165", "OneBot\uFF0FQQ \u6865\u63A5", "QQ \u4E13\u9879\u80FD\u529B"];
      return {
        need: need.topic || need.query,
        section: need.section || (hits[0] ? sections[hits[0].item.section] : null),
        candidateCount: hits.length,
        lanes: [...lanes.values()].sort((a, b) => laneOrder.indexOf(a.lane) - laneOrder.indexOf(b.lane)).map((lane) => ({ ...lane, candidates: compareEvidence(lane.candidates) }))
      };
    })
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
function checkIdea(catalog, query, platform) {
  const matched = topics.filter(([, , regex]) => regex.test(query)).map(([topic]) => topic);
  const combined = /* @__PURE__ */ new Map();
  for (const topic of matched.length ? matched : [""]) {
    for (const entry of rank(catalog, query, { platform, compatibleOnly: false }, topic, false, false)) {
      if ((combined.get(entry.item.id)?.relevance ?? 0) < entry.relevance) combined.set(entry.item.id, entry);
    }
  }
  const results = [...combined.values()].sort((a, b) => b.relevance - a.relevance || a.item.id.localeCompare(b.item.id));
  const described = results.some((result) => (result.item.tools?.length ?? 0) > 0 && !deprecated(result.item));
  return {
    asOf: catalog.generatedAt,
    scanned: catalog.packages.length,
    matched: results.length,
    indicator: described ? "\u5B58\u5728\u5DF2\u516C\u5F00\u5DE5\u5177\u58F0\u660E\u7684\u76F8\u4F3C\u65B9\u6848" : results.length ? "\u6709\u76F8\u5173\u6761\u76EE\uFF0C\u516C\u5F00\u5DE5\u5177\u8BC1\u636E\u6709\u9650" : "\u5F53\u524D\u7D22\u5F15\u672A\u68C0\u51FA\uFF0C\u53EF\u80FD\u5B58\u5728\u5DEE\u5F02\u5316\u7A7A\u767D",
    coverage: catalog.coverage,
    candidates: results.slice(0, 6).map(({ item, hits }) => ({
      ...receipt(item, platform),
      tools: item.tools,
      matchingTerms: hits,
      matchingTopics: item.topics.filter((topic) => matched.includes(topic))
    }))
  };
}

// src/compass/guide.ts
var guide = [
  { id: "qq", title: "\u{1F4AC} \u804A\u5929", section: "chat", purposes: [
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
      conditions: ["\u53D1\u9001\u524D\u786E\u8BA4", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"]
    }
  ] },
  { id: "music", title: "\u{1F3B5} \u89C6\u542C", section: "media", purposes: [
    {
      id: "together",
      name: "\u627E\u4E2A\u4E00\u8D77\u542C\u6B4C\u7684\u642D\u5B50",
      example: "\u653E\u6B4C\u65F6\u804A\u804A\u8FD9\u9996\u6B4C\uFF0C\u6216\u4E00\u8D77\u8DDF\u7740\u542C\u3002",
      pattern: /一起听|同步播放|听搭子|音乐搭子|陪听|music_listen|music_now|listen together/i,
      conditions: ["\u540C\u6B65\u542C\u6B4C", "\u97F3\u4E50\u961F\u5217", "\u7CFB\u7EDF\u58F0\u660E"]
    },
    {
      id: "lyrics",
      name: "\u542C\u6B4C\u65F6\u60F3\u770B\u6B4C\u8BCD",
      example: "\u770B\u770B\u73B0\u5728\u5531\u5230\u54EA\u53E5\uFF0C\u4E5F\u80FD\u804A\u804A\u6B4C\u8BCD\u3002",
      pattern: /歌词|(?:^|_)lyrics/i,
      conditions: ["\u6B4C\u8BCD", "\u540C\u6B65\u542C\u6B4C", "\u97F3\u4E50\u961F\u5217"]
    },
    {
      id: "request-song",
      name: "\u8BF4\u4E2A\u6B4C\u540D\uFF0C\u5B83\u5E2E\u6211\u653E",
      example: "\u8BF4\u51FA\u60F3\u542C\u7684\u6B4C\uFF0C\u9002\u5408\u60F3\u5C11\u52A8\u9F20\u6807\u7684\u4EBA\u3002",
      pattern: /帮.{0,8}点歌|说歌名就搜|音乐队列|点歌队列|music_queue|netease_play/i,
      conditions: ["\u97F3\u4E50\u961F\u5217", "\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42"]
    },
    {
      id: "read-aloud",
      name: "\u628A\u6587\u5B57\u5FF5\u51FA\u6765",
      example: "\u7528\u66F4\u559C\u6B22\u7684\u58F0\u97F3\u542C\u5B83\u8BF4\u8BDD\u3002",
      pattern: /语音合成|文字转语音|\bTTS\b/i,
      conditions: ["\u8BED\u97F3\u5408\u6210", "\u672C\u5730\u8FD0\u884C", "\u63A5\u5165\u8981\u6C42"]
    }
  ] },
  { id: "schedule", title: "\u{1F33F} \u966A\u4F34", section: "daily", purposes: [
    {
      id: "record",
      name: "\u5E2E\u6211\u8BB0\u4E2A\u5F85\u529E",
      example: "\u6BD4\u5982\u8BB0\u4E0B\u660E\u5929\u8981\u4EA4\u7684\u4E1C\u897F\u3002",
      pattern: /记录(?:待办|日程)|待办事项|日程(?:与便签|管理)|管理日程|日历(?:提醒|同步)|calendar_(?:create|add)|todo_(?:add|create)/i,
      conditions: ["\u65E5\u5386\u540C\u6B65", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"]
    },
    {
      id: "remind",
      name: "\u5230\u70B9\u63D0\u9192\u6211",
      example: "\u6BD4\u5982\u4E0A\u8BFE\u524D\u3001\u559D\u6C34\u65F6\u63D0\u9192\u4E00\u53E5\u3002",
      pattern: /日程提醒|定时提醒|周期提醒|循环提醒|重复提醒|课表导入|导入课表|timetable_import|reminder_(?:add|create)/i,
      conditions: ["\u5468\u671F\u63D0\u9192", "\u8BFE\u8868\u5BFC\u5165", "\u65E5\u5386\u540C\u6B65"]
    },
    {
      id: "automate",
      name: "\u5230\u70B9\u5E2E\u6211\u5207\u6362\u8BBE\u7F6E",
      example: "\u6BD4\u5982\u665A\u4E0A\u81EA\u52A8\u6362\u4E2A\u6A21\u578B\u3001\u5173\u6389\u63D2\u4EF6\u3002",
      pattern: /按时刻自动切换模型|定时切换模型|切换模型[与和]上下文|启停应用|定时.{0,10}(?:开启|关闭)(?:插件|应用)/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"]
    },
    {
      id: "weather",
      name: "\u770B\u770B\u4ECA\u5929\u8981\u4E0D\u8981\u5E26\u4F1E",
      example: "\u770B\u770B\u5F53\u5730\u5929\u6C14\uFF0C\u51FA\u95E8\u524D\u5FC3\u91CC\u6709\u6570\u3002",
      pattern: /天气预报|查询天气|实时天气|weather_forecast|weather_now/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"]
    },
    {
      id: "tarot",
      name: "\u4E00\u8D77\u62BD\u5F20\u724C",
      example: "\u8BD5\u8BD5\u6BCF\u65E5\u4E00\u62BD\uFF0C\u6216\u7528\u724C\u9635\u6574\u7406\u601D\u8DEF\u3002",
      pattern: /塔罗|每日一抽|tarot_draw/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"]
    }
  ] },
  { id: "game", title: "\u{1F3AE} \u6E38\u620F", section: "game", purposes: [
    {
      id: "rpg",
      name: "\u4E00\u8D77\u73A9\u6545\u4E8B\u6216\u8DD1\u56E2",
      example: "\u4E00\u8D77\u63A2\u7D22\u6545\u4E8B\uFF0C\u63B7\u9AB0\u51B3\u5B9A\u63A5\u4E0B\u6765\u53D1\u751F\u4EC0\u4E48\u3002",
      pattern: /跑团|桌游|掷骰|骰子|\bRPG\b/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"]
    },
    {
      id: "game-buddy",
      name: "\u73A9\u6E38\u620F\u65F6\u8BA9\u5B83\u966A\u6211",
      example: "\u804A\u804A\u6B63\u5728\u73A9\u7684\u6E38\u620F\uFF0C\u6216\u8BF7\u5B83\u5E2E\u5FD9\u770B\u770B\u5C40\u52BF\u3002",
      pattern: /陪玩|游戏助手|一起玩|对局|游戏陪伴/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u4E0A\u4E0B\u6587\u5F00\u9500"]
    }
  ] },
  { id: "work", title: "\u{1F6E0}\uFE0F \u6548\u7387", section: "web_work", purposes: [
    {
      id: "web-search",
      name: "\u5E2E\u6211\u4E0A\u7F51\u627E\u8D44\u6599",
      example: "\u9047\u5230\u95EE\u9898\u65F6\uFF0C\u5E2E\u6211\u641C\u7F51\u9875\u6216\u627E\u6765\u6E90\u3002",
      pattern: /网页搜索|上网搜索|搜索引擎|联网搜索|web_search/i,
      conditions: ["\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500"]
    },
    {
      id: "office",
      name: "\u5E2E\u6211\u5904\u7406\u6587\u6863",
      example: "\u8BFB\u6587\u4EF6\u3001\u6574\u7406\u8868\u683C\u6216\u751F\u6210\u529E\u516C\u6587\u6863\u3002",
      pattern: /办公文档|电子表格|文档处理|本地文档|Excel|\.docx/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42"]
    }
  ] },
  { id: "infra", title: "\u2699\uFE0F \u7CFB\u7EDF", section: "infra", purposes: [
    {
      id: "model",
      name: "\u8BD5\u8BD5\u522B\u7684 AI \u6A21\u578B",
      example: "\u8FDE\u63A5\u53E6\u4E00\u5BB6\u6A21\u578B\u670D\u52A1\uFF0C\u6216\u8BD5\u8BD5\u7535\u8111\u4E0A\u7684\u6A21\u578B\u3002",
      pattern: /模型|\bmodel\b|OpenRouter|Ollama/i,
      conditions: ["\u672C\u5730\u8FD0\u884C", "\u63A5\u5165\u8981\u6C42", "\u7CFB\u7EDF\u58F0\u660E"]
    },
    {
      id: "diagnose",
      name: "\u770B\u770B\u54EA\u91CC\u51FA\u4E86\u95EE\u9898",
      example: "\u9047\u5230\u5F02\u5E38\u65F6\u67E5\u770B\u65E5\u5FD7\u3001\u68C0\u67E5\u8FD0\u884C\u72B6\u6001\u3002",
      pattern: /诊断|监控|体检|运行状态|diagnostic/i,
      conditions: ["\u7CFB\u7EDF\u58F0\u660E", "\u4E0A\u4E0B\u6587\u5F00\u9500"]
    }
  ] }
];
function findByPurpose(catalog, categoryId, purposeId, options) {
  const category = guide.find((entry) => entry.id === categoryId);
  const purpose = category?.purposes.find((entry) => entry.id === purposeId);
  if (!category || !purpose) return null;
  const capability = {
    "qq/join": "QQ \u7FA4\u804A\u63A5\u5165",
    "qq/voice": "\u8BED\u97F3\u8F6C\u5199",
    "schedule/record": "\u65E5\u7A0B\u7BA1\u7406",
    "schedule/remind": "\u65E5\u7A0B\u63D0\u9192"
  }[categoryId + "/" + purposeId];
  const entries = catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const role = qqRole(item);
    if (capability) {
      const evidence = discoveryEvidence(item).find((entry) => entry.label === capability);
      if (!evidence || purposeId === "voice" && !role) return [];
      return [{ item, match: evidence.source + " \xB7 " + evidence.excerpt }];
    }
    const description = withoutSupportContacts(item.description);
    const declared = [category.id === "music" ? description.slice(0, 450) : description, ...(item.tools ?? []).map((tool) => tool.name)].join(" ");
    const match = declared.match(purpose.pattern)?.[0];
    if (!match) return [];
    if (purpose.qqRole) {
      if (!role || purpose.qqRole === "bridge" && role === "QQ \u4E13\u9879\u80FD\u529B") return [];
    } else if (item.section !== category.section && !(category.id === "infra" && purposeId === "model" && item.kind === "provider") && !purpose.pattern.test(item.name + " " + item.id)) return [];
    if (category.id === "schedule" && item.section === "chat" && !/课表|日程|日历|待办/.test(description)) return [];
    return [{ item, match }];
  }).sort((a, b) => a.item.id.localeCompare(b.item.id));
  return { purpose, entries };
}
function findByName(catalog, query, options) {
  const needle = query.normalize("NFKC").trim().toLowerCase();
  if (!needle) return [];
  return catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const matches = [item.name, item.id, item.id.split("/").at(-1) ?? ""].map((value) => value.normalize("NFKC").toLowerCase()).map((value) => value === needle ? 3 : value.startsWith(needle) ? 2 : value.includes(needle) ? 1 : 0);
    const rank2 = Math.max(...matches);
    return rank2 ? [{ item, rank: rank2 }] : [];
  }).sort((a, b) => b.rank - a.rank || a.item.id.localeCompare(b.item.id)).map((entry) => entry.item);
}

// src/web/translate.ts
var browser = globalThis;
var cache = /* @__PURE__ */ new Map([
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
  if (cache.has(text)) return Promise.resolve(cache.get(text));
  if (!browser.Translator || !/\p{Letter}/u.test(text) || /^[\w./@-]+$/.test(text.trim())) return Promise.resolve(null);
  const key = (hint ?? "") + "\n" + text;
  const existing = pending.get(key);
  if (existing) return existing;
  const task = (async () => {
    const language = await languageOf(text, hint);
    if (!language || /^zh(?:-|$)/i.test(language)) return null;
    const engine = await getTranslator(language);
    if (!engine) return null;
    const work = queue.then(async () => {
      const translated = await engine.translate(text);
      if (!/\p{Script=Han}/u.test(translated) || translated === text) return null;
      cache.set(text, translated);
      return translated;
    }).catch(() => null);
    queue = work.then(() => void 0);
    return work;
  })().catch(() => null);
  pending.set(key, task);
  void task.finally(() => pending.delete(key));
  return task;
}

// src/web/client.ts
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== void 0) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function mountCompass(root, readData, signal, hostPlatform, themePreference, installInCoo) {
  const get = (id) => root.querySelector("#" + id);
  const platform = get("platform");
  const compatible = get("compatible");
  const status = get("status");
  const order = get("order");
  const shelves = get("shelves");
  const nav = get("nav");
  const panel = get("results");
  const input = get("query");
  const form = get("query-form");
  const themeSelect = get("theme");
  for (const [key, label] of Object.entries(themes)) themeSelect.add(new Option(label, key));
  function applyTheme(theme) {
    root.dataset.theme = theme;
    themeSelect.value = theme;
  }
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("extension-compass-theme");
  } catch {
  }
  applyTheme(isTheme(savedTheme) ? savedTheme : "whale");
  let themeChanged = false;
  void themePreference?.read().then((theme) => {
    if (!themeChanged && !signal?.aborted && isTheme(theme)) applyTheme(theme);
  }).catch(() => {
  });
  themeSelect.addEventListener("change", () => {
    const theme = themeSelect.value;
    if (!isTheme(theme)) return;
    themeChanged = true;
    applyTheme(theme);
    void themePreference?.write(theme).catch(() => {
    });
    try {
      localStorage.setItem("extension-compass-theme", theme);
    } catch {
    }
  }, { signal });
  let catalog;
  let mode = "guided";
  let guideCategory = "";
  let guidePurpose = "";
  let submitted = "";
  let resultOrder = "relevance";
  let setupFilter = "";
  const selected = /* @__PURE__ */ new Map();
  const comparisonDimensions = ["\u7CFB\u7EDF\u58F0\u660E", "\u63A5\u5165\u8981\u6C42", "\u4E0A\u4E0B\u6587\u5F00\u9500", "\u8FD1\u6708\u4E0B\u8F7D", "\u793E\u533A\u53CD\u9988"];
  const downloads = (entry) => entry.score.downloads === null ? "\u6682\u65E0\u4E0B\u8F7D\u6570\u636E" : "\u8FD1\u6708 npm \u4E0B\u8F7D " + entry.score.downloads.toLocaleString("zh-CN");
  const votes = (entry) => entry.score.up + entry.score.down ? "\u8D5E " + entry.score.up + " \xB7 \u8E29 " + entry.score.down : "\u6682\u65E0\u8D5E\u8E29\u8BB0\u5F55";
  const byDownloads = (a, b) => (b.score.downloads ?? -1) - (a.score.downloads ?? -1);
  const comparisonTray = element("section", void 0, "comparison-tray");
  comparisonTray.setAttribute("aria-label", "\u5DF2\u9009\u5BF9\u6BD4");
  panel.before(comparisonTray);
  const compareButtons = /* @__PURE__ */ new Map();
  function paintSelection() {
    comparisonTray.hidden = !selected.size;
    const heading = element("h2", "\u5DF2\u9009\u5BF9\u6BD4 \xB7 " + selected.size + "/3");
    const list = element("div", void 0, "guide-options");
    for (const entry of selected.values()) {
      const remove = element("button", entry.name + " \xD7", "guide-option");
      remove.type = "button";
      remove.setAttribute("aria-label", "\u79FB\u9664 " + entry.name);
      remove.addEventListener("click", () => {
        selected.delete(entry.id);
        paintSelection();
        const next = comparisonTray.querySelector("button") ?? compareButtons.get(entry.id)?.find((button) => button.isConnected) ?? input;
        next.focus();
      });
      list.append(remove);
    }
    comparisonTray.replaceChildren(heading, list);
    if (selected.size > 1) {
      const table = conditionComparison([...selected.values()], comparisonDimensions);
      if (table) comparisonTray.append(table);
    }
    for (const [id, buttons] of compareButtons) {
      for (const button of buttons) {
        button.textContent = selected.has(id) ? "\u5DF2\u9009\u5BF9\u6BD4" : "\u52A0\u5165\u5BF9\u6BD4";
        button.setAttribute("aria-pressed", String(selected.has(id)));
        button.disabled = selected.size >= 3 && !selected.has(id);
      }
    }
  }
  paintSelection();
  const uaData = navigator.userAgentData;
  for (const [value, label] of Object.entries(platforms)) platform.add(new Option(label, value));
  const detected = detectPlatform(uaData?.platform ?? "");
  platform.value = hostPlatform ?? (detected === "unknown" ? detectPlatform(navigator.userAgent) : detected);
  const options = () => ({ platform: platform.value, compatibleOnly: compatible.checked });
  const idFor = (id) => "package-" + encodeURIComponent(id).replaceAll("%", "_");
  const link = (label, href, external = false) => {
    const anchor = element("a", label);
    if (external) {
      try {
        if (new URL(href).protocol !== "https:") return anchor;
      } catch {
        return anchor;
      }
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }
    anchor.href = href;
    if (!external && href.startsWith("#") && signal) {
      anchor.addEventListener("click", (event) => {
        event.preventDefault();
        root.querySelector(href)?.scrollIntoView({ block: "start" });
      });
    }
    return anchor;
  };
  function showDescription(container, description, fullText = false) {
    const text = !fullText && description.length > 138 ? description.slice(0, 138) + "\u2026" : description;
    container.append(element("p", text));
  }
  function evidenceExcerpt(value) {
    const box = element("div");
    box.append(element("p", "\u539F\u6587 \xB7 " + value));
    void translateToChinese(value).then((zh) => {
      if (zh) box.prepend(element("p", "\u8BD1\u6587 \xB7 " + zh));
    });
    return box;
  }
  function card(item, shelfCard = false, expanded = false) {
    const root2 = element("article", void 0, "card");
    root2.dataset.section = Object.keys(sections).find((key) => sections[key] === item.section) ?? "infra";
    if (shelfCard) root2.id = idFor(item.id);
    const head = element("div", void 0, "head");
    if (item.sources.icon) {
      const icon = element("img", void 0, "extension-icon");
      icon.src = item.sources.icon;
      icon.alt = "";
      icon.loading = "lazy";
      icon.addEventListener("error", () => icon.remove());
      head.append(icon);
    }
    const title = element("h3", item.name);
    if (!expanded) {
      const action = element("button", item.name, "title-button");
      action.type = "button";
      action.setAttribute("aria-haspopup", "dialog");
      action.addEventListener("click", () => openExtension(item));
      title.replaceChildren(action);
      root2.classList.add("card-link");
      root2.addEventListener("click", (event) => {
        if (event.defaultPrevented || !(event.target instanceof Element) || event.target.closest("a, button, summary, input, select, textarea, label")) return;
        if (document.getSelection()?.toString()) return;
        action.focus({ preventScroll: true });
        openExtension(item);
      });
    }
    head.append(title);
    root2.append(head, element("small", item.guideMatch && !expanded ? "\u7248\u672C " + item.version : item.id + " \xB7 " + item.version, "muted"));
    if (item.description) {
      const copy = element("div", void 0, "card-copy");
      showDescription(copy, item.description, expanded);
      if (!item.descriptionLanguage?.startsWith("zh")) {
        void translateToChinese(item.description, item.descriptionLanguage).then((translated) => {
          if (!translated) return;
          copy.replaceChildren(element("small", "\u4E2D\u6587\u8BD1\u6587", "muted"));
          showDescription(copy, translated, expanded);
          const original = element("details", void 0, "description");
          original.append(element("summary", "\u67E5\u770B\u539F\u6587"), element("p", item.description));
          if (expanded) copy.append(original);
        });
      }
      root2.append(copy);
    }
    if (!expanded) {
      const summary = element("div", void 0, "compact-meta");
      const author = item.metadata?.author ?? item.metadata?.maintainers?.[0];
      if (author) summary.append(element("span", author));
      const chips = item.guideMatch ? item.evidence.features.flatMap((feature) => {
        const label = plainFeatureLabels[feature.label];
        return label ? [label] : [];
      }).slice(0, 2) : [...item.tags.slice(0, 2), ...(item.relative?.features.length ? item.relative.features : item.evidence.features).slice(0, 2).map((feature) => feature.label)];
      for (const chip of chips) summary.append(element("span", chip, "pill"));
      summary.append(element("span", downloads(item)), element("span", votes(item)));
      const actions = element("div", void 0, "links");
      if (!shelfCard) {
        const reason = item.guideMatch ?? item.matched?.join("\u3001");
        if (reason) root2.append(element("p", "\u5339\u914D\u4F9D\u636E \xB7 " + reason, "match-reason"));
      }
      root2.append(
        element("p", item.compatibility.note, "decision-note"),
        element("p", "\u63A5\u5165 \xB7 " + (item.setup.map((setup) => setup.label).join("\u3001") || "\u8981\u6C42\u5F85\u6838\u5B9E"), "decision-note"),
        summary
      );
      if (!shelfCard) {
        const compare = element("button", selected.has(item.id) ? "\u5DF2\u9009\u5BF9\u6BD4" : "\u52A0\u5165\u5BF9\u6BD4", "detail-action");
        compare.type = "button";
        compare.setAttribute("aria-pressed", String(selected.has(item.id)));
        compare.disabled = selected.size >= 3 && !selected.has(item.id);
        compareButtons.set(item.id, [...compareButtons.get(item.id) ?? [], compare]);
        compare.addEventListener("click", () => {
          if (selected.has(item.id)) selected.delete(item.id);
          else if (selected.size < 3) selected.set(item.id, item);
          paintSelection();
        });
        actions.append(compare);
      }
      const install2 = installButton(item, item.version);
      if (install2) actions.append(install2);
      if (item.sources.archive) actions.append(downloadButton(item.sources.archive, item.guideMatch ? "\u4E0B\u8F7D\u5B89\u88C5\u5305" : "\u4E0B\u8F7D\u6269\u5C55 .tgz"));
      if (actions.childElementCount) root2.append(actions);
      return root2;
    }
    if (item.guideMatch || item.matched?.length) {
      const reason = element("details", void 0, "tools-evidence");
      reason.append(element("summary", "\u4E3A\u4EC0\u4E48\u51FA\u73B0\u5728\u8FD9\u91CC"), evidenceExcerpt(item.guideMatch ?? item.matched?.join("\u3001") ?? ""));
      root2.append(reason);
    }
    if (item.relative) {
      const relative = element("div", void 0, "relative-features");
      relative.append(element("strong", "\u516C\u5F00\u58F0\u660E\u5BF9\u6BD4"));
      const compareWith = element("details");
      compareWith.append(element("summary", "\u6BD4\u8F83\u8303\u56F4 \xB7 " + item.relative.cohortSize + " \u4E2A\u5019\u9009\uFF08\u542B\u672C\u9879\uFF09"));
      const peers = element("ul");
      for (const peer of item.relative.peers) {
        const row = element("li", peer.name + " \xB7 " + peer.id + (peer.id === item.id ? "\uFF08\u672C\u9879\uFF09" : ""));
        peers.append(row);
      }
      compareWith.append(peers);
      relative.append(compareWith);
      if (!item.relative.features.length) {
        relative.append(element("p", "\u73B0\u6709\u516C\u5F00\u8D44\u6599\u672A\u63D0\u53D6\u5230\u53EF\u5BF9\u7167\u7684\u4E0D\u540C\u70B9\u3002"));
      } else {
        const list = element("ul");
        for (const feature of item.relative.features.slice(0, 3)) {
          const row = element("li");
          row.append(element("b", feature.label), element("small", " \xB7 " + feature.declaredBy + " / " + item.relative.cohortSize + " \u4E2A\u5019\u9009\u6709\u516C\u5F00\u7EBF\u7D22"));
          const source = element("details");
          source.append(element("summary", "\u67E5\u770B\u58F0\u660E\u4E0E\u51FA\u5904"));
          for (const claim of feature.claims) {
            const claimLine = element("div", void 0, "claim-evidence");
            claimLine.append(element("strong", claim.name + " \xB7 " + claim.id), evidenceExcerpt(claim.excerpt));
            source.append(claimLine);
          }
          row.append(source);
          list.append(row);
        }
        relative.append(list);
      }
      root2.append(relative);
    }
    const pills = element("div", void 0, "pills");
    const context = element("span", item.context.label, "pill");
    context.title = "\u5E38\u9A7B\u63D0\u793A\u8BCD\u5B57\u7B26\u6570 " + (item.context.chars ?? "\u672A\u77E5") + " \xB7 \u5DE5\u5177\u6570 " + (item.context.tools ?? "\u672A\u77E5");
    pills.append(context);
    for (const setup of item.setup) {
      const chip = element("span", setup.label, "pill");
      chip.title = "\u58F0\u660E\u539F\u6587 \xB7 " + setup.evidence;
      pills.append(chip);
    }
    if (!item.setup.length) pills.append(element("span", "\u63A5\u5165\u8981\u6C42\u5F85\u6838\u5B9E", "pill"));
    if (item.score.certified) pills.append(element("span", "\u8BA4\u8BC1", "pill"));
    if (item.score.official) pills.append(element("span", "\u5B98\u65B9", "pill"));
    for (const feature of item.evidence.features.slice(0, 6)) {
      const chip = element("span", feature.label, "pill feature");
      chip.title = "\u516C\u5F00\u58F0\u660E\u7EBF\u7D22 \xB7 " + feature.excerpt;
      pills.append(chip);
    }
    root2.append(pills, element("small", item.compatibility.note, "muted"));
    if (item.evidence.tools?.length) {
      const tools = element("details", void 0, "tools-evidence");
      tools.append(
        element("summary", "\u516C\u5F00\u5DE5\u5177 \xB7 " + item.evidence.tools.length + " \u9879"),
        element("p", item.evidence.tools.join("\u3001"))
      );
      root2.append(tools);
    }
    for (const signal2 of item.signals) {
      root2.append(element(
        "p",
        (signal2.penalty ? "\u53EF\u80FD\u5931\u6548 \xB7 " : "") + signal2.label + " \xB7 " + signal2.evidence,
        signal2.penalty ? "pill warning" : "pill"
      ));
    }
    const { downloads: count, window: window2, up, down } = item.score;
    const downloadText = count === null ? "\u4E0B\u8F7D\u7EDF\u8BA1\u6682\u7F3A" : `\u8FD1\u6708\u4E0B\u8F7D ${count}${window2 ? `\uFF08${window2.start} \u81F3 ${window2.end}\uFF09` : ""}`;
    root2.append(element("p", `${downloadText} \xB7 \u8D5E ${up} / \u8E29 ${down}`, "muted"));
    const links = element("div", void 0, "links");
    const install = installButton(item, item.version);
    if (install) links.append(install);
    if (item.sources.archive) links.append(downloadButton(item.sources.archive));
    else links.append(element("span", "\u6B64\u7248\u672C\u4E0B\u8F7D\u5730\u5740\u5F85\u6838\u5B9E", "muted"));
    links.append(link("npm", item.sources.npm, true), link("\u5B98\u65B9\u81EA\u63CF\u8FF0", item.sources.market, true));
    if (item.sources.changelog) links.append(link("\u66F4\u65B0\u65E5\u5FD7", item.sources.changelog, true));
    if (item.sources.discussion) links.append(link("\u5E02\u573A\u8BA8\u8BBA", item.sources.discussion, true));
    root2.append(links, releaseHistory(item));
    return root2;
  }
  const modal = get("extension-detail");
  function openExtension(item) {
    get("extension-title").textContent = item.name;
    const body = get("extension-body");
    const overview = card(item, false, true);
    const sidebar = element("aside", void 0, "detail-sidebar");
    sidebar.append(element("h3", "\u5305\u4FE1\u606F"));
    const metadata = item.metadata;
    const fieldList = element("dl", void 0, "detail-fields");
    const size = metadata?.bytes === void 0 ? void 0 : new Intl.NumberFormat("zh-CN", { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 }).format(metadata.bytes / 1024);
    const info = [
      ["\u4F5C\u8005", metadata?.author],
      ["\u7D22\u5F15\u7248\u672C", item.version],
      ["\u7248\u672C\u53D1\u5E03\u65F6\u95F4", metadata?.published?.slice(0, 10)],
      ["\u9996\u6B21\u53D1\u5E03", metadata?.created?.slice(0, 10)],
      ["\u53D1\u5E03\u7248\u672C", metadata?.releaseCount?.toString()],
      ["\u8BB8\u53EF\u8BC1", metadata?.license],
      ["\u89E3\u5305\u5927\u5C0F", size],
      ["\u6587\u4EF6\u6570", metadata?.fileCount?.toString()],
      ["\u7EF4\u62A4\u8005", metadata?.maintainers?.join("\u3001")],
      ["Node.js", metadata?.node],
      ["\u7CFB\u7EDF", item.compatibility.note],
      ["npm \u4F9D\u8D56", metadata?.dependencies ? metadata.dependencies.join("\u3001") || "\u65E0" : void 0],
      ["\u5173\u952E\u8BCD", metadata?.keywords?.join("\u3001")],
      ["\u8FD1\u6708\u4E0B\u8F7D", item.score.downloads?.toString()]
    ];
    for (const [label, value] of info) fieldList.append(element("dt", label), element("dd", value || "\u672A\u6536\u5F55"));
    sidebar.append(fieldList);
    if (metadata?.repository) {
      const repository = element("p");
      repository.append(link("\u6E90\u4EE3\u7801\u4ED3\u5E93", metadata.repository, true));
      sidebar.append(repository);
    }
    if (metadata?.screenshots?.length) {
      const captures = element("section", void 0, "detail-screenshots");
      captures.append(element("h3", "\u622A\u56FE"));
      for (const src of metadata.screenshots) {
        const picture = element("img");
        picture.src = src;
        picture.alt = item.name + "\u7684\u5E02\u573A\u622A\u56FE";
        picture.loading = "lazy";
        picture.addEventListener("error", () => picture.remove());
        captures.append(picture);
      }
      overview.append(captures);
    }
    body.replaceChildren(overview, discussionPanel(item), sidebar);
    if (!modal.open) modal.showModal();
    body.scrollTop = 0;
  }
  get("extension-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener("close", () => get("extension-body").replaceChildren());
  let discussionRequest;
  function discussionPanel(item) {
    const root2 = element("section", void 0, "detail-sidebar discussion-panel");
    root2.append(
      element("h3", "GitHub \u5E02\u573A\u8BA8\u8BBA"),
      element("p", "\u8D5E " + item.score.up + " \xB7 \u8E29 " + item.score.down + " \xB7 \u8BC4\u8BBA " + (item.metadata?.comments ?? "\u672A\u6536\u5F55"), "muted")
    );
    if (item.sources.discussion) root2.append(link("\u5728 GitHub \u67E5\u770B\u539F\u8D34\u6216\u53C2\u4E0E\u8BA8\u8BBA", item.sources.discussion, true));
    const body = element("div", void 0, "comment-feed");
    root2.append(body);
    if (!item.sources.discussion) {
      body.append(element("p", "\u5F53\u524D\u7D22\u5F15\u672A\u6536\u5F55 GitHub \u8BA8\u8BBA\u5E16\u3002", "muted"));
      return root2;
    }
    if (item.metadata?.comments === 0) {
      body.append(element("p", "\u5E02\u573A\u5FEB\u7167\u6682\u65E0\u8BC4\u8BBA\u3002", "muted"));
      return root2;
    }
    function renderComment(comment, reply = false) {
      const row = element("article", void 0, reply ? "comment-reply" : "discussion-comment");
      const header = element("header");
      const author = comment.author?.trim();
      if (author && /^[a-z0-9-]+$/i.test(author)) header.append(link(author, "https://github.com/" + author, true));
      else header.append(element("strong", author || "\u5DF2\u5220\u9664\u7684 GitHub \u7528\u6237"));
      if (comment.createdAt) {
        const date = new Date(comment.createdAt);
        if (!Number.isNaN(date.getTime())) {
          const time = element("time", date.toLocaleString("zh-CN", { dateStyle: "medium", timeStyle: "short" }), "muted");
          time.dateTime = comment.createdAt;
          header.append(time);
        }
      }
      row.append(header, element("p", comment.body, "comment-body"));
      if (!reply && comment.replies?.length) {
        const replies = element("details", void 0, "comment-replies");
        replies.append(
          element("summary", comment.replies.length + " \u6761\u56DE\u590D"),
          ...comment.replies.map((entry) => renderComment(entry, true))
        );
        row.append(replies);
      }
      return row;
    }
    const load = async () => {
      body.replaceChildren(element("p", "\u6B63\u5728\u8BFB\u53D6 GitHub \u8BC4\u8BBA\u5FEB\u7167\u2026", "muted"));
      discussionRequest ??= readData("discussions.json").then((snapshots) => {
        if (snapshots.schema !== 1) throw new Error("schema");
        return snapshots;
      }).catch((error) => {
        discussionRequest = void 0;
        throw error;
      });
      try {
        const snapshot = (await discussionRequest).packages[item.id];
        if (!snapshot?.comments.length) {
          body.replaceChildren(element("p", "\u5F53\u524D\u5FEB\u7167\u672A\u6536\u5F55\u8BC4\u8BBA\u6B63\u6587\uFF0C\u53EF\u6253\u5F00 GitHub \u67E5\u770B\u3002", "muted"));
          return;
        }
        const snapshotLabel = snapshot.fetchedAt ? "\u516C\u5F00\u5FEB\u7167 \xB7 \u8BFB\u53D6\u4E8E " + new Date(snapshot.fetchedAt).toLocaleString("zh-CN") : "GitHub \u516C\u5F00\u5FEB\u7167";
        body.replaceChildren(element("p", snapshotLabel, "muted"));
        let offset = 0;
        const more = element("button", void 0, "more");
        const append = () => {
          more.remove();
          body.append(...snapshot.comments.slice(offset, offset + 5).map((comment) => renderComment(comment)));
          offset += 5;
          if (offset < snapshot.comments.length) {
            more.textContent = "\u663E\u793A\u66F4\u591A\u8BC4\u8BBA \xB7 \u4F59 " + (snapshot.comments.length - offset);
            body.append(more);
          }
        };
        more.addEventListener("click", append);
        append();
      } catch {
        const retry = element("button", "\u91CD\u65B0\u8BFB\u53D6\u8BC4\u8BBA", "detail-action");
        retry.addEventListener("click", () => void load());
        body.replaceChildren(element("p", "\u8BC4\u8BBA\u5FEB\u7167\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u3002", "muted"), retry);
      }
    };
    void load();
    return root2;
  }
  function installButton(item, version) {
    if (!installInCoo || !version) return;
    const kind = catalog.packages.find((pkg) => pkg.id === item.id)?.kind;
    if (kind !== "world" && kind !== "provider") return;
    const target = { name: item.id, version, kind };
    const group = element("span");
    const button = element("button", "\u5B89\u88C5\u5230 Coo", "download");
    button.type = "button";
    const feedback = element("small", void 0, "download-status");
    feedback.setAttribute("role", "status");
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      button.disabled = true;
      feedback.textContent = "\u6B63\u5728\u5904\u7406\u5B89\u88C5\u8BF7\u6C42\u2026";
      try {
        const installed = await installInCoo(target);
        feedback.textContent = installed ? "\u5DF2\u5B89\u88C5\uFF0C\u91CD\u542F Coo \u8FDB\u7A0B\u540E\u751F\u6548\u3002" : "";
        if (installed) button.textContent = "\u5DF2\u5B89\u88C5";
      } catch (error) {
        if (!signal?.aborted) feedback.textContent = "\u5B89\u88C5\u5931\u8D25\uFF1A" + (error instanceof Error ? error.message : String(error));
      } finally {
        button.disabled = button.textContent === "\u5DF2\u5B89\u88C5";
      }
    }, { signal });
    group.append(button, feedback);
    return group;
  }
  function downloadButton(archive, label = "\u4E0B\u8F7D\u6269\u5C55 .tgz") {
    const root2 = element("span");
    const action = link(label, archive, true);
    action.className = "download";
    const feedback = element("small", void 0, "download-status");
    feedback.setAttribute("role", "status");
    let url;
    try {
      url = new URL(archive);
      if (url.origin !== "https://registry.npmjs.org" || !url.pathname.endsWith(".tgz")) throw new Error("archive");
    } catch {
      return element("span", "\u6B64\u7248\u672C\u4E0B\u8F7D\u5730\u5740\u5F85\u6838\u5B9E", "muted");
    }
    let busy = false;
    action.addEventListener("click", async (event) => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      feedback.textContent = "\u6B63\u5728\u4E0B\u8F7D\u2026";
      try {
        const response = await fetch(url.href, { credentials: "omit", signal });
        if (!response.ok) throw new Error(String(response.status));
        const objectUrl = URL.createObjectURL(await response.blob());
        const save = element("a");
        save.href = objectUrl;
        save.download = decodeURIComponent(url.pathname.split("/").at(-1));
        save.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 6e4);
        feedback.textContent = "\u5DF2\u4EA4\u7ED9\u6D4F\u89C8\u5668\u4FDD\u5B58\u3002";
      } catch {
        if (!signal?.aborted) feedback.replaceChildren(link("\u4ECE npm \u4E0B\u8F7D\u91CD\u8BD5", url.href, true));
      } finally {
        busy = false;
      }
    });
    root2.append(action, feedback);
    return root2;
  }
  let releaseRequest;
  function loadReleases() {
    releaseRequest ??= readData("release-history.json").then((catalog2) => {
      if (catalog2.schema !== 1) throw new Error("schema");
      return catalog2;
    }).catch((error) => {
      releaseRequest = void 0;
      throw error;
    });
    return releaseRequest;
  }
  function releaseHistory(item) {
    const details = element("details", void 0, "release-history");
    const body = element("div");
    details.append(element("summary", "\u5386\u53F2\u7248\u672C"), body);
    let rendered = false;
    const renderRelease = (release) => {
      const row = element("div", void 0, "release-row");
      const info = element("div");
      info.append(element("strong", release.version), element("small", " \xB7 " + (release.date?.slice(0, 10) ?? "\u53D1\u5E03\u65E5\u671F\u5F85\u6838\u5B9E"), "muted"));
      if (release.version === item.version) info.append(element("small", " \xB7 \u5F53\u524D\u7D22\u5F15\u7248", "muted"));
      if (release.prerelease) info.append(element("small", " \xB7 \u9884\u53D1\u884C\u7248", "muted"));
      const system = compatibility({ os: release.os, implicitWinOnly: false, osEvidence: null }, options().platform);
      const contract = release.contract === "matches" ? "\u5951\u7EA6\u5339\u914D Cortico 0.2.19" : release.contract === "mismatch" ? "\u4E0E\u53C2\u8003 Cortico 0.2.19 \u7684\u5951\u7EA6\u6216\u7248\u672C\u8981\u6C42\u4E0D\u5339\u914D" : "Cortico \u5951\u7EA6\u5F85\u6838\u5B9E";
      info.append(element("p", system.note + " \xB7 " + contract, "muted"));
      if (release.deprecated) info.append(element("p", "npm \u5DF2\u5F03\u7528 \xB7 " + release.deprecated, "pill warning"));
      const download = release.archive ? downloadButton(release.archive, "\u4E0B\u8F7D\u6B64\u7248\u672C") : element("small", "\u5B89\u88C5\u5305\u5730\u5740\u5F85\u6838\u5B9E", "muted");
      const install = installButton(item, release.version);
      row.append(info);
      if (install) {
        const actions = element("div", void 0, "links");
        actions.append(install, download);
        row.append(actions);
      } else {
        row.append(download);
      }
      return row;
    };
    details.addEventListener("toggle", async () => {
      if (!details.open || rendered) return;
      rendered = true;
      body.replaceChildren(element("p", "\u6B63\u5728\u8BFB\u53D6\u7248\u672C\u8BB0\u5F55\u2026", "muted"));
      try {
        const releases = (await loadReleases()).packages[item.id] ?? [];
        if (!releases.length) {
          body.replaceChildren(element("p", "\u5F53\u524D\u5FEB\u7167\u6682\u65E0\u5386\u53F2\u7248\u672C\u3002", "muted"));
          return;
        }
        body.replaceChildren(element("p", "\u5171 " + releases.length + " \u4E2A\u7248\u672C\u3002\u7CFB\u7EDF\u4E0E\u5951\u7EA6\u63D0\u793A\u6309\u8BE5\u7248\u672C\u516C\u5F00\u58F0\u660E\u663E\u793A\u3002", "muted"));
        let offset = 0;
        const more = element("button", void 0, "more");
        const show = () => {
          more.remove();
          body.append(...releases.slice(offset, offset + 12).map(renderRelease));
          offset += 12;
          if (offset < releases.length) {
            more.textContent = "\u663E\u793A\u66F4\u591A\u7248\u672C \xB7 \u4F59 " + (releases.length - offset);
            body.append(more);
          }
        };
        more.addEventListener("click", show);
        show();
      } catch {
        rendered = false;
        body.replaceChildren(element("p", "\u8BFB\u53D6\u5931\u8D25\uFF0C\u6536\u8D77\u540E\u91CD\u65B0\u5C55\u5F00\u53EF\u91CD\u8BD5\u3002", "muted"));
      }
    });
    return details;
  }
  function conditionComparison(entries, suggested = []) {
    const labels = [.../* @__PURE__ */ new Set([...suggested, ...entries.flatMap((entry) => entry.evidence.features.map((feature) => feature.label))])];
    if (!labels.length || entries.length < 2 && !suggested.length) return null;
    const root2 = element("section", void 0, "condition-comparison");
    const choices = element("fieldset");
    choices.append(element("legend", "\u9009\u62E9\u4F60\u5728\u610F\u7684\u6761\u4EF6"));
    const output = element("div", void 0, "compare-table");
    const selected2 = new Set(suggested);
    const paint = () => {
      if (!selected2.size) {
        output.replaceChildren(element("p", "\u9009\u4E2D\u6761\u4EF6\u540E\uFF0C\u6309\u516C\u5F00\u4F9D\u636E\u5E76\u6392\u6BD4\u8F83\u3002", "muted"));
        return;
      }
      const table = element("table");
      const head = table.createTHead().insertRow();
      for (const title of ["\u6269\u5C55", ...selected2]) head.append(element("th", title));
      const score = (entry) => entry.evidence.features.filter((feature) => selected2.has(feature.label)).length;
      const sorted = [...entries].sort((a, b) => score(b) - score(a));
      const body = table.createTBody();
      for (const entry of sorted) {
        const row = body.insertRow();
        const name = element("th");
        name.scope = "row";
        name.append(link(entry.name, entry.sources.npm, true));
        row.append(name);
        for (const dimension of selected2) {
          const cell = row.insertCell();
          cell.dataset.label = dimension;
          const feature = entry.evidence.features.find((value) => value.label === dimension);
          if (feature) {
            const detail = element("details");
            detail.append(element("summary", "\u6709\u516C\u5F00\u7EBF\u7D22"), evidenceExcerpt(feature.excerpt));
            cell.append(detail);
          } else if (dimension === "\u8FD1\u6708\u4E0B\u8F7D") {
            cell.textContent = downloads(entry);
          } else if (dimension === "\u793E\u533A\u53CD\u9988") {
            cell.textContent = votes(entry);
          } else if (dimension === "\u4E0A\u4E0B\u6587\u5F00\u9500") {
            cell.textContent = entry.context.label;
          } else if (dimension === "\u7CFB\u7EDF\u58F0\u660E") {
            cell.textContent = entry.compatibility.note;
          } else if (dimension === "\u63A5\u5165\u8981\u6C42" || dimension === "\u672C\u5730\u8FD0\u884C") {
            cell.textContent = entry.setup.filter((setup) => dimension === "\u63A5\u5165\u8981\u6C42" || setup.label === dimension).map((setup) => setup.label + " \xB7 " + setup.evidence).join("\u3001") || "\u5F85\u6838\u5B9E";
          } else {
            cell.textContent = "\u5F85\u6838\u5B9E";
          }
        }
      }
      output.replaceChildren(table);
    };
    for (const label of labels) {
      const choice = element("label");
      const box = element("input");
      box.type = "checkbox";
      box.checked = selected2.has(label);
      box.addEventListener("change", () => {
        if (box.checked) selected2.add(label);
        else selected2.delete(label);
        paint();
      });
      choice.append(box, label);
      choices.append(choice);
    }
    paint();
    root2.append(choices, output);
    return root2;
  }
  const shortNav = {
    fresh: "\u2728 \u65B0\u54C1",
    chat: "\u{1F4AC} \u804A\u5929",
    media: "\u{1F3B5} \u89C6\u542C",
    daily: "\u{1F33F} \u966A\u4F34",
    game: "\u{1F3AE} \u6E38\u620F",
    web_work: "\u{1F6E0}\uFE0F \u6548\u7387",
    infra: "\u2699\uFE0F \u7CFB\u7EDF"
  };
  const pageSize = 8;
  function shelf(key, label, items, cluster) {
    const section = element("section", void 0, "shelf");
    section.id = key;
    const heading = element("h2", label);
    const count = element("small");
    heading.append(count);
    section.append(heading);
    if (!cluster) section.append(element("p", "\u6309\u5165\u7A97\u65E5\u671F\u7531\u8FD1\u53CA\u8FDC\u6392\u5217\uFF0C\u5305\u542B\u9996\u6B21\u53D1\u5E03\u548C\u9996\u4E2A\u6B63\u5F0F\u7248\u3002", "muted"));
    const jump = link("", "#" + key);
    jump.title = label;
    jump.setAttribute("aria-label", label);
    jump.append(element("span", label, "nav-full"), element("span", shortNav[key] ?? label, "nav-short"));
    nav.append(jump);
    if (!items.length) {
      count.textContent = "0 \u4E2A\u6269\u5C55";
      section.append(element("p", "\u5F53\u524D\u7B5B\u9009\u4E0B\u6682\u65E0\u6269\u5C55\u3002", "muted"));
      return section;
    }
    const grid = element("div", void 0, "grid shelf-grid");
    section.append(grid);
    const buckets = /* @__PURE__ */ new Map();
    for (const item of items) {
      const key2 = cluster && item.group ? "group:" + item.group : item.id;
      const bucket = buckets.get(key2) ?? [];
      bucket.push(item);
      buckets.set(key2, bucket);
    }
    const groups = [...buckets.values()];
    const more = element("button", void 0, "more");
    const footer = element("div", void 0, "pagination");
    let shown = 0;
    function append() {
      for (const entries of groups.slice(shown, shown + pageSize)) {
        if (entries.length === 1) {
          grid.append(card(receipt(entries[0], options().platform), true));
        } else {
          const cluster2 = element("details", void 0, "group-card");
          cluster2.dataset.section = entries[0].section;
          const preview = element("div", void 0, "group-preview");
          preview.append(
            element("strong", entries[0].group ?? ""),
            element("span", entries.map((entry) => entry.name).slice(0, 3).join(" \xB7 "), "muted")
          );
          const summary = element("summary");
          summary.append(preview, element("span", "\u6BD4\u8F83 " + entries.length + " \u4E2A\u6269\u5C55", "group-action"));
          cluster2.append(summary);
          cluster2.addEventListener("toggle", () => {
            if (!cluster2.open || cluster2.childElementCount > 1) return;
            const comparison = element("div", void 0, "grid group-grid");
            const candidates = compareCandidates(entries, options().platform);
            const controls = conditionComparison(candidates);
            if (controls) cluster2.append(controls);
            comparison.append(...candidates.map((entry) => card(entry, true)));
            cluster2.append(comparison);
          });
          grid.append(cluster2);
        }
        if (!cluster) {
          grid.lastElementChild?.append(element("small", entries[0].fresh.map((reason) => reason.reason + " \xB7 " + reason.date.slice(0, 10)).join(" / "), "muted"));
        }
      }
      shown = Math.min(shown + pageSize, groups.length);
      const shownPackages = groups.slice(0, shown).reduce((sum, entries) => sum + entries.length, 0);
      count.textContent = "\u5DF2\u5217\u51FA " + shownPackages + " / " + items.length + " \u4E2A\u6269\u5C55";
      more.textContent = "\u663E\u793A\u66F4\u591A \xB7 \u4F59 " + (groups.length - shown) + " \u5F20\u5361\u7247 \u2193";
      footer.hidden = shown === groups.length;
    }
    more.addEventListener("click", append);
    append();
    footer.append(more);
    section.append(footer);
    return section;
  }
  function renderShelves() {
    nav.replaceChildren();
    const eligible = catalog.packages.filter((item) => !compatible.checked || compatibility(item, options().platform).allowed);
    const dateOf = (item) => Math.max(...item.fresh.map((reason) => Date.parse(reason.date)));
    const fresh = eligible.filter((item) => isFresh(item)).sort((a, b) => dateOf(b) - dateOf(a) || a.id.localeCompare(b.id));
    const day = (/* @__PURE__ */ new Date()).toLocaleDateString("sv-SE");
    const rotation = (id) => {
      let hash = 2166136261;
      for (const char of day + id) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
      return hash >>> 0;
    };
    const regular = eligible.filter((item) => !isFresh(item)).sort((a, b) => {
      if (order.value === "downloads") return byDownloads(a, b) || a.id.localeCompare(b.id);
      if (order.value === "votes") return b.score.up - b.score.down - (a.score.up - a.score.down) || a.id.localeCompare(b.id);
      if (order.value === "updated") return (Date.parse(b.metadata?.published ?? b.metadata?.created ?? "") || 0) - (Date.parse(a.metadata?.published ?? a.metadata?.created ?? "") || 0) || a.id.localeCompare(b.id);
      if (order.value === "name") return a.id.localeCompare(b.id);
      return rotation(a.group ?? a.id) - rotation(b.group ?? b.id) || a.id.localeCompare(b.id);
    });
    get("order-note").textContent = order.value === "daily" ? "\u6BCF\u5929\u8F6E\u6362\u5C55\u793A\u4F4D\u7F6E\uFF0C\u540C\u7C7B\u5185\u6309\u5305\u540D\u6392\u5217\u3002" : "";
    status.textContent = "\u5E02\u573A\u5FEB\u7167 " + new Date(catalog.generatedAt).toLocaleString("zh-CN") + " \xB7 \u663E\u793A " + eligible.length + " / " + catalog.packages.length + " \u4E2A\u6269\u5C55 \xB7 \u9690\u85CF " + (catalog.packages.length - eligible.length) + " \u4E2A\u7CFB\u7EDF\u4E0D\u517C\u5BB9\u9879";
    shelves.replaceChildren(
      shelf("fresh", "\u2728 \u65B0\u9C9C\u51FA\u7089", fresh, false),
      ...Object.entries(sections).map(([key, label]) => shelf(key, label, regular.filter((item) => item.section === key), true))
    );
  }
  const plainFeatureLabels = {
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
  };
  function renderGuide() {
    const picker = get("guide-picker");
    picker.replaceChildren();
    const groups = element("div", void 0, "guide-options");
    groups.setAttribute("aria-label", "\u9009\u62E9\u5927\u7C7B");
    const groupButton = (id, label, selected2, choose) => {
      const button = element("button", label, "guide-option");
      button.type = "button";
      button.dataset.choice = id;
      button.setAttribute("aria-pressed", String(selected2));
      button.addEventListener("click", () => {
        mode = "guided";
        get("guided").setAttribute("aria-pressed", "true");
        choose();
        resetResultOptions();
        renderGuide();
        picker.querySelector('[data-choice="' + id + '"]')?.focus();
        if (catalog) renderQuery();
      });
      return button;
    };
    for (const category2 of guide) {
      groups.append(groupButton(category2.id, category2.title, guideCategory === category2.id, () => {
        if (guideCategory === category2.id) return;
        guideCategory = category2.id;
        guidePurpose = "";
      }));
    }
    const newest = link("\u2728 \u65B0\u54C1", "#fresh");
    newest.className = "guide-option";
    groups.prepend(newest);
    if (!guideCategory) {
      const examples = element("div", void 0, "guide-options examples");
      examples.setAttribute("aria-label", "\u8BD5\u8BD5\u8FD9\u4E9B\u95EE\u9898");
      for (const question of ["\u8BA9 Coo \u52A0\u5165 QQ \u7FA4", "\u628A\u8BED\u97F3\u8F6C\u6210\u6587\u5B57", "\u5E2E\u6211\u8BB0\u5F55\u65E5\u7A0B"]) {
        const button = element("button", question, "guide-option");
        button.type = "button";
        button.addEventListener("click", () => {
          input.value = question;
          form.requestSubmit();
          input.focus();
        });
        examples.append(button);
      }
      picker.append(examples);
    }
    picker.append(groups);
    const category = guide.find((entry) => entry.id === guideCategory);
    if (!category) return;
    const purposes = element("div", void 0, "guide-options guide-purposes");
    purposes.setAttribute("aria-label", "\u9009\u62E9\u5177\u4F53\u7528\u9014");
    for (const purpose of category.purposes) {
      const button = groupButton(purpose.id, purpose.name, guidePurpose === purpose.id, () => {
        guidePurpose = purpose.id;
      });
      button.replaceChildren(element("strong", purpose.name), element("span", purpose.example));
      purposes.append(button);
    }
    picker.append(purposes);
  }
  function resultCards(entries, parent) {
    if (!entries.length) {
      if (setupFilter) parent.append(element("p", "\u6CA1\u6709\u7B26\u5408\u5F53\u524D\u63A5\u5165\u6761\u4EF6\u7684\u6269\u5C55\u3002", "muted"));
      return;
    }
    const grid = element("div", void 0, "grid result-grid");
    const more = element("button", void 0, "more");
    let offset = 0;
    const append = () => {
      grid.append(...entries.slice(offset, offset + pageSize).map((entry) => card(entry)));
      offset += pageSize;
      more.hidden = offset >= entries.length;
      more.textContent = "\u663E\u793A\u66F4\u591A \xB7 \u4F59 " + (entries.length - offset);
    };
    more.type = "button";
    more.addEventListener("click", append);
    append();
    parent.append(grid, more);
  }
  function resetResultOptions() {
    resultOrder = "relevance";
    setupFilter = "";
    selected.clear();
    paintSelection();
  }
  function appendResultOrder(entries) {
    const label = element("label", "\u7ED3\u679C\u6392\u5E8F ", "match-sort");
    const sort = element("select");
    sort.setAttribute("aria-label", "\u7ED3\u679C\u6392\u5E8F");
    sort.add(new Option("\u76F8\u5173\u6027", "relevance"));
    sort.add(new Option("\u8FD1\u6708\u4E0B\u8F7D", "downloads"));
    sort.value = resultOrder;
    sort.addEventListener("change", () => {
      resultOrder = sort.value;
      renderQuery();
      panel.querySelector(".match-sort select")?.focus();
    });
    label.append(sort);
    const setupLabel = element("label", "\u63A5\u5165\u6761\u4EF6 ", "match-sort");
    const setup = element("select");
    setup.setAttribute("aria-label", "\u63A5\u5165\u6761\u4EF6");
    setup.add(new Option("\u4E0D\u9650", ""));
    const labels = new Set(entries.flatMap((entry) => entry.setup.map((requirement) => requirement.label)));
    for (const name of [...labels].sort((a, b) => a.localeCompare(b, "zh-CN"))) setup.add(new Option(name, name));
    setup.value = setupFilter;
    setup.addEventListener("change", () => {
      setupFilter = setup.value;
      renderQuery();
      panel.querySelector('[aria-label="\u63A5\u5165\u6761\u4EF6"]')?.focus();
    });
    setupLabel.append(setup);
    const controls = element("div", void 0, "result-controls");
    controls.append(label, setupLabel);
    panel.append(controls);
  }
  function orderResults(entries) {
    entries = setupFilter ? entries.filter((entry) => entry.setup.some((requirement) => requirement.label === setupFilter)) : entries;
    if (resultOrder === "downloads") return [...entries].sort(byDownloads);
    return entries;
  }
  function renderQuery() {
    panel.replaceChildren();
    compareButtons.clear();
    if (mode === "guided") {
      const result2 = findByPurpose(catalog, guideCategory, guidePurpose, options());
      if (!result2) return;
      const matches = new Map(result2.entries.map((entry) => [entry.item.id, entry.match]));
      const candidates = compareCandidates(result2.entries.map((entry) => entry.item), options().platform).map((entry) => ({ ...entry, guideMatch: matches.get(entry.id) }));
      panel.append(
        element("h2", result2.purpose.name),
        element("p", candidates.length ? "\u627E\u5230 " + candidates.length + " \u4E2A\u6269\u5C55\uFF0C\u53EF\u4EE5\u5148\u70B9\u5361\u7247\u770B\u770B\u3002" : "\u8FD9\u4E2A\u7CFB\u7EDF\u4E0B\u6682\u65F6\u6CA1\u627E\u5230\u5339\u914D\u7684\u6269\u5C55\u3002", "muted")
      );
      if (compatible.checked) {
        const all = findByPurpose(catalog, guideCategory, guidePurpose, { ...options(), compatibleOnly: false });
        const hidden = (all?.entries.length ?? 0) - candidates.length;
        if (hidden > 0) {
          const show = element("button", "\u67E5\u770B\u5176\u4ED6\u7CFB\u7EDF\u5019\u9009 \xB7 " + hidden + " \u4E2A", "detail-action");
          show.type = "button";
          show.addEventListener("click", () => {
            compatible.checked = false;
            compatible.dispatchEvent(new Event("change"));
          });
          panel.append(show);
        }
      }
      if (!candidates.length) return;
      const relevant = (entry) => entry.evidence.features.filter((feature) => result2.purpose.conditions.includes(feature.label)).length;
      candidates.sort((a, b) => relevant(b) - relevant(a) || byDownloads(a, b) || a.id.localeCompare(b.id));
      appendResultOrder(candidates);
      resultCards(orderResults(candidates), panel);
      const comparison = conditionComparison(orderResults(candidates), [.../* @__PURE__ */ new Set([...result2.purpose.conditions, "\u4E0A\u4E0B\u6587\u5F00\u9500", "\u63A5\u5165\u8981\u6C42"])]);
      if (comparison) {
        const advanced = element("details", void 0, "guide-advanced");
        advanced.append(element("summary", "\u8BE6\u7EC6\u5BF9\u6BD4 \xB7 \u914D\u7F6E\u3001\u5F00\u9500\u548C\u516C\u5F00\u4F9D\u636E"), comparison);
        panel.append(advanced);
      }
      return;
    }
    if (!submitted) return;
    if (mode === "name-search") {
      const matches = findByName(catalog, submitted, options());
      panel.append(element("h2", "\u540D\u79F0\u641C\u7D22\u7ED3\u679C"), element("p", "\u627E\u5230 " + matches.length + " \u4E2A\u6269\u5C55", "muted"));
      if (!matches.length) panel.append(element("p", "\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u540D\u79F0\u5339\u914D\u7684\u6269\u5C55\u3002"));
      else {
        const entries = matches.map((item) => receipt(item, options().platform));
        appendResultOrder(entries);
        resultCards(orderResults(entries), panel);
      }
      return;
    }
    if (mode === "idea") {
      const result2 = checkIdea(catalog, submitted, options().platform);
      panel.append(
        element("h2", "\u5F00\u53D1\u8005\u67E5\u91CD\u7ED3\u679C"),
        element("p", result2.indicator + " \xB7 \u68C0\u51FA " + result2.matched + " \u4E2A\u7ED3\u679C / \u626B\u63CF " + result2.scanned + " \u6761 \xB7 \u6700\u591A\u5C55\u793A 6 \u4E2A", "muted")
      );
      for (const candidate of result2.candidates) {
        const node = card(candidate);
        node.append(element("p", "\u5339\u914D\u4F9D\u636E \xB7 " + [...candidate.matchingTopics, ...candidate.matchingTerms].join("\u3001")));
        const tools = element("details", void 0, "cluster");
        tools.append(element("summary", candidate.tools === null ? "\u5DE5\u5177\u58F0\u660E\u672A\u6838\u5B9E" : "\u5DE5\u5177\u58F0\u660E \xB7 " + candidate.tools.length + " \u9879"));
        const list = element("ul");
        for (const tool of candidate.tools ?? []) {
          const row = element("li");
          row.append(element("code", tool.name), evidenceExcerpt(tool.description));
          list.append(row);
        }
        tools.append(list);
        node.append(tools);
        panel.append(node);
      }
      return;
    }
    const result = recommend(catalog, submitted, options());
    panel.append(element("h2", "\u9700\u6C42\u5339\u914D\u7ED3\u679C"), element("p", result.platform + " \xB7 " + (result.compatibleOnly ? " \xB7 \u6392\u9664\u660E\u786E\u4E0D\u517C\u5BB9\u9879" : " \xB7 \u5305\u62EC\u5176\u4ED6\u7CFB\u7EDF"), "muted"));
    if (result.needs.some((need) => need.candidateCount)) appendResultOrder(result.needs.flatMap((need) => need.lanes.flatMap((lane) => lane.candidates)));
    if (!result.needs.length) panel.append(element("p", "\u8BF7\u8F93\u5165\u5177\u4F53\u7528\u9014\uFF0C\u4F8B\u5982\u542C\u6B4C\u6216\u8BB0\u5F55\u65E5\u7A0B\u3002"));
    for (const need of result.needs) {
      const node = element("section", void 0, "result");
      node.append(
        element("h3", need.need + (need.section ? " \xB7 " + need.section : "")),
        element("p", "\u5339\u914D " + need.candidateCount + " \u4E2A\u6269\u5C55", "muted")
      );
      if (!need.candidateCount) node.append(element("p", "\u5F53\u524D\u7B5B\u9009\u4E0B\u6CA1\u6709\u68C0\u51FA\u5339\u914D\u9879\u3002\u8BD5\u8BD5\u6362\u4E2A\u7528\u9014\u8BF4\u6CD5\uFF0C\u6216\u8C03\u6574\u7CFB\u7EDF\u7B5B\u9009\u3002"));
      for (const lane of need.lanes) {
        if (need.lanes.length > 1) node.append(element("h4", lane.lane + " \xB7 " + lane.candidates.length));
        resultCards(orderResults(lane.candidates), node);
      }
      const section = Object.keys(sections).find((key) => sections[key] === need.section);
      if (section) node.append(link("\u6D4F\u89C8\u8BE5\u5206\u533A", "#" + section));
      panel.append(node);
    }
  }
  function setMode(value) {
    mode = value;
    submitted = "";
    input.value = "";
    resetResultOptions();
    get("guided").setAttribute("aria-pressed", String(value === "guided"));
    get("idea").setAttribute("aria-pressed", String(value === "idea"));
    get("guide-picker").hidden = value === "idea";
    get("submit").textContent = value === "idea" ? "\u67E5\u627E\u76F8\u4F3C\u6269\u5C55" : "\u641C\u7D22";
    input.placeholder = value === "idea" ? "\u63CF\u8FF0\u4F60\u51C6\u5907\u5F00\u53D1\u7684\u6269\u5C55" : "\u8F93\u5165\u6269\u5C55\u540D\uFF0C\u6216\u8BF4\u8BF4\u4F60\u60F3\u505A\u4EC0\u4E48";
    if (value === "guided") renderGuide();
    if (catalog) renderQuery();
  }
  get("guided").addEventListener("click", () => setMode("guided"));
  get("idea").addEventListener("click", () => {
    setMode("idea");
    input.focus();
  });
  setMode("guided");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted = input.value.trim();
    if (!submitted || !catalog) return;
    if (mode !== "idea") {
      const matches = findByName(catalog, submitted, { ...options(), compatibleOnly: false });
      mode = matches.length ? "name-search" : "recommend";
      get("guided").setAttribute("aria-pressed", "false");
    }
    resetResultOptions();
    renderQuery();
  });
  for (const control of [platform, compatible, order]) control.addEventListener("change", () => {
    if (!catalog) return;
    if (control === platform || control === compatible) {
      resetResultOptions();
    }
    renderShelves();
    renderQuery();
  });
  const top = root.querySelector(".top");
  const resize = new ResizeObserver(() => root.style.setProperty("--sticky-height", top.getBoundingClientRect().height + "px"));
  resize.observe(top);
  void readData("enhanced-catalog.json").then((data) => {
    if (signal?.aborted) return;
    if (data.schema !== 1) throw new Error("schema");
    catalog = data;
    renderShelves();
    renderQuery();
  }).catch(() => {
    if (!signal?.aborted) status.textContent = "\u5E02\u573A\u5FEB\u7167\u8BFB\u53D6\u5931\u8D25\uFF0C\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\u3002";
  });
  return () => {
    resize.disconnect();
    if (modal.open) modal.close();
  };
}

// src/web/standalone.ts
var nativeWindow = window;
var bridge = nativeWindow.webkit?.messageHandlers?.compass ?? nativeWindow.chrome?.webview;
mountCompass(document.body, async (file) => {
  const response = await fetch("./" + file);
  if (!response.ok) throw new Error(String(response.status));
  return await response.json();
}, void 0, void 0, bridge ? {
  async read() {
    const response = await fetch("./theme");
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  },
  async write(theme) {
    await fetch("./theme?value=" + encodeURIComponent(theme), { method: "POST" });
  }
} : void 0);
if (bridge) {
  document.documentElement.classList.add("native-overlay-root");
  document.body.classList.add("native-overlay");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "native-close";
  button.textContent = "\u5173\u95ED\u7BB1\u5EAD";
  button.addEventListener("click", () => bridge.postMessage("close"));
  document.querySelector(".controls")?.append(button);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.querySelector("dialog[open]")) bridge.postMessage("close");
  });
  bridge.postMessage("ready");
}

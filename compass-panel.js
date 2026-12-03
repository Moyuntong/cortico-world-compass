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
    throw new Error(typeof result?.error === "string" ? result.error : `Coo \u5B89\u88C5\u63A5\u53E3\u54CD\u5E94\u5F02\u5E38\uFF08HTTP ${response.status}\uFF09`);
  }
  return result;
}
async function checkInstallTarget(base, target, init) {
  const { name, version, kind } = target;
  const checked = await postInstall(base + "/api/extensions/check", { target: { name, version }, kind }, init);
  if (checked.name !== name || checked.version !== version || checked.kind !== kind) {
    throw new Error("Coo \u6821\u9A8C\u8FD4\u56DE\u7684\u5305\u540D\u3001\u7248\u672C\u6216\u7C7B\u578B\u4E0E\u6240\u9009\u6269\u5C55\u4E0D\u4E00\u81F4\u3002");
  }
}
async function installCheckedTarget(base, { name, version }, init) {
  const result = await postInstall(base + "/api/extensions/install", { name, version }, init);
  if (result.ok !== true) throw new Error("Coo \u672A\u786E\u8BA4\u5B89\u88C5\u6210\u529F\u3002");
  return true;
}

// src/compass/evidence.ts
var qqTopic = "QQ \u7FA4\u4E0E OneBot";
function withoutSupportContacts(text) {
  return text.replace(/(?:反馈|联系|交流群|交流|讨论|支持)[：:\s]*(?:QQ\s*群|群)[：:\s]*\d{5,}/gi, "").replace(/QQ\s*(?:交流|反馈|讨论)?群[：:\s]*\d{5,}/gi, "");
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
function detectPlatform(value) {
  if (/android|iphone|ipad/i.test(value)) return "unknown";
  if (/darwin|macintosh|macos|mac os|\bmac\b/i.test(value)) return "darwin";
  if (/windows|win32|\bwin\b/i.test(value)) return "win32";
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
var deprecated = (item) => item.signals.some((signal) => signal.label === "\u5DF2\u5F03\u7528");
var ranked = (a, b) => (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id);
var normalized = (value) => value.toLowerCase().replace(/[_-]+/g, " ").trim();
function words(query) {
  const clean = query.replace(/我想做一个|我想找一个|我想要|我想做|开发一个|扩展|插件|最好|可以|希望|请推荐/g, " ");
  const extract = (text) => [...new Set(normalized(text).match(/[a-z\d]{2,}|[\p{Script=Han}]{2,}/gu) ?? [])].slice(0, 24);
  const cleaned = extract(clean);
  if (cleaned.length) return cleaned;
  const raw = extract(query);
  if (raw.length) return raw;
  const single = normalized(query);
  return single ? [single] : [];
}
var aliases = [
  ["game", "gaming", "\u6E38\u620F", "\u966A\u73A9"],
  ["im", "\u804A\u5929", "\u793E\u4EA4"],
  ["voice", "\u8BED\u97F3"],
  ["video", "\u89C6\u9891"],
  ["companion", "\u966A\u4F34"],
  ["memory", "\u8BB0\u5FC6"],
  ["browser", "internet", "\u7F51\u9875", "\u641C\u7D22", "\u6D4F\u89C8\u5668"],
  ["music", "\u97F3\u4E50", "\u542C\u6B4C", "\u70B9\u6B4C"],
  ["calendar", "\u65E5\u5386"]
];
function expanded(value) {
  return [.../* @__PURE__ */ new Set([value, ...aliases.filter((group) => group.includes(value)).flat()])];
}
function rank(catalog, query, options, group, preferLight = false, filterRisk = true) {
  const terms = words(query).flatMap(expanded);
  const needle = normalized(query);
  return catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed || filterRisk && deprecated(item)) return [];
    const names = [normalized(item.id), normalized(item.name)];
    const metadata = normalized([
      ...item.tags.flatMap((tag) => expanded(normalized(tag))),
      ...item.metadata?.keywords ?? [],
      sections[item.section],
      item.metadata?.author ?? "",
      ...item.metadata?.maintainers ?? []
    ].join(" "));
    const source = normalized(withoutSupportContacts(item.description) + " " + (item.tools ?? []).map((tool) => tool.name + " " + tool.description).join(" "));
    const direct = names.includes(needle);
    const nameHits = words(query).filter((term) => names.some((name) => name.includes(term)));
    const metaHits = terms.filter((term) => term === "im" ? item.tags.includes("im") || item.tags.includes("qq") : metadata.includes(term));
    const sourceHits = words(query).filter((term) => source.includes(term));
    const topic = !!group && (item.topics.includes(group) || item.group === group);
    if (!direct && !nameHits.length && !metaHits.length && !sourceHits.length && !topic) return [];
    const tier = direct || nameHits.length ? 1 : metaHits.length || topic ? 2 : 3;
    const relevance = direct ? 100 : names.some((name) => name.startsWith(needle)) ? 60 : nameHits.length * 8 + metaHits.length * 4 + sourceHits.length + (topic ? 4 : 0);
    const light = preferLight ? item.context.label === "\u4E0A\u4E0B\u6587\u6781\u8F7B" ? 2 : item.context.label === "\u9002\u4E2D" ? 1 : 0 : 0;
    return [{ item, hits: [.../* @__PURE__ */ new Set([...nameHits, ...metaHits, ...sourceHits])], topic, tier, relevance, light }];
  }).sort((a, b) => a.tier - b.tier || b.relevance - a.relevance || b.light - a.light || (b.item.score.downloads ?? -1) - (a.item.score.downloads ?? -1) || ranked(a.item, b.item));
}
function searchCatalog(catalog, query, options) {
  return rank(catalog, query, options, void 0, false, false).map((result) => result.item);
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
function recommend(catalog, query, options) {
  const platform = detectPlatform(query);
  const target = { ...options, platform: platform === "unknown" ? options.platform : platform };
  const light = /省.*token|少.*token|别.*费.*token|轻量|上下文.*轻|low.token/i.test(query);
  const matched = topics.filter(([, , regex]) => regex.test(query));
  const clauses = query.split(/[，,。；;、\n]+|还想|还能|以及|并且/).map((x) => x.trim()).filter(Boolean);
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
  return {
    asOf: catalog.generatedAt,
    platform: platforms[target.platform],
    compatibleOnly: target.compatibleOnly,
    preferLight: light,
    needs: needs.map((need) => {
      const hits = rank(catalog, need.query, target, need.topic, light, false).map(({ item, hits: hits2 }) => ({ item, lane: need.topic === qqTopic ? qqRole(item) ?? "\u76F8\u5173\u6269\u5C55" : need.topic || "\u5173\u952E\u8BCD\u5339\u914D", matched: hits2 }));
      const lanes = /* @__PURE__ */ new Map();
      for (const { item, lane, matched: matched2 } of hits) {
        const bucket = lanes.get(lane) ?? { lane, candidates: [] };
        bucket.candidates.push({ ...receipt(item, target.platform), matched: matched2 });
        lanes.set(lane, bucket);
      }
      const laneOrder = ["QQ \u5B98\u65B9\u63A5\u53E3", "QQ \u673A\u5668\u4EBA\u63A5\u5165", "OneBot\uFF0FQQ \u6865\u63A5", "QQ \u4E13\u9879\u80FD\u529B"];
      const laneRank = (lane) => {
        const index = laneOrder.indexOf(lane);
        return index === -1 ? laneOrder.length : index;
      };
      return {
        need: need.topic || need.query,
        section: need.section || (hits[0] ? sections[hits[0].item.section] : null),
        candidateCount: hits.length,
        lanes: [...lanes.values()].sort((a, b) => laneRank(a.lane) - laneRank(b.lane)).map((lane) => ({ ...lane, candidates: compareEvidence(lane.candidates) }))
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
  const entries = catalog.packages.flatMap((item) => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const role = qqRole(item);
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

// src/compass/rankings.ts
function latestWindow(items) {
  for (const item of items) {
    if (item.score.window) return item.score.window;
  }
  return null;
}
function buildRanking(catalog, id, options, limit = 50) {
  const eligible = catalog.packages.filter(
    (item) => !options.compatibleOnly || compatibility(item, options.platform).allowed
  );
  const window2 = latestWindow(eligible) ?? latestWindow(catalog.packages);
  const officialNewDays = catalog.officialNewDays ?? 14;
  if (id === "hot") {
    const sorted2 = eligible.filter((item) => (item.score.downloads ?? 0) > 0).sort((a, b) => (b.score.downloads ?? 0) - (a.score.downloads ?? 0) || a.id.localeCompare(b.id)).slice(0, limit);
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
  const risingMetric = (item) => item.score.adjusted ?? item.score.downloads ?? 0;
  const sorted = eligible.filter((item) => isFresh(item) && risingMetric(item) > 0).sort((a, b) => risingMetric(b) - risingMetric(a) || (b.score.downloads ?? 0) - (a.score.downloads ?? 0) || a.id.localeCompare(b.id)).slice(0, limit);
  return {
    id,
    window: window2,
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
  versionPrefix: (version) => `\u7248\u672C ${version}`,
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
  installConfirmBody: (name, version) => `\u5B89\u88C5 ${name}@${version}\uFF1F\u8BF7\u786E\u8BA4\u4FE1\u4EFB\u6269\u5C55\u53D1\u5E03\u8005\u3002\u5B89\u88C5\u540E\u9700\u8981\u91CD\u542F Coo\u3002`,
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
  versionPrefix: (version) => `\u7248\u672C ${version}`,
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
  installConfirmBody: (name, version) => `\u5B89\u88DD ${name}@${version}\uFF1F\u8ACB\u78BA\u8A8D\u4FE1\u4EFB\u64F4\u5145\u767C\u5E03\u8005\u3002\u5B89\u88DD\u5F8C\u9700\u8981\u91CD\u555F Coo\u3002`,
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
  versionPrefix: (version) => `v${version}`,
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
  installConfirmBody: (name, version) => `Install ${name}@${version}? Confirm you trust the publisher. Coo must restart after installation.`,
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
  versionPrefix: (version) => `v${version}`,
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
  installConfirmBody: (name, version) => `${name}@${version} \u3092\u30A4\u30F3\u30B9\u30C8\u30FC\u30EB\u3057\u307E\u3059\u304B\uFF1F\u767A\u884C\u5143\u3092\u4FE1\u983C\u3067\u304D\u308B\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u5C0E\u5165\u5F8C\u306F Coo \u306E\u518D\u8D77\u52D5\u304C\u5FC5\u8981\u3067\u3059\u3002`,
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
function getStrings(lang) {
  return TABLES[resolveLang(lang)];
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
function svgIcon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", name === "grid" || name === "list" ? "15" : "18");
  svg.setAttribute("height", name === "grid" || name === "list" ? "15" : "18");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const paths = {
    download: ["M12 4v11", "m7 11 5 5 5-5", "M5 20h14"],
    check: ["M5 13l4 4L19 7"],
    grid: ["M4 4h6v6H4z", "M14 4h6v6h-6z", "M4 14h6v6H4z", "M14 14h6v6h-6z"],
    list: ["M4 6h16", "M4 12h16", "M4 18h16"]
  };
  for (const d of paths[name]) {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    svg.append(p);
  }
  return svg;
}
function mountCompass(root, readData, signal, hostPlatform, themePreference, installInCoo, hostLang) {
  const get = (id) => root.querySelector("#" + id);
  const maybe = (id) => root.querySelector("#" + id);
  const langSelect = maybe("lang");
  const platform = get("platform");
  const compatible = get("compatible");
  const status = get("status");
  const order = get("order");
  const pageSizeSelect = maybe("page-size");
  const shelves = get("shelves");
  const nav = get("nav");
  const panel = get("results");
  const hero = get("hero");
  const pageBar = get("page-bar");
  const pageHeader = get("page-header");
  const rankingsPanel = get("rankings");
  const tabHome = get("tab-home");
  const tabRankings = get("tab-rankings");
  const input = get("query");
  const form = get("query-form");
  root.classList.add("compass-surface-theme");
  const readSavedLang = () => {
    try {
      return window.localStorage.getItem(LANG_STORAGE_KEY);
    } catch {
      return null;
    }
  };
  const writeSavedLang = (value) => {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, value);
    } catch {
    }
  };
  let lang = resolveLang(readSavedLang() ?? hostLang);
  let S = getStrings(lang);
  let formatNum = new Intl.NumberFormat(S.locale);
  const isZh = () => lang === "zh" || lang === "zh-Hant";
  if (langSelect) {
    langSelect.replaceChildren(...LANG_OPTIONS.map((opt) => new Option(opt.label, opt.value)));
    langSelect.value = lang;
  }
  const setText = (id, value) => {
    const el = maybe(id);
    if (el) el.textContent = value;
  };
  const setAria = (id, value) => {
    const el = maybe(id);
    if (el) el.setAttribute("aria-label", value);
  };
  function syncPlatformOptions() {
    const selected = platform.value;
    platform.replaceChildren(...Object.keys(platforms).map((key) => new Option(S.platforms[key], key)));
    if (selected) platform.value = selected;
  }
  function applyStaticStrings() {
    formatNum = new Intl.NumberFormat(S.locale);
    if (!root.classList.contains("compass-surface")) {
      document.documentElement.lang = S.htmlLang;
      document.title = S.pageTitle;
    }
    setText("brand-name", S.brandName);
    setText("brand-sub", S.brandSub);
    setAria("primary-tabs", S.primaryNavLabel);
    tabHome.textContent = S.navHome;
    tabRankings.textContent = S.navRankings;
    setAria("lang", S.langLabel);
    setText("platform-label", S.platformLabel);
    platform.setAttribute("aria-label", S.platformLabel);
    syncPlatformOptions();
    setText("compatible-label", S.hideIncompatible);
    setAria("back-top", S.backTopLabel);
    setAria("page-bar", S.breadcrumbLabel);
    hero.setAttribute("aria-label", S.heroSectionLabel);
    setText("hero-title", S.heroTitle);
    setText("hero-sub", S.heroSub);
    setAria("search-toggle", S.searchExpandLabel);
    setText("query-label", S.searchInputLabel);
    setAria("clear-query", S.searchClearLabel);
    get("submit").textContent = S.searchSubmit;
    input.placeholder = S.searchPlaceholder;
    setText("order-label", S.orderLabel);
    setText("page-size-label", S.perPage);
    if (pageSizeSelect) pageSizeSelect.setAttribute("aria-label", S.perPage);
    const orderTexts = {
      daily: S.orderDaily,
      downloads: S.orderDownloads,
      score: S.orderScore,
      name: S.orderName
    };
    for (const option of Array.from(order.options)) {
      if (orderTexts[option.value]) option.textContent = orderTexts[option.value];
    }
    nav.setAttribute("aria-label", S.shelfNavLabel);
    setText("footer-index", S.footerOfficialIndex);
    setText("footer-npm", S.footerNpmNote);
    setText("extension-close", S.closeModal);
    if (!catalog) status.textContent = S.loadingSnapshot;
  }
  let catalog;
  let activeTab = "home";
  let activeRanking = "hot";
  let guideCategory = "";
  let guidePurpose = "";
  let submittedQuery = "";
  let selectedAuthor = "";
  let matchOrder = "relevance";
  let returnFromAuthor;
  let openedItem = null;
  applyStaticStrings();
  const authorOf = (item) => (item.metadata?.author ?? item.metadata?.maintainers?.[0] ?? "").trim();
  const githubRepo = (raw) => {
    const match = (raw ?? "").replace(/^git\+/, "").match(/^https?:\/\/github\.com\/([^/\s]+)\/([^/\s#?.]+)/i);
    return match ? `https://github.com/${match[1]}/${match[2].replace(/\.git$/i, "")}` : null;
  };
  const authorHomeUrl = (author, items) => {
    for (const item of items) {
      const repo = githubRepo(item.metadata?.repository);
      if (repo) return repo.split("/").slice(0, 4).join("/");
    }
    return /^[a-z0-9-]+$/i.test(author) ? "https://github.com/" + author : null;
  };
  const conflictReportUrl = (item, currentPlatform) => {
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
  };
  function openAuthor(author) {
    if (!author) return;
    if (author === selectedAuthor) {
      if (modal.open) modal.close();
      return;
    }
    const previous = {
      activeTab,
      activeRanking,
      guideCategory,
      guidePurpose,
      submittedQuery,
      selectedAuthor,
      matchOrder,
      returnFromAuthor,
      input: input.value,
      scrollTop: scrollRoot.scrollTop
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
    activeTab = "home";
    selectedAuthor = author;
    renderView();
    scrollToTop();
  }
  const plain = (label) => label.replace(/[\p{Extended_Pictographic}\uFE0F]\s?/gu, "").trim();
  const uaData = navigator.userAgentData;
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
    box.append(element("p", S.originalTextPrefix + value));
    if (isZh()) {
      void translateToChinese(value).then((zhText) => {
        if (zhText) box.prepend(element("p", S.translatedTextPrefix + zhText));
      });
    }
    return box;
  }
  function extensionActions(item, compact2 = false) {
    const deprecated2 = item.signals.some((signal2) => signal2.label === "\u5DF2\u5F03\u7528");
    const replacementId = item.signals.find((signal2) => signal2.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3")?.evidence;
    if (deprecated2 || replacementId) {
      const replacement = replacementId && catalog.packages.find((pkg) => pkg.id === replacementId && pkg.id !== item.id);
      if (replacement) {
        const action = element("button", S.viewReplacement, "detail-action");
        action.type = "button";
        action.title = replacement.name;
        action.setAttribute("aria-haspopup", "dialog");
        action.addEventListener("click", () => openExtension(receipt(replacement, options().platform)));
        return [action];
      }
      return [];
    }
    const actions = [];
    const install = installButton(item, item.version, compact2);
    if (install) {
      actions.push(install);
      if (compact2) return actions;
    }
    if (item.sources.archive) actions.push(downloadButton(item.sources.archive, S.downloadExtension, compact2));
    return actions;
  }
  function installNotes(item, expanded2) {
    const notes = element("div", void 0, "install-notes");
    const deprecated2 = item.signals.some((signal2) => signal2.label === "\u5DF2\u5F03\u7528");
    const replacement = item.signals.find((signal2) => signal2.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3");
    if (deprecated2 || replacement) {
      notes.append(element("strong", deprecated2 ? S.deprecatedPill : S.supersededPill, "pill warning"));
      if (replacement) notes.append(element("span", S.replacementPrefix(replacement.evidence)));
    }
    const prerequisites = [...item.description.matchAll(
      /(?:^|[。！？；\n])\s*((?:(?:需先安装|需要先安装|必须先安装|需先配置|需要先配置)[^。！？；\n]{1,100}|需要[^。！？；\n]{1,40}(?:账号|权限)[^。！？；\n]{0,30}))(?=$|[。！？；\n])/gu
    )].map(([, text]) => text.trim());
    const setup = [.../* @__PURE__ */ new Set([...prerequisites, ...item.setup.map((condition) => condition.label)])];
    if (expanded2) {
      notes.append(element("span", item.compatibility.note));
      notes.append(element("span", setup.length ? setup.join(" \xB7 ") : S.setupPending));
    } else {
      if (!item.compatibility.allowed || /待核实|未识别/u.test(item.compatibility.note)) {
        notes.append(element("span", item.compatibility.allowed ? item.compatibility.note.includes("\u672A\u8BC6\u522B") ? S.osUnknownShort : S.osPendingShort : S.osUnsupportedShort));
      }
      if (setup.length) notes.append(element("span", setup.join(" \xB7 ")));
    }
    return notes;
  }
  function card(item, shelfCard = false, expanded2 = false) {
    const root2 = element("article", void 0, "card");
    root2.dataset.section = Object.keys(sections).find((key) => sections[key] === item.section) ?? "infra";
    if (shelfCard) root2.id = idFor(item.id);
    if (!expanded2 && item.rank !== void 0) {
      const badge = element("div", String(item.rank), "rank-badge");
      if (item.rank <= 3) badge.dataset.rank = String(item.rank);
      badge.setAttribute("aria-label", S.rankBadgeAria(item.rank));
      root2.append(badge);
    }
    const tile = element("div", void 0, "row-icon");
    tile.setAttribute("aria-hidden", "true");
    if (item.sources.icon) {
      const icon = element("img", void 0, "extension-icon");
      icon.src = item.sources.icon;
      icon.alt = "";
      icon.loading = "lazy";
      icon.addEventListener("error", () => icon.remove());
      tile.append(icon);
    }
    const title = element("h3", item.name);
    if (!expanded2) {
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
    const main = element("div", void 0, "row-main");
    main.append(title, element("small", item.guideMatch && !expanded2 ? S.versionPrefix(item.version) : item.id + " \xB7 " + item.version, "row-id"));
    if (!expanded2) main.append(installNotes(item, false));
    if (item.description && (!item.guideMatch || expanded2)) {
      const copy = element("div", void 0, "card-copy");
      showDescription(copy, item.description, expanded2);
      if (isZh() && !item.descriptionLanguage?.startsWith("zh")) {
        void translateToChinese(item.description, item.descriptionLanguage).then((translated) => {
          if (!translated) return;
          copy.replaceChildren(element("small", S.zhTranslationLabel, "muted"));
          showDescription(copy, translated, expanded2);
          const original = element("details", void 0, "description");
          original.append(element("summary", S.viewOriginal), element("p", item.description));
          if (expanded2) copy.append(original);
        });
      }
      main.append(copy);
    }
    if (!expanded2) {
      const summary = element("div", void 0, "compact-meta");
      const author = authorOf(item);
      if (author) {
        const authorBtn = element("button", author, "author-link");
        authorBtn.type = "button";
        authorBtn.title = S.authorLabel + ": " + author;
        authorBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          openAuthor(author);
        });
        summary.append(authorBtn);
      }
      const published = item.metadata?.published ?? item.metadata?.created;
      const dateLabel = item.freshNote ?? (published ? S.publishedOn(published.slice(5, 10)) : "");
      if (dateLabel) summary.append(element("span", dateLabel, "publication-date"));
      if (item.score.up + item.score.down || item.metadata?.comments) {
        summary.append(element("span", S.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? "\u2014")));
      }
      for (const label of item.matchedConditions ?? []) summary.append(element("span", label, "pill matched-condition"));
      main.append(summary);
      const actions = element("div", void 0, "row-actions");
      if (item.metricMain) {
        const metric = element("div", void 0, "row-metric");
        metric.append(element("strong", item.metricMain));
        if (item.metricSub) metric.append(element("small", item.metricSub));
        actions.append(metric);
      }
      actions.append(...extensionActions(item, true));
      root2.append(tile, main, actions);
      return root2;
    }
    const head = element("div", void 0, "head");
    head.append(tile, main);
    root2.append(installNotes(item, true), head);
    if (item.guideMatch) {
      const reason = element("details", void 0, "tools-evidence");
      reason.append(element("summary", S.whyHere), evidenceExcerpt(item.guideMatch));
      root2.append(reason);
    }
    if (item.relative) {
      const relative = element("div", void 0, "relative-features");
      relative.append(element("strong", S.publicComparison));
      const compareWith = element("details");
      compareWith.append(element("summary", S.comparisonScope(item.relative.cohortSize)));
      const peers = element("ul");
      for (const peer of item.relative.peers) {
        const row = element("li", peer.name + " \xB7 " + peer.id + (peer.id === item.id ? S.thisItemSuffix : ""));
        peers.append(row);
      }
      compareWith.append(peers);
      relative.append(compareWith);
      if (!item.relative.features.length) {
        relative.append(element("p", S.noDiffExtracted));
      } else {
        const list = element("ul");
        for (const feature of item.relative.features.slice(0, 3)) {
          const row = element("li");
          row.append(element("b", S.plainFeatures[feature.label] ?? feature.label), element("small", S.declaredByCount(feature.declaredBy, item.relative.cohortSize)));
          const source = element("details");
          source.append(element("summary", S.viewClaimSource));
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
    context.title = S.contextTooltip(item.context.chars ?? S.unknownValue, item.context.tools ?? S.unknownValue);
    pills.append(context);
    if (item.score.certified) pills.append(element("span", S.certifiedPill, "pill"));
    if (item.score.official) pills.append(element("span", S.officialPill, "pill"));
    for (const feature of item.evidence.features.slice(0, 6)) {
      const chip = element("span", S.plainFeatures[feature.label] ?? feature.label, "pill feature");
      chip.title = S.publicClaimHint(feature.excerpt);
      pills.append(chip);
    }
    root2.append(pills);
    if (item.evidence.tools?.length) {
      const tools = element("details", void 0, "tools-evidence");
      tools.append(
        element("summary", S.publicToolsSummary(item.evidence.tools.length)),
        element("p", item.evidence.tools.join(S.listSeparator))
      );
      root2.append(tools);
    }
    for (const signal2 of item.signals) {
      root2.append(element(
        "p",
        (signal2.penalty ? S.maybeBrokenPrefix : "") + signal2.label + " \xB7 " + signal2.evidence,
        signal2.penalty ? "pill warning" : "pill"
      ));
    }
    const details = element("details", void 0, "score-wrap");
    const breakdown = element("div", void 0, "score-panel");
    const score = item.score;
    const downloadLabels = S.downloadWindowLabels;
    const windowText = score.window ? `npm ${score.window.start} ~ ${score.window.end} \xB7 ` : "";
    breakdown.append(
      element("p", S.scoreHeatLine(score.heat, downloadLabels[score.downloadStatus])),
      element("small", S.scoreDownloadsLine(windowText, score.downloads, score.adjusted)),
      element("p", S.scoreTrustLine(score.trust, score.up, score.down)),
      element("small", S.scoreTrustFormula),
      element("p", S.scoreHealthLine(score.health, Object.entries(score.healthItems).map(([key, points]) => key + " +" + points).join(S.listSeparator))),
      element("p", S.scorePenaltyLine(score.penalty)),
      element("small", S.scoreFootnote)
    );
    details.append(element("summary", S.scoreSummary(score.health, score.total)), breakdown);
    root2.append(details);
    const links = element("div", void 0, "links");
    links.append(link("npm", item.sources.npm, true), link(S.linkOfficialDescribe, item.sources.market, true));
    if (item.sources.changelog) links.append(link(S.linkChangelog, item.sources.changelog, true));
    if (item.sources.discussion) links.append(link(S.linkDiscussion, item.sources.discussion, true));
    root2.append(links, releaseHistory(item));
    return root2;
  }
  const modal = get("extension-detail");
  function openExtension(item) {
    openedItem = item;
    get("extension-title").textContent = item.name;
    const headerActions = get("extension-actions");
    headerActions.replaceChildren(...extensionActions(item));
    const reportUrl = conflictReportUrl(item, options().platform);
    if (reportUrl) {
      const report = link(S.reportIssue, reportUrl, true);
      report.className = "report-link";
      headerActions.append(report);
    }
    const body = get("extension-body");
    const overview = card(item, false, true);
    const sidebar = element("aside", void 0, "detail-sidebar");
    sidebar.append(element("h3", S.packageInfoHeading));
    const metadata = item.metadata;
    const fieldList = element("dl", void 0, "detail-fields");
    const size = metadata?.bytes === void 0 ? void 0 : new Intl.NumberFormat(S.locale, { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 }).format(metadata.bytes / 1024);
    const info = [
      [S.fieldAuthor, metadata?.author, true],
      [S.fieldVersion, item.version],
      [S.fieldPublished, metadata?.published?.slice(0, 10)],
      [S.fieldCreated, metadata?.created?.slice(0, 10)],
      [S.fieldReleaseCount, metadata?.releaseCount?.toString()],
      [S.fieldLicense, metadata?.license],
      [S.fieldUnpackedSize, size],
      [S.fieldFileCount, metadata?.fileCount?.toString()],
      [S.fieldMaintainers, metadata?.maintainers?.join(S.listSeparator)],
      [S.fieldNode, metadata?.node],
      [S.fieldSystem, item.compatibility.note],
      [S.fieldDependencies, metadata?.dependencies ? metadata.dependencies.join(S.listSeparator) || S.noneValue : void 0],
      [S.fieldKeywords, metadata?.keywords?.join(S.listSeparator)],
      [S.fieldMonthlyDownloads, item.score.downloads?.toString()]
    ];
    for (const [label, value, isAuthor] of info) {
      fieldList.append(element("dt", label));
      const dd = element("dd");
      if (isAuthor && value) {
        const authorBtn = element("button", value, "author-link");
        authorBtn.type = "button";
        authorBtn.addEventListener("click", () => openAuthor(value));
        dd.append(authorBtn);
      } else dd.textContent = value || S.notIndexed;
      fieldList.append(dd);
    }
    sidebar.append(fieldList);
    if (metadata?.repository) {
      const repository = element("p");
      repository.append(link(S.sourceRepoLink, metadata.repository, true));
      sidebar.append(repository);
    }
    if (metadata?.screenshots?.length) {
      const captures = element("section", void 0, "detail-screenshots");
      captures.append(element("h3", S.screenshotsHeading));
      for (const src of metadata.screenshots) {
        const picture = element("img");
        picture.src = src;
        picture.alt = S.screenshotAlt(item.name);
        picture.loading = "lazy";
        picture.addEventListener("error", () => picture.remove());
        captures.append(picture);
      }
      overview.append(captures);
    }
    body.replaceChildren(overview, discussionPanel(item), sidebar);
    if (!modal.open) modal.showModal();
    else get("extension-close").focus();
    body.scrollTop = 0;
  }
  get("extension-close").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener("close", () => {
    openedItem = null;
    get("extension-body").replaceChildren();
    get("extension-actions").replaceChildren();
  });
  let discussionRequest;
  function discussionPanel(item) {
    const root2 = element("section", void 0, "detail-sidebar discussion-panel");
    root2.append(
      element("h3", S.discussionHeading),
      element("p", S.votesMeta(item.score.up, item.score.down, item.metadata?.comments ?? S.notIndexed), "muted")
    );
    if (item.sources.discussion) root2.append(link(S.openGithubDiscussion, item.sources.discussion, true));
    const body = element("div", void 0, "comment-feed");
    root2.append(body);
    if (!item.sources.discussion) {
      body.append(element("p", S.noDiscussionIndexed, "muted"));
      return root2;
    }
    if (item.metadata?.comments === 0) {
      body.append(element("p", S.noCommentsInSnapshot, "muted"));
      return root2;
    }
    function renderComment(comment, reply = false) {
      const row = element("article", void 0, reply ? "comment-reply" : "discussion-comment");
      const header = element("header");
      const author = comment.author?.trim();
      if (author && /^[a-z0-9-]+$/i.test(author)) header.append(link(author, "https://github.com/" + author, true));
      else header.append(element("strong", author || S.deletedGithubUser));
      if (comment.createdAt) {
        const date = new Date(comment.createdAt);
        if (!Number.isNaN(date.getTime())) {
          const time = element("time", date.toLocaleString(S.locale, { dateStyle: "medium", timeStyle: "short" }), "muted");
          time.dateTime = comment.createdAt;
          header.append(time);
        }
      }
      row.append(header, element("p", comment.body, "comment-body"));
      if (!reply && comment.replies?.length) {
        const replies = element("details", void 0, "comment-replies");
        replies.append(
          element("summary", S.repliesSummary(comment.replies.length)),
          ...comment.replies.map((entry) => renderComment(entry, true))
        );
        row.append(replies);
      }
      return row;
    }
    const load = async () => {
      body.replaceChildren(element("p", S.loadingComments, "muted"));
      let live = false;
      let snapshot;
      try {
        const liveUrl = item.sources.market.replace("/packages/", "/comments/");
        const ctrl = typeof AbortSignal !== "undefined" && "timeout" in AbortSignal ? AbortSignal.timeout(3e3) : void 0;
        const response = await fetch(liveUrl, ctrl ? { signal: ctrl } : void 0);
        if (response.ok) {
          const parsed = await response.json();
          if (parsed?.schema === 1 && Array.isArray(parsed.comments)) {
            snapshot = { fetchedAt: parsed.fetchedAt ?? (/* @__PURE__ */ new Date()).toISOString(), comments: parsed.comments };
            live = true;
          }
        }
      } catch {
      }
      try {
        if (!snapshot) {
          discussionRequest ??= readData("discussions.json").then((snapshots) => {
            if (snapshots.schema !== 1) throw new Error("schema");
            return snapshots;
          }).catch((error) => {
            discussionRequest = void 0;
            throw error;
          });
          snapshot = (await discussionRequest).packages[item.id];
        }
        if (!snapshot?.comments.length) {
          body.replaceChildren(element("p", S.noCommentBody, "muted"));
          return;
        }
        const comments = snapshot.comments;
        const timeStr = snapshot.fetchedAt ? new Date(snapshot.fetchedAt).toLocaleString(S.locale) : "";
        const snapshotLabel = timeStr ? live ? S.liveCommentsLabel(timeStr) : S.snapshotCommentsLabel(timeStr) : S.publicSnapshotFallback;
        body.replaceChildren(element("p", snapshotLabel, "muted"));
        let offset = 0;
        const more = element("button", void 0, "more");
        const append = () => {
          more.remove();
          body.append(...comments.slice(offset, offset + 5).map((comment) => renderComment(comment)));
          offset += 5;
          if (offset < comments.length) {
            more.textContent = S.moreComments(comments.length - offset);
            body.append(more);
          }
        };
        more.addEventListener("click", append);
        append();
      } catch {
        const retry = element("button", S.retryComments, "detail-action");
        retry.addEventListener("click", () => void load());
        body.replaceChildren(element("p", S.commentsLoadFailed, "muted"), retry);
      }
    };
    void load();
    return root2;
  }
  function installButton(item, version, compact2 = false) {
    if (!installInCoo || !version) return;
    const kind = catalog.packages.find((pkg) => pkg.id === item.id)?.kind;
    if (!isInstallableKind(kind)) return;
    const target = { name: item.id, version, kind };
    const group = element("span", void 0, "dl-wrap");
    const button = element("button", compact2 ? void 0 : S.installToCoo, compact2 ? "icon-action install" : "download install");
    button.type = "button";
    button.title = S.installToCooTitle;
    button.setAttribute("aria-label", S.installToCoo);
    if (compact2) button.append(svgIcon("download"));
    const feedback = element("small", "", "download-status");
    feedback.setAttribute("role", "status");
    let installedDone = false;
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      button.disabled = true;
      feedback.textContent = S.installProcessing;
      try {
        const installed = await installInCoo(target);
        feedback.textContent = installed ? S.installedRestartNote : "";
        if (installed) {
          installedDone = true;
          if (compact2) {
            button.classList.add("is-installed");
            button.replaceChildren(svgIcon("check"));
            button.title = S.installedLabel;
            button.setAttribute("aria-label", S.installedLabel);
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
  function downloadButton(archive, label = S.downloadExtension, compact2 = false) {
    const root2 = element("span", void 0, "dl-wrap");
    const action = link(compact2 ? "" : label, archive, true);
    action.className = compact2 ? "icon-action" : "download";
    action.title = label;
    action.setAttribute("aria-label", label);
    if (compact2) action.append(svgIcon("download"));
    const feedback = element("small", "", "download-status");
    feedback.setAttribute("role", "status");
    let url;
    try {
      url = new URL(archive);
      if (url.origin !== "https://registry.npmjs.org" || !url.pathname.endsWith(".tgz")) throw new Error("archive");
    } catch {
      return element("span", S.downloadUrlPending, "muted");
    }
    let busy = false;
    action.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (busy) return;
      busy = true;
      feedback.textContent = S.downloading;
      try {
        const response = await fetch(url.href, { credentials: "omit", signal });
        if (!response.ok) throw new Error(String(response.status));
        const objectUrl = URL.createObjectURL(await response.blob());
        const save = element("a");
        save.href = objectUrl;
        save.download = decodeURIComponent(url.pathname.split("/").at(-1));
        save.click();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 6e4);
        feedback.textContent = S.savedToBrowser;
      } catch {
        if (!signal?.aborted) feedback.replaceChildren(link(S.retryFromNpm, url.href, true));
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
    details.append(element("summary", S.releaseHistoryHeading), body);
    let rendered = false;
    const renderRelease = (release) => {
      const row = element("div", void 0, "release-row");
      const info = element("div");
      info.append(element("strong", release.version), element("small", " \xB7 " + (release.date?.slice(0, 10) ?? S.releaseDatePending), "muted"));
      if (release.version === item.version) info.append(element("small", " \xB7 " + S.currentIndexedVersion, "muted"));
      if (release.prerelease) info.append(element("small", " \xB7 " + S.prereleaseTag, "muted"));
      const system = compatibility({ os: release.os, implicitWinOnly: false, osEvidence: null }, options().platform);
      const contract = release.contract === "matches" ? S.contractMatches : release.contract === "mismatch" ? S.contractMismatch : S.contractPending;
      info.append(element("p", system.note + " \xB7 " + contract, "muted"));
      if (release.deprecated) info.append(element("p", S.npmDeprecatedPrefix(release.deprecated), "pill warning"));
      row.append(info);
      if (release.deprecated || release.version === item.version && item.signals.some((signal2) => signal2.label === "\u5DF2\u5F03\u7528" || signal2.label === "\u5B98\u65B9\u6307\u5B9A\u66FF\u4EE3")) return row;
      const download = release.archive ? downloadButton(release.archive, S.downloadThisVersion) : element("small", S.downloadUrlPending, "muted");
      const install = installButton(item, release.version);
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
      body.replaceChildren(element("p", S.loadingReleases, "muted"));
      try {
        const releases = (await loadReleases()).packages[item.id] ?? [];
        if (!releases.length) {
          body.replaceChildren(element("p", S.noReleasesInSnapshot, "muted"));
          return;
        }
        body.replaceChildren(element("p", S.releasesTotalNote(releases.length), "muted"));
        let offset = 0;
        const more = element("button", void 0, "more");
        const show = () => {
          more.remove();
          body.append(...releases.slice(offset, offset + 12).map(renderRelease));
          offset += 12;
          if (offset < releases.length) {
            more.textContent = S.moreReleases(releases.length - offset);
            body.append(more);
          }
        };
        more.addEventListener("click", show);
        show();
      } catch {
        rendered = false;
        body.replaceChildren(element("p", S.releasesLoadFailed, "muted"));
      }
    });
    return details;
  }
  function conditionComparison(entries, suggested = []) {
    if (entries.length <= 5) return null;
    const bundles = [
      [S.conditionBundles.official_qq, /QQ 官方|扫码/],
      [S.conditionBundles.onebot, /OneBot/],
      [S.conditionBundles.chat_history, /聊天历史|群消息|转发/],
      [S.conditionBundles.voice_stt, /语音|转写/],
      [S.conditionBundles.confirm_send, /发送前确认/],
      [S.conditionBundles.qzone_emoji, /空间|表情/]
    ];
    const raw = [...new Set(entries.flatMap((entry) => entry.evidence.features.map((feature) => feature.label)))];
    const labels = [
      ...bundles.filter(([, re]) => raw.some((label) => re.test(label))).map(([label]) => label),
      ...raw.filter((label) => !bundles.some(([, re]) => re.test(label))).map((label) => S.plainFeatures[label] ?? label)
    ];
    if (!labels.length) return null;
    const section = element("section", void 0, "condition-comparison");
    const choices = element("fieldset");
    choices.append(element("legend", S.chooseConditionsLegend));
    const extra = element("details", void 0, "more-filters");
    extra.append(element("summary", S.moreFiltersSummary));
    const clear = element("button", S.clearSelectedFilters, "clear-filters");
    clear.type = "button";
    const output = element("div", void 0, "filtered-list");
    const selected = /* @__PURE__ */ new Set();
    const matches = (entry, label) => entry.evidence.features.some((feature) => {
      const bundle2 = bundles.find(([name]) => name === label);
      return bundle2 ? bundle2[1].test(feature.label) : (S.plainFeatures[feature.label] ?? feature.label) === label;
    });
    const paint = () => {
      clear.hidden = !selected.size;
      output.replaceChildren();
      const count = (entry) => [...selected].filter((label) => matches(entry, label)).length;
      const ordered = selected.size ? entries.filter(count).sort((a, b) => count(b) - count(a)) : entries;
      if (!ordered.length) output.append(element("p", S.noMatchingConditions));
      resultCards(ordered.map((entry) => ({ ...entry, matchedConditions: [...selected].filter((label) => matches(entry, label)) })), output);
    };
    labels.forEach((label, i) => {
      const choice = element("label");
      const box = element("input");
      box.type = "checkbox";
      box.addEventListener("change", () => {
        box.checked ? selected.add(label) : selected.delete(label);
        paint();
      });
      choice.append(box, label);
      (i < 6 ? choices : extra).append(choice);
    });
    clear.addEventListener("click", () => {
      selected.clear();
      section.querySelectorAll("input").forEach((box) => {
        box.checked = false;
      });
      paint();
    });
    section.append(choices);
    if (labels.length > 6) section.append(extra);
    section.append(clear, output);
    paint();
    return section;
  }
  const PAGE_SIZE_STORAGE_KEY = "compass-page-size";
  const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];
  const readSavedPageSize = () => {
    try {
      const raw = Number(window.localStorage.getItem(PAGE_SIZE_STORAGE_KEY));
      return PAGE_SIZE_OPTIONS.includes(raw) ? raw : 30;
    } catch {
      return 30;
    }
  };
  const writeSavedPageSize = (value) => {
    try {
      window.localStorage.setItem(PAGE_SIZE_STORAGE_KEY, String(value));
    } catch {
    }
  };
  let pageSize = readSavedPageSize();
  if (pageSizeSelect) pageSizeSelect.value = String(pageSize);
  function setPageSize(next) {
    if (!PAGE_SIZE_OPTIONS.includes(next)) return;
    pageSize = next;
    writeSavedPageSize(next);
    if (pageSizeSelect) pageSizeSelect.value = String(next);
    if (!catalog) return;
    renderShelves();
    renderView();
  }
  const LAYOUT_STORAGE_KEY = "compass-layout";
  const readSavedLayout = () => {
    try {
      const value = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
      return value === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  };
  let layoutMode = readSavedLayout();
  root.dataset.layout = layoutMode;
  function setLayoutMode(next) {
    layoutMode = next;
    root.dataset.layout = next;
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
    }
    for (const btn of root.querySelectorAll(".layout-btn[data-mode]")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === next));
    }
  }
  function createLayoutSwitch() {
    const group = element("div", void 0, "layout-switch");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", S.layoutLabel);
    const makeBtn = (mode, label) => {
      const btn = element("button", void 0, "layout-btn");
      btn.type = "button";
      btn.dataset.mode = mode;
      btn.title = label;
      btn.setAttribute("aria-label", label);
      btn.setAttribute("aria-pressed", String(layoutMode === mode));
      btn.append(svgIcon(mode));
      btn.addEventListener("click", () => setLayoutMode(mode));
      return btn;
    };
    group.append(makeBtn("grid", S.layoutGrid), makeBtn("list", S.layoutList));
    return group;
  }
  const homeLayoutSlot = maybe("layout-switch-home");
  const mountHomeLayoutSwitch = () => {
    homeLayoutSlot?.replaceChildren(createLayoutSwitch());
  };
  mountHomeLayoutSwitch();
  function createPageSizeControl() {
    const wrap = element("label", void 0, "ctl");
    const select = element("select");
    select.setAttribute("aria-label", S.perPage);
    for (const value of PAGE_SIZE_OPTIONS) select.add(new Option(String(value), String(value)));
    select.value = String(pageSize);
    select.addEventListener("change", () => setPageSize(Number(select.value)));
    wrap.append(element("span", S.perPage), select);
    return wrap;
  }
  function renderPager(bar, total, page, size, onPage) {
    const pages = Math.max(1, Math.ceil(total / size));
    bar.replaceChildren();
    bar.hidden = pages <= 1;
    if (pages <= 1) return;
    const from = page * size + 1;
    const to = Math.min(total, (page + 1) * size);
    const info = element("span", S.pagerShown(from, to, total), "pager-info");
    const navWrap = element("div", void 0, "pager-nav");
    const prev = element("button", S.prevPage, "pager-btn");
    prev.type = "button";
    prev.disabled = page <= 0;
    prev.addEventListener("click", () => onPage(page - 1));
    const current = element("span", S.pageOf(page + 1, pages), "pager-page");
    const next = element("button", S.nextPage, "pager-btn");
    next.type = "button";
    next.disabled = page >= pages - 1;
    next.addEventListener("click", () => onPage(page + 1));
    navWrap.append(prev, current, next);
    bar.append(info, navWrap);
  }
  function shelf(key, label, items, cluster) {
    const section = element("section", void 0, "shelf");
    section.id = key;
    section.dataset.section = key;
    const heading = element("h2", plain(label));
    const count = element("small");
    heading.append(count);
    section.append(heading);
    const jump = link("", "#" + key);
    jump.title = label;
    jump.setAttribute("aria-label", plain(label));
    jump.textContent = S.shortNavNames[key] ?? plain(label);
    nav.append(jump);
    if (!items.length) {
      count.textContent = S.zeroExtensions;
      section.append(element("p", S.emptySection, "muted"));
      return section;
    }
    const grid = element("div", void 0, "grid");
    section.append(grid);
    const buckets = /* @__PURE__ */ new Map();
    for (const item of items) {
      const key2 = cluster && item.group ? "group:" + item.group : item.id;
      const bucket = buckets.get(key2) ?? [];
      bucket.push(item);
      buckets.set(key2, bucket);
    }
    const groups = [...buckets.values()].sort((a, b) => Number(b.length > 1) - Number(a.length > 1));
    const footer = element("div", void 0, "pager");
    let page = 0;
    function paintPage(scrollIntoView = false) {
      grid.replaceChildren();
      const slice = groups.slice(page * pageSize, (page + 1) * pageSize);
      if (slice.some((entries) => entries.length > 1)) grid.append(element("h3", S.collectionHeading, "collection-heading"));
      for (const entries of slice) {
        if (entries.length === 1) {
          const first = entries[0];
          grid.append(card(receipt(first, options().platform), true));
        } else {
          const clusterEl = element("details", void 0, "group-card");
          clusterEl.dataset.section = entries[0].section;
          const preview = element("div", void 0, "group-preview");
          preview.append(
            element("strong", entries[0].group ?? ""),
            element("span", entries.map((entry) => entry.name).slice(0, 3).join(" \xB7 "), "muted")
          );
          const summary = element("summary");
          preview.append(element("span", S.collectionBadge(entries.length), "collection-badge"));
          summary.append(preview, element("span", S.expandLabel, "group-action"));
          clusterEl.append(summary);
          clusterEl.addEventListener("toggle", () => {
            summary.querySelector(".group-action").textContent = clusterEl.open ? S.collapseLabel : S.expandLabel;
            while (clusterEl.children.length > 1) clusterEl.lastElementChild.remove();
            if (!clusterEl.open) return;
            const comparison = element("div", void 0, "grid group-grid");
            const candidates = compareCandidates(entries, options().platform);
            const controls = conditionComparison(candidates);
            if (controls) clusterEl.append(controls);
            else {
              comparison.append(...candidates.map((entry) => card(entry, true)));
              clusterEl.append(comparison);
            }
          });
          grid.append(clusterEl);
        }
      }
      count.textContent = S.sectionPageSub(items.length);
      renderPager(footer, groups.length, page, pageSize, (nextPage) => {
        page = nextPage;
        paintPage(true);
      });
      if (scrollIntoView) {
        if (currentPage() === "section") scrollToTop();
        else section.scrollIntoView({ block: "start" });
      }
    }
    paintPage(false);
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
    const regular = eligible.slice().sort((a, b) => {
      if (order.value === "downloads") return (b.score.downloads ?? -1) - (a.score.downloads ?? -1) || a.id.localeCompare(b.id);
      if (order.value === "score") return (b.score.total ?? -1) - (a.score.total ?? -1) || a.id.localeCompare(b.id);
      if (order.value === "name") return a.id.localeCompare(b.id);
      return rotation(a.group ?? a.id) - rotation(b.group ?? b.id) || a.id.localeCompare(b.id);
    });
    get("order-note").textContent = "";
    const updatedDate = new Date(catalog.generatedAt);
    const shortDate = `${String(updatedDate.getMonth() + 1).padStart(2, "0")}-${String(updatedDate.getDate()).padStart(2, "0")}`;
    status.textContent = S.snapshotStatus(eligible.length, shortDate);
    status.title = S.snapshotTimeTitle(updatedDate.toLocaleString(S.locale));
    shelves.replaceChildren(
      shelf("fresh", S.sectionNames.fresh, fresh, false),
      ...Object.keys(sections).map((key) => shelf(key, S.sectionNames[key], regular.filter((item) => item.section === key), true))
    );
  }
  function syncPrimaryTabs() {
    if (activeTab === "home") {
      tabHome.setAttribute("aria-current", "page");
      tabRankings.removeAttribute("aria-current");
    } else {
      tabRankings.setAttribute("aria-current", "page");
      tabHome.removeAttribute("aria-current");
    }
  }
  function currentPage() {
    if (activeTab === "rankings") return "rankings";
    if (selectedAuthor) return "author";
    if (submittedQuery) return "search";
    if (guidePurpose) return "purpose";
    if (guideCategory) return "section";
    return "home";
  }
  function renderPage(opts) {
    const previous = currentPage() === "author" ? returnFromAuthor : void 0;
    const back = element("button", previous ? S.backPrevious : S.backHome, "back-home-btn");
    back.type = "button";
    back.addEventListener("click", previous ?? resetHome);
    const trail = element("ol", void 0, "crumbs");
    opts.crumbs.forEach((crumb, index) => {
      const item = element("li");
      const last = index === opts.crumbs.length - 1;
      if (crumb.go && !last) {
        const button = element("button", crumb.label);
        button.type = "button";
        button.addEventListener("click", () => {
          crumb.go();
          scrollToTop();
        });
        item.append(button);
      } else {
        item.textContent = crumb.label;
        if (last) item.setAttribute("aria-current", "page");
      }
      trail.append(item);
    });
    pageBar.replaceChildren(back, trail);
    pageHeader.replaceChildren();
    if (opts.avatarText) {
      const avatar = element("span", opts.avatarText, "page-avatar");
      avatar.setAttribute("aria-hidden", "true");
      pageHeader.append(avatar);
    }
    const copy = element("div", void 0, "page-header-copy");
    copy.append(element("h1", opts.title));
    if (opts.subtitle) copy.append(element("p", opts.subtitle, "page-header-sub"));
    pageHeader.append(copy);
    if (opts.action) {
      const actions = element("div", void 0, "page-header-actions");
      actions.append(opts.action);
      pageHeader.append(actions);
    }
  }
  function renderRankings() {
    rankingsPanel.replaceChildren();
    const bar = element("div", void 0, "ranking-bar");
    const tabs = element("div", void 0, "ranking-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", S.rankingsTitle);
    const makeSubTab = (id, label) => {
      const btn = element("button", label, "ranking-tab");
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(activeRanking === id));
      btn.addEventListener("click", () => {
        if (activeRanking === id) return;
        activeRanking = id;
        renderView();
      });
      return btn;
    };
    tabs.append(makeSubTab("hot", S.rankingHotTab), makeSubTab("rising", S.rankingRisingTab));
    const barTools = element("div", void 0, "result-controls");
    barTools.append(createPageSizeControl(), createLayoutSwitch());
    bar.append(tabs, barTools);
    rankingsPanel.append(bar);
    const board = buildRanking(catalog, activeRanking, options(), 50);
    const windowText = board.window ? `${board.window.start} ~ ${board.window.end}` : "";
    rankingsPanel.append(element(
      "p",
      activeRanking === "hot" ? S.rankingHotRule(windowText) : S.rankingRisingRule(board.officialNewDays),
      "ranking-rule"
    ));
    if (!board.entries.length) {
      rankingsPanel.append(element("p", S.rankingEmpty, "muted"));
      return;
    }
    const entries = board.entries.map((item) => ({
      ...item,
      metricMain: activeRanking === "hot" ? S.downloadsUnit(formatNum.format(item.score.downloads ?? 0)) : S.risingHeatMain(formatNum.format(Math.round(item.metricValue))),
      metricSub: activeRanking === "rising" ? S.risingDownloadsSub(formatNum.format(item.score.downloads ?? 0)) : void 0
    }));
    resultCards(entries, rankingsPanel);
  }
  function renderGuide() {
    const picker = get("guide-picker");
    const purposesSlot = get("guide-purposes");
    picker.replaceChildren();
    purposesSlot.replaceChildren();
    const navigate = (apply) => {
      activeTab = "home";
      submittedQuery = "";
      selectedAuthor = "";
      input.value = "";
      matchOrder = "relevance";
      apply();
      if (catalog) renderView();
      scrollToTop();
    };
    const option = (id, selected) => {
      const button = element("button", void 0, "guide-option");
      button.type = "button";
      button.dataset.choice = id;
      button.setAttribute("aria-pressed", String(selected));
      return button;
    };
    const groups = element("div", void 0, "guide-options");
    groups.setAttribute("aria-label", S.chooseSectionAria);
    const sectionsList = [["fresh", S.freshTitle], ...guide.map((c) => [c.id, S.shortNavNames[c.section]])];
    for (const [id, label] of sectionsList) {
      const button = option(id, guideCategory === id);
      button.textContent = label;
      button.addEventListener("click", () => navigate(() => {
        guideCategory = id;
        guidePurpose = "";
      }));
      groups.append(button);
    }
    picker.append(groups);
    const category = guide.find((entry) => entry.id === guideCategory);
    const page = currentPage();
    purposesSlot.hidden = !category || page !== "section" && page !== "purpose";
    if (purposesSlot.hidden || !category) return;
    const purposes = element("div", void 0, "guide-options guide-purposes");
    purposes.setAttribute("aria-label", S.choosePurposeAria);
    for (const purpose of category.purposes) {
      const localized = S.guidePurposes[purpose.id];
      const button = option(purpose.id, guidePurpose === purpose.id);
      button.append(element("strong", localized?.name ?? purpose.name), element("span", localized?.example ?? purpose.example));
      button.addEventListener("click", () => navigate(() => {
        guidePurpose = guidePurpose === purpose.id ? "" : purpose.id;
      }));
      purposes.append(button);
    }
    purposesSlot.append(purposes);
  }
  function resultCards(entries, parent, step = pageSize) {
    const grid = element("div", void 0, "grid");
    const pagerBar = element("div", void 0, "pager");
    let page = 0;
    const paint = (scroll = false) => {
      const slice = entries.slice(page * step, (page + 1) * step);
      grid.replaceChildren(...slice.map((entry) => card(entry)));
      renderPager(pagerBar, entries.length, page, step, (nextPage) => {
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
    get("clear-query").hidden = !input.value;
    syncPrimaryTabs();
    hero.hidden = page !== "home";
    dock.hidden = page !== "home" && page !== "search";
    get("guide-picker").hidden = page !== "home";
    pageBar.hidden = page === "home";
    pageHeader.hidden = page === "home";
    rankingsPanel.hidden = page !== "rankings";
    shelves.hidden = page !== "home" && page !== "section";
    get("browse-head").hidden = shelves.hidden;
    status.hidden = page === "section";
    nav.hidden = true;
    shelves.classList.toggle("shelf-focused", page === "section");
    renderGuide();
    syncStickyHeight();
    const eligible = () => catalog.packages.filter((item) => !compatible.checked || compatibility(item, options().platform).allowed);
    if (page === "home") {
      shelves.querySelectorAll(".shelf").forEach((node) => {
        node.hidden = false;
      });
      syncScroll();
      return;
    }
    if (page === "rankings") {
      renderPage({
        crumbs: [{ label: S.navRankings }, { label: activeRanking === "hot" ? S.rankingHotTab : S.rankingRisingTab }],
        title: S.rankingsTitle,
        subtitle: S.rankingsSub
      });
      renderRankings();
      syncScroll();
      return;
    }
    if (page === "section") {
      const targetSection = guideCategory === "fresh" ? "fresh" : guide.find((category) => category.id === guideCategory)?.section ?? "";
      shelves.querySelectorAll(".shelf").forEach((node) => {
        node.hidden = node.id !== targetSection;
      });
      const items = eligible();
      const cat = guide.find((entry) => entry.id === guideCategory);
      const title = targetSection === "fresh" ? S.freshTitle : cat ? S.sectionNames[cat.section] : S.sectionNames[targetSection] ?? targetSection;
      const count = targetSection === "fresh" ? items.filter((item) => isFresh(item)).length : items.filter((item) => item.section === targetSection).length;
      renderPage({
        crumbs: [{ label: S.crumbSection }, { label: title }],
        title,
        subtitle: targetSection === "fresh" ? `${S.sectionPageSub(count)} \xB7 ${S.freshSub}` : S.sectionPageSub(count)
      });
      syncScroll();
      return;
    }
    const display = (entries, title) => {
      const section = element("section", void 0, "result");
      const heading = element("div", void 0, "result-heading");
      const sort = element("select");
      sort.setAttribute("aria-label", S.sortLabel);
      for (const [value, label] of [["relevance", S.sortRelevance], ["downloads", S.sortDownloads], ["score", S.sortScore]]) sort.add(new Option(label, value));
      sort.value = matchOrder;
      sort.addEventListener("change", () => {
        matchOrder = sort.value;
        renderView();
      });
      const controls = element("div", void 0, "result-controls");
      controls.append(sort, createPageSizeControl(), createLayoutSwitch());
      heading.append(element("h2", title), controls);
      section.append(heading);
      const ordered = [...entries];
      if (matchOrder !== "relevance") ordered.sort((a, b) => matchOrder === "downloads" ? (b.score.downloads ?? -1) - (a.score.downloads ?? -1) : (b.score.total ?? -1) - (a.score.total ?? -1));
      if (!entries.length) {
        section.append(element("p", S.noResults, "muted"));
        const clear = element("button", S.clearSearch, "secondary-button");
        clear.type = "button";
        clear.addEventListener("click", resetHome);
        section.append(clear);
      } else {
        const filters = conditionComparison(ordered);
        if (filters) section.append(filters);
        else resultCards(ordered, section);
      }
      panel.append(section);
    };
    if (page === "author") {
      const target = selectedAuthor.toLowerCase();
      const matched = eligible().filter((item) => authorOf(item).toLowerCase() === target || item.metadata?.maintainers?.some((m) => m.toLowerCase() === target));
      const profileUrl = authorHomeUrl(selectedAuthor, matched);
      let action = null;
      if (profileUrl) {
        action = link(S.authorProfile, profileUrl, true);
        action.className = "report-link";
      }
      renderPage({
        crumbs: [{ label: S.authorLabel }, { label: selectedAuthor }],
        title: selectedAuthor,
        subtitle: S.sectionPageSub(matched.length),
        avatarText: selectedAuthor.slice(0, 1).toUpperCase(),
        action
      });
      display(compareCandidates(matched, options().platform), S.allResults);
      syncScroll();
      return;
    }
    if (page === "purpose") {
      const cat = guide.find((entry) => entry.id === guideCategory);
      const result = findByPurpose(catalog, guideCategory, guidePurpose, options());
      const sectionLabel = cat ? S.sectionNames[cat.section] : S.crumbSection;
      const localizedPurpose = result ? S.guidePurposes[result.purpose.id] : void 0;
      const purposeName = localizedPurpose?.name ?? result?.purpose.name ?? "";
      const purposeExample = localizedPurpose?.example ?? result?.purpose.example ?? "";
      renderPage({
        crumbs: [
          { label: S.crumbSection },
          { label: sectionLabel, go: () => {
            guidePurpose = "";
            renderView();
          } },
          { label: purposeName }
        ],
        title: purposeName || sectionLabel,
        subtitle: result ? `${purposeExample} \xB7 ${S.sectionPageSub(result.entries.length)}` : void 0
      });
      if (result) display(compareCandidates(result.entries.map((entry) => entry.item), options().platform), S.matchedResults);
      syncScroll();
      return;
    }
    const query = submittedQuery;
    if (/[，,。；;、\n]|还想|还能|以及|并且/.test(query)) {
      const result = recommend(catalog, query, options());
      const total = result.needs.reduce((sum, need) => sum + need.candidateCount, 0);
      renderPage({ crumbs: [{ label: S.crumbSearch }, { label: query }], title: S.searchPageTitle(query), subtitle: S.searchPageSub(total) });
      for (const need of result.needs) display(need.lanes.flatMap((lane) => lane.candidates), need.need + "\uFF08" + need.candidateCount + "\uFF09");
    } else {
      const entries = searchCatalog(catalog, query, options());
      renderPage({ crumbs: [{ label: S.crumbSearch }, { label: query }], title: S.searchPageTitle(query), subtitle: S.searchPageSub(entries.length) });
      display(compareCandidates(entries, options().platform), S.allResults);
    }
    syncScroll();
  }
  function clearNavigation() {
    if (modal.open) modal.close();
    input.value = "";
    guideCategory = "";
    guidePurpose = "";
    submittedQuery = "";
    selectedAuthor = "";
    matchOrder = "relevance";
    activeRanking = "hot";
    returnFromAuthor = void 0;
    get("clear-query").hidden = true;
  }
  function resetHome() {
    switchTab("home");
  }
  function switchTab(tab) {
    if (tab === "rankings" && activeTab === tab) {
      scrollToTop();
      return;
    }
    clearNavigation();
    activeTab = tab;
    syncPrimaryTabs();
    if (catalog) renderView();
    scrollToTop();
  }
  tabHome.addEventListener("click", () => switchTab("home"));
  tabRankings.addEventListener("click", () => switchTab("rankings"));
  renderGuide();
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    activeTab = "home";
    guideCategory = "";
    guidePurpose = "";
    selectedAuthor = "";
    matchOrder = "relevance";
    if (!text) {
      resetHome();
      return;
    }
    submittedQuery = text;
    if (catalog) renderView();
    scrollToTop();
  });
  for (const control of [platform, compatible, order]) control.addEventListener("change", () => {
    if (!catalog) return;
    renderShelves();
    renderView();
  });
  pageSizeSelect?.addEventListener("change", () => setPageSize(Number(pageSizeSelect.value)), { signal });
  langSelect?.addEventListener("change", () => {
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
  get("clear-query").addEventListener("click", () => {
    resetHome();
    input.focus({ preventScroll: true });
  });
  input.addEventListener("input", () => {
    get("clear-query").hidden = !input.value;
  });
  root.querySelector(".brand").addEventListener("click", (event) => {
    event.preventDefault();
    resetHome();
  });
  const scrollRoot = root.classList.contains("compass-surface") ? root : document.scrollingElement;
  const scrollTarget = scrollRoot === root ? root : window;
  const dock = get("search-dock");
  const top = root.querySelector(".top");
  const sentinel = get("search-sentinel");
  const searchToggle = get("search-toggle");
  const backTop = get("back-top");
  let searchExpanded = false;
  let compact = false;
  function scrollToTop() {
    scrollRoot.scrollTo({ top: 0 });
    syncScroll();
  }
  function syncStickyHeight() {
    const topHeight = top.getBoundingClientRect().height;
    const dockHeight = currentPage() === "home" ? dock.getBoundingClientRect().height : 0;
    root.style.setProperty("--top-height", topHeight + "px");
    root.style.setProperty("--sticky-height", topHeight + dockHeight + "px");
  }
  function syncScroll() {
    const topPos = scrollRoot.scrollTop;
    const home = currentPage() === "home" && !dock.hidden;
    if (!home) {
      compact = false;
      searchExpanded = false;
    } else {
      const scrollViewportTop = scrollRoot === root ? root.getBoundingClientRect().top + root.clientTop : 0;
      const dockStart = sentinel.getBoundingClientRect().top - scrollViewportTop + topPos;
      const enterThreshold = Math.max(120, dockStart - top.getBoundingClientRect().height + 48);
      if (!compact && topPos > enterThreshold) compact = true;
      else if (compact && topPos <= 24) {
        compact = false;
        searchExpanded = false;
      }
    }
    dock.classList.toggle("compact", home && compact);
    dock.classList.toggle("search-expanded", searchExpanded);
    backTop.hidden = topPos <= scrollRoot.clientHeight / 2;
  }
  searchToggle.addEventListener("click", () => {
    searchExpanded = true;
    syncScroll();
    input.focus();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && compact && searchExpanded) {
      event.preventDefault();
      event.stopPropagation();
      searchExpanded = false;
      syncScroll();
      searchToggle.focus();
    }
  });
  root.addEventListener("click", (event) => {
    if (!event.composedPath().includes(dock)) {
      searchExpanded = false;
      syncScroll();
    }
  });
  form.addEventListener("submit", () => {
    searchExpanded = false;
    syncScroll();
  });
  backTop.addEventListener("click", () => {
    scrollRoot.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  scrollTarget.addEventListener("scroll", syncScroll, { passive: true, signal });
  window.addEventListener("resize", syncScroll, { signal });
  const resize = new ResizeObserver(syncStickyHeight);
  resize.observe(top);
  resize.observe(dock);
  syncStickyHeight();
  void readData("enhanced-catalog.json").then((data) => {
    if (signal?.aborted) return;
    if (data.schema !== 1) throw new Error("schema");
    catalog = data;
    renderShelves();
    renderView();
  }).catch(() => {
    if (!signal?.aborted) status.textContent = S.snapshotFailed;
  });
  return () => {
    resize.disconnect();
    scrollTarget.removeEventListener("scroll", syncScroll);
    window.removeEventListener("resize", syncScroll);
    if (modal.open) modal.close();
  };
}

// src/webui/index.ts
var bundle = {
  panels: {
    compass: {
      async mount(ctx) {
        const host = document.createElement("div");
        host.style.width = "100%";
        host.style.minWidth = "0";
        const shadow = host.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = ':host { color-scheme: light dark; }\n\n.compass-surface-theme {\n  --canvas: var(--paper, #f7f7f7);\n  --surface: var(--sheet, #fff);\n  --soft: var(--sheet-2, #f2f2f2);\n  --text: var(--ink, #202020);\n  --muted: var(--ink-soft, #575757);\n  --dim: var(--ink-dim, #646464);\n  --border: var(--line, #dedede);\n  --brand: var(--accent, #00a870);\n  --accent-soft: color-mix(in srgb, var(--brand) 10%, var(--surface));\n  --accent-text: color-mix(in srgb, var(--brand) 68%, var(--text));\n  --code-font: var(--mono, ui-monospace, Consolas, monospace);\n  --frame-inset: clamp(14px, 3cqi, 40px);\n  background: var(--canvas);\n  color: var(--text);\n  font: 14px/1.5 var(--sans, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);\n  overflow-anchor: none;\n  overflow-x: clip;\n  width: 100%;\n  max-width: 100%;\n  container-type: inline-size;\n}\n\n@media (prefers-color-scheme: dark) {\n  .compass-surface-theme {\n    --canvas: var(--paper, #141414);\n    --surface: var(--sheet, #1d1d1d);\n    --soft: var(--sheet-2, #252525);\n    --text: var(--ink, #ededed);\n    --muted: var(--ink-soft, #b9b9b9);\n    --dim: var(--ink-dim, #a5a5a5);\n    --border: var(--line, #383838);\n    --brand: var(--accent, #2fd59b);\n  }\n}\n\n*, *::before, *::after { box-sizing: border-box; }\nbody { margin: 0; min-height: 100vh; }\n[hidden] { display: none !important; }\nbutton, input, select { font: inherit; }\nbutton, select, summary, .toggle { cursor: pointer; }\nbutton:disabled { cursor: default; opacity: .65; }\ninput[type="checkbox"] { accent-color: var(--brand); }\na { color: var(--text); text-underline-offset: .2em; }\na:hover { color: var(--accent-text); }\n:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }\nh1, h2, h3, p, ol { margin: 0; }\nh1, h2 { font-size: 20px; line-height: 1.3; }\nh3 { font-size: 15px; }\nsmall { font-size: 13px; }\ncode, .row-id { font-family: var(--code-font); overflow-wrap: anywhere; }\n.muted { color: var(--muted); }\n.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }\n\n.wrap {\n  width: min(1120px, calc(100% - 2 * var(--frame-inset)));\n  margin-inline: auto;\n}\n\n:where(select, .toggle, .download, .back-home-btn, .report-link, .group-action, .more,\n       .secondary-button, .clear-filters, .detail-action, #extension-close, .native-close,\n       #search-toggle, #back-top) {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n  min-height: 32px;\n  padding: 0 8px;\n  border: 1px solid var(--border);\n  border-radius: 6px;\n  background: var(--surface);\n  color: var(--text);\n  font-size: 13px;\n  text-decoration: none;\n}\n\n:where(select, .toggle, .download, .back-home-btn, .report-link, .more, .secondary-button,\n       .clear-filters, .detail-action, #extension-close, .native-close, #search-toggle, #back-top):hover,\n.group-card > summary:hover .group-action {\n  border-color: var(--brand);\n  color: var(--accent-text);\n}\n\n.top {\n  position: sticky;\n  top: 0;\n  z-index: 10;\n  border-bottom: 1px solid var(--border);\n  background: color-mix(in srgb, var(--canvas) 92%, transparent);\n  backdrop-filter: blur(8px);\n}\n\n.bar, .bar-left, .primary-tabs, .controls { display: flex; gap: 8px; }\n.bar { justify-content: space-between; min-height: 56px; }\n.bar-left { gap: 24px; }\n.brand { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; text-decoration: none; white-space: nowrap; }\n.brand small { color: var(--muted); font-weight: 400; }\n.controls { align-items: center; flex-wrap: wrap; }\n.controls input { margin: 0; }\n.ctl { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); font-size: 13px; white-space: nowrap; }\n.primary-tab, .ranking-tab {\n  padding: 0 8px;\n  border: 0;\n  border-bottom: 2px solid transparent;\n  background: transparent;\n  color: var(--muted);\n  white-space: nowrap;\n}\n:is(.primary-tab, .ranking-tab):hover { color: var(--accent-text); }\n.primary-tab[aria-current], .ranking-tab[aria-selected="true"] { border-bottom-color: var(--brand); color: var(--text); font-weight: 700; }\n\n.task { padding-top: 32px; }\n.task h1 { font-size: 26px; }\n.task-sub { margin-top: 8px; color: var(--muted); }\n.search-dock { padding-block: 12px; }\n[data-page="home"] .search-dock {\n  position: sticky;\n  top: var(--top-height, 56px);\n  z-index: 8;\n  background: var(--canvas);\n  border-bottom: 1px solid var(--border);\n}\n#query-form { display: flex; gap: 8px; min-width: 0; }\n.search-input { display: flex; flex: 1; min-width: 0; border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }\n.search-input:focus-within { outline: 2px solid var(--brand); outline-offset: 2px; }\n#query { width: 100%; min-width: 0; min-height: 44px; padding: 8px 12px; border: 0; outline: 0; background: transparent; color: var(--text); font-size: 15px; }\n#query::placeholder { color: var(--dim); }\n#clear-query { width: 32px; flex: none; border: 0; background: transparent; color: var(--muted); font-size: 20px; }\n#clear-query:hover { color: var(--accent-text); }\n.submit, .install { border: 1px solid var(--brand); background: var(--brand); color: #101010; font-weight: 700; }\n.submit { border-radius: 10px; padding-inline: 16px; }\n:is(.submit, .install):hover { border-color: var(--accent-text); background: color-mix(in srgb, var(--brand) 90%, #fff); color: #101010; }\n#search-toggle { display: none; width: 32px; padding: 0; flex: none; }\n.guide-picker { margin-top: 12px; min-width: 0; }\n.guide-options { display: flex; flex-wrap: wrap; gap: 8px; }\n.guide-option {\n  min-height: 32px;\n  padding: 4px 12px;\n  border: 1px solid var(--border);\n  border-radius: 6px;\n  background: var(--surface);\n  color: var(--text);\n}\n.guide-option:hover { border-color: var(--brand); background: var(--soft); }\n.guide-option[aria-pressed="true"] { border-color: var(--brand); background: var(--accent-soft); }\n.compact:not(.search-expanded) { display: flex; align-items: center; gap: 8px; }\n.compact:not(.search-expanded) #search-toggle { display: inline-flex; }\n.compact:not(.search-expanded) #query-form { display: none; }\n.compact:not(.search-expanded) .guide-picker { margin: 0; }\n.compact:not(.search-expanded) .guide-options {\n  flex-wrap: nowrap;\n  overflow-x: auto;\n  scrollbar-width: thin;\n  padding: 4px;\n}\n.compact .guide-option { flex: none; white-space: nowrap; }\n\n.page-bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-block: 12px; }\n.back-home-btn { flex: none; font-weight: 600; }\n.crumbs { display: flex; justify-content: flex-end; align-items: center; flex-wrap: wrap; gap: 4px 8px; padding: 0; list-style: none; color: var(--muted); font-size: 13px; overflow-wrap: anywhere; min-width: 0; }\n.crumbs li + li::before { content: "/"; margin-inline-end: 8px; color: var(--dim); }\n.crumbs [aria-current] { color: var(--text); font-weight: 700; }\n.crumbs button, .author-link, .title-button { border: 0; padding: 0; background: transparent; color: inherit; text-align: left; overflow-wrap: anywhere; }\n:is(.crumbs button, .author-link, .title-button):hover { color: var(--accent-text); text-decoration: underline; }\n.page-header { display: flex; align-items: center; gap: 12px; padding: 8px 0 16px; border-bottom: 1px solid var(--border); overflow-wrap: anywhere; }\n.page-header-copy { flex: 1; min-width: 0; }\n.page-header-sub { margin-top: 4px; color: var(--muted); font-size: 13px; }\n.page-avatar { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 50%; background: var(--soft); font-size: 20px; font-weight: 700; }\n.guide-purposes-slot { margin-top: 16px; }\n.guide-purposes { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }\n.guide-purposes .guide-option { padding: 12px; text-align: left; }\n.guide-purposes span { display: block; margin-top: 4px; color: var(--muted); font-size: 13px; }\n\n.rankings-view, .result { margin-block: 16px 32px; }\n.ranking-tabs { display: flex; gap: 16px; border-bottom: 1px solid var(--border); }\n.ranking-tab { min-height: 32px; }\n.ranking-rule { margin-block: 12px; color: var(--muted); font-size: 13px; }\n.result-heading, .browse-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }\n.result-heading { margin-bottom: 12px; }\n.browse-head { margin-block: 16px 8px; }\n#status { color: var(--muted); font-size: 13px; }\n.browse-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-inline-start: auto; }\n.layout-switch {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px;\n  border: 1px solid var(--border);\n  border-radius: 8px;\n  background: var(--surface);\n  gap: 2px;\n}\n.layout-btn {\n  display: inline-grid;\n  place-items: center;\n  width: 28px;\n  height: 26px;\n  padding: 0;\n  border: 0;\n  border-radius: 6px;\n  background: transparent;\n  color: var(--muted);\n}\n.layout-btn:hover { color: var(--text); background: var(--soft); }\n.layout-btn[aria-pressed="true"] {\n  background: var(--accent-soft);\n  color: var(--accent-text);\n}\n.shelf { margin-block: 16px 32px; }\n.shelf h2 { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }\n.shelf h2 small { color: var(--muted); font-weight: 400; }\n.shelf-focused .shelf > h2 { display: none; }\n:is(.shelf, .card)[id] { scroll-margin-top: calc(var(--sticky-height, 56px) + 12px); }\n\n.grid { border: 1px solid var(--border); border-radius: 10px; background: var(--surface); }\n.grid > * + * { border-top: 1px solid var(--border); }\n.grid > .card:first-child, .grid > .group-card:first-child { border-radius: 10px 10px 0 0; }\n.grid > .card:last-child, .grid > .group-card:last-child { border-radius: 0 0 10px 10px; }\n.grid > .card:only-child, .grid > .group-card:only-child { border-radius: 10px; }\n[data-layout="grid"] .grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 12px;\n  border: 0;\n  border-radius: 0;\n  background: transparent;\n}\n[data-layout="grid"] .grid > * + * { border-top: 0; }\n[data-layout="grid"] .grid > .card,\n[data-layout="grid"] .grid > .group-card {\n  min-width: 0;\n  border: 1px solid var(--border);\n  border-radius: 12px;\n  background: var(--surface);\n  transition: border-color 140ms ease, background-color 140ms ease;\n}\n[data-layout="grid"] .grid > .card:hover,\n[data-layout="grid"] .grid > .group-card:hover {\n  border-color: color-mix(in srgb, var(--brand) 42%, var(--border));\n}\n[data-layout="grid"] .grid > .collection-heading,\n[data-layout="grid"] .grid > .group-card[open] {\n  grid-column: 1 / -1;\n}\n[data-layout="grid"] .collection-heading { padding: 4px 2px 0; }\n.card-link, .group-card > summary {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  padding: 14px 16px;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.card-link { cursor: pointer; }\n.card-link:hover, .group-card > summary:hover { background: var(--soft); }\n[data-layout="grid"] .card-link:hover { background: var(--surface); }\n.card-link:target { outline: 2px solid var(--brand); outline-offset: -2px; }\n.row-icon, .extension-icon { width: 44px; height: 44px; flex: none; border-radius: 10px; align-self: flex-start; }\n.extension-icon { display: block; object-fit: contain; }\n.row-icon:empty {\n  display: grid;\n  place-items: center;\n  border: 1px solid var(--border);\n  background: var(--accent-soft);\n  color: var(--accent-text);\n}\n.row-icon:empty::before {\n  content: "\u2726";\n  font-size: 26px;\n  line-height: 1;\n}\n.row-main { flex: 1; min-width: 0; }\n.row-id { display: block; color: var(--dim); }\n.card-copy { margin-top: 4px; color: var(--muted); }\n.card-link .card-copy p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }\n.compact-meta { display: flex; gap: 8px; align-items: center; overflow: hidden; white-space: nowrap; color: var(--muted); font-size: 13px; margin-top: 6px; }\n.compact-meta > * { overflow: hidden; text-overflow: ellipsis; }\n.compact-meta > :nth-child(n + 2)::before { content: "\xB7"; margin-inline-end: 8px; color: var(--dim); }\n.install-notes { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; margin-top: 4px; color: var(--muted); font-size: 13px; }\n.install-notes:empty { display: none; }\n.detail-layout .install-notes { padding: 8px 12px; border: 1px solid var(--border); border-radius: 6px; background: var(--soft); }\n.publication-date { flex: none; }\n.row-actions { display: flex; flex-direction: column; align-items: flex-end; justify-content: center; gap: 6px; flex: none; }\n.row-actions:empty { display: none; }\n.row-metric { text-align: right; font-variant-numeric: tabular-nums; }\n.row-metric strong, .row-metric small { display: block; }\n.row-metric small, .download-status { color: var(--muted); font-size: 12px; }\n.rank-badge { flex: none; width: 24px; color: var(--muted); text-align: center; font: 14px/1.5 var(--code-font); }\n.rank-badge[data-rank] { color: var(--accent-text); font-weight: 700; }\n.download { font-weight: 600; white-space: nowrap; }\n.dl-wrap { display: grid; justify-items: end; gap: 4px; }\n.download-status:empty { display: none; }\n.icon-action {\n  display: inline-grid;\n  place-items: center;\n  width: 38px;\n  height: 38px;\n  min-height: 38px;\n  padding: 0;\n  border: 0;\n  border-radius: 50%;\n  background: color-mix(in srgb, var(--brand) 12%, var(--surface));\n  color: var(--brand);\n  transition: background-color 140ms ease, color 140ms ease, transform 120ms ease;\n}\n.icon-action:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--brand) 22%, var(--surface));\n  color: var(--accent-text);\n}\n.icon-action:active:not(:disabled) { transform: scale(0.95); }\n.icon-action.is-installed {\n  background: var(--soft);\n  color: var(--muted);\n}\n\n.collection-heading { padding: 8px 16px; color: var(--muted); font-size: 13px; }\n.group-card {\n  background: var(--soft);\n  border-inline-start: 3px solid color-mix(in srgb, var(--brand) 55%, var(--border));\n  overflow: hidden;\n}\n[data-layout="grid"] .grid > .group-card {\n  background: var(--soft);\n  border-inline-start: 3px solid color-mix(in srgb, var(--brand) 55%, var(--border));\n}\n.group-card[open],\n[data-layout="grid"] .grid > .group-card[open] {\n  background: color-mix(in srgb, var(--brand) 5%, var(--soft));\n  border-color: color-mix(in srgb, var(--brand) 32%, var(--border));\n  border-inline-start: 3px solid var(--brand);\n  box-shadow: inset 0 1px 0 color-mix(in srgb, var(--brand) 10%, transparent);\n}\n.group-card > summary { align-items: center; list-style: none; }\n.group-card[open] > summary {\n  border-bottom: 1px solid color-mix(in srgb, var(--brand) 16%, var(--border));\n  margin-bottom: 12px;\n}\n.group-card > summary::-webkit-details-marker { display: none; }\n.group-preview { display: grid; gap: 4px; flex: 1; min-width: 0; }\n.group-preview strong { font-size: 15px; }\n.collection-badge {\n  display: inline-flex;\n  align-items: center;\n  width: fit-content;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--accent-soft);\n  color: var(--accent-text);\n  font-size: 12px;\n  font-weight: 600;\n}\n.group-action { flex: none; }\n.group-card > :is(.group-grid, .condition-comparison) { margin: 0 16px 16px; }\n.more { width: 100%; margin-top: 8px; }\n.result-controls, .ranking-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }\n.ranking-bar { justify-content: space-between; margin-bottom: 8px; }\n.pager {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  margin-top: 12px;\n  padding-top: 10px;\n  color: var(--muted);\n  font-size: 13px;\n  font-variant-numeric: tabular-nums;\n}\n.pager-nav { display: inline-flex; align-items: center; gap: 12px; }\n.pager-btn {\n  border: 0;\n  background: transparent;\n  color: var(--text);\n  padding: 4px 6px;\n  border-radius: 6px;\n  font-size: 13px;\n}\n.pager-btn:hover:not(:disabled) { color: var(--accent-text); background: var(--soft); }\n.pager-btn:disabled { color: var(--dim); opacity: .55; cursor: default; }\n.pager-page { color: var(--text); min-width: 36px; text-align: center; }\n\n.condition-comparison fieldset { min-width: 0; margin: 0; padding: 0; border: 0; display: flex; flex-wrap: wrap; gap: 8px; }\n.condition-comparison legend { margin-bottom: 8px; font-weight: 700; }\n.condition-comparison label, .pill { padding: 4px 8px; border-radius: 6px; background: var(--soft); font-size: 13px; }\n.condition-comparison label { display: inline-flex; align-items: center; gap: 4px; min-height: 32px; border: 1px solid var(--border); cursor: pointer; }\n.condition-comparison label:has(input:checked) { border-color: var(--brand); background: var(--accent-soft); }\n.more-filters, .filtered-list, .clear-filters, .secondary-button { margin-top: 8px; }\n.more-filters label { margin: 8px 8px 0 0; }\n\n.back-top-anchor { position: sticky; top: calc(var(--sticky-height, 56px) + 12px); height: 0; z-index: 9; pointer-events: none; }\n#back-top { position: absolute; inset-inline-end: 0; width: 32px; font-size: 18px; pointer-events: auto; box-shadow: 0 2px 8px #0001; }\nfooter { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 24px; padding: 16px 0 32px; border-top: 1px solid var(--border); color: var(--muted); font-size: 13px; }\n\n#extension-detail {\n  width: min(1080px, calc(100% - 24px));\n  max-height: 90dvh;\n  padding: 0;\n  overflow: hidden;\n  border: 1px solid var(--border);\n  border-radius: 10px;\n  background: var(--surface);\n  color: var(--text);\n}\n#extension-detail::backdrop { background: #0007; }\n.detail-shell { display: flex; flex-direction: column; max-height: 90dvh; }\n.detail-header { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--border); }\n.detail-header h2 { flex: 1; min-width: 0; overflow-wrap: anywhere; }\n.detail-actions, .links, .pills { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.detail-layout { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); align-items: start; gap: 16px; padding: 16px; overflow: auto; min-height: 0; overflow-wrap: anywhere; }\n.detail-layout .head, .release-row { display: flex; align-items: center; gap: 8px; }\n.detail-layout .card > * + *, .detail-sidebar > * + *, .release-history, .comment-feed { margin-top: 8px; }\n.detail-sidebar, .relative-features { padding: 12px; border: 1px solid var(--border); border-radius: 10px; }\n.detail-fields { display: grid; grid-template-columns: max-content minmax(0, 1fr); margin-bottom: 0; font-size: 13px; }\n.detail-fields dt, .detail-fields dd { margin: 0; padding: 4px; border-bottom: 1px solid var(--border); }\n.detail-fields dt, .score-panel small { color: var(--muted); }\n.detail-screenshots { margin-top: 16px; }\n.detail-screenshots img { max-width: 100%; max-height: 460px; object-fit: contain; border: 1px solid var(--border); border-radius: 6px; }\n.discussion-panel { grid-column: 2; grid-row: 1 / span 2; }\n.discussion-comment, .comment-reply, .release-row { border-top: 1px solid var(--border); padding-block: 8px; }\n.discussion-comment header, .comment-reply header { display: flex; align-items: baseline; flex-wrap: wrap; gap: 8px; }\n.comment-body { white-space: pre-wrap; margin-block: 4px; }\n.comment-replies, .comment-reply { margin-inline-start: 12px; }\n.release-row { justify-content: space-between; }\n.claim-evidence { padding-inline-start: 8px; border-inline-start: 2px solid var(--border); }\n.score-panel p { margin-top: 8px; }\n\n.install-confirm {\n  width: min(420px, calc(100% - 24px));\n  padding: 16px;\n  border: 1px solid var(--border);\n  border-radius: 10px;\n  background: var(--surface);\n  color: var(--text);\n  overflow-wrap: anywhere;\n}\n.install-confirm::backdrop { background: #0007; }\n.install-confirm p { margin-block: 8px 16px; }\n.install-confirm form > div { display: flex; justify-content: flex-end; gap: 8px; }\n\n@container (max-width: 900px) {\n  .guide-purposes { grid-template-columns: repeat(2, minmax(0, 1fr)); }\n}\n\n@container (max-width: 860px) {\n  [data-layout="grid"] .grid { grid-template-columns: minmax(0, 1fr); }\n  .layout-switch { display: none; }\n}\n\n@container (max-width: 760px) {\n  .bar { flex-wrap: wrap; padding-bottom: 8px; }\n  .bar-left { min-height: 44px; }\n  .controls { width: 100%; }\n  .brand small { display: none; }\n}\n\n@container (max-width: 560px) {\n  .wrap { width: calc(100% - 24px); margin-inline: auto; }\n  .top .wrap { width: calc(100% - 24px); margin-inline: auto; }\n  .bar-left { gap: 12px; }\n  .controls { row-gap: 4px; }\n  .task { padding-top: 16px; }\n  .page-bar { align-items: flex-start; }\n  .crumbs { padding-block: 4px; }\n  .page-header { flex-wrap: wrap; }\n  .guide-purposes, .detail-layout { grid-template-columns: minmax(0, 1fr); }\n  .discussion-panel { grid-column: auto; grid-row: auto; }\n  .detail-actions { order: 1; width: 100%; }\n  .card-link { flex-wrap: wrap; gap: 8px; padding: 12px; }\n  .card-link .row-id { display: none; }\n  .card-link .card-copy p { -webkit-line-clamp: 3; }\n  .compact-meta { flex-wrap: wrap; gap: 0 8px; }\n  .compact-meta .author-link { max-width: 100%; }\n  .compact-meta .publication-date::before { content: none; }\n  .row-actions { flex: 0 0 100%; max-width: none; flex-direction: row; align-items: center; justify-content: flex-end; flex-wrap: wrap; }\n  .row-metric { margin-right: auto; text-align: left; }\n}\n\n  :host { display:block; }\n  .compass-surface { overflow:auto; height:clamp(380px, 78vh, 1100px); border-radius:14px; }\n  .task { padding-top:18px; }\n  .bar { min-height:56px; }\n';
        const surface = document.createElement("div");
        surface.className = "compass-surface";
        surface.innerHTML = '\n  <header class="top"><div class="wrap bar">\n    <div class="bar-left">\n      <a class="brand" href="./"><span aria-hidden="true">\u2726</span> <span id="brand-name">\u6269\u5C55\u6307\u5357\u9488</span><small id="brand-sub">Cortico \u6269\u5C55\u5E02\u573A</small></a>\n      <nav class="primary-tabs" id="primary-tabs" aria-label="\u4E3B\u5BFC\u822A">\n        <button type="button" class="primary-tab" id="tab-home" data-tab="home" aria-current="page">\u9996\u9875</button>\n        <button type="button" class="primary-tab" id="tab-rankings" data-tab="rankings">\u699C\u5355</button>\n      </nav>\n    </div>\n    <div class="controls">\n      <select id="lang" aria-label="\u754C\u9762\u8BED\u8A00"></select>\n      <label class="ctl"><span id="platform-label">\u6211\u7684\u7CFB\u7EDF</span> <select id="platform" aria-label="\u6211\u7684\u7CFB\u7EDF"></select></label>\n      <label class="toggle"><input id="compatible" type="checkbox" checked> <span id="compatible-label">\u9690\u85CF\u5DF2\u77E5\u4E0D\u517C\u5BB9</span></label>\n    </div>\n  </div></header>\n  <main class="wrap">\n    <div class="back-top-anchor"><button id="back-top" type="button" aria-label="\u56DE\u5230\u9876\u90E8" hidden>\u2191</button></div>\n    <nav id="page-bar" class="page-bar" aria-label="\u5F53\u524D\u4F4D\u7F6E" hidden></nav>\n    <section class="task" id="hero" aria-label="\u627E\u6269\u5C55">\n      <h1 id="hero-title">\u627E Coo \u6269\u5C55</h1>\n      <p class="task-sub" id="hero-sub">\u8F93\u5165\u5173\u952E\u8BCD\uFF08\u5982\u300C\u63D0\u9192\u300D\u300C\u4E00\u8D77\u542C\u6B4C\u300D\u300C\u8FDE QQ \u7FA4\u300D\uFF09\uFF0C\u6216\u70B9\u4E0B\u65B9\u7684\u573A\u666F\u6D4F\u89C8\u6269\u5C55\u3002</p>\n    </section>\n    <div id="search-sentinel"></div>\n    <div id="search-dock" class="search-dock">\n      <button id="search-toggle" type="button" aria-label="\u5C55\u5F00\u641C\u7D22"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>\n      <form id="query-form"><label class="sr" id="query-label" for="query">\u641C\u7D22\u6269\u5C55</label>\n        <div class="search-input"><input id="query" maxlength="1000"><button id="clear-query" type="button" aria-label="\u6E05\u7A7A\u641C\u7D22" hidden>\xD7</button></div>\n        <button class="submit" id="submit">\u641C\u7D22</button>\n      </form>\n      <div id="guide-picker" class="guide-picker"></div>\n    </div>\n    <section id="page-header" class="page-header" hidden></section>\n    <div id="guide-purposes" class="guide-purposes-slot" hidden></div>\n    <section id="rankings" class="rankings-view" hidden aria-live="polite"></section>\n    <section id="results" aria-live="polite"></section>\n    <div class="browse-head" id="browse-head">\n      <p id="status" role="status">\u6B63\u5728\u8BFB\u53D6\u5E02\u573A\u5FEB\u7167\u2026</p>\n      <div class="browse-tools">\n        <label class="ctl"><span id="order-label">\u6392\u5217</span> <select id="order"><option value="daily">\u6BCF\u5929\u8F6E\u6362</option><option value="downloads">\u8FD1\u6708\u4E0B\u8F7D\u591A\u7684\u5728\u524D</option><option value="score">\u5E02\u573A\u5206\u9AD8\u7684\u5728\u524D</option><option value="name">\u6309\u540D\u5B57</option></select></label>\n        <label class="ctl"><span id="page-size-label">\u6BCF\u9875\u663E\u793A</span> <select id="page-size" aria-label="\u6BCF\u9875\u663E\u793A"><option value="10">10</option><option value="20">20</option><option value="30" selected>30</option><option value="50">50</option></select></label>\n        <span id="layout-switch-home"></span>\n        <span id="order-note"></span>\n      </div>\n    </div>\n    <nav class="shelf-nav" id="nav" aria-label="\u5FEB\u901F\u8DF3\u5230\u5206\u533A"></nav>\n    <div id="shelves"></div>\n  </main>\n  <footer class="wrap"><a id="footer-index" href="https://github.com/Pal-AI-Lab/cortico-extensions">Cortico \u5B98\u65B9\u5E02\u573A\u7D22\u5F15</a><span id="footer-npm">\u4E0B\u8F7D\u7EDF\u8BA1\u6765\u81EA npm</span></footer>\n  <dialog id="extension-detail" aria-labelledby="extension-title">\n    <div class="detail-shell">\n      <header class="detail-header"><h2 id="extension-title"></h2><div class="detail-actions" id="extension-actions"></div><button type="button" id="extension-close" autofocus>\u5173\u95ED \xB7 Esc</button></header>\n      <div id="extension-body" class="detail-layout"></div>\n    </div>\n  </dialog>\n';
        const brand = surface.querySelector(".brand");
        brand.href = "#";
        brand.addEventListener("click", (event) => {
          event.preventDefault();
          surface.scrollTo({ top: 0 });
        }, { signal: ctx.signal });
        shadow.append(style, surface);
        ctx.root.append(host);
        const langSelect = surface.querySelector("#lang");
        const currentStrings = () => getStrings(langSelect?.value || ctx.language);
        const platform = await ctx.invoke("platform");
        if (ctx.signal.aborted) return;
        let installing = false;
        async function install(target) {
          const s = currentStrings();
          if (installing) throw new Error(s.installWaitCurrent);
          installing = true;
          try {
            const request = { signal: ctx.signal, credentials: "same-origin" };
            await checkInstallTarget("", target, request);
            const confirmed = await ctx.ui.confirm({ title: s.installToCoo, body: s.installConfirmBody(target.name, target.version) });
            if (!confirmed || ctx.signal.aborted) return false;
            return await installCheckedTarget("", target, request);
          } finally {
            installing = false;
          }
        }
        const dispose = mountCompass(
          surface,
          (file) => ctx.invoke("snapshot", [file]),
          ctx.signal,
          platform,
          void 0,
          install,
          ctx.language
        );
        return { dispose };
      }
    }
  }
};
var index_default = bundle;
export {
  index_default as default
};

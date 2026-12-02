import { qqRole, withoutSupportContacts } from './evidence.ts';
import { compatibility } from './search.ts';
import type { Section } from './topics.ts';
import type { Catalog, Platform } from './types.ts';

type Purpose = {
  id: string;
  name: string;
  example: string;
  pattern: RegExp;
  conditions: string[];
  qqRole?: 'bridge' | 'specialist';
};

export const guide: { id: string; title: string; section: Section; purposes: Purpose[] }[] = [
  { id: 'qq', title: '💬 聊天', section: 'chat', purposes: [
    { id: 'join', name: '在 QQ 群里一起聊天', example: '让 Coopanion 在群里看消息、回消息。', pattern: /QQ|OneBot|NapCat|SnowLuma/i,
      conditions: ['QQ 官方机器人接口', 'OneBot 桥接', '发送前确认'], qqRole: 'bridge' },
    { id: 'organize', name: '帮我找回群里的消息', example: '找历史消息，或把一长串转发翻开看。', pattern: /群消息摘要|群消息整理|合并转发|forward_by_id|qqd_add|(?:read|grep)_history|聊天历史|历史查找/i,
      conditions: ['聊天历史', '群消息整理', '合并转发'], qqRole: 'specialist' },
    { id: 'voice', name: '把群语音变成文字', example: '收到语音时，也能知道对方说了什么。', pattern: /语音转写|语音识别|qq_audio_transcribe|voice_studio_transcribe|transcribe QQ/i,
      conditions: ['语音转写', '本地运行'], qqRole: 'specialist' },
    { id: 'wechat', name: '在微信里一起聊', example: '想把日常对话接到微信。', pattern: /微信|WeChat|Weixin/i,
      conditions: ['发送前确认', '接入要求', '系统声明'] },
  ] },
  { id: 'music', title: '🎵 视听', section: 'media', purposes: [
    { id: 'together', name: '找个一起听歌的搭子', example: '放歌时聊聊这首歌，或一起跟着听。', pattern: /一起听|同步播放|听搭子|音乐搭子|陪听|music_listen|music_now|listen together/i,
      conditions: ['同步听歌', '音乐队列', '系统声明'] },
    { id: 'lyrics', name: '听歌时想看歌词', example: '看看现在唱到哪句，也能聊聊歌词。', pattern: /歌词|(?:^|_)lyrics/i,
      conditions: ['歌词', '同步听歌', '音乐队列'] },
    { id: 'request-song', name: '说个歌名，它帮我放', example: '说出想听的歌，适合想少动鼠标的人。', pattern: /帮.{0,8}点歌|说歌名就搜|音乐队列|点歌队列|music_queue|netease_play/i,
      conditions: ['音乐队列', '系统声明', '接入要求'] },
    { id: 'read-aloud', name: '把文字念出来', example: '用更喜欢的声音听它说话。', pattern: /语音合成|文字转语音|\bTTS\b/i,
      conditions: ['语音合成', '本地运行', '接入要求'] },
  ] },
  { id: 'schedule', title: '🌿 陪伴', section: 'daily', purposes: [
    { id: 'record', name: '帮我记个待办', example: '比如记下明天要交的东西。', pattern: /记录(?:待办|日程)|待办事项|日程(?:与便签|管理)|管理日程|日历(?:提醒|同步)|calendar_(?:create|add)|todo_(?:add|create)/i,
      conditions: ['日历同步', '接入要求', '系统声明'] },
    { id: 'remind', name: '到点提醒我', example: '比如上课前、喝水时提醒一句。', pattern: /日程提醒|定时提醒|周期提醒|循环提醒|重复提醒|课表导入|导入课表|timetable_import|reminder_(?:add|create)/i,
      conditions: ['周期提醒', '课表导入', '日历同步'] },
    { id: 'automate', name: '到点帮我切换设置', example: '比如晚上自动换个模型、关掉插件。', pattern: /按时刻自动切换模型|定时切换模型|切换模型[与和]上下文|启停应用|定时.{0,10}(?:开启|关闭)(?:插件|应用)/i,
      conditions: ['系统声明', '接入要求', '上下文开销'] },
    { id: 'weather', name: '看看今天要不要带伞', example: '看看当地天气，出门前心里有数。', pattern: /天气预报|查询天气|实时天气|weather_forecast|weather_now/i,
      conditions: ['接入要求', '系统声明'] },
    { id: 'tarot', name: '一起抽张牌', example: '试试每日一抽，或用牌阵整理思路。', pattern: /塔罗|每日一抽|tarot_draw/i,
      conditions: ['接入要求', '上下文开销'] },
  ] },
  { id: 'game', title: '🎮 游戏', section: 'game', purposes: [
    { id: 'rpg', name: '一起玩故事或跑团', example: '一起探索故事，掷骰决定接下来发生什么。', pattern: /跑团|桌游|掷骰|骰子|\bRPG\b/i,
      conditions: ['接入要求', '系统声明'] },
    { id: 'game-buddy', name: '玩游戏时让它陪我', example: '聊聊正在玩的游戏，或请它帮忙看看局势。', pattern: /陪玩|游戏助手|一起玩|对局|游戏陪伴/i,
      conditions: ['系统声明', '上下文开销'] },
  ] },
  { id: 'work', title: '🛠️ 效率', section: 'web_work', purposes: [
    { id: 'web-search', name: '帮我上网找资料', example: '遇到问题时，帮我搜网页或找来源。', pattern: /网页搜索|上网搜索|搜索引擎|联网搜索|web_search/i,
      conditions: ['接入要求', '上下文开销'] },
    { id: 'office', name: '帮我处理文档', example: '读文件、整理表格或生成办公文档。', pattern: /办公文档|电子表格|文档处理|本地文档|Excel|\.docx/i,
      conditions: ['系统声明', '接入要求'] },
  ] },
  { id: 'infra', title: '⚙️ 系统', section: 'infra', purposes: [
    { id: 'model', name: '试试别的 AI 模型', example: '连接另一家模型服务，或试试电脑上的模型。', pattern: /模型|\bmodel\b|OpenRouter|Ollama/i,
      conditions: ['本地运行', '接入要求', '系统声明'] },
    { id: 'diagnose', name: '看看哪里出了问题', example: '遇到异常时查看日志、检查运行状态。', pattern: /诊断|监控|体检|运行状态|diagnostic/i,
      conditions: ['系统声明', '上下文开销'] },
  ] },

];

type Options = { platform: Platform; compatibleOnly: boolean };
export function findByPurpose(catalog: Catalog, categoryId: string, purposeId: string, options: Options) {
  const category = guide.find(entry => entry.id === categoryId);
  const purpose = category?.purposes.find(entry => entry.id === purposeId);
  if (!category || !purpose) return null;
  const entries = catalog.packages.flatMap(item => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const role = qqRole(item);
    const description = withoutSupportContacts(item.description);
    const declared = [category.id === 'music' ? description.slice(0, 450) : description, ...(item.tools ?? []).map(tool => tool.name)].join(' ');
    const match = declared.match(purpose.pattern)?.[0];
    if (!match) return [];
    if (purpose.qqRole) {
      if (!role || (purpose.qqRole === 'bridge' && role === 'QQ 专项能力')) return [];
    } else if (item.section !== category.section &&
      !(category.id === 'infra' && purposeId === 'model' && item.kind === 'provider') &&
      !purpose.pattern.test(item.name + ' ' + item.id)) return [];
    if (category.id === 'schedule' && item.section === 'chat' && !/课表|日程|日历|待办/.test(description)) return [];
    return [{ item, match }];
  }).sort((a, b) => a.item.id.localeCompare(b.item.id));
  return { purpose, entries };
}

export function findByName(catalog: Catalog, query: string, options: Options) {
  const needle = query.normalize('NFKC').trim().toLowerCase();
  if (!needle) return [];
  return catalog.packages.flatMap(item => {
    if (options.compatibleOnly && !compatibility(item, options.platform).allowed) return [];
    const matches = [item.name, item.id, item.id.split('/').at(-1) ?? ''].map(value => value.normalize('NFKC').toLowerCase())
      .map(value => value === needle ? 3 : value.startsWith(needle) ? 2 : value.includes(needle) ? 1 : 0);
    const rank = Math.max(...matches);
    return rank ? [{ item, rank }] : [];
  }).sort((a, b) => b.rank - a.rank || a.item.id.localeCompare(b.item.id)).map(entry => entry.item);
}

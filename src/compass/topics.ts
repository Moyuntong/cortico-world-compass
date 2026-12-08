export const sections = {
  chat: '💬 聊天与社交',
  media: '🎵 语音与视听',
  daily: '🌿 陪伴与桌宠生活',
  game: '🎮 游戏与娱乐',
  web_work: '🛠️ 效率与办公上网',
  infra: '⚙️ 模型源与系统维护',
};
export type Section = keyof typeof sections;
type Topic = [string, Section, RegExp];
export const topics: Topic[] = [
  ['QQ 群与 OneBot', 'chat', /qq\s*群|\bqq\b|onebot|napcat/i],
  ['微信', 'chat', /微信|wechat|weixin/i],
  ['聊天平台', 'chat', /telegram|discord|飞书|钉钉|聊天桥接|群聊|社交|kook|matrix|astrbot/i],
  ['音乐点歌', 'media', /音乐|听歌|点歌|歌曲|网易云|music|netease|spotify/i],
  ['B站', 'media', /b\s*站|bilibili|哔哩哔哩|bili-/i],
  ['语音合成', 'media', /tts|语音合成|文字转语音|朗读|小嗓子/i],
  ['语音识别', 'media', /\basr\b|语音识别|语音转|听写|音频输入|speech.to.text/i],
  ['直播与视频', 'media', /弹幕|直播|视频|youtube|twitch|video/i],
  ['天气', 'daily', /天气|气象|weather/i],
  ['塔罗与占卜', 'daily', /塔罗|占卜|tarot/i],
  ['日程与提醒', 'daily', /日程|提醒|待办|闹钟|calendar|reminder|schedule/i],
  ['记忆', 'daily', /记忆|memory|memories/i],
  ['桌宠与生活', 'daily', /桌宠|陪伴|养成|装扮|情绪|日记|companion|desktop.pet/i],
  ['跑团与桌游', 'game', /跑团|桌游|\brpg\b|dice|骰子|dnd/i],
  ['游戏', 'game', /游戏|\bgam(e|ing)|minecraft|steam|娱乐|陪玩/i],
  ['搜索与浏览器', 'web_work', /网页|搜索|浏览器|browser|search|爬取/i],
  ['办公与电脑操作', 'web_work', /办公|电脑|本地文件|文档|office|excel|剪贴板|desktop.control/i],
  ['图像创作', 'web_work', /生图|绘图|图像生成|image.gen|绘画/i],
  ['模型接入', 'infra', /provider|模型接入|模型源|openrouter|ollama|模型提供/i],
  ['诊断与上下文', 'infra', /诊断|体检|维护|上下文优化|上下文压缩|diagnosti|监控|checkpoint/i],
  ['Bot 底座', 'infra', /bot\s*底座|persona|运行时|基础设施|runtime/i],
];

import type { Package } from './types.ts';

export const qqTopic = 'QQ 群与 OneBot';
export function withoutSupportContacts(text: string): string {
  return text.replace(/(?:反馈|联系|交流群|交流|讨论|支持)[：:\s]*(?:QQ\s*群|群)[：:\s]*\d{5,}/gi, '')
    .replace(/QQ\s*(?:交流|反馈|讨论)?群[：:\s]*\d{5,}/gi, '');
}

type Rule = [string, RegExp];
const featureRules: Rule[] = [
  ['QQ 官方机器人接口', /QQ\s*官方机器人|QQ\s*官方(?:开放平台|机器人接口)|official QQ bot/i],
  ['OneBot 桥接', /OneBot(?:\s*v?11)?|NapCat|SnowLuma/i],
  ['扫码绑定', /扫码(?:新建并)?绑定|扫码新建/i],
  ['发送前确认', /draft.and.confirm|发送前确认|先出草稿|\b(?:qq\w*|onebot)_confirm(?:_send)?\b/i],
  ['聊天历史', /(?:read|grep)_history|历史查找|聊天历史/i],
  ['群聊四档', /群聊四档/i],
  ['指定目录读取本地资源', /本地资源限于指定目录/i],
  ['按功能首次授权', /每个功能第一次使用前都要单独征求/i],
  ['插件式功能扩展', /插件宿主 API|供功能包.{0,16}按需挂载/i],
  ['按配置禁用动作', /按配置禁用 action/i],
  ['拆解嵌套合并转发', /(?:嵌套|一层层拆).{0,18}(?:转发|展开|到底)/i],
  ['流式回复', /流式回复|(?:qqbot|qqofficial)_stream_message/i],
  ['发送后额度回执', /每次发送的回执写明还剩多少/i],
  ['群聊模式', /群聊四档|群聊模式/i],
  ['媒体发送', /send_media|发送图片、语音|语音发送/i],
  ['合并转发', /合并转发|forward_by_id/i],
  ['QQ 空间', /QQ\s*空间|\bqzone\w*/i],
  ['语音转写', /语音转写|audio_transcribe/i],
  ['语音通话', /语音通话|phone_answer/i],
  ['表情包', /表情包|sticker_(?:pick|curate|send)/i],
  ['群消息整理', /classify QQ group messages|群消息整理|\bqqd_add\b/i],
  ['群聊风格统计', /说话方式|style_scan/i],
  ['主动发起对话', /主动向好友|qq_initiative_send/i],
  ['好友申请与群邀请', /好友申请、群邀请|social_pending/i],
  ['同步听歌', /一起听歌|同步播放|共同收听|listen together/i],
  ['歌词', /歌词|(?:^|_)lyrics/i],
  ['音乐队列', /播放队列|点歌队列|music_queue|queue_song/i],
  ['本地音源', /本地音源|本地音乐|本地音频文件/i],
  ['日历同步', /日历同步|CalDAV|Google Calendar|Outlook Calendar/i],
  ['周期提醒', /周期提醒|循环提醒|重复提醒|recurring reminder/i],
  ['课表导入', /课表导入|导入课表|timetable_import/i],
  ['语音合成', /GPT.SoVITS|语音合成|text.to.speech/i],
  ['通用动作调度', /通用 (?:action|dispatcher)|\bonebot_call\b|\bsnowluma_call\b/i],
];

export function comparisonEvidence(item: Package) {
  const tools = item.tools?.map(tool => tool.name) ?? null;
  const description = withoutSupportContacts(item.description);
  const text = [description, ...(tools ?? [])].join(' ');
  const features = featureRules.flatMap(([label, regex]) => {
    const excerpt = text.match(regex)?.[0];
    return excerpt ? [{ label, excerpt }] : [];
  });
  return { features, tools };
}

export function qqRole(item: Pick<Package, 'id' | 'description' | 'tools'>): string | null {
  const identity = item.id.split('/').at(-1) ?? item.id;
  const description = withoutSupportContacts(item.description);
  const tools = item.tools?.map(tool => tool.name).join(' ') ?? '';
  const qqRelated = /\bqq|onebot|napcat|snowluma|qzone/i.test(identity + ' ' + description);
  if (!qqRelated) return null;
  if (/QQ\s*官方机器人|QQ\s*官方(?:开放平台|机器人接口)|official QQ bot/i.test(description) ||
    /qq-official|qqbot-feibi/.test(identity)) return 'QQ 官方接口';
  if (/\b(?:qqbot|qqofficial)_send_(?:message|media)\b/i.test(tools) && /扫码|绑定|gateway/i.test(description)) return 'QQ 机器人接入';
  if (/^cortico-world-(?:qq(?:2|-final(?:-beta)?|-lite|-better(?:-alont1)?|-promax(?:-kpect)?|-all)?|onebot(?:-bridge)?|snowluma)$/.test(identity) ||
    /\b(?:onebot|snowluma)_call\b/i.test(tools)) return 'OneBot／QQ 桥接';
  if (/\b(?:qq_(?:audio|forward_read|initiative|sticker)|qqd_|qzone_|phone_answer|social_pending)/i.test(tools) ||
    /qzone|qq-digest|sticker-album|qq-persona|style-miner/.test(identity) ||
    /(?:需|配合|借)(?:要先装|使用)?\s*(?:Coo\w*\s*)?(?:官方\s*)?QQ\s*(?:群聊)?插件/i.test(description)) return 'QQ 专项能力';
  return null;
}

type Comparable = { id: string; name: string; evidence: ReturnType<typeof comparisonEvidence> };

export function compareEvidence<T extends Comparable>(entries: T[]) {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const feature of entry.evidence.features) {
      counts.set(feature.label, (counts.get(feature.label) ?? 0) + 1);
    }
  }
  const covered = entries.filter(entry => entry.evidence.features.length > 0).length;
  return entries.map(entry => ({
    ...entry,
    relative: {
      cohortSize: entries.length,
      covered,
      peers: entries.map(peer => ({ id: peer.id, name: peer.name })),

      features: entry.evidence.features.map(feature => ({
        ...feature, declaredBy: counts.get(feature.label)!,
        claims: entries.flatMap(peer => {
          const claim = peer.evidence.features.find(candidate => candidate.label === feature.label);
          return claim ? [{ id: peer.id, name: peer.name, excerpt: claim.excerpt }] : [];
        }),
      })).sort((a, b) => a.declaredBy - b.declaredBy)
        .filter((feature, index, features) => covered >= 2 && feature.declaredBy < covered &&
          features.findIndex(other => other.excerpt === feature.excerpt) === index),
    },
  }));
}

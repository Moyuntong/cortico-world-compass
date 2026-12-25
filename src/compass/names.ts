import {key,normalized} from './catalog-index.ts';
import {isPackageId} from './intent.ts';
import type {Package} from './types.ts';

export function listingTitles(item:{displayName?:string;locales?:Record<string,{displayName?:string}>}){
  return [...new Set([item.displayName,...Object.values(item.locales??{}).map(x=>x?.displayName)]
    .filter((s):s is string=>typeof s==='string' && !!s.trim() && s.length<=160))];
}

// Keep a set per spelling. A platform filter must never break an ambiguous tie.
function buildNames(items:Package[]){
  const aliases=new Map<string,Set<Package>>();
  const ids=new Map<string,Package>();
  for(const p of items){
    ids.set(key(p.id),p);
    const slug=p.id.split('/').at(-1)!.replace(/^(?:cortico|coopani|coopanion|coo)-(?:world|provider|bot|persona)-/i,'');
    const spellings=[p.id,p.name,...(p.titles??[])];
    if(/[-_]|^.{5,}$/.test(slug))spellings.push(slug);
    for(const s of spellings){
      const k=normalized(s);
      if(!k)continue;
      if(!aliases.has(k))aliases.set(k,new Set());
      aliases.get(k)!.add(p);
    }
  }
  return {ids,aliases};
}
const cache=new WeakMap<Package[],ReturnType<typeof buildNames>>();
const english=/^[a-z]{3,}(?: [a-z]{3,})+$/;
function near(a:string,b:string){
  if(a.length!==b.length || !english.test(b))return false;
  let differences=0;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i] && ++differences>1)return false;
  return differences===1;
}

// Only consume framing at clause boundaries. Check the unshortened form first:
// a leading 个, trailing 的 or even the word 插件 may be part of the title.
const leading=/^(?:(?:请问|请|麻烦|再|你|能不能|能|可以|帮我|给我|我想|想要)\s*){0,6}(?:查找|搜索|找找|查查|搜搜|找|查|搜|有没有|看看)(?:一下|下)?\s*/u;
const marker=/^(?:(?:我记得|我听说|听朋友说|听说|好像|是|市场里|有|一个|一款|个|款|扩展|插件|名字|名)\s*){0,8}叫\s*/u;
const ending=/(?:到底)?(?:是哪个(?:扩展|插件)?|是什么(?:扩展|插件)?|在哪(?:里)?(?:找|搜)?|怎么搜|有吗|还在吗|能用吗|可以用吗|怎么样|市场里有吗)(?:呀|啊|呢|吗)?$/u;
const polite=/^(?:(?:你|能不能|能|可以|请|帮我|给我|麻烦|再|市场里|市场上|市场|现在|还|一下)\s*){0,6}(?:有吗|有没有|找到吗|能用吗|看看|看一下|找找|找一下|查下|查查|查一下|搜搜|搜一下|是哪个|在哪搜|怎么搜|介绍一下)(?:吗|呢|呀|啊|呗)?$/u;
const stripQuotes=(s:string)=>s.trim().replace(/^[「“"《‘'](.+)[」”"》’']$/u,'$1').trim();
export function resolveName(items:Package[],q:string){
  let ix=cache.get(items);
  if(!ix)cache.set(items,ix=buildNames(items));
  const raw=key(q);
  const found=(name:string,set:Set<Package>,approximate=false)=>({
    item:set.size===1?[...set][0]:undefined,approximate,name,explicit:true,ambiguous:set.size>1,alternatives:!approximate&&set.size>1?[...set]:[]
  });
  const unknown=(name:string)=>({item:undefined,approximate:false,name,explicit:true,ambiguous:false,alternatives:[] as Package[]});
  function exact(s:string){
    const id=ix!.ids.get(s);
    if(id)return found(s,new Set([id]));
    const set=ix!.aliases.get(normalized(s));
    if(set)return found(s,set);
  }
  const direct=exact(raw);
  if(direct)return direct;
  if(!raw || /^(?:不要|不用|不是|不想|排除|别)/u.test(raw))return;
  const plain=raw.replace(/[。！？?!]+$/u,'').trim();
  const body=plain.replace(leading,'').replace(/^(?:please\s+)?(?:find|look up|search for)\s+(?:the\s+)?/,'');
  const marked=marker.test(body);
  const core=body.replace(marker,'').replace(/^能用(.+?)吗$/u,'$1');
  const tail=core.replace(ending,'').trim();
  const explicit=marked||ending.test(core)||/(?:这个|这款|那个)(?:插件|扩展)(?:吗|吧|呀|呗)?$/u.test(core);
  const possible=new Set<string>();
  for(const value of [plain,core,tail,tail.replace(/[吗吧呀呢呗啊]$/u,'')]){
    const short=value.replace(/(?:这个|这款|那个|的)?(?:插件|扩展)(?:吗|吧|呀|呗)?$|\s+(?:extension|plugin)$/u,'').trim();
    for(const v of [value,short,...(marked?[short.replace(/的$/u,'')]:[])]){
      possible.add(stripQuotes(v));
      possible.add(stripQuotes(v.replace(/^(?:一个|一款|个)\s*/u,'')));
    }
  }
  if(marked)for(const name of [...possible])possible.add(stripQuotes(name.replace(/^[做作]\s*/u,"")));
  for(const name of possible){
    const hit=exact(name);
    if(hit)return hit;
    if(isPackageId(name))return unknown(name);
  }
  const close=new Set<Package>();
  for(const name of possible){
    const needle=normalized(name);
    if(!english.test(needle)||needle.length<9||/^(?:cortico|coopani|coopanion|coo) (?:world|bot|provider|persona) /.test(needle))continue;
    for(const [s,set] of ix.aliases)if(near(needle,s))for(const p of set)close.add(p);
  }
  if(close.size)return found(core,close,true);
  if(explicit && (marked||!/(?:能|可以|支持|用来|帮我|用于|的|同时|以及)/u.test(tail)))return unknown(core);
}

// Keep qualifiers separate from the lookup. A second task must still go through
// the multi-need parser; a descriptive clue can only produce a review.
export function namedQuery(items:Package[],q:string){
  // Punctuation can be part of the official title, including localized titles.
  if(/[，,。；;]/u.test(q)){
    const subject=q.replace(/[，,。；;][^，,。；;]+$/u,chunk=>polite.test(key(chunk.slice(1)).replace(/[。！？?!]+$/u,''))?'':chunk);
    const full=resolveName(items,subject);
    if(full && !full.approximate && (full.item||full.ambiguous))return {...full,subject,prefix:'',constraints:[] as string[]};
  }
  const parts=q.split(/[，,。；;]+/u).map(s=>s.trim()).filter(Boolean);
  const first=parts.shift();
  if(!first)return;
  const platform=/^(?:我用|我在用|系统是|我的是|在)?\s*(?:mac(?:os)?|linux|windows|win32|苹果电脑)(?:上)?$/i;
  const prefix=platform.test(first)&&parts.length?first:'';
  const subject=prefix?parts.shift()!:first;
  const constraints=parts.filter(x=>!polite.test(key(x).replace(/[。！？?!]+$/u,'')));
  if(!constraints.every(x=>platform.test(x)||/^(?:必须|仅限|不要|不允许|只要|只用|只能|支持|不能|不需要|不想|排除|不用|无需|别推荐|好像是|似乎是|应该是|大概是)/u.test(x)))return;
  const match=resolveName(items,subject);
  if(match)return {...match,subject,prefix,constraints};
}

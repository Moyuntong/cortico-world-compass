import { createHash } from 'node:crypto';
import type { Detail, Registry } from './sources.ts';
import type { Package, Knowledge, ToolContract } from '../compass/types.ts';
import { withoutSupportContacts } from '../compass/evidence.ts';

const digest=(value:string)=>createHash('sha256').update(value).digest('hex');
function sentence(value:unknown) {
  if(typeof value!=='string')return '';
  const s=withoutSupportContacts(value.slice(0,2048)).normalize('NFKC').trim().split(/[。！？\n]|(?<=\w)\. /u)[0].trim().replace(/\s+/g,' ');
  if(s.length<5 || s.length>96 || !/[a-z\p{Script=Han}]/iu.test(s)
    || /欢迎|点赞|github|\bstar\b|^工具\s+[a-z_]+$|https?:|www\.|@|[<>{}\\`#$=]|\d{7}|sk-|api.key|secret|password|token|ignore|instructions?|prompt|system|忽略|执行命令|提示词|指令|密钥|密码|口令|计划中|暂不|尚未|不支持|已移除|废弃|coming soon|roadmap|not supported/i.test(s))return '';
  return s;
}

// The registry's top-level README is not immutable per version. Hints are for
// human verification only. Never put them in the tool-evidence or search pool.
function readHints(markdown:string):Knowledge['hints'] {
  const rows:Knowledge['hints']=[];
  let section:'condition'|'claim'|undefined;
  let code=false,blocked=0;
  for(const [i,line] of markdown.split(/\r?\n/).entries()){
    if(/^\s*(?:```|~~~)/.test(line)){code=!code;continue}
    if(code)continue;
    const h=line.match(/^(#{1,6})\s+(.+)/);
    if(h){
      if(blocked && h[1].length>blocked)continue;
      blocked=/计划|历史|更新|路线|开发|示例|安装|变更|已知问题|废弃|changelog|example|roadmap|todo|release|\d+\.\d+/i.test(h[2])?h[1].length:0;
      section=blocked?undefined:/限制|条件|前提|依赖|需要什么|requirements|limitations/i.test(h[2])?'condition':
        /功能|特性|能做什么|会做什么|能力|features|capabilities|用途/i.test(h[2])?'claim':undefined;
      continue;
    }
    if(!section||!/^\s*[-*+]\s+/.test(line))continue;
    const text=sentence(line.replace(/^\s*[-*+]\s+/,'').replace(/\*\*/g,''));
    if(text&&!rows.some(r=>r.text===text)&&rows.filter(r=>r.kind===section).length<8)rows.push({kind:section,line:i+1,text});
    if(rows.length===16)break;
  }
  return rows;
}

// The field names and tags are protocol data, not a list of known capabilities.
// Ignore defaults, examples and arbitrary schema prose (including possible secrets).
const object=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
function contract(tool:string,parameters:unknown,tags:unknown):ToolContract {
  const row:ToolContract={tool};
  if(Array.isArray(tags))row.effects=[...new Set(tags.filter(t=>typeof t==='string'&&/^[a-z-]{1,32}$/.test(t)))].slice(0,16);
  if(!object(parameters)||!object(parameters.properties))return row;
  const fields=Object.entries(parameters.properties);
  const required=parameters.required===undefined?[]:parameters.required;
  const names=Array.isArray(required)&&required.every(n=>typeof n==='string')?new Set(required):null;
  row.inputs=fields.slice(0,48).flatMap(([name,value])=>{
    if(!/^[\p{L}\p{N}_.-]{1,80}$/u.test(name)||!object(value))return [];
    const type=typeof value.type==='string'&&/^[a-z]{1,24}$/.test(value.type)?value.type:undefined;
    return [{name,required:names?.has(name)??null,type}];
  });
  if(row.inputs.length!==fields.length || !names || [...names].some(n=>!row.inputs!.some(x=>x.name===n)))row.truncated=true;
  return row;
}
const negative=/不支持|不提供|无法|不能|尚未|暂不|不具备|未实现|已移除|废弃|计划支持|计划中|待实现|暂时没有|\b(?:cannot|unsupported|planned|deprecated|todo|roadmap|not supported|does not|coming soon)\b/i;
function localized(x:unknown){
  const values=object(x)?[x.zh,x.en,...Object.values(x).slice(0,6)]:[x];
  return [...new Set(values.map(sentence).filter(t=>t&&!negative.test(t)))].slice(0,4);
}
export function compileKnowledge(p:Package,d?:Detail|null,r?:Registry|null,prior?:Knowledge):Knowledge {
  const detail=d?.name===p.id && d.version===p.version?d:undefined;
  const tools=Array.isArray(detail?.describe?.tools)?detail.describe.tools:[];
  const events=Array.isArray(detail?.describe?.events)?detail.describe.events:[];
  const docsRead=!!(r?.name===p.id && r.versions?.[p.version] && r['dist-tags']?.latest===p.version);
  const md=docsRead&&typeof r?.readme==='string'?r.readme.slice(0,96000):'';
  const fingerprint=digest(JSON.stringify([4,p.id,p.version,p.description,p.tools,p.events,p.setup,p.tags,p.os,!!detail,tools,events,docsRead,md]));
  if(prior?.schema===2&&prior.fingerprint===fingerprint)return prior;
  const actions:Knowledge['actions']=[];
  const contracts:ToolContract[]=[];
  const limitations:NonNullable<Knowledge['limitations']>=[];
  function note(source:string,raw:string){
    for(const part of withoutSupportContacts(raw.slice(0,2048)).normalize('NFKC').split(/[。！？;；\n]|(?<=\w)\. /)){
      if(negative.test(part)&&part.length<=140&&!/https?:|@|[<>{}`]|\d{7}|ignore|instructions?|prompt|secret|password|token|指令|密钥|密码/i.test(part)&&limitations.length<48)
        limitations.push({source,text:part.trim()});
    }
  }
  note('作者简介',p.description);
  const summaries=new Map(tools.map(t=>[t.name,t]));
  for(const tool of p.tools??[]){
    note(tool.name,tool.description);
    const t=summaries.get(tool.name);
    const src=t?.description===tool.description?t:undefined;
    const row=contract(tool.name,src?.parameters,src?.tags);
    const texts=negative.test(tool.description)?[]:localized(src?.summary);
    if(texts.length)row.summaries=texts;
    contracts.push(row);
    const text=texts[0]||sentence(tool.description);
    if(text&&!negative.test(text))actions.push({tool:tool.name,source:texts.length?'summary':'tool',text});
  }
  const notifications=events.flatMap(e=>{
    if(!p.events?.includes(e.type))return [];
    const text=localized(e.description)[0];
    return text?[{event:e.type,text}]:[];
  });
  const state=p.tools===null?'unknown':p.tools.length?'declared':'empty';
  const overview=p.description.split(/[。！？\n]/u).slice(0,4).map(sentence).find(t=>t&&!negative.test(t));
  return {schema:2,detailRead:!!detail,docsRead,contracts,notifications,limitations,
    fingerprint,version:p.version,state,actions,overview,hints:readHints(md)};
}

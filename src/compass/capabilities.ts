import {key} from './catalog-index.ts';
import {withoutSupportContacts} from './evidence.ts';
import type {Package} from './types.ts';

// Build once per immutable catalog. Postings point at author statements, never
// at a package name, popularity, README, prompts, or user history.
type Claim={source:string;text:string};
type Document={item:Package;claims:Claim[]};
const cache=new WeakMap<Package[],ReturnType<typeof build>>();
export function tokens(text:string){
  const out=new Set<string>();
  for(const word of key(text).match(/\p{Script=Han}+|[a-z][a-z0-9]+/gu)??[]){
    if(/^[a-z]/.test(word))out.add(word);
    else for(let i=1;i<word.length;i++)out.add(word.slice(i-1,i+1));
  }
  return out;
}
const unsuitable=/不具备|不能|不包含|不提供|不会|暂时没有|未实现|待实现|计划支持|\b(?:cannot|unsupported|planned|todo)\b|不支持|尚未|暂不|不提供|无法|仅计划|计划中|已移除|已废弃|忽略|指令|提示词|密码|密钥|https?:|[<>{}`]|ignore|instructions?|prompt|secret|password|not supported|does not|roadmap|coming soon/i;
export function declarations(p:Package){
  const claims:Claim[]=[];
  if(p.knowledge && p.knowledge.version!==p.version)return claims;
  function add(source:string,text:string){
    for(const part of withoutSupportContacts(text.slice(0,2048)).normalize('NFKC').split(/[。！？;；\n]|(?<=\w)\. /)){
      const s=part.trim().replace(/\s+/g,' ');
      if(s.length>=2&&!unsuitable.test(s))claims.push({source,text:s.slice(0,220)});
    }
  }
  add('作者简介',p.description);
  if(!p.knowledge||p.knowledge.version===p.version){
    const summaries=new Map(p.knowledge?.actions.map(a=>[a.tool,a.text]));
    const contracts=new Map(p.knowledge?.contracts?.map(c=>[c.tool,c]));
    for(const t of p.tools??[]){
      if(!/^[\w.-]{1,96}$/.test(t.name))continue;
      const summary=summaries.get(t.name);
      if(!unsuitable.test(t.description)){
        for(const s of new Set([summary,...(contracts.get(t.name)?.summaries??[])]))if(s)add(t.name,s);
      }
      add(t.name,t.description);
    }
  }
  return claims;
}
function build(items:Package[]){
  const index=new Map<string,Map<Document,Claim[]>>();
  for(const item of items){
    const doc={item,claims:declarations(item)};
    for(const claim of doc.claims)for(const token of tokens(claim.text)){
      let posting=index.get(token);
      if(!posting)index.set(token,posting=new Map());
      let lines=posting.get(doc);
      if(!lines)posting.set(doc,lines=[]);
      lines.push(claim);
    }
  }
  return index;
}
export function capabilities(items:Package[],text:string){
  const query=key(text).slice(0,512).replace(/(?:和你|和我|一起|看看|聊聊|什么|今天|以前|自己|一段|一下|是否|有没有|帮我|我想|我需要|扩展|插件)/gu,' ').trim();
  const title=items.map(p=>key(p.name)).filter(t=>t.length>=5&&/\p{Script=Han}/u.test(t)&&query.includes(t)).sort((a,b)=>b.length-a.length)[0];
  const words=tokens(title?query.replaceAll(title,' '):query);
  if(words.size<2)return [];
  let index=cache.get(items);
  if(!index)cache.set(items,index=build(items));
  const matches=new Map<Document,Map<Claim,Map<string,number>>>();
  const ids=[...words].filter(w=>/^[a-z]/.test(w));
  for(const word of words){
    const posting=index.get(word);
    if(!posting)continue;
    const weight=Math.log(1+items.length/posting.size);
    for(const [doc,lines] of posting){
      let rows=matches.get(doc);
      if(!rows)matches.set(doc,rows=new Map());
      for(const line of lines){
        let parts=rows.get(line);
        if(!parts)rows.set(line,parts=new Map());
        parts.set(word,weight);
      }
    }
  }
  const sum=(parts:Map<string,number>)=>[...parts.values()].reduce((a,b)=>a+b,0);
  return [...matches].flatMap(([{item},rows])=>{
    if(title && key(item.name)!==title)return [];
    const ranked=[...rows].sort((a,b)=>sum(b[1])-sum(a[1]));
    const [first,main]=ranked[0];
    const gain=(parts:Map<string,number>)=>sum(new Map([...parts].filter(([k])=>!main.has(k))));
    const other=ranked.slice(1).sort((a,b)=>gain(b[1])-gain(a[1])).find(([,parts])=>gain(parts)>0);
    const parts=new Map([...main,...(other?.[1]??[])]);
    const count=parts.size;
    // Require corroborating terms and a coherent statement, not a chance
    // collection of words across a large suite of unrelated tools.
    if(main.size<Math.min(3,words.size) ||
      count/words.size<0.22 || ids.some(id=>!parts.has(id)&&!key(item.name).includes(id)))return [];
    if(count===2 && (!key(first.text).includes(query) || /[的了在和与]/.test(query)))return [];
    if(items.length>20 && Math.max(...parts.values())<2.1)return [];
    const evidence=[first,...(other?[other[0]]:[])].map(line=>{
      const at=Math.min(...[...rows.get(line)!.keys()].map(k=>key(line.text).indexOf(k)));
      const start=Math.max(0,Math.min(at-20,line.text.length-92));
      return line.source+' · '+line.text.slice(start,start+92);
    });
    const covers=(term:string)=>[...tokens(term)].some(k=>parts.has(k));
    const contract=item.knowledge?.contracts?.find(c=>c.tool===first.source);
    const required=contract?.inputs?.filter(x=>x.required).map(x=>x.name);
    if(required?.length&&!contract?.truncated&&required.length<=3&&required.join(',').length<=60){
      evidence[0]+=' · 声明必填字段 '+required.join(', ');
    }
    return [{item,evidence,statement:first.text,score:sum(main)*0.65+sum(parts)*0.35,count,covers}];
  }).sort((a,b)=>b.score-a.score||a.item.id.localeCompare(b.item.id));
}

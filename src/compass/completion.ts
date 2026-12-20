import {key} from './catalog-index.ts';
import {discoveryEvidence,requestedEvidence} from './evidence.ts';
import type {Match} from './mission.ts';
import type {Package} from './types.ts';

export type LocalVersion = (id:string)=>string|undefined;
export type TaskContext = {
  ready?:unknown; blocked?:unknown; local?:LocalVersion;
};

function terms(value:unknown) {
  if(!Array.isArray(value))return [];
  return value.filter((v):v is string=>typeof v==='string' && v.trim().length>0 && v.length<=96).slice(0,8);
}
function identities(value:unknown){
  const set=new Set<string>();
  for(const term of terms(value)){
    set.add(key(term));
    const labels=requestedEvidence(term);
    if(labels.length===1)set.add(key(labels[0]));
  }
  return set;
}

// These two states are the caller's report about a step, not a health check.
export function stepStatus(term:string,ctx:TaskContext):'ready'|'blocked'|undefined{
  const tags=identities([term]);
  const matches=(value:unknown)=>[...identities(value)].some(x=>tags.has(x));
  return matches(ctx.blocked)?'blocked':matches(ctx.ready)?'ready':undefined;
}

export function installation(item:Package,local?:LocalVersion) {
  const installed=local?.(item.id);
  if(!installed)return undefined;
  return installed===item.version?'本机已安装同版，先核对是否启用、配置和连通，勿重复安装':
    '本机有其他版本或版本未知，先核对版本差异，不能推断已具备该能力';
}

export function preferred(hits:Match[],local?:LocalVersion){
  // Preserve the catalog's ordering among equally supported options.
  const same=hits.filter(h=>local?.(h.item.id)===h.item.version);
  const pool=same.length?same:hits;
  const declared=pool.filter(h=>h.toolEvidence>0);
  // When a step has been isolated, avoid pushing a large suite for a single task.
  const first=declared[0]??pool[0];
  if(first?.item.tags.includes('high-cost')){
    return declared.find(h=>!h.item.tags.includes('high-cost') && discoveryEvidence(h.item).length===1)??first;
  }
  return first;
}

export function proof(hit:Match) {
  return hit.evidence.slice(0,3).map(e=>{
    const action=e.source==='工具声明' ? hit.item.knowledge?.actions.find(a=>a.tool===e.excerpt) : undefined;
    return e.label+' · '+e.source+' '+e.excerpt+(action?' · '+action.text:'');
  });
}

// For a single known capability, surface the authors' own input/operation
// descriptions instead of unrelated secondary functions of the same packages.
export function operationChoices(hits:Match[]){
  const options=new Map<string,Package[]>();
  for(const h of hits){
    if(h.missing.length || h.evidence.length!==1 || h.fallbackGame)continue;
    const k=h.item.knowledge;
    if(!k || k.version!==h.item.version)continue;
    const evidence=h.evidence[0];
    const action=k.actions.find(a=>a.tool===evidence.excerpt);
    // A later sentence may only describe a limit or a project credit.
    const overview=k.overview && key(h.item.description).startsWith(key(k.overview))?k.overview:undefined;
    const text=action?.text ?? (evidence.source==='作者简介' && !h.item.tools?.length ? overview : undefined);
    const value=text?.split(/[,;。]/)[0].trim();
    if(!value || value.length<6 || value.length>30 || /[“”‘’「」]|^[请勿]|^不要/.test(value))continue;
    const list=options.get(value)??[];
    list.push(h.item);
    options.set(value,list);
  }
  // Keep the best-ranked operation, then cover alternative wording before
  // filling the remaining slots with variations on the same input.
  const rows=[...options].map(([label,members])=>({label,members}));
  if(rows.length<=4)return rows;
  const grams=(text:string)=>new Set(text.normalize('NFKC').toLowerCase().match(/[a-z0-9]+/gu)??[]);
  const tokens=rows.map(({label})=>{
    const words=grams(label);
    for(const m of label.matchAll(/(?=([\p{Script=Han}]{2}))/gu))words.add(m[1]);
    return words;
  });
  const chosen=[0];
  while(chosen.length<4){
    let best=-1,score=-Infinity;
    for(const [i,set] of tokens.entries()){
      if(chosen.includes(i))continue;
      // Prefer the fraction of distinct terms this question has not covered.
      const gain=[...set].filter(w=>!chosen.some(j=>tokens[j].has(w))).length/Math.max(1,set.size);
      if(gain>score){best=i;score=gain}
    }
    chosen.push(best);
  }
  return chosen.map(i=>rows[i]);
}

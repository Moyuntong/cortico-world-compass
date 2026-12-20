import {createHash} from 'node:crypto';
import { compileKnowledge } from '../indexer/knowledge.ts';
import { packagePath, type Detail, type Registry } from '../indexer/sources.ts';
import { MARKET } from '../compass/official.ts';
import { npmArchiveFor } from '../compass/live-market.ts';
import type { Catalog, Package } from '../compass/types.ts';

// Only public catalog IDs. Never download archives or send a search term.
async function json(url:string, parent:AbortSignal, fetcher:typeof fetch, limit:number) {
  const signal=AbortSignal.any([parent,AbortSignal.timeout(15000)]);
  const res=await fetcher(url,{signal,credentials:'omit',redirect:'error'});
  if(!res.ok || !res.body || Number(res.headers.get('content-length'))>limit){
    await res.body?.cancel();
    throw Error('Unavailable metadata');
  }
  const reader=res.body.getReader();
  const decoder=new TextDecoder();
  let bytes=0, text='';
  try {
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.length;
      if(bytes>limit)throw Error('Metadata too large');
      text+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(text+decoder.decode());
  } finally { await reader.cancel().catch(()=>{}); }
}

async function declaration(p:Package,signal:AbortSignal,fetcher:typeof fetch):Promise<Detail>{
  const d=await json(MARKET+'/'+packagePath(p.id),signal,fetcher,1024*1024);
  if(d?.schema!==1 || d.name!==p.id || d.version!==p.version)throw Error('Wrong detail');
  const desc=d.describe;
  if(desc!==undefined){
    if(!desc || typeof desc!=='object'||Array.isArray(desc))throw Error('Bad declaration');
    const {tools=[],events=[]}=desc;
    if(!Array.isArray(tools)||tools.length>512||!tools.every(t=>typeof t?.name==='string'&&t.name.length>0&&
      t.name.length<=256&&typeof t.description==='string'&&t.description.length<=32768)||
      !Array.isArray(events)||events.length>512||!events.every(e=>typeof e?.type==='string'&&e.type.length<=256))
      throw Error('Bad tools/events');
  }
  if(new Set(desc?.tools?.map((t:{name:string})=>t.name)).size!==(desc?.tools?.length??0))throw Error('Ambiguous tool name');
  if(p.context.tools!==null && (desc?.tools?.length??0)!==p.context.tools)throw Error('Inconsistent tool count');
  return d;
}

async function supplement(p:Package,signal:AbortSignal,fetcher:typeof fetch,now:number){
  const known=p.knowledge?.version===p.version?p.knowledge:undefined;
  const prev=known?.schema===2?p.sync:undefined;
  const result={...p};
  if(p.knowledge && !known){
    result.tools=null;
    result.events=null;
  }
  let detail:Detail|undefined;
  let registry:Registry|undefined;
  let tools=prev?.detail??known?.detailRead??false, docs=prev?.docs??known?.docsRead??false;
  if(!tools){
    detail=await declaration(p,signal,fetcher).catch(()=>undefined);
    if(detail){
      tools=true;
      const desc=detail.describe;
      result.tools=desc ? (desc.tools??[]).map(({name,description})=>({name,description})) : null;
      result.events=desc ? (desc.events??[]).map(e=>e.type) : null;
      result.context={...p.context,tools:result.tools?.length??p.context.tools};
    }
  }
  if(!docs&&!signal.aborted){
    const r:Registry=await json('https://registry.npmjs.org/'+encodeURIComponent(p.id),signal,fetcher,4*1024*1024).catch(()=>null);
    if(r?.name===p.id && r.versions?.[p.version] && r['dist-tags']?.latest===p.version){
      registry=r;
      docs=true;
    }
  }
  const k=compileKnowledge(result,detail,registry);
  if(!detail && known){
    // A registry retry must not erase a previously validated tool schema.
    if(known.schema!==2){
      const old=known.actions.filter(a=>a.source==='summary'&&result.tools?.some(t=>t.name===a.tool));
      k.actions=[...old,...k.actions.filter(a=>!old.some(b=>b.tool===a.tool))];
    }else{
      k.contracts=known.contracts;
      k.notifications=known.notifications;
      k.actions=known.actions;
    }
  }
  if(!registry && known)k.hints=known.hints;
  k.detailRead=tools;
  k.docsRead=docs;
  k.fingerprint=createHash('sha256').update(JSON.stringify([p.id,p.version,result.tools,result.events,result.setup,result.os,{...k,fingerprint:undefined}])).digest('hex');
  result.knowledge=k;
  const failures=tools&&docs?0:Math.min((prev?.failures??0)+1,6);
  result.sync={detail:tools,docs,failures,retryAt:failures?now+Math.min(15*2**(failures-1),360)*60000:0};
  return result;
}

// Small immutable batches so panel and tools see the same revision, even during a slow refresh.
export async function syncKnowledge(catalog:Catalog,signal:AbortSignal,publish:(batch:Package[])=>Promise<void>,
  fetcher=fetch,clock=Date.now){
  const todo=catalog.packages.filter(p=>npmArchiveFor(p.id,p.version) &&
    (p.knowledge?.schema!==2 || p.knowledge.version!==p.version ||
      (!(p.knowledge.detailRead && p.knowledge.docsRead) && (!p.sync || !p.sync.retryAt || p.sync.retryAt<=clock()))));
  for(let i=0;i<todo.length&&!signal.aborted;i+=6){
    const batch:Package[]=[];
    for(let j=i;j<i+6&&!signal.aborted&&j<todo.length;j+=3){
      const results=await Promise.allSettled(todo.slice(j,j+3).map(p=>supplement(p,signal,fetcher,clock())));
      for(const r of results)if(r.status==='fulfilled')batch.push(r.value);
    }
    if(batch.length&&!signal.aborted)await publish(batch);
  }
}

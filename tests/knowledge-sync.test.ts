import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createMarketCache,MARKET} from '../src/compass/official.ts';
import {searchFields} from '../src/compass/catalog-index.ts';
import {syncKnowledge} from '../src/world/knowledge-sync.ts';
import type {Catalog,Package} from '../src/compass/types.ts';
const base:Catalog=JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
const name='@example/new-plugin';
const listing=(version:string)=>({version,kind:'world',description:'处理稿件'});
const detail=(version:string)=>({schema:1,name,version,describe:{tools:[{name:'proofread',description:'检查错别字和标点',summary:'自动校对中文稿件'}],events:[{type:'done'}]}});
const docs=(version:string)=>({name,versions:{[version]:{}},'dist-tags':{latest:version},readme:'## 功能\n- 专属文档提示信息'});
const row:Package={...base.packages[0],id:name,version:'1.0.0',knowledge:undefined,tools:null,events:null,context:{label:'未知',tools:null,chars:null}};
const catalog={...base,packages:[row]};
test('new listing becomes searchable in place, persists, upgrade drops old facts, removed package stays gone',async()=>{
  let now=Date.now(), version=row.version;
  const urls:string[]=[];
  const ac=new AbortController();
  const fetcher:typeof fetch=async (url,opts)=>{
    assert.equal(opts?.credentials,'omit');
    urls.push(String(url));
    if(String(url)===MARKET+'/index.json')return Response.json({schema:1,tags:{},official:{maintainers:[],githubOwners:[]}});
    if(String(url)===MARKET+'/catalog.json')return Response.json({schema:1,packages:version?{[name]:listing(version)}:{other:listing('1.0.0')}});
    if(String(url)===MARKET+'/packages/%40example__new-plugin.json')return Response.json(detail(version));
    assert.equal(String(url),'https://registry.npmjs.org/'+encodeURIComponent(name));
    return Response.json(docs(version));
  };
  let saved=base,work:Promise<void>|undefined;
  const start=()=>createMarketCache(base,ac.signal,fetcher,()=>now,{initial:saved,save:async c=>{saved=c},
    sync:(c,s,send)=>work=syncKnowledge(c,s,send,fetcher,()=>now)});
  let cache=start();
  const first=await cache.refresh();
  assert.equal(first.packages[0].tools,null);
  await work;
  const current=(await cache.view('peek',first.generatedAt)).catalog!;
  assert.equal(current,cache.get());
  assert.equal(saved,current);
  const p=current.packages[0];
  assert.match(searchFields(p).body,/自动校对中文稿件/);
  assert.doesNotMatch(searchFields(p).body,/专属文档提示信息/);
  assert.equal(p.knowledge?.hints.length,1);
  assert.deepEqual(p.events,['done']);
  assert.equal((await cache.view('peek',current.revision)).catalog,null);
  now+=60000;
  cache=start();
  await cache.refresh();await work;
  assert.equal(urls.length,6);
  assert.equal(cache.get().packages[0].tools?.length,1);
  version='2.0.0';now+=60000;
  assert.equal((await cache.refresh(true)).packages[0].knowledge,undefined);
  await work;
  assert.equal(cache.get().packages[0].knowledge?.version,version);
  version='';now+=60000;
  await cache.refresh(true);await work;
  assert.deepEqual(cache.get().packages.map(p=>p.id),['other']);
  ac.abort();
});
test('bad detail or registry retries independently, backoff preserves the other source',async()=>{
  for(const failDocs of [true,false]){
    let now=0,p=row,requests=0;
    const fetcher:typeof fetch=async url=>{
      requests++;
      const isDocs=String(url).includes('npmjs');
      return Response.json((isDocs?docs:detail)(isDocs===failDocs&&!now?'0.9.0':row.version));
    };
    const run=()=>syncKnowledge({...catalog,packages:[p]},new AbortController().signal,async batch=>{p=batch[0]},fetcher,()=>now);
    await run();await run();
    assert.equal(requests,2);
    assert.equal(p.tools===null,!failDocs);
    assert.equal(p.knowledge?.hints.length,failDocs?0:1);
    now=900001;
    await run();await run();
    assert.equal(requests,3);
    assert.equal(p.knowledge?.actions[0].source,'summary');
    assert.equal(p.knowledge?.hints.length,1);
  }
});
test('wrong name, malformed tools, oversized response and aborted work cannot introduce capabilities',async()=>{
  for(const bad of [{...detail(row.version),name:'fake'}, {...detail(row.version),describe:{tools:[null]}},'x'.repeat(1050000)]){
    await syncKnowledge(catalog,new AbortController().signal,async ([p])=>{
      assert.equal(p.tools,null);
      assert.equal(p.knowledge?.state,'unknown');
      assert.ok(p.sync?.retryAt);
    },async()=>Response.json(bad));
  }
  const ac=new AbortController();
  await syncKnowledge(catalog,ac.signal,async()=>assert.fail('aborted write'),async()=>{ac.abort();return Response.json(detail(row.version))});
});
test('an older in-flight batch cannot restore an upgraded or removed item',async()=>{
  const ac=new AbortController();
  let version='1.0.0', send!:(batch:Package[])=>Promise<void>;
  const cache=createMarketCache(base,ac.signal,async url=>Response.json(String(url).endsWith('/index.json')
    ?{schema:1,tags:{},official:{maintainers:[],githubOwners:[]}}:{schema:1,packages:{[name]:listing(version)}}),Date.now,
    {initial:base,save:async()=>{},sync:async(_,signal,publish)=>{
      send=publish;
      await new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}));
    }});
  await cache.refresh();
  const stale=send;
  version='2.0.0';
  await cache.refresh(true);
  await stale([row]);
  assert.equal(cache.get().packages[0].version,version);
  ac.abort();
});

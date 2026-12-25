import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import type {Catalog,Package,Platform} from '../src/compass/types.ts';
import {conversations} from '../src/compass/continuation.ts';
import {createMarketCache} from '../src/compass/official.ts';
const base:Catalog=JSON.parse(readFileSync('data/enhanced-catalog.json','utf8'));
const item={...base.packages[0],id:'cortico-world-orbit-log',name:'星轨记录',titles:['Orbit Diary','星軌記錄'],os:[],signals:[],tags:[],implicitWinOnly:false};
const run=(q:string,ps:Package[]=[item],os:Platform='darwin',args={})=>JSON.parse(conversations().run({...base,packages:ps},'扩展指南针，'+q,os,{gap:false,...args}));
test('lookup uses the complete framed title, locale or slug',()=>{
 for(const q of ['帮我找星轨记录这个扩展','请帮我查找「星軌記錄」这个插件','Orbit Diary','orbit_log','orbit-log','Orbit Log','帮我找'+item.id+'这个插件','Please find Orbit Diary extension']){
  const r=run(q);assert.equal(r.needs[0]?.candidates[0]?.id,item.id,q);assert.equal(r.action,'answer',q);
 }
});
test('one substitution needs a unique multiword title; no fuzzy IDs',()=>{
 const r=run('Orbit Diery');
 assert.equal(r.action,'review');assert.equal(r.needs[0].candidates[0].id,item.id);
 const other={...item,id:'cortico-world-beta',name:'另一个',titles:['Orbit Diory']};
 for(const q of ['Orbit Diery','cortico-world-orbit-lag','Never Seen','取消','不要帮我找星轨记录']){
  assert.deepEqual(run(q,[item,other]).needs.flatMap((n:any)=>n.candidates),[],q);
 }
});
test('OS, exclusions and must survive naming',()=>{
 for(const os of ['win32','linux','darwin'] as const){
  const r=run('Orbit Diary',[{...item,os:['win32']}],os);
  assert.equal(r.action==='answer',os==='win32');
 }
 assert.notEqual(run('Orbit Diary',[item],'linux',{must:['调用量子传送']}).action,'answer');
 assert(!JSON.stringify(run('帮我找星轨记录这个扩展，不要高权限',[{...item,tags:['unsafe']}])).includes(item.id));
});
test('offline, concurrent recovery, stale hint and removal',async()=>{
 let up=false,count=0,now=1000;
 const fetcher:typeof fetch=async url=>{
  count++;if(!up)throw Error('offline');
  return Response.json(String(url).endsWith('index.json')?{schema:1,tags:{},official:{maintainers:[],githubOwners:[]}}:
    {schema:1,packages:{[item.id]:{kind:'world',version:'1',locales:{en:{displayName:'Orbit Diary'}}}}});
 };
 const cache=createMarketCache(base,new AbortController().signal,fetcher,()=>now);
 await cache.tick();assert.equal(cache.get(),base);
 assert.equal((await cache.view('peek')).fresh,false);
 up=true;
 await Promise.all([cache.lookup(true),cache.lookup(true)]);
 assert.equal(count,4);assert.equal(cache.get().packages.length,1);
 assert.equal(run('Orbit Diary',cache.get().packages).action,'answer');
 await cache.lookup(true);assert.equal(count,4);
 now+=21600001;assert.equal((await cache.view('peek')).fresh,false);
});
test('bundled listing replay through the conversation entry and revised choice',()=>{
 const id='cortico-world-life-details';
 for(const q of ['生活细节','Life Details','帮我找生活细节这个扩展','Live Details','life-details',id]){
   const r=run(q,base.packages);
   assert.equal(r.action,q==='Live Details'?'review':'answer',q);
   assert.deepEqual(r.needs[0].candidates.map((c:Package)=>c.id),[id]);
 }
 const link=base.packages.find(p=>p.id==='cortico-world-coolink')!;
 const active={...link,signals:link.signals.filter(s=>s.label!=='已弃用')};
 assert.equal(run('CooLink',[active]).needs[0].candidates[0].id,link.id);
 const withdrawn=run('CooLink',base.packages);
 assert.equal(withdrawn.reason,'retired');
 assert.deepEqual(withdrawn.needs,[]);
 const s=conversations();
 const call=(q:string,args={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...args}));
 const a=call('扩展指南针，QQ');
 assert.equal(a.field,'purpose');
 const b=call('QQ 群聊接入',{resume:a.resume,purpose:'QQ 群聊接入'});
 assert.equal(b.field,'route');
 assert.equal(call('取消',{resume:b.resume}).action,'skip');
 assert.equal(call('OneBot 桥接',{resume:b.resume,route:'OneBot 桥接'}).action,'skip');
 const c=call('扩展指南针，QQ');
 assert.equal(call('改查生活细节',{resume:c.resume,revised:'帮我找生活细节这个扩展'}).needs[0].candidates[0].id,id);
});
test('negative-only, unknown names, conditional lookup and category framing',()=>{
 for(const q of ['不要生活细节','帮我找未知星轨这个扩展','不需要生活细节']){
   assert.deepEqual(run(q,base.packages).needs,[],q);
 }
 for(const q of ['帮我找生活细节这个扩展，不要高权限','帮我找生活细节这个扩展，必须离线']){
   const r=run(q,base.packages);
   assert.equal(r.action,'review');assert.equal(r.needs[0].candidates[0].id,'cortico-world-life-details');
 }
 assert.equal(run('帮我找QQ这个扩展',base.packages).field,'purpose');
});

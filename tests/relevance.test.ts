import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversations} from '../src/compass/continuation.ts';
import {checkIdea,searchCatalogGroups} from '../src/compass/search.ts';
import type {Catalog} from '../src/compass/types.ts';
const cat:Catalog=JSON.parse(readFileSync('data/enhanced-catalog.json','utf8'));
const ask=(q:string,extra={})=>JSON.parse(conversations().run(cat,'扩展指南针，'+q,'darwin',{gap:false,...extra}));
const ids=(r:any):string[]=>r.needs.flatMap((n:any)=>n.candidates.map((c:any)=>c.id));
const limits='，不要高权限，也不要非官方协议。';
test('negative filters cannot supply evidence for an unrelated goal',()=>{
 for(const term of ['量子奶茶验钞','陪看 B 站','陪我看B站']){
 const q='我想在 Mac 上'+term+limits;
 for(const extra of [{},{goal:term,must:['不要高权限','不要非官方协议']}]){
 const r=ask(q,extra);assert.deepEqual(ids(r),[],q);assert.equal(r.action,'unverified');
 }
 }
});
test('permitted capability survives exclusions without unrelated suggestions',()=>{
 const hits=ids(ask('我想在 Mac 上查天气'+limits));
 assert.ok(hits.length);
 for(const id of hits){
 const p=cat.packages.find(x=>x.id===id)!;
 assert.match(p.name+p.description,/天气|weather/i,id);
 assert.ok(!p.tags.some(t=>['unsafe','unofficial-api'].includes(t)));
 }
 assert.ok(ids(ask('帮我找个能陪看 B 站的插件'))[0]?.includes('bili'));
});
test('revised category prioritizes its title while retaining restrictions',()=>{
 for(const [title,id] of [['日历提醒','calendar-reminder'],['表情包管家','stickerbook']]){
 const s=conversations();
 const first=JSON.parse(s.run(cat,'扩展指南针，帮我找个叫星轨奶茶机的扩展','darwin',{gap:false}));
 const r=JSON.parse(s.run(cat,'扩展指南针，帮我找个叫星轨奶茶机的扩展','darwin',{gap:false,resume:first.resume,revised:'扩展指南针，换成'+title+'类的扩展，市场里有吗？'}));
 assert.equal(ids(r)[0],'cortico-world-'+id);
 }
 assert.ok(!ids(ask('换成陪看类的扩展，不要非官方协议')).includes('cortico-world-bili-video-pro'));
});
test('developer framing does not change the idea being compared',()=>{
 for(const idea of ['整理表情包','查天气','记录日程','日历提醒','扩展指南针']){
 const check=(q:string)=>checkIdea(cat,q,'darwin',5).candidates.map(p=>p.id);
 const expected=check(idea);assert.ok(expected.length);
 assert.deepEqual(check('扩展指南针，我想开发一个能'+idea+'的扩展，帮我查查有没有人在做。'),expected);
 }
});
test('constrained site and action form one web search',()=>{
 const web=(q:string)=>searchCatalogGroups(cat,q,{platform:'darwin',compatibleOnly:true}).flatMap(g=>g.hits.map(h=>h.item.id));
 assert.deepEqual(web('我想在 Mac 上陪看 B 站'+limits),[]);
 assert.ok(web('陪看 B 站').includes('cortico-world-bili-video-pro'));
});
test('homonym clarification retains only eligible listings without inferring capabilities',()=>{
 const r=ask('查天气，不要高权限，不要密钥');
 assert.equal(r.action,'review');
 assert.ok(ids(r).length);
 const weather=cat.packages.find(p=>p.name==='天气')!;
 const ps=[weather,{...weather,id:'test-requires-key',tags:['requires-key']},{...weather,id:'test-win',os:['win32']}];
 const result=JSON.parse(conversations().run({...cat,packages:ps},'扩展指南针，查天气，不要密钥','darwin',{gap:false}));
 assert.deepEqual(ids(result),[weather.id]);
 assert.equal(result.action,'review');
});

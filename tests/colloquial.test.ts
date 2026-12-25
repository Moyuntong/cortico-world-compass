import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {conversations} from '../src/compass/continuation.ts';
import type {Catalog} from '../src/compass/types.ts';
const base:Catalog=JSON.parse(readFileSync('data/enhanced-catalog.json','utf8'));
const pkg={...base.packages[0],id:'cortico-world-orbit-notes',name:'个人星图',titles:['Orbit Notes'],signals:[],os:[],implicitWinOnly:false,tags:[]};
const cat={...base,packages:[pkg]};
const run=(q:string,data:Catalog=cat,args={})=>JSON.parse(conversations().run(data,'扩展指南针，'+q,'darwin',{gap:false,...args}));
test('framed lookup preserves title boundaries and avoids incidental matches',()=>{
 for(const q of ['帮我找个人星图这个扩展','帮我找一个个人星图这个扩展','听说有个叫个人星图的，能帮我看看吗？','有个叫 Orbit Notes 的，市场里有吗？','Orbit Notes 是哪个呀？','能搜一下「Orbit Notes」吗','我记得好像叫 Orbit Notes，能查下吗','能帮我查一下个人星图这个插件吗？']){
  const r=run(q);assert.equal(r.needs[0]?.candidates[0]?.id,pkg.id,q);assert.equal(r.action,'answer',q);
 }
 for(const name of ['灯','云','个人','小屋的','个人星图 · 春']){
  assert.equal(run('帮我找'+name+'这个扩展',{...cat,packages:[{...pkg,name}]}).needs[0]?.candidates[0]?.id,pkg.id,name);
 }
 assert.notEqual(run('我有个人星图，想找一个算税的扩展').action,'answer');
});
test('unknown, near and negated mentions remain distinct',()=>{
 for(const q of ['有个叫星轨奶茶机的，市场有吗','帮我找个叫星轨奶茶机的扩展，市场里有吗？','不是要找个人星图，别查了']){
   assert.deepEqual(run(q,base).needs,[],q);
 }
 const r=run('有个叫 Orbit Nates 的插件，好像是记笔记的，能帮我找找吗？');
 assert.equal(r.action,'review');assert(r.approximate);
 assert.notEqual(run('个人星图，必须能导出飞行轨迹').action,'answer');
 assert.equal(run('个人星图，别推荐高权限',{...cat,packages:[{...pkg,tags:['unsafe']}]}).needs.length,0);
});
test('explain platform or retirement without recommending the listing',()=>{
 const mac=run('我用Mac，能用个人星图吗？',{...cat,packages:[{...pkg,os:['win32']}]});
 assert.equal(mac.reason,'platform');assert.deepEqual(mac.needs,[]);
 const old=run('能帮我查一下个人星图这个插件吗？',{...cat,packages:[{...pkg,signals:[{label:'已弃用',evidence:'deprecated',penalty:8}]}]});
 assert.equal(old.reason,'retired');assert.deepEqual(old.needs,[]);
});
test('free text purpose with must still asks route and keeps the condition',()=>{
 const s=conversations();
 const call=(q:string,args={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...args}));
 const first=call('扩展指南针，我想找个 QQ 的扩展');
 const next=call('我想让你进QQ群跟大家聊天',{resume:first.resume,purpose:'QQ 群聊接入',must:['能进 QQ 群聊']});
 assert.equal(next.field,'route');
 const last=call('我用 OneBot 桥接',{resume:next.resume,route:'OneBot 桥接'});
 assert.equal(last.needs[0]?.candidates[0].id,'cortico-world-qq');
 assert.equal(last.action,'review');
 const ask=call('扩展指南针，QQ');
 assert.equal(call('不要非官方协议',{resume:ask.resume,purpose:'QQ 群聊接入',must:['不要非官方协议']}).needs.some((n:any)=>n.candidates.some((x:any)=>x.id==='cortico-world-qq')),false);
});
test('explicit target change can recover from a stale search, bare cancel still stops',()=>{
 const s=conversations();
 const call=(q:string,args={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...args}));
 for(const q of ['不是这个，换成日历提醒吧','扩展指南针，日历提醒是哪个呀？','算了，先不弄QQ了，帮我找日历提醒这个插件']){
  const r=call('扩展指南针，有个叫星轨奶茶机的，市场里有吗？');
  assert.equal(call(q,{resume:r.resume}).needs[0]?.candidates[0]?.id,'cortico-world-calendar-reminder',q);
 }
 assert.equal(call('算了，别查了').action,'skip');
});
test('preserve 作 and punctuation and ask about exact homonyms',()=>{
 for(const name of ['作息','作品页','星图，日记']){
 const data={...cat,packages:[{...pkg,name}]};
 for(const q of ['听说有个叫'+name+'的，能帮我看看吗？','听朋友说有款叫做'+name+'的插件，能找到吗？']){
 assert.equal(run(q,data).needs[0]?.candidates[0]?.id,pkg.id,q);
 }}
 const other={...pkg,id:'cortico-world-beta'};
 const r=run('有没有一个叫个人星图的插件呀',{...cat,packages:[pkg,other]});
 assert.equal(r.action,'review');assert.equal(r.reason,'ambiguous');
 assert.deepEqual(r.needs[0].candidates.map((p:any)=>p.id),[pkg.id,other.id]);
});
test('a spoken purpose misfiled as a revision still asks for a route',()=>{
 for(const revised of [undefined,'找一个 QQ 的扩展，想让桌宠进 QQ 群跟大家聊天']){
 const s=conversations();
 const call=(q:string,a={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...a}));
 const q='扩展指南针，我想找个 QQ 的扩展';
 let r=call(q);
 if(revised)r=call(q,{resume:r.resume});
 r=call(revised?q:'我想让你进QQ群跟大家聊天',{resume:r.resume,revised});
 assert.equal(r.field,'route');
 r=call('我用 OneBot 桥接',{resume:r.resume});
 assert.equal(r.needs[0].candidates[0].id,'cortico-world-qq');
 }
});
test('manual refresh allows slow networks, normal startup stays bounded',async()=>{
 const {marketTimeout}=await import('../src/compass/official.ts');
 assert.equal(marketTimeout(false),10000);
 assert.equal(marketTimeout(true),45000);
});
test('route repeated in both fields does not overwrite the confirmed purpose',()=>{
 const s=conversations();
 const call=(q:string,a={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...a}));
 const first=call('扩展指南针，我想找个 QQ 的扩展');
 const second=call('QQ 群聊接入',{resume:first.resume,purpose:'QQ 群聊接入'});
 const route='OneBot 桥接';
 const last=call(route,{resume:second.resume,purpose:route,route});
 assert.equal(last.needs[0]?.candidates[0]?.id,'cortico-world-qq');
});
test('recognize a spoken route passed as purpose only, never a negated choice',()=>{
 for(const q of ['我用 OneBot 桥接','不要 OneBot 桥接']){
 const s=conversations();
 const call=(q:string,a={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...a}));
 const first=call('扩展指南针，我想找个 QQ 的扩展');
 const second=call('我想让你进QQ群跟大家聊天',{resume:first.resume,purpose:'QQ 群聊接入'});
 const last=call(q,{resume:second.resume,purpose:'OneBot 桥接'});
 assert.equal(last.needs[0]?.candidates[0]?.id==='cortico-world-qq',q.startsWith('我'));
 }
});
test('duplicating a broad category as a requirement still prompts for purpose',()=>{
 for(const q of ['我想找个 QQ 的扩展','QQ']){
 const s=conversations();
 const call=(q:string,a={})=>JSON.parse(s.run(base,q,'darwin',{gap:false,...a}));
 const first=call('扩展指南针，'+q,{must:['QQ']});
 assert.equal(first.field,'purpose');
 const second=call('我想让你进QQ群跟大家聊天',{resume:first.resume});
 assert.equal(second.field,'route');
 const last=call('我用 OneBot 桥接',{resume:second.resume,purpose:'OneBot 桥接'});
 assert.equal(last.needs[0]?.candidates[0]?.id,'cortico-world-qq');
 }
});

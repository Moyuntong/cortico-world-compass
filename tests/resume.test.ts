import {request} from '../src/compass/request.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {conversations} from '../src/compass/continuation.ts';
import type {Catalog,Package} from '../src/compass/types.ts';
const base:Catalog=JSON.parse(readFileSync('data/enhanced-catalog.json','utf8'));
const goal='绘制潮汐等高线',limit='导出等深图';
function pkg(description:string):Package{
 return {...base.packages[0],id:randomUUID(),name:randomUUID(),description,version:'1',knowledge:undefined,
   tools:[],tags:[],topics:[],group:null,setup:[],os:[],implicitWinOnly:false,signals:[],metadata:{}};
}
let now=0;
const session=conversations(()=>now);
const full=pkg(goal+'。'+limit);
const source={...base,packages:[full]};
const query='扩展指南针，'+goal;
function run(text=query,args:Record<string,unknown>={},cat=source,s=session){
 return JSON.parse(s.run(cat,text,'darwin',{gap:false,...args}));
}
test('previous constraints cannot disappear during a follow-up; no default context',()=>{
 const a=run(query+'，'+limit,{goal,must:[limit]});
 assert.equal(a.action,'review');
 assert.equal(a.needs[0].candidates[0].evidence.length,2);
 assert.equal(run('还要远程打印').action,'skip');
 assert.equal(run('还要远程打印',{resume:a.resume},source,conversations()).action,'skip');
 const b=run('还要远程打印',{resume:a.resume,must:['支持远程打印']});
 assert.equal(b.action,'review');
 const c=b.needs[0].candidates[0];
 assert(c.evidenceOnly);assert.equal(c.checkAgainstEvidence,undefined);
 assert.equal(c.mentions[0].condition,limit);
 assert.equal(run('行',{resume:a.resume}).action,'skip');
 assert.equal(run('算了',{resume:b.resume}).action,'skip');
 assert.equal(run('再找',{resume:b.resume}).action,'skip');
});
test('expiry, cancellation and stop invalidate continuation',()=>{
 const a=run();now+=300001;
 assert.equal(run('再找',{resume:a.resume}).action,'skip');
 const b=run();session.clear();
 assert.equal(run('再找',{resume:b.resume}).action,'skip');
});
test('a proposed paraphrase can retrieve but never certify an absent hard condition',()=>{
 const a=run(query,{goal:'绘制潮汐曲线',must:['导出航图']});
 assert.equal(a.action,'review');
 assert(a.needs[0].candidates[0].evidenceOnly);
 assert.equal(a.needs[0].candidates[0].checkAgainstEvidence,undefined);
});
test('same task, changed evidence and removed package',()=>{
 const a=run(query,{goal});
 assert.equal(a.action,'candidates');
 assert.equal(a.needs[0].candidates[0].evidenceOnly,false);
 for(const description of ['暂不支持'+goal,'未来计划支持'+goal,'仅限浏览，禁止'+goal,'不能'+goal,'只可预览，不提供'+goal]){
   const changed={...full,version:'2',description};
   const r=run(query,{goal},{...base,packages:[changed]});
   assert.notEqual(r.action,'candidates',description);
 }
 assert.equal(run('再试',{resume:a.resume},{...base,packages:[]}).action,'unverified');
});
test('a missing requested format and a forbidden platform cannot become direct matches',()=>{
 for(const suffix of ['必须支持'+randomUUID(),'并导出三维模型','只接受断网运行']){
  const r=run(query+'，'+suffix,{goal});
  assert(r.needs.every((g:any)=>g.candidates.every((c:any)=>c.evidenceOnly)));
 }
 const win={...full,os:['win32']};
 assert.equal(run(query,{goal},{...base,packages:[win]}).action,'unverified');
});
test('structured choices survive both steps without repeating the activation phrase',()=>{
 const a=run('推荐几个QQ扩展',{},base);
 assert.equal(a.field,'purpose');
 const b=run('QQ 群聊接入',{purpose:'QQ 群聊接入',resume:a.resume},base);
 assert.equal(b.field,'route');
 for(const route of b.options){
   const first=run('推荐几个QQ扩展',{},base);
   const second=run('QQ 群聊接入',{purpose:'QQ 群聊接入',resume:first.resume},base);
   const result=run(route,{route,resume:second.resume},base);
   assert(result.needs[0].candidates.length);
 }
});
test('other host roles cannot read or consume a pending choice',()=>{
 const a=run(query,{sessionRole:'A'});
 assert.equal(run('继续',{resume:a.resume,sessionRole:'B'}).action,'skip');
 assert.notEqual(run('继续',{resume:a.resume,sessionRole:'A'}).action,'skip');
});
test('positive controls and changing declarations: same unseen IDs, exact vs missing and withdrawn',()=>{
 for(let i=0;i<16;i++){
  const task='导出'+randomUUID().replaceAll('-','')+'坐标序列';
  const a=pkg(task);
  const check=(description:string,ask=task)=>run('扩展指南针，'+ask,{goal:task},{...base,packages:[{...a,description}]});
  assert.equal(check(task).needs[0].candidates[0].evidenceOnly,false);
  assert.notEqual(check('不支持'+task).action,'candidates');
  assert.notEqual(check('计划支持'+task).action,'candidates');
  assert.notEqual(check(task,task+'，必须离线操作').action,'candidates');
  assert.notEqual(check(task,task+'，必须提供数字签名').action,'candidates');
 }
});
test('status lookup cannot crowd out a same-version overview with the same nouns',()=>{
 const item=pkg('青岚水库与白石水库可以互调水量，并提供调度说明和历史记录归档查询');
 item.tools=[{name:'level',description:'查看青岚水库与白石水库水位'}];
 const task='查看青岚水库与白石水库水位';
 const out=run('扩展指南针，'+task,{goal:task},{...base,packages:[item]});
 const proof=out.needs[0].candidates[0].evidence;
 assert(proof.some((s:string)=>s.startsWith('level · ')));
 assert(proof.some((s:string)=>s.includes('互调水量')));
});
test('explicit revision replaces a stale constraint only in the authorized continuation',()=>{
 const first=run(query+'，还要自动发送',{goal,must:['自动发送']});
 const kept=run('再加一个条件',{resume:first.resume,must:[limit]});
 assert.equal(kept.needs[0].candidates[0].checkAgainstEvidence,undefined);
 const next=run('不用发送了，只需导出',{resume:kept.resume,revised:goal+'，'+limit,goal,must:[limit]});
 assert.equal(next.action,'review');
 assert(!JSON.stringify(next).includes('自动发送'));
 assert(next.needs[0].candidates[0].mentions.some((m:any)=>m.condition===limit));
 assert.equal(run('改口',{revised:goal}).action,'skip');
 assert.equal(run('反悔',{resume:kept.resume,revised:goal}).action,'skip');
});
test('a replacement can change the target without leaking the first task',()=>{
 const other=pkg('监测地下水位变化');
 const cat={...base,packages:[full,other]};
 const f=run(query,{goal,must:[limit]},cat);
 const r=run('改成监测地下水位变化',{resume:f.resume,revised:'监测地下水位变化'},cat);
 assert.equal(r.needs[0].candidates[0].id,other.id);
 assert(!JSON.stringify(r).includes(limit));
 assert.equal(run('算了',{resume:r.resume,revised:goal},cat).action,'skip');
});
test('desktop question retains every original purpose, including typed choices',()=>{
 const text='推荐几个QQ扩展';
 const a=run(text,{},base);
 const raw=JSON.parse(request(base,text,'darwin',{gap:false}));
 assert.equal(a.action,'ask');
 assert(a.options.length<=3);
 for(const option of raw.options){
  assert(a.options.includes(option)||a.question.includes(option));
  const r=run('我想要'+option,{purpose:option,resume:run(text,{},base).resume},base);
  assert(r.action==='ask'||r.needs.some((g:any)=>g.candidates.length));
 }
});
test('when citations tie, retain original details from the second sentence of an overview',()=>{
 const x=pkg('生成潮位曲线。传感器断电后，可以从上次的采样点继续记录。');
 x.tools=[{name:'status',description:'传感器断电后'}];
 const r=run('扩展指南针，生成潮位曲线，传感器断电后怎么办',{goal:'生成潮位曲线'},{...base,packages:[x]});
 assert(r.needs[0].candidates[0].evidence.some((s:string)=>s.includes('继续记录')));
});
test('receipt preserves original user phrasing over inferred goal and omits checkAgainstEvidence',()=>{
 const sticker=pkg('按内容哈希自动维护的表情包库，表情包加进来、换了文件名、旧图被删掉，都能自己认回来');
 const ask='帮我找个能按内容识别改过文件名的表情包的扩展，不是让你帮我搜网页';
 const r=run(ask,{
  goal:'找一个能按图片内容识别并修改文件名的扩展，用于表情包文件',
  must:['按内容识别','修改文件名','表情包'],
 },{...base,packages:[sticker]});
 assert.equal(r.action,'review');
 assert(r.needs[0].need.includes('改过文件名的表情包'));
 assert(!r.needs[0].need.includes('修改文件名'));
 assert.equal(r.needs[0].candidates[0].id,sticker.id);
 assert.equal(r.needs[0].candidates[0].checkAgainstEvidence,undefined);
 assert(r.instruction.includes('不承诺或暗示代装'));
 assert(r.instruction.includes('严禁编造否定结论'));
 const reverse='帮我找个能根据图片内容批量修改文件名的扩展';
 const rev=run(reverse,{
  goal:'找一个能根据图片内容批量修改文件名的扩展',
  must:['按内容识别','修改文件名'],
 },{...base,packages:[sticker]});
 assert(rev.needs[0].need.includes('批量修改文件名'));
 assert.equal(rev.needs[0].candidates[0].evidenceOnly,true);
});
test('revision phrased with leading 算了 still executes revised search instead of cancelling',()=>{
 const first=run('扩展指南针，帮我找个定时提醒的扩展，必须能发微信通知',{goal:'定时提醒',must:['微信通知']});
 assert.notEqual(first.action,'skip');
 const r=run('算了，不用发微信通知了，只要桌面弹窗提醒就行。',{
  resume:first.resume,
  revised:'找一个定时提醒的扩展，必须能桌面弹窗提醒，不再要求发微信通知。',
  goal:'定时提醒，桌面弹窗提醒',
  must:['桌面弹窗提醒'],
 });
 assert.notEqual(r.action,'skip');
 assert(!JSON.stringify(r).includes('微信通知'));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import type {Catalog,Package} from '../src/compass/types.ts';
import {request} from '../src/compass/request.ts';
const base:Catalog=JSON.parse(readFileSync('data/enhanced-catalog.json','utf8'));
function make(description:string):Package{
 return {...base.packages[0],id:randomUUID(),name:randomUUID(),description,version:'1',knowledge:undefined,
   tools:[],tags:[],topics:[],group:null,setup:[],os:[],implicitWinOnly:false,signals:[],metadata:{}};
}
const plain=make('测绘冰川裂隙分布');
const extra=make('测绘冰川裂隙分布。可以导出矢量图');
const noise=make('导出矢量图。生成火山灰地图');
const cat={...base,packages:[plain,extra,noise]};
const goal='测绘冰川裂隙分布',limit='导出矢量图';
const q='扩展指南针，我原来用它生成火山灰地图，现在要测绘冰川裂隙分布，导出矢量图';
function run(fields:Record<string,unknown>={},query=q,data=cat){
 return JSON.parse(request(data,query,'darwin',{gap:false,...fields}));
}
test('the same fragment can be background, material or unresolved; rank by task first',()=>{
 const a=run({goal,background:['生成火山灰地图',limit]});
 const b=run({goal,must:[limit],background:['生成火山灰地图']});
 const c=run({goal,uncertain:limit});
 assert.equal(a.action,'partial');assert.equal(a.needs[0].candidates[0].evidenceOnly,true);assert.equal(b.action,'review');
 assert.equal(c.action,'clarify');assert(c.question.includes(limit));assert.deepEqual(c.needs,[]);
 assert.equal(b.needs[0].candidates[0].id,extra.id);
 assert.equal(b.needs[0].candidates[1].id,plain.id);
 assert.deepEqual(b.needs[0].candidates[1].unverified,[limit]);
 assert(!JSON.stringify(a).includes(noise.id));
 assert.equal(run({goal,uncertain:limit,direct:true}).action,'unverified');
 assert.equal(run({goal,must:['自动检测头戴设备']}).action,'review');
 assert.equal(run({goal,background:[goal]}).action,'invalid');
 assert.equal(run({goal,must:[limit],background:[limit]}).action,'invalid');
});
test('stale, unsupported and unavailable evidence is not promised',()=>{
 const bad=make('不支持测绘冰川裂隙分布');
 const stale={...plain,knowledge:{...base.packages[0].knowledge!,version:'0'}};
 const hidden={...extra,os:['win32']};
 const missing={...cat,packages:[bad,stale,hidden,noise]};
 assert.equal(run({goal},q,missing).action,'unverified');
 const one={...cat,packages:[plain]};
 assert.deepEqual(run({goal,must:[limit]},q,one).needs[0].candidates[0].unverified,[limit]);
 const updated={...plain,version:'2',description:'绘制树木年轮'};
 assert.equal(run({goal},q,{...one,packages:[updated]}).action,'unverified');
 assert.equal(run({goal},q,{...one,packages:[]}).action,'unverified');
});
test('prompt is not authorization to monitor, query refusals or treat quotations as requests',()=>{
 for(const text of [goal,'我在研究扩展指南针','我想让你'+goal,'扩展指南针，'+goal+'，算了','扩展指南针，别推荐插件了','帮我翻译：“扩展指南针，'+goal+'”','扩展指南针，翻译一下这段话']){
   for(const gap of [true,false])assert.equal(run({gap},text).action,'skip',text);
 }
 assert.equal(run({},'扩展指南针').action,'clarify');
 assert.equal(run({goal},'帮我找个能'+goal+'的扩展').action,'candidates');
 assert.equal(run({goal,gap:true},'帮我找个能'+goal+'的扩展').action,'candidates');
 assert.equal(run({goal},'帮我找个能'+goal+'的扩展').needs[0].candidates.length,2);
});
test('caller cannot hide a platform or setup restriction by declaring it background',()=>{
 for(const m of ['Windows','不要高权限','不要密钥']){
   const result=run({goal,background:[m]},q+'，'+m);
   assert.equal(result.action,'clarify',m);
 }
});
test('separate tasks and short names retain their legacy paths',()=>{
 const answer=run({needs:['微信','QQ']},'扩展指南针，接入微信和QQ',base);
 assert.equal(answer.needs.length,2);
 assert.ok(typeof answer.multiStepNote==='string'&&answer.multiStepNote.includes('自动串联'));
 assert.equal(run({},'扩展指南针，QQ',base).action,'ask');
});
test('quiet calls do not touch even a lazy market and exact state is reused',()=>{
 let reads=0;
 const load=()=>{reads++;return cat};
 for(const input of ['刚听完一首歌','我想测绘冰川裂隙分布','扩展指南针，取消','帮我翻译这句话：找个扩展']){
   assert.equal(JSON.parse(request(load,input,'darwin',{gap:false})).action,'skip');
 }
 assert.equal(reads,0);
 assert.equal(run({goal,ready:[goal]}).action,'reuse');
 assert.equal(run({goal,blocked:[goal]}).action,'repair');
 assert.equal(run({goal,local:()=>plain.version}).needs[0].candidates[0].local.includes('已安装'),true);
});
test('matching an operation cannot certify an unrelated object or destination',()=>{
 for(const suffix of ['月球环形山','NimbusX']){
  const g=goal+suffix;
  const x=run({goal:g},'扩展指南针，'+g);
  assert.equal(x.action,'partial');
  assert(x.needs[0].candidates.every((c:any)=>c.missingEvidence.length));
 }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {compileKnowledge} from '../src/indexer/knowledge.ts';
import {syncKnowledge} from '../src/world/knowledge-sync.ts';
import {capabilities} from '../src/compass/capabilities.ts';
import {dialogue} from '../src/compass/dialogue.ts';
import {operationChoices} from '../src/compass/completion.ts';
import {mergeLiveMarket} from '../src/compass/live-market.ts';
import type {Catalog,Package} from '../src/compass/types.ts';
const base:Catalog=JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
const id='@lab/strata',version='4.2.0';
const item:Package={...base.packages[0],id,version,name:'临时工作站',description:'记录采样结果。不支持远程操控水闸。',
 topics:[],tags:[],setup:[],group:null,os:[],signals:[],implicitWinOnly:false,tools:null,events:null,
 context:{label:'',chars:null,tools:null},knowledge:undefined};
const sample={name:'measure',description:'Inspect a sediment sample.',tags:['read'],
 summary:{zh:'推算沉积物的粒径分布',en:'Calculate sediment grain distribution'},
 parameters:{properties:{specimen:{type:'string',default:'PRIVATE VALUE'},depth:{type:'number'}},required:['specimen']}};
const tools=[...Array.from({length:16},(_,i)=>({name:'probe'+i,description:'查看当前的传感读数'})),sample];
const detail={name:id,schema:1,version,describe:{tools,events:[{type:'lab.end',description:{zh:'采样仪器完成自检'}}]}};
const docs={name:id,versions:{[version]:{}},'dist-tags':{latest:version},readme:'## 功能\n- 生成化石三维模型\n- 推算月面重力变化\n## 计划\n- 自动检测天气变化'};
async function run(p:Package,fetcher:typeof fetch,now=0){
 const batches:Package[]=[];
 await syncKnowledge({...base,packages:[p]},new AbortController().signal,async b=>{batches.push(...b)},fetcher,()=>now);
 return batches;
}
test('partial profile retries only missing evidence, independent of query, without duplicate fetches',async()=>{
 const p={...item,knowledge:compileKnowledge(item,null,docs)};
 let n=0;
 const fetcher:typeof fetch=async url=>{
   assert(!String(url).includes('npmjs'));
   return Response.json(++n===1?{...detail,version:'9'}:detail);
 };
 const [failed]=await run(p,fetcher);
 assert.equal(failed.knowledge?.hints.length,2);
 assert.equal(failed.knowledge?.detailRead,false);
 assert.equal((await run(failed,fetcher,100)).length,0);
 const [ok]=await run(failed,fetcher,900001);
 assert.equal(ok.knowledge?.actions.length,17);
 assert.equal(ok.knowledge?.hints.length,2);
 assert.equal(ok.knowledge?.notifications?.[0].event,'lab.end');
 assert.equal(ok.knowledge?.limitations?.[0].source,'作者简介');
 const c=ok.knowledge?.contracts?.at(-1);
 assert.deepEqual(c?.inputs,[{name:'specimen',type:'string',required:true},{name:'depth',type:'number',required:false}]);
 assert.deepEqual(c?.effects,['read']);
 assert(!JSON.stringify(ok).includes('PRIVATE VALUE'));
 for(const q of ['推算沉积物的粒径分布','sediment grain distribution']){
  const r=capabilities([ok],q)[0];assert.equal(r.item.id,id);assert.match(r.evidence[0],/specimen/);
 }
 for(const q of ['生成化石三维模型','远程操控水闸','采样仪器完成自检','自动检测天气变化'])assert.equal(capabilities([ok],q).length,0,q);
 assert.equal((await run(ok,fetcher,99999999)).length,0);
 assert.equal(n,2);
});
test('a docs-only retry keeps inputs and does not promote README claims',async()=>{
 const [a]=await run(item,async url=>String(url).includes('npmjs')?Response.json({}):Response.json(detail));
 const [b]=await run(a,async url=>{assert(String(url).includes('npmjs'));return Response.json(docs)},900001);
 assert.deepEqual(b.knowledge?.contracts,a.knowledge?.contracts);
 assert.deepEqual(b.knowledge?.notifications,a.knowledge?.notifications);
 assert.equal(b.knowledge?.hints.length,2);
 assert.notEqual(a.knowledge?.fingerprint,b.knowledge?.fingerprint);
});
test('a changed schema, duplicate name, or changed listing cannot reuse stale facts',async()=>{
 const [p]=await run(item,async url=>Response.json(String(url).includes('npmjs')?docs:detail));
 const changed={...sample,parameters:{properties:{mineral:{type:'string'}}}};
 const d={...detail,describe:{tools:[changed]}};
 const a=compileKnowledge(p,detail,docs);
 assert.notEqual(compileKnowledge(p,d,docs,a).fingerprint,a.fingerprint);
 const [bad]=await run(item,async()=>Response.json({...detail,describe:{tools:[sample,sample]}}));
 assert.equal(bad.tools,null);
 const hit={name:id,version,description:p.description,links:{},installed:false,dependents:0,downloads:{},summary:{tools:0}};
 const live=mergeLiveMarket([{hits:[hit]}],{...base,packages:[p]},new Date()).packages[0];
 assert.equal(live.knowledge,undefined);
 assert.equal(live.tools,null);
});
test('new names and different author input descriptions lead to recoverable followups',()=>{
 const pair=['通过海底声呐测算沉积层厚度','通过钻探岩芯测算沉积层厚度'].map((description,i)=>{
   const p={...item,id:'new-'+i,description:'',tools:[{name:'inspect',description}]};
   return {...p,knowledge:compileKnowledge(p)};
 });
 const ask=(route?:string)=>JSON.parse(dialogue({...base,packages:pair},'我需要测算沉积层厚度','darwin',{gap:true,route}));
 const a=ask();
 assert.equal(a.action,'ask');
 assert.equal(a.options.length,2);
 for(const route of a.options)assert.equal(ask(route).needs[0].candidates[0].id,pair.find(p=>p.tools[0].description===route)?.id);
});
test('similar input methods do not crowd out distinct evidence',()=>{
 const labels=['读取高空航拍的影像','读取高空航拍的影像文件','读取高空航拍的影像数据','读取高空航拍的影像资料','从地面测站导入观测值'];
 const rows=labels.map((text,i)=>({item:{...item,id:'test-'+i,knowledge:{...compileKnowledge(item),actions:[{tool:'x',source:'tool',text}]}},missing:[],evidence:[{excerpt:'x',source:'工具声明'}]}));
 const options=operationChoices(rows as unknown as Parameters<typeof operationChoices>[0]);
 assert.equal(options.length,4);
 assert.equal(options[0].label,labels[0]);
 assert(options.some(o=>o.label===labels.at(-1)));
});
test('a conversational fragment in an unrelated manual does not override a reformulated task',()=>{
 const entries=['把桌面上的资料放在一边时不要遮住窗口','按底片编号批量修复胶片划痕'].map((description,i)=>{
   const p={...item,id:'trial-'+i,description:'',tools:[{name:'restore',description}]};
   return {...p,knowledge:compileKnowledge(p)};
 });
 const raw=dialogue({...base,packages:entries},'帮我把桌面上的资料放在一边的那批老照片修一修','darwin',{gap:true,needs:['批量修复胶片划痕']});
 assert(!raw.includes('trial-0'));
});
test('large parameter lists are bounded and omitted fields do not appear as an exhaustive answer',()=>{
 const params={properties:Object.fromEntries(Array.from({length:80},(_,i)=>['key'+i,{type:'string'}])),required:['key77']};
 const p={...item,tools:[sample]};
 const k=compileKnowledge(p,{...detail,describe:{tools:[{...sample,parameters:params}]}});
 assert.equal(k.contracts?.[0].inputs?.length,48);
 assert(k.contracts?.[0].truncated);
 assert.doesNotMatch(capabilities([{...p,knowledge:k}],'沉积物的粒径分布')[0].evidence[0],/必填/);
});
test('a failed refresh of a mismatched profile cannot relabel old declarations with the new version',async()=>{
 const old={...item,tools:[sample]};
 const [p]=await run({...old,version:'5.0.0',knowledge:compileKnowledge(old,detail,docs)},async()=>Response.json(detail));
 assert.equal(p.tools,null);
 assert.equal(p.knowledge?.state,'unknown');
 assert.equal(p.knowledge?.contracts?.length,0);
 assert.equal(capabilities([p],'沉积物的粒径分布').length,0);
});

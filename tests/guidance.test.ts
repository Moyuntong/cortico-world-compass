import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import world from '../src/world/index.ts';
import {dialogue} from '../src/compass/dialogue.ts';
import type {Catalog} from '../src/compass/types.ts';

test('host can render concise capability-gap guidance without panel interaction or private state',async()=>{
  const instance=world.create({} as Parameters<typeof world.create>[0]);
  assert.deepEqual(await instance.envPromptVars(),{});
  const docs=instance.webUi?.()?.promptDocs?.filter(doc=>doc.role==='envPrompt');
  assert.equal(docs?.length,1);
  const text=await readFile(docs![0].path,'utf8');
  assert.ok(text.length<220);
  assert.match(text,/compass_recommend\(gap=true\)/);
  assert.match(text,/替代/);
  assert.match(text,/拒绝/);
  assert.doesNotMatch(text,/时间轴|织忆|cortico-world-|\.md|\{\{/);
});

test('retain the requested mode in paraphrases without assuming a static substitute is sufficient',async()=>{
  const base:Catalog=JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
  const make=(id:string,description:string)=>({...base.packages[0],id,name:id,description,tools:[],knowledge:undefined,
    tags:[],signals:[],setup:[],group:null,topics:[],os:[],implicitWinOnly:false,metadata:{}});
  const data={...base,packages:[make('plain','将温室读数整理为文档'),make('interactive','拖动曲线回看每小时的温室读数')]};
  const query='我想拖动曲线回看温室读数';
  for (const q of [query,'能不能通过拖动曲线回看每小时的读数']){
    const r=JSON.parse(dialogue(data,q,'darwin',{gap:true}));
    assert.deepEqual(r.needs.flatMap((n:any)=>n.candidates.map((p:any)=>p.id)),['interactive']);
  }
  assert.equal(JSON.parse(dialogue(data,query+'，别推荐插件','darwin',{gap:true})).action,'skip');
});

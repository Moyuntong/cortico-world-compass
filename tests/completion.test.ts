import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dialogue} from '../src/compass/dialogue.ts';
import {candidateVersions} from '../src/world/installed.ts';
import {MAX_RECEIPT_CHARS} from '../src/compass/chat.ts';
import type {Catalog} from '../src/compass/types.ts';
const data:Catalog=JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
const task='我想把 QQ 群里的语音转成文字';
function run(q:string,params:Parameters<typeof dialogue>[3]={}){
  const raw=dialogue(data,q,'darwin',{gap:true,...params});
  assert.ok(raw.length<=MAX_RECEIPT_CHARS);
  assert.ok(!raw.includes('not-related-secret'));
  return JSON.parse(raw);
}
test('do not search for a working step or replace a broken connection',()=>{
  assert.equal(run(task,{ready:['QQ','语音转写']}).action,'reuse');
  assert.equal(run('我想接入 QQ',{ready:['QQ'],blocked:['QQ']}).action,'repair');
  const r=run(task,{ready:['QQ'],blocked:['定时提醒'],needs:['QQ 群聊接入','语音转写','定时提醒']});
  assert.equal(r.needs[0].state,'ready');
  assert.equal(r.needs[2].state,'blocked');
  assert.deepEqual(r.needs[0].candidates,[]);
  assert.deepEqual(r.needs[2].candidates,[]);
  assert.equal(r.needs[1].candidates[0].id,'cortico-world-local-voice-studio');
  assert.match(r.needs[1].candidates[0].evidence[0],/已经收到/);
  assert.match(r.scope,/不证明能自动串联/);
});
test('prefer existing same-version evidence and never infer runtime health from disk',async()=>{
  const id='cortico-world-qqbot';
  const pkg=data.packages.find(p=>p.id===id)!;
  const dir=await mkdtemp(join(tmpdir(),'compass-local-'));
  const path=join(dir,'node_modules',id);
  try{
    await mkdir(path,{recursive:true});
    await writeFile(join(path,'package.json'),JSON.stringify({name:id,version:pkg.version}));
    const load=()=>candidateVersions(dir,()=>[id,'not-related-secret']);
    assert.equal(load()('../package.json'),undefined);
    const r=run('我想接入微信和QQ',{local:load(),ready:['微信']});
    assert.equal(r.needs[1].candidates[0].id,id);
    assert.match(r.needs[1].candidates[0].local,/先核对是否启用/);
    await writeFile(join(path,'package.json'),JSON.stringify({name:id,version:'9.9.9'}));
    assert.match(run('我想接入微信和QQ',{local:load()}).needs[1].candidates[0].local,/其他版本/);
    assert.equal(candidateVersions(dir,()=>{throw Error('not available')})(id),undefined);
  }finally{await rm(dir,{recursive:true,force:true})}
});
test('same operation, different inputs, no secondary-topic detour',()=>{
  const q='我想把声音变成文字';
  const needs=['语音转文字'];
  const result=run(q,{needs});
  assert.equal(result.field,'route');
  assert.ok(!result.options.includes('语音合成'));
  for(const [input,id] of [['麦克风','cortico-world-asr'],['收到','cortico-world-local-voice-studio']]){
    const route=result.options.find((s:string)=>s.includes(input));
    assert.ok(route);
    assert.equal(run(q,{needs,route}).needs[0].candidates[0].id,id);
  }
  assert.equal(run(q,{needs,route:'过期的选项'}).action,'unverified');
});
test('casual conversation is not a tool gap, even with a forced call',()=>{
  for(const q of ['今天我想你了','我想你了','今天我想吃火锅','我今天在群里发了语音','我想聊聊天','帮我翻译一下这段话：我需要一个插件'])assert.equal(run(q).action,'skip',q);
});

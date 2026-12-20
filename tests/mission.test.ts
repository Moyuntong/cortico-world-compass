import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chatReceipt, MAX_RECEIPT_CHARS } from '../src/compass/chat.ts';
import { assemble, budget, handoff, mission, taskGroups } from '../src/compass/mission.ts';
import { previewOrder, rankingDue, RANKING_INTERVAL_MS } from '../src/compass/ranking-issue.ts';
import { searchCatalogGroups } from '../src/compass/search.ts';
import type { Catalog } from '../src/compass/types.ts';
const data: Catalog = JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
const query = '我想把 QQ 群里的语音转成文字';
const find = (q: string) => searchCatalogGroups(data,q,{platform:'darwin',compatibleOnly:true});
const groups = taskGroups(find('QQ 群聊和语音转写'));
const rows = mission(groups,'darwin',new Map(),new Map());

test('one task can contain two independently evidenced capabilities',()=>{
  assert.deepEqual(taskGroups(find(query)).map(g=>g.term),['QQ 群聊接入','语音转写']);
  assert.equal(taskGroups(find('cortico-world-qq')).length,1);
});
test('shared candidates count once and lighter plans can choose separate packages',()=>{
  const few = new Set(assemble(rows,'few',new Map()).values());
  const light = new Set(assemble(rows,'light',new Map()).values());
  assert.equal(few.size,1);
  const cost = (ids:Set<string>)=>[...ids].reduce((n,id)=>n+budget(data.packages.find(p=>p.id===id)!)!,0);
  assert.ok(cost(light) <= cost(few));
  assert.ok(rows.every(r=>r.choices.some(h=>light.has(h.item.id))));
  assert.equal(budget({...data.packages[0],context:{...data.packages[0].context,toolTokens:-1}}),null);
});
test('already installed versions are preferred, without exposing inventory in handoff',()=>{
  const local = rows[0].choices.at(-1)!.item;
  const picks = mission(groups,'darwin',new Map([[local.id,local.version],['private-test','1']]),new Map());
  assert.equal(picks[0].selected?.item.id,local.id);
  const message = handoff(query,'macOS',picks);
  assert.ok(message.includes(local.id) && !message.includes('private-test'));
});
test('partial evidence, fallback games and incompatible platforms do not fill gaps',()=>{
  const [g] = groups;
  const h = g.hits[0];
  const split = [{...g,hits:[{...h,missing:['x']},{...h,fallbackGame:'x'},{...h,item:{...h.item,os:['win32']}}]}];
  assert.equal(mission(split,'darwin',new Map(),new Map())[0].selected,undefined);
});
test('gap tool handles a task with no mention of the marketplace and declines unsupported guesses',()=>{
  const reply = chatReceipt(data,'compass_recommend',query,'darwin',true,undefined,true);
  assert.ok(reply.length <= MAX_RECEIPT_CHARS);
  const parsed = JSON.parse(reply);
  assert.ok(parsed.scope.includes('已有') || parsed.scope.includes('当前可用'));
  assert.equal(parsed.needs.length,2);
  for (const row of parsed.needs) {
    assert.equal(row.candidates.length,1);
    assert.match(row.candidates[0].evidence[0],/工具声明/);
  }
  const miss = chatReceipt(data,'compass_recommend','cortico-world-nosuchxyz123','darwin',true,undefined,true);
  assert.equal(JSON.parse(miss).needs[0].candidates.length,0);
});
test('unranked preview orders known metrics ahead of unknowns, including true zero',()=>{
  const list = [null,0,64].map((downloads,i)=>({...data.packages[i],score:{...data.packages[i].score,downloads}}));
  assert.deepEqual(list.sort(previewOrder('hot')).map(p=>p.score.downloads),[64,0,null]);
});
test('ranking retries interrupted first loads without throttling the next panel',()=>{
  const now = Date.now();
  assert.equal(rankingDue(now,undefined),true);
  assert.equal(rankingDue(now,now-1000),false);
  assert.equal(rankingDue(now,undefined,{source:'catalog',catalog:data,publishedAt:now-100}),false);
  assert.equal(rankingDue(now,undefined,{source:'catalog',catalog:data,publishedAt:now-RANKING_INTERVAL_MS}),true);
});
test('a new tool can supply evidence without a topic vocabulary change',()=>{
  const sample = {...data,packages:[{...data.packages[0],id:'cortico-world-new',name:'Example',description:'',os:[],signals:[],implicitWinOnly:false,
    tools:[{name:'cloud_shape_measure',description:'测量云层的厚度。'}]}]};
  const run = (q:string)=>JSON.parse(chatReceipt(sample,'compass_recommend',q,'darwin',true,undefined,true)).needs[0].candidates;
  assert.equal(run('测量云层的厚度')[0].id,'cortico-world-new');
  assert.equal(run('cloud_shape_measure')[0].id,'cortico-world-new');
  assert.equal(run('测量云层').length,0);
});

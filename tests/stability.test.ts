import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile,rm,writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { catalogStore } from '../src/world/catalog-store.ts';
import { createMarketCache } from '../src/compass/official.ts';
import { checkedRanking,rankingDue } from '../src/compass/ranking-issue.ts';
import type { Catalog } from '../src/compass/types.ts';
const data:Catalog=JSON.parse(await readFile(new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
const now=Date.parse('2026-12-12T23:59:00Z');
const base:Catalog={...data,source:'host',generatedAt:new Date(now).toISOString(),packages:data.packages.slice(0,2)
  .map((p,i)=>({...p,score:{...p.score,downloads:i?10:100}}))};

test('refresh never fills fresh point data with previous host counts, even on the same UTC day',()=>{
  const [a,b]=base.packages.map(p=>p.id);
  assert.equal(checkedRanking(base,'hot',now,{[b]:100}),null);
  assert.equal(checkedRanking(base,'hot',now,{[b]:100},{[a]:10}),null);
  const issue=checkedRanking(base,'hot',now,{[a]:0,[b]:100})!;
  assert.deepEqual(issue.catalog.packages.map(p=>p.score.downloads),[0,100]);
  assert.equal(rankingDue(now+61_000,undefined,issue),true);
  assert.equal(checkedRanking(base,'hot',now,{}, {[a]:10,[b]:100})?.source,'registry');
});
test('shared view survives offline restart; corrupted, obsolete and aborted writes cannot replace good data',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'compass-test-'));
  try {
    const store=catalogStore(dir,base);
    const ac=new AbortController();
    const snapshot={...base,source:'official' as const};
    await store.write(snapshot,ac.signal);
    const stopped=AbortSignal.abort();
    await store.write({...snapshot,packages:[snapshot.packages[0]]},stopped);
    const initial=await store.read();
    assert.deepEqual(initial,snapshot);
    const cache=createMarketCache(base,ac.signal,async()=>{throw Error('offline')},()=>now,{initial,save:c=>store.write(c,ac.signal)});
    const panel=await cache.view('check');
    assert.equal(panel.catalog,cache.get());
    assert.equal(panel.fresh,false);
    assert.equal((await cache.view('peek',initial.generatedAt)).catalog,null);
    assert.equal(await cache.forUpdates(),null);
    const next={...base,universe:999};
    assert.equal(await catalogStore(dir,next).read(),next);
    await writeFile(join(dir,'compass-market-v1.json'),'{');
    assert.equal(await store.read(),base);
  } finally {await rm(dir,{force:true,recursive:true})}
});
test('late response after lifecycle abort never replaces visible catalog',async()=>{
  const ac=new AbortController();
  const cache=createMarketCache(base,ac.signal,async url=>{
    await Promise.resolve();
    return Response.json(String(url).endsWith('index.json')?{schema:1,tags:{},official:{maintainers:[],githubOwners:[]}}:
      {schema:1,packages:{demo:{version:'1.0.0',kind:'world'}}});
  });
  const read=cache.refresh();
  ac.abort();
  assert.equal(await read,base);
  assert.equal(cache.get(),base);
});

// Enrich the existing snapshot without changing its date, package list or release history.
import {readFile,rename,writeFile} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {compileKnowledge} from './knowledge.ts';
import {packagePath} from './sources.ts';
import {MARKET} from '../compass/official.ts';
import type {Catalog} from '../compass/types.ts';
async function cached(url:string) {
  const key=createHash('sha256').update(url).digest('hex');
  try{return JSON.parse(await readFile(new URL('../../.cache/'+key+'.json',import.meta.url),'utf8')).body}
  catch{return null}
}
const path=new URL('../../data/enhanced-catalog.json',import.meta.url);
const data:Catalog=JSON.parse(await readFile(path,'utf8'));
let retained=0;
for(const p of data.packages){
  const d=await cached(MARKET+'/'+packagePath(p.id));
  const r=await cached('https://registry.npmjs.org/'+encodeURIComponent(p.id));
  const k=compileKnowledge(p,d,r,p.knowledge);
  // This command enriches an unchanged snapshot. Cache misses are not deletions.
  const old=p.knowledge;
  if(k===old)retained++;
  else if(old?.version===p.version){
    if(!k.detailRead){
      const names=new Set(p.tools?.map(t=>t.name));
      const keep=old.actions.filter(a=>a.source==='summary' && names.has(a.tool));
      k.actions=[...keep,...k.actions.filter(a=>!keep.some(b=>b.tool===a.tool))];
      if(old.schema===2){
        k.contracts=old.contracts;
        k.notifications=old.notifications;
        k.detailRead=old.detailRead;
      }
    }
    if(!k.docsRead){k.hints=old.hints;k.docsRead=old.docsRead}
  }
  p.knowledge=k;
}
const count=(check:(p:Catalog['packages'][number])=>unknown)=>data.packages.filter(check).length;
console.log({total:data.packages.length,retained,actions:count(p=>p.knowledge?.actions.length),summary:count(p=>p.knowledge?.actions.some(a=>a.source==='summary')),
  hints:count(p=>p.knowledge?.hints.length),needsReview:count(p=>!p.knowledge?.actions.length&&!p.knowledge?.overview)});
const temp=new URL(randomUUID()+'.tmp',path);
await writeFile(temp,JSON.stringify(data));
await rename(temp,path);

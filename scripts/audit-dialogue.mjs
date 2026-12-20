import {dialogue} from '../src/compass/dialogue.ts';
import {readFileSync} from 'node:fs';
const c=JSON.parse(readFileSync(process.argv[2]??new URL('../data/enhanced-catalog.json',import.meta.url),'utf8'));
import {compatibility,retired} from '../src/compass/search.ts';
import {facts} from '../src/compass/facets.ts';
// Exercise routing with platform flags, without a model or an installed host.
for (const platform of ['darwin','win32','linux']) {
const run=(q,args={})=>JSON.parse(dialogue(c,q,platform,{gap:false,...args}));
let exact=0,err=[],eligible=0;
for(const p of c.packages) {
 const result=run(p.id);
 if (result.action==='ask')err.push(p.id);
 if(!retired(p)&&compatibility(p,platform).allowed) {
 eligible++;
 if(result.needs[0]?.candidates[0]?.id===p.id)exact++;else err.push(p.id)
 }
}
for(const gap of [false,true]){
const qs=[...new Set(c.packages.flatMap(p=>p.tags.concat(p.group??[])))].filter(q=>q.length>=2);
let ask=0,answers=0,unverified=0,steps=0;
for(const q of qs) {
 const walk=(args={})=>{
 const r=run(gap?'我想要'+q:q,{gap,...args});
 if(r.action==='ask'){
   steps++;
   if(!Object.keys(args).length)ask++;
   if(args[r.field]||r.options.length<2||r.options.length>4)throw Error(q);
   for(const o of r.options)walk({...args,[r.field]:o});
 } else if(Object.keys(args).length){
 if(r.action==='answer' && r.needs.some(n=>n.candidates.length))answers++;else {unverified++;console.log(q,args)}}
 };
 walk();
}
console.log({gap,platform,total:c.packages.length,eligible,exact,err,qs:qs.length,ask,steps,answers,unverified,declared:c.packages.filter(p=>facts(p).declared.length).length});
if (err.length || eligible!==exact || unverified) process.exitCode=1;
}
}

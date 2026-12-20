import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Catalog } from '../compass/types.ts';

// Cache only public, complete catalogs. A changed bundled index invalidates stale enrichments.
export function catalogStore(directory:string, base:Catalog) {
  const file=join(directory,'compass-market-v1.json');
  const revision=createHash('sha256').update(JSON.stringify(base)).digest('hex');
  const digest=(s:string)=>createHash('sha256').update(revision).update(s).digest('hex');
  return {
    async read():Promise<Catalog> {
      try {
        const raw=await readFile(file,'utf8');
        const json=raw.slice(65);
        if(raw.slice(0,64)!==digest(json))return base;
        const value=JSON.parse(json);
        if(value.source==='official' && value.packages?.length && Date.parse(value.generatedAt)<=Date.now())return value;
      } catch { /* cold start or invalid cache */ }
      return base;
    },
    async write(value:Catalog,signal:AbortSignal) {
      if(signal.aborted || value.source!=='official' || !value.packages.length)return;
      const temp=file+'.'+randomUUID()+'.tmp';
      const json=JSON.stringify(value);
      try {
        await mkdir(directory,{recursive:true});
        await writeFile(temp,digest(json)+'\n'+json,{signal});
        if(!signal.aborted)await rename(temp,file);
      } finally { await unlink(temp).catch(()=>{}); }
    },
  };
}

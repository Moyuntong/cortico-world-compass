import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {LocalVersion} from '../compass/completion.ts';

// Only inspect manifests of local direct dependencies that match a candidate.
// No import of extension code, runtime settings, keys or personal history.
export function candidateVersions(directory:string,names:()=>string[]):LocalVersion {
  let present:Set<string>|undefined;
  const memo=new Map<string,string>();
  return id=>{
    if(!/^(?:@[\w.-]+\/)?[a-z0-9][a-z0-9._-]*$/i.test(id))return;
    if(!present){
      try{present=new Set(names())}catch{present=new Set()}
    }
    if(!present.has(id))return;
    const last=memo.get(id);
    if(last)return last;
    try{
      const pkg=JSON.parse(readFileSync(join(directory,'node_modules',id,'package.json'),'utf8'));
      if(pkg.name!==id || typeof pkg.version!=='string' || !pkg.version)return;
      memo.set(id,pkg.version);
      return pkg.version;
    }catch{return}
  };
}

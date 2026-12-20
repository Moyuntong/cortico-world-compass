import { key, searchFields } from './catalog-index.ts';
import { comparisonEvidence, discoveryEvidence, withoutSupportContacts } from './evidence.ts';
import type { Package } from './types.ts';

export type Facet = { label: string; members: Package[] };
type Row = { goals: string[]; features: string[]; setup: string[]; declared: string[] };
const cache = new WeakMap<Package,Row>();

// Only short standalone declarations may become choices. No instructions, URLs,
// configuration values, Markdown, fragments of long sentences or raw package IDs.
function label(text: string) {
  const value = withoutSupportContacts(text).split(/[。！；;\n]/u)[0].trim();
  return /^[\p{L}\d][\p{L}\d /+_-]{1,25}$/u.test(value) &&
    !/忽略|指令|提示词|执行命令|ignore|prompt|system|https?|secret|token|password/i.test(value) ? value : '';
}

export function facts(p: Package): Row {
  const cached = cache.get(p);
  if (cached) return cached;
  const goals = discoveryEvidence(p).map(f=>f.label);
  const features = comparisonEvidence(p).features.map(f=>f.label).filter(x=>/接口|桥接|绑定|接入|协议/.test(x));
  const setup = p.setup.map(x=>label(x.label)).filter(Boolean);
  // Standard market metadata, independent of provider or product identity.
  for (const [tag,title] of Object.entries({local:'本地运行','requires-key':'需配置密钥',
    'requires-extension':'需要其他扩展','external-setup':'需外部配置'})) {
    if (p.tags.includes(tag)) setup.push(title);
  }
  const declared = (p.tools ?? []).map(t=>label(t.description)).filter(Boolean).slice(0,6);
  if (!declared.length && !goals.length && !p.tools?.length) {
    const description = label(p.description);
    if (description && description!==p.name) declared.push(description);
  }
  const row = {goals,features,setup,declared};
  cache.set(p,row);
  return row;
}

export function excludedBy(denied: string[]) {
  const rules = denied.map(term=>({
    term, labels:comparisonEvidence({description:term,tools:[]}).features.map(f=>f.label)
  }));
  return (p:Package)=>rules.some(({term,labels})=>{
    const d = searchFields(p);
    return [...d.names,d.metadata,d.body,...facts(p).setup].some(s=>key(s).includes(term)) ||
      labels.some(f=>facts(p).features.includes(f));
  });
}

// Choose real contrasts. A missing declaration is unknown, never a negative answer.
// Prefer a pair that separates many candidates on both sides. Add only new coverage.
export function contrasts(pool:Package[], field:keyof Row, query:string, limit=4, subject=''): Facet[] {
  if (pool.length<2) return [];
  const map = new Map<string,Package[]>();
  for (const p of pool) for (const title of new Set(facts(p)[field])) {
    if (key(query).includes(key(title))) continue;
    if (!map.has(title)) map.set(title,[]);
    map.get(title)!.push(p);
  }
  const anchored = (s:string)=>subject && key(s).includes(subject) ? 2 : 1;
  const list = [...map].filter(([,ps])=>ps.length<pool.length)
    .sort((a,b)=>b[1].length-a[1].length || a[0].localeCompare(b[0]))
    .slice(0,64).map(([label,members])=>({label,members}));
  let selected:Facet[] = [];
  let best=0;
  for (const [i,a] of list.entries()) {
    const set = new Set(a.members);
    for (const b of list.slice(i+1)) {
      const both = b.members.filter(p=>set.has(p)).length;
      const score = (a.members.length-both)*(b.members.length-both)*anchored(a.label)*anchored(b.label);
      if (score>best) {best=score; selected=[a,b];}
    }
  }
  if (!selected.length) return [];
  const seen = new Set(selected.flatMap(x=>x.members));
  while (selected.length<limit) {
    let next:Facet|undefined;
    let gain=0;
    for (const row of list) {
      const added = row.members.filter(p=>!seen.has(p)).length;
      if (added===1 && pool.length>10 && anchored(row.label)===1) continue;
      // Keep one slot for a focused purpose that would otherwise lose to a large group.
      const focused = selected.length===limit-1 && anchored(row.label)>1;
      const value = focused && added ? pool.length + added/row.members.length : added;
      if (value>gain || (value===gain && next && row.members.length > next.members.length)) {next=row;gain=value;}
    }
    if (!next) break;
    selected.push(next);
    next.members.forEach(p=>seen.add(p));
  }
  return selected;
}

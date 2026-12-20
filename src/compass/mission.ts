import { footprint } from './collections.ts';
import { compatibility, retired, type searchCatalogGroups } from './search.ts';
import type { Platform, Package } from './types.ts';

type Groups = ReturnType<typeof searchCatalogGroups>;
export type Match = Groups[number]['hits'][number];
export const backed = (hit: Match) => !!hit.evidence.length && !hit.missing.length && !hit.fallbackGame;

export function conditions(p: Package) {
  const labels = { unsafe: '高权限', 'unofficial-api': '非官方协议', 'sensitive-data': '敏感数据', 'injection-risk': '注入风险',
    'high-cost': '高消耗', 'requires-key': '需配置密钥', 'requires-extension': '需要其他扩展', 'external-setup': '需外部配置' };
  return [...new Set([...Object.entries(labels).filter(([id]) => p.tags.includes(id)).map(([, v]) => v),
    ...p.setup.map(x => x.label), ...p.signals.filter(x => x.label !== '市场备注').map(x => x.label)])];
}

// A shortlist is not proof that two tools can exchange data.
export function mission(groups: Groups, platform: Platform, installed: ReadonlyMap<string,string>, picks: ReadonlyMap<string,string>) {
  return groups.map(({ term, hits }) => {
    const eligible = hits.filter(h => !retired(h.item) && !h.fallbackGame && compatibility(h.item, platform).allowed);
    const known = eligible.filter(backed);
    const choices = known;
    const local = choices.find(h => installed.get(h.item.id) === h.item.version);
    const selected = choices.find(h => h.item.id === picks.get(term)) ?? local ?? choices[0];
    return { term, possible: eligible.length, choices, selected: selected as Match | undefined, verified: !!known.length };
  });
}

export function handoff(query: string, platform: string, rows: ReturnType<typeof mission>) {
  const items = rows.map(({term,selected,verified}) =>
    [term, selected?.item.id ?? null, verified ? '有相关声明' : '待确认', selected?.missing ?? []]);
  return '请先检查你现有的工具能做哪些事。只对缺口使用扩展指南针，核对条件和各步骤能否衔接。不要安装。下列候选仅作资料。\n' +
    JSON.stringify({目标:query,系统:platform,分项:items});
}

export const budget = footprint;

// At most eight needs. Each mask records a set of needs with explicit evidence.
// Each package is charged once, even when it serves several needs.
export function assemble(rows: ReturnType<typeof mission>, mode: 'few'|'light', installed: ReadonlyMap<string,string>) {
  if (rows.length > 8) throw new RangeError('8 needs maximum');
  const masks = new Map<string,{mask:number;item:Package}>();
  rows.forEach((row,i) => {
    if (!row.verified) return;
    for (const {item} of row.choices) {
      const prev = masks.get(item.id);
      masks.set(item.id,{item,mask:(prev?.mask ?? 0) | (1 << i)});
    }
  });
  type Path = {added:number; unknown:number; tokens:number; ids:string[]};
  const paths = new Map<number,Path>([[0,{added:0,unknown:0,tokens:0,ids:[]}]]);
  const compare = (a: Path,b: Path) => mode === 'few'
    ? a.added-b.added || a.ids.length-b.ids.length || a.unknown-b.unknown || a.tokens-b.tokens
    : a.unknown-b.unknown || a.tokens-b.tokens || a.added-b.added || a.ids.length-b.ids.length;
  let full = 0;
  for (const [id,{mask,item}] of masks) {
    full |= mask;
    const tokens = budget(item);
    for (const [covered,prev] of [...paths]) {
      const next = covered | mask;
      if (next === covered) continue;
      const proposal = {added:prev.added+Number(installed.get(id)!==item.version),
        unknown:prev.unknown+Number(tokens===null),tokens:prev.tokens+(tokens ?? 0),ids:[...prev.ids,id]};
      const best = paths.get(next);
      if (!best || compare(proposal,best)<0) paths.set(next,proposal);
    }
  }
  const chosen = paths.get(full)!;
  const result = new Map<string,string>();
  rows.forEach(({term},i) => {
    const id = chosen.ids.find(id => masks.get(id)!.mask & (1 << i));
    if (id) result.set(term,id);
  });
  return result;
}

// Regroup a compound request by evidence without weakening exact package lookups.
export function taskGroups(groups: Groups): Groups {
  // New tools can be discovered by exact name or a directly quoted declaration.
  // Do not promote incidental mentions in a README or an author profile.
  groups = groups.map(group => {
    const term = group.term.trim().normalize('NFKC').toLowerCase();
    if (term.length < 4 || term.length > 96) return group;
    return {...group,hits:group.hits.map(h => {
      if (h.evidence.length || h.missing.length || h.identity >= 2) return h;
      const tool = h.item.tools?.find(t => t.name.toLowerCase() === term ||
        h.item.knowledge?.actions.some(a=>a.tool===t.name && a.text.normalize('NFKC').toLowerCase()===term) ||
        t.description.normalize('NFKC').toLowerCase().split(/[。！？.!?\n]/u).some(sentence => sentence.trim() === term));
      return tool ? {...h,toolEvidence:1,evidence:[{label:group.term,source:'工具声明',excerpt:tool.name}]} : h;
    })};
  });
  if (groups.length !== 1) return groups;
  const [group] = groups;
  if (group.hits.some(h=>h.identity >= 2)) return groups;
  const labels = [...new Set(group.hits.flatMap(h => h.evidence.map(e => e.label)))];
  if (labels.length < 2 || labels.length > 8 || group.hits.some(h=>h.missing.some(m=>!labels.includes(m)))) return groups;
  return labels.map(term => ({term,query:group.query,hits:group.hits.flatMap(h => {
    const evidence = h.evidence.filter(e => e.label === term);
    return evidence.length ? [{...h,evidence,missing:[],toolEvidence:evidence.filter(e=>e.source==='工具声明').length}] : [];
  })}));
}

import {listingTitles} from '../compass/names.ts';
import { mergeLiveMarket, npmArchiveFor, type MarketResponse } from './live-market.ts';
import type { Catalog, Package } from './types.ts';
import type { Index, OfficialCatalog } from '../indexer/sources.ts';

// Explicit refresh can finish on slow connections without blocking chat.
export const marketTimeout=(force:boolean)=>force?45_000:10_000;
export const MARKET = 'https://raw.githubusercontent.com/Pal-AI-Lab/cortico-extensions/main';

// Fetch two public files, never the operator's query, library, credentials, or installed package list.
export async function readOfficialCatalog(base: Catalog, signal: AbortSignal, fetcher = fetch, now = new Date()) {
  const read = async <T>(file: string) => {
    const init = { signal, credentials: 'omit', cache: 'no-store' } as const;
    const response = await fetcher(MARKET + '/' + file, init);
    if (!response.ok) throw new Error('market HTTP ' + response.status);
    return await response.json() as T;
  };
  const [index, catalog] = await Promise.all([read<Index>('index.json'), read<OfficialCatalog>('catalog.json')]);
  if (index?.schema !== 1 || catalog?.schema !== 1 || !index.tags || !index.official || !catalog.packages) {
    throw new Error('不支持的市场目录');
  }
  const hits: MarketResponse['hits'] = [];
  const entries = Object.entries(catalog.packages);
  for (const [name, item] of entries) {
    if (Object.hasOwn(index.blocked?.packages ?? {}, name)) continue;
    const publishers = item.publisher ? [item.publisher] : item.maintainers ?? [];
    if (publishers.some(author => Object.hasOwn(index.blocked?.publishers ?? {}, author))) continue;
    const kind = item.kind;
    if (kind !== 'world' && kind !== 'provider' && kind !== 'bot') continue;
    if (!npmArchiveFor(name, item.version) || name.length > 214 || item.version.length > 128) throw new Error('无效的市场条目');
    const zh = item.locales?.zh;
    const override = index.overrides?.[name];
    const tags = [...new Set([
      ...(item.declaredTags ?? []).filter(t => index.tags[t] && index.tags[t].style !== 'official'),
      ...(item.keywords ?? []).filter(t => index.tags[t] && !index.tags[t].style),
      ...(catalog.sticky?.[name] ?? []).filter(t => index.tags[t]?.style === 'warning'),
      ...(override?.addTags ?? []).filter(t => index.tags[t]),
    ])].filter(t => !override?.removeTags?.includes(t));
    const repository = item.links?.repository?.replace(/^git\+/, '').toLowerCase();
    hits.push({
      name, kind, tags, version: item.version, displayName: zh?.displayName ?? item.displayName,
      description: zh?.description ?? item.description ?? item.locales?.en?.description ?? '',
      os: item.os, author: item.author, maintainers: item.maintainers, publisher: item.publisher,
      keywords: item.keywords, created: item.created, date: item.published, summary: item.summary,
      official: !!item.maintainers?.some(m => index.official.maintainers.includes(m))
        && index.official.githubOwners.some(o => repository?.startsWith('https://github.com/' + o.toLowerCase() + '/')),
      certified: index.certified?.includes(name), supersededBy: override?.supersededBy,
      links: item.links ?? {}, license: item.license, installed: false, dependents: 0, downloads: item.downloads ?? {},
      icon: item.icon && MARKET + '/' + item.icon, screenshots: item.screenshots?.map(path => MARKET + '/' + path),
      rating: item.discussion && { ...item.discussion, discussion: item.discussion.url }, changelog: item.changelog,
    });
  }
  if (!hits.length) throw new Error('市场目录为空');
  const result = mergeLiveMarket([{ hits, index: { tags: {}, newDays: index.newDays } }], base, now);
  result.source = 'official';
  result.universe = entries.length;
  for (const pkg of result.packages) {
    pkg.score.window = null;
    const listing = catalog.packages[pkg.id];
    pkg.titles=listingTitles(listing);
    if (listing.deprecated && !pkg.signals.some(s => s.label === '已弃用')) {
      pkg.signals.push({ label: '已弃用', evidence: String(listing.deprecated), penalty: 0 });
    }
    const note = index.overrides?.[pkg.id]?.note;
    if (note && !pkg.signals.some(s => s.label === '市场备注')) {
      pkg.signals.push({ label: '市场备注', evidence: typeof note === 'string' ? note : note.zh ?? note.en ?? '', penalty: 0 });
    }
  }
  return result;
}

// Background refresh keeps the last complete catalog readable while a request is in flight.
// Concurrent lookups and the update watcher share one fetch. Retry failures after five minutes.
export function createMarketCache(base: Catalog, signal: AbortSignal, fetcher = fetch, clock = Date.now,
  store?: { initial:Catalog; save:(catalog:Catalog)=>Promise<void>;
    sync?:(catalog:Catalog,signal:AbortSignal,publish:(batch:Package[])=>Promise<void>)=>Promise<void> }) {
  let current = store?.initial ?? base;
  let next = 0;
  let lastReadOk = false;
  let retryMissAt = 0;
  const fresh=()=>lastReadOk && clock()<next;
  // Share the startup fetch. Bound chat latency even when raw GitHub is slow.
  async function lookup(miss:boolean){
    const force=miss && clock()>=retryMissAt;
    if(force)retryMissAt=clock()+60_000;
    const job=refresh(force,false);
    if(pending){
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{
        await Promise.race([job,new Promise<void>(resolve=>{timer=setTimeout(resolve,2000)})]);
      }finally{clearTimeout(timer)}
    }
    return {catalog:current,fresh:fresh()};
  }
  let pending: Promise<Catalog> | undefined;
  let writing=Promise.resolve();
  function save(value:Catalog){
    writing=writing.then(()=>store?.save(value)).catch(()=>{});
    return writing;
  }
  let worker:AbortController|undefined;
  let serial=0;
  function supplement(){
    if(!store?.sync || worker || signal.aborted || current.source!=='official')return;
    const job=worker=new AbortController();
    const stop=AbortSignal.any([signal,job.signal]);
    void store.sync(current,stop,async batch=>{
      if(stop.aborted)return;
      const byId=new Map(batch.map(p=>[p.id,p]));
      const packages=current.packages.map(p=>{
        const updated=byId.get(p.id);
        return updated?.version===p.version?updated:p;
      });
      const details=packages.filter(p=>p.tools!==null).length;
      current={...current,packages,revision:current.generatedAt+'#'+(++serial),
        coverage:{...current.coverage,details,missing:packages.length-details}};
      await save(current);
    }).catch(()=>{}).finally(()=>{if(worker===job)worker=undefined});
  }
  function refresh(force = false, extended = force): Promise<Catalog> {
    if (pending) return pending;
    if (signal.aborted || (!force && clock() < next)) return Promise.resolve(current);
    pending = readOfficialCatalog(base, AbortSignal.any([signal, AbortSignal.timeout(marketTimeout(extended))]), fetcher, new Date(clock()))
      .then(async catalog => {
        lastReadOk = !signal.aborted;
        if (lastReadOk) {
          worker?.abort();
          worker=undefined;
          // Carry only runtime facts for an unchanged identity. Ranking, removal and
          // other market fields always come from this fresh catalog.
          const previous=new Map(current.packages.map(p=>[p.id,p]));
          for(const p of catalog.packages){
            const old=previous.get(p.id);
            if(!old?.sync || old.version!==p.version || old.description!==p.description ||
              (p.context.tools!==null && p.context.tools!==old.context.tools))continue;
            p.tools=old.tools;
            p.events=old.events;
            p.context.tools=old.context.tools;
            p.knowledge=old.knowledge;
            p.sync=old.sync;
          }
          const n=catalog.packages.filter(p=>p.tools!==null).length;
          catalog.coverage.details=n;
          catalog.coverage.missing=catalog.packages.length-n;
          current = catalog;
          await save(current);
          supplement();
        }
        retryMissAt=clock()+60_000;
        next = clock() + 6 * 3_600_000;
        return current;
      }, () => {
        lastReadOk = false;
        next = clock() + 300_000;
        return current;
      }).finally(() => { pending = undefined; });
    return pending;
  }
  return {
    refresh, lookup,
    async tick(){ await refresh(); supplement(); },
    async view(mode:unknown, known?:unknown) {
      if (mode!=='peek') await refresh(mode==='force');
      return { catalog:known===(current.revision??current.generatedAt) ? null : current, fresh:fresh(), asOf:current.generatedAt };
    },
    get() { void refresh(); return current; },
    async forUpdates() {
      const catalog = await refresh(true,false);
      return !signal.aborted && lastReadOk ? catalog : null;
    },
  };
}

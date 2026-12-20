import type { CompassContext } from './context.ts';
import { assemble, budget, mission, handoff, conditions } from '../compass/mission.ts';
import { platforms, type Package, type Platform } from '../compass/types.ts';

export function missionView(ctx: CompassContext, zh: boolean, query: string, platform: Platform,
  groups: Parameters<typeof mission>[0], installed: Map<string,string>, picks: Map<string,string>, open: (p: Package)=>void) {
  const {h} = ctx.ui;
  const panel = h('div','un-cmp-mission');
  let mode = picks.size ? 'custom' : 'default';
  const draw = () => {
    const rows = mission(groups, platform, installed, picks);
    const count = rows.filter(r=>r.verified).length;
    const packages = new Map(rows.flatMap(r=>r.selected ? [[r.selected.item.id,r.selected.item] as const] : []));
    const top = h('div','un-cmp-plan-head');
    top.append(h('strong',null,zh?'任务方案':'Task plan'),h('span',null, zh
      ? rows.length+' 项需求 · '+count+' 项有相关声明 · '+packages.size+' 个候选包'
      : count+' / '+rows.length+' with evidence · '+packages.size+' packages'));
    const controls = h('div','un-cmp-plan-modes');
    for (const [key,title] of [['default',zh?(ctx.standalone?'按相关性':'优先已有'):'Default'],['few',zh?'尽量少装':'Fewest additions'],['light',zh?'低上下文':'Low context']] as const) {
      const button = h('button','un-cmp-scene-pill',title);
      button.type = 'button';
      button.setAttribute('aria-pressed',String(key === mode));
      button.onclick = () => {
        mode = key;
        picks.clear();
        if (key !== 'default') for (const [term,id] of assemble(rows,key,installed)) picks.set(term,id);
        draw();
        panel.querySelectorAll<HTMLButtonElement>('.un-cmp-plan-modes button')[key==='default'?0:key==='few'?1:2]?.focus({preventScroll:true});
      };
      controls.append(button);
    }
    const costs = [...packages.values()].map(budget);
    const tokens = costs.reduce<number>((sum,n) => sum+(n??0),0);
    const unknown = costs.filter(n => n===null).length;
    const metric = h('span',null,(zh?'工具与提示估算 ':'Tools + prompts ≈ ')+tokens.toLocaleString()+' tokens'+
      (unknown ? ' + '+unknown+(zh?' 个包未知':' unknown') : ''));
    controls.append(metric);
    const list = h('div','un-cmp-plan-list');
    rows.forEach(({term,possible,choices,selected,verified},i)=>{
      const row = h('div','un-cmp-plan-step');
      row.dataset.uncertain = String(!verified);
      row.append(h('strong',null,String(i+1).padStart(2,'0')+'　'+term));
      if (!selected) {
        row.append(h('p',null,possible
          ? (zh?'下方有相关条目，但未查到充分的能力声明。先核实这一步。':'Related results below lack enough evidence.')
          : (zh?'没有合适的候选，请确认系统、筛选条件或换个说法。':'No suitable candidate. Check filters or rephrase.')));
      } else {
        const p = selected.item;
        const select = h('select', 'un-cmp-plan-choice');
        select.setAttribute('aria-label',(zh?'更换候选 · ':'Choose · ')+term);
        for (const {item} of choices) {
          const option = h('option',null,item.name===item.id ? item.id : item.name+' · '+item.id);
          option.value = item.id;
          select.append(option);
        }
        select.value = p.id;
        select.onchange = () => {
          mode = 'custom';
          picks.set(term,select.value);
          draw();
          panel.querySelectorAll<HTMLElement>('.un-cmp-plan-step')[i]?.querySelector('select')?.focus({preventScroll:true});
        };
        const evidence = selected.evidence[0];
        const status = installed.get(p.id);
        row.append(select);
        if (status) row.append(h('b',null,(zh?'本机已安装，需核对启用状态 ':'Installed, check activation ')+status));
        row.append(h('p',null,verified && evidence ? selected.evidence.map(e => e.label+' · '+e.source+'「'+e.excerpt.slice(0,72)+'」').join(' / ')
          : (zh?'待确认 · ':'Unverified · ')+(selected.missing.join('、') || (zh?'只有名称或文字线索':'Text match only'))));
        row.append(h('p',null,(zh?'使用前核对　':'Check　')+(conditions(p).join('、') || (zh?'查看作者的接入说明':'Read setup instructions'))));
        row.append(ctx.ui.button(zh?'看详情':'Details',{size:'sm',onClick:()=>open(p)}));
      }
      list.append(row);
    });
    const footer = h('div','un-cmp-plan-foot');
    footer.append(h('span',null,zh?'市场声明仅供参考。请让大肥鱼检查已有工具和缺口，多个扩展能否配合还需验证。':'Check available tools and interoperability with Coo.'),
      ctx.ui.copyButton(handoff(query,platforms[platform],rows),{size:'sm',label:zh?'复制方案去问 Coo':'Copy for Coo'}));
    const note = h('small',null,zh?'只合并有声明的需求，同一包只计一次。低上下文优先资料完整的包，估算不代表实际费用。':'Shared packages count once. Estimates prioritize known sizes and do not represent billing.');
    panel.replaceChildren(top,...(packages.size?[controls,note]:[]),list,footer);
  };
  draw();
  return panel;
}

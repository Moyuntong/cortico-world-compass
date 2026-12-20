import { isSafeHttpsUrl } from './helpers.ts';
import type { CompassContext } from './context.ts';

export function packageIcon(ctx: CompassContext, box: HTMLElement, item: {id:string;name:string;sources:{icon?:string}}) {
  const label = item.name.trim().replace(/^cortico-(world|bot|provider)-/i,'');
  const mark = ctx.ui.h('span','un-cmp-mark',label.match(/^[a-z0-9]{1,2}/i)?.[0].toUpperCase() || Array.from(label)[0] || '✦');
  box.append(mark);
  if (!isSafeHttpsUrl(item.sources.icon)) return;
  const img = ctx.ui.h('img','un-cmp-ext-img');
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  img.classList.add('un-cmp-icon-pending');
  img.onload = () => {
    mark.remove();
    img.classList.remove('un-cmp-icon-pending');
    box.classList.add('has-img');
  };
  img.onerror = () => img.remove();
  box.append(img);
  img.src = item.sources.icon;
}

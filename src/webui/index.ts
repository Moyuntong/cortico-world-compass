import type { WebUiClientBundle } from 'cortico/web/shared/client-panel.ts';
import type { Platform } from '../compass/types.ts';
import { mountCompass, type CompassDataFile } from '../web/client.ts';
import { getStrings } from '../web/strings.ts';
import { checkInstallTarget, installCheckedTarget, type CompassInstallTarget } from '../compass/install.ts';

declare const COMPASS_MARKUP: string;
declare const COMPASS_STYLE: string;

const bundle: WebUiClientBundle = {
  panels: {
    compass: {
      async mount(ctx) {
        const host = document.createElement('div');
        host.style.width = '100%';
        host.style.minWidth = '0';
        const shadow = host.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = COMPASS_STYLE;
        const surface = document.createElement('div');
        surface.className = 'compass-surface';
        surface.innerHTML = COMPASS_MARKUP;
        const brand = surface.querySelector<HTMLAnchorElement>('.brand')!;
        brand.href = '#';
        brand.addEventListener('click', event => {
          event.preventDefault();
          surface.scrollTo({ top: 0 });
        }, { signal: ctx.signal });
        shadow.append(style, surface);
        ctx.root.append(host);

        const langSelect = surface.querySelector<HTMLSelectElement>('#lang');
        const currentStrings = () => getStrings(langSelect?.value || ctx.language);
        const platform = await ctx.invoke<Platform>('platform');
        if (ctx.signal.aborted) return;
        let installing = false;
        async function install(target: CompassInstallTarget): Promise<boolean> {
          const s = currentStrings();
          if (installing) throw new Error(s.installWaitCurrent);
          installing = true;
          try {
            const request = { signal: ctx.signal, credentials: 'same-origin' } as const;
            await checkInstallTarget('', target, request);
            const confirmed = await ctx.ui.confirm({ title: s.installToCoo, body: s.installConfirmBody(target.name, target.version) });
            if (!confirmed || ctx.signal.aborted) return false;
            return await installCheckedTarget('', target, request);
          } finally {
            installing = false;
          }
        }
        const dispose = mountCompass(surface,
          <T>(file: CompassDataFile) => ctx.invoke<T>('snapshot', [file]), ctx.signal, platform, undefined, install, ctx.language);
        return { dispose };
      },
    },
  },
};
export default bundle;

import type { WebUiClientBundle } from 'cortico/web/shared/client-panel.ts';
import type { Platform } from '../compass/types.ts';
import { mountCompass, type CompassDataFile } from '../web/client.ts';

declare const COMPASS_MARKUP: string;
declare const COMPASS_STYLE: string;

const bundle: WebUiClientBundle = {
  panels: {
    compass: {
      async mount(ctx) {
        const host = document.createElement('div');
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

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'native-close';
        button.textContent = '打开桌面箱庭';
        const status = document.createElement('small');
        status.setAttribute('role', 'status');
        button.addEventListener('click', async () => {
          button.disabled = true;
          try {
            const mode = await ctx.invoke<string>('open-overlay');
            status.textContent = mode === 'overlay' ? '桌面箱庭已打开' : '已在系统浏览器打开';
          } catch (error) {
            status.textContent = String(error);
          } finally {
            button.disabled = false;
          }
        }, { signal: ctx.signal });
        surface.querySelector('.controls')?.append(button, status);
        const platform = await ctx.invoke<Platform>('platform');
        if (ctx.signal.aborted) return;
        const dispose = mountCompass(surface,
          <T>(file: CompassDataFile) => ctx.invoke<T>('snapshot', [file]), ctx.signal, platform);
        return { dispose };
      },
    },
  },
};
export default bundle;

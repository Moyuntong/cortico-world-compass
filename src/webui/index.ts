import type { WebUiClientBundle } from 'cortico/web/shared/client-panel.ts';
import type { Platform } from '../compass/types.ts';
import { mountCompass, type CompassDataFile, type CompassInstallTarget } from '../web/client.ts';

declare const COMPASS_MARKUP: string;
declare const COMPASS_STYLE: string;

async function postExtension<T>(action: 'check' | 'install', body: unknown, signal: AbortSignal): Promise<T> {
  const response = await fetch('/api/extensions/' + action, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new Error(typeof result?.error === 'string' ? result.error : 'Coo 安装接口响应异常（HTTP ' + response.status + '）');
  }
  return result as T;
}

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
        let installing = false;
        async function install(target: CompassInstallTarget): Promise<boolean> {
          if (installing) throw new Error('请等待当前安装完成。');
          installing = true;
          try {
            const { name, version, kind } = target;
            const checked = await postExtension<CompassInstallTarget>('check', { target: { name, version }, kind }, ctx.signal);
            if (checked.name !== name || checked.version !== version || checked.kind !== kind) {
              throw new Error('Coo 校验返回的包名、版本或类型与所选扩展不一致。');
            }
            const confirmed = await ctx.ui.confirm({
              title: '安装到 Coo',
              body: '安装 ' + name + '@' + version + '？请确认信任扩展发布者。安装后需要重启 Coo 进程。',
            });
            if (!confirmed || ctx.signal.aborted) return false;
            const result = await postExtension<{ ok: boolean }>('install', { name, version }, ctx.signal);
            if (result.ok !== true) throw new Error('Coo 未确认安装成功。');
            return true;
          } finally {
            installing = false;
          }
        }
        const dispose = mountCompass(surface,
          <T>(file: CompassDataFile) => ctx.invoke<T>('snapshot', [file]), ctx.signal, platform, undefined, install);
        return { dispose };
      },
    },
  },
};
export default bundle;

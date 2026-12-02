import { mountCompass, type CompassDataFile } from './client.ts';

type NativeBridge = { postMessage(command: string): void };
const nativeWindow = window as typeof window & {
  webkit?: { messageHandlers?: { compass?: NativeBridge } };
  chrome?: { webview?: NativeBridge };
};
const bridge = nativeWindow.webkit?.messageHandlers?.compass ?? nativeWindow.chrome?.webview;
mountCompass(document.body, async <T>(file: CompassDataFile): Promise<T> => {
  const response = await fetch('./' + file);
  if (!response.ok) throw new Error(String(response.status));
  return await response.json() as T;
}, undefined, undefined, bridge ? {
  async read() {
    const response = await fetch('./theme');
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  },
  async write(theme) {
    await fetch('./theme?value=' + encodeURIComponent(theme), { method: 'POST' });
  },
} : undefined);

if (bridge) {
  document.documentElement.classList.add('native-overlay-root');
  document.body.classList.add('native-overlay');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'native-close';
  button.textContent = '关闭箱庭';
  button.addEventListener('click', () => bridge.postMessage('close'));
  document.querySelector('.controls')?.append(button);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) bridge.postMessage('close');
  });
  bridge.postMessage('ready');
}

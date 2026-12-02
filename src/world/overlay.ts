import { isTheme, type Theme } from '../compass/themes.ts';
import { spawn, type ChildProcess } from 'node:child_process';
import { access, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const files = new Map([
  ['', ['dist/index.html', 'text/html']],
  ['client.js', ['dist/client.js', 'text/javascript']],
  ['style.css', ['dist/style.css', 'text/css']],
  ['enhanced-catalog.json', ['data/enhanced-catalog.json', 'application/json']],
  ['release-history.json', ['data/release-history.json', 'application/json']],
  ['discussions.json', ['data/discussions.json', 'application/json']],
]);
const root = new URL('../../', import.meta.url);
const childOf = (command: string, args: string[]) => spawn(command, args, { stdio: ['ignore', 'pipe', 'ignore'] });

export class CompassOverlay {
  private pending?: Promise<'overlay' | 'browser'>;
  private server?: ReturnType<typeof createServer>;
  private child?: ChildProcess;
  private stopped = false;
  private theme?: Theme;

  open() {
    if (this.pending) return this.pending;
    const pending = this.launch();
    this.pending = pending;
    void pending.finally(() => { if (this.pending === pending) this.pending = undefined; }).catch(() => {});
    return pending;
  }

  private async launch(): Promise<'overlay' | 'browser'> {
    if (this.stopped) throw new Error('箱庭服务已关闭');
    this.child?.kill();
    const url = await this.listen();
    if (this.stopped) throw new Error('箱庭服务已关闭');
    if (process.platform === 'darwin' || process.platform === 'win32') {
      const executable = process.platform === 'win32' ? 'compass-overlay-win32.exe' : 'compass-overlay-macos';
      const binary = fileURLToPath(new URL('overlay/' + executable, root));
      try {
        await access(binary);
        if (this.stopped) throw new Error('箱庭服务已关闭');
        const child = childOf(binary, [url]);
        this.child = child;
        child.once('close', () => { if (this.child === child) this.child = undefined; });
        if (await this.wait(child, true)) return 'overlay';
        child.kill();
      } catch { /* browser fallback */ }
    }
    if (this.stopped) throw new Error('箱庭服务已关闭');
    if (process.platform === 'win32' && await this.openEdge(url)) return 'browser';
    if (this.stopped) throw new Error('箱庭服务已关闭');
    const command = process.platform === 'darwin' ? '/usr/bin/open' : process.platform === 'win32' ? 'rundll32.exe' : 'xdg-open';
    const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url];
    const child = childOf(command, args);
    if (await this.wait(child, false)) return 'browser';
    child.kill();
    throw new Error('此设备未能打开桌面浮窗或系统浏览器');
  }

  private wait(child: ChildProcess, ready: boolean): Promise<boolean> {
    return new Promise(resolve => {
      const finish = (success: boolean) => {
        clearTimeout(timer);
        resolve(success);
      };
      const timer = setTimeout(() => finish(false), ready ? 9000 : 5000);
      child.once('error', () => finish(false));
      child.once('close', code => finish(!ready && code === 0));
      if (ready) {
        let output = '';
        child.stdout?.on('data', chunk => {
          output = (output + chunk.toString()).slice(-256);
          if (/(?:^|\n)READY\r?\n/.test(output)) finish(true);
        });
      }
    });
  }

  private async openEdge(url: string): Promise<boolean> {
    const roots = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA];
    const commands = roots.flatMap(base => base ? [join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe')] : []);
    for (const command of new Set([...commands, 'msedge.exe'])) {
      if (this.stopped) return false;
      const child = childOf(command, ['--app=' + url]);
      const opened = await new Promise<boolean>(resolve => {
        const finish = (ok: boolean) => { clearTimeout(timer); resolve(ok); };
        const timer = setTimeout(() => finish(true), 1200);
        child.once('error', () => finish(false));
        child.once('close', code => finish(code === 0));
      });
      if (opened) {
        child.stdout?.destroy();
        child.unref();
        return true;
      }
    }
    return false;
  }

  private async listen() {
    if (!this.server) {
      const server = createServer(async (request, response) => {
        const address = server.address();
        const expected = typeof address === 'object' && address ? '127.0.0.1:' + address.port : '';
        if (request.headers.host !== expected) {
          response.writeHead(404).end();
          return;
        }
        const requestURL = new URL(request.url ?? '/', 'http://' + expected);
        const path = requestURL.pathname.slice(1);
        if (path === 'theme') {
          if (request.method === 'GET') {
            response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
            response.end(JSON.stringify(this.theme ?? null));
          } else if (request.method === 'POST' && request.headers.origin === 'http://' + expected) {
            const theme = requestURL.searchParams.get('value');
            if (isTheme(theme)) {
              this.theme = theme;
              response.writeHead(204).end();
            } else {
              response.writeHead(400).end();
            }
          } else {
            response.writeHead(405).end();
          }
          return;
        }
        const asset = files.get(path);
        if (!asset || !['GET', 'HEAD'].includes(request.method ?? '')) {
          response.writeHead(404).end();
          return;
        }
        try {
          const body = await readFile(new URL(asset[0], root));
          response.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8', 'Content-Length': body.length,
            'X-Content-Type-Options': 'nosniff',
            'Content-Security-Policy': "default-src 'self'; connect-src 'self' https://registry.npmjs.org; img-src 'self' https://raw.githubusercontent.com; base-uri 'none'; frame-ancestors 'none'" });
          response.end(request.method === 'HEAD' ? undefined : body);
        } catch { response.writeHead(500).end(); }
      });
      this.server = server;
      await new Promise<void>((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => {
          server.removeListener('error', reject);
          resolve();
        });
      }).catch(error => {
        this.server = undefined;
        throw error;
      });
    }
    const address = this.server.address();
    if (!address || typeof address === 'string') throw new Error('无法启动本地箱庭');
    return 'http://127.0.0.1:' + address.port + '/';
  }

  async close() {
    this.stopped = true;
    this.child?.kill();
    const server = this.server;
    if (server) {
      await new Promise<void>(resolve => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    }
  }
}

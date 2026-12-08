export type CompassInstallTarget = { name: string; version: string; kind: 'world' | 'provider' };

export function isInstallableKind(kind: unknown): kind is CompassInstallTarget['kind'] {
  return kind === 'world' || kind === 'provider';
}

export function installConfirmation({ name, version }: CompassInstallTarget): string {
  return `安装 ${name}@${version}？请确认信任扩展发布者。安装后需要重启 Coo。`;
}

export async function postInstall<T>(url: string, body: unknown, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    body: JSON.stringify(body),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok || !result) {
    const serverError = typeof result === 'object' && result !== null && 'error' in result && typeof (result as { error?: unknown }).error === 'string'
      ? (result as { error: string }).error
      : null;
    throw new Error(serverError ?? `Coo 安装接口响应异常（HTTP ${response.status}）`);
  }
  return result as T;
}

export async function checkInstallTarget(base: string, target: CompassInstallTarget, init?: RequestInit) {
  const { name, version, kind } = target;
  const checked = await postInstall<CompassInstallTarget>(base + '/api/extensions/check', { target: { name, version }, kind }, init);
  if (checked.name !== name || checked.version !== version || checked.kind !== kind) {
    throw new Error('Coo 校验返回的包名、版本或类型与所选扩展不一致。');
  }
}

export async function installCheckedTarget(base: string, { name, version }: CompassInstallTarget, init?: RequestInit) {
  const result = await postInstall<{ ok: boolean }>(base + '/api/extensions/install', { name, version }, init);
  if (result.ok !== true) throw new Error('Coo 未确认安装成功。');
  return true;
}

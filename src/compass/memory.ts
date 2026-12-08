import type { Package } from './types.ts';

/**
 * Identifies extensions whose primary purpose is a third-party memory system
 * (rather than ordinary worlds that merely persist local state/notes with a `memory` tag).
 */
export function isMemoryExtension(item: Pick<Package, 'id' | 'name' | 'group' | 'tags' | 'tools'>): boolean {
  const identity = `${item.id} ${item.name}`;
  const named = /记忆|記憶|memor(?:y|ies)|\b(?:n?mem|memcore|memsearch|tina-mem)\b|海马体|脑区|鱼脑/i.test(identity);
  if (named) return true;
  const tools = item.tools ?? [];
  return item.tags.includes('memory') && tools.some(tool =>
    /\b(?:memory|mem|nmem|brain)_(?:save|search|read|write|delete|get|memory)\b/i.test(tool.name),
  );
}

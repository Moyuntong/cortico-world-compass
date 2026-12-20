import { key } from './catalog-index.ts';
import { tokens } from './capabilities.ts';
import type { Catalog } from './types.ts';

const UNSUITABLE_RE = /不具备|不能|不包含|不提供|不会|暂时没有|未实现|待实现|计划支持|\b(?:cannot|unsupported|planned|todo)\b|不支持|尚未|暂不|无法|仅计划|计划中|已移除|已废弃|忽略|指令|提示词|密码|密钥|https?:|[<>{}`]|ignore|instructions?|prompt|secret|password|not supported|does not|roadmap|coming soon/i;
const VALID_TOOL_NAME_RE = /^[\w.-]{1,96}$/;
const VALID_PKG_ID_RE = /^(?:@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

export interface ProposedTool {
  name: string;
  description?: string;
}

export interface DeveloperAuditInput {
  proposedId?: string;
  proposedDescription?: string;
  proposedTools?: ProposedTool[];
}

export interface DeveloperAuditReport {
  idCheck?: {
    proposedId: string;
    validFormat: boolean;
    exactConflict: boolean;
    similarIds: string[];
  };
  descriptionCheck?: {
    indexedTokens: number;
    blockedByFilter: boolean;
    warnings: string[];
  };
  toolsCheck?: {
    total: number;
    validNames: number;
    usableClaims: number;
    issues: string[];
  };
}

/**
 * Audit a developer's draft extension metadata using the exact same rules
 * Compass uses to index and certify capabilities.
 */
export function auditExtensionDraft(catalog: Catalog, input: DeveloperAuditInput): DeveloperAuditReport {
  const report: DeveloperAuditReport = {};

  if (typeof input.proposedId === 'string' && input.proposedId.trim()) {
    const id = input.proposedId.trim().toLowerCase();
    const validFormat = VALID_PKG_ID_RE.test(id);
    const exactConflict = catalog.packages.some(p => p.id.toLowerCase() === id);
    const bare = id.replace(/^cortico-world-/, '');
    const similarIds = bare.length >= 2
      ? catalog.packages
          .filter(p => p.id.toLowerCase() !== id && p.id.toLowerCase().replace(/^cortico-world-/, '').includes(bare))
          .slice(0, 5)
          .map(p => p.id)
      : [];
    report.idCheck = { proposedId: id, validFormat, exactConflict, similarIds };
  }

  if (typeof input.proposedDescription === 'string') {
    const desc = input.proposedDescription.trim();
    const blockedByFilter = UNSUITABLE_RE.test(desc);
    const tokenCount = tokens(desc).size;
    const warnings: string[] = [];
    if (!desc) warnings.push('缺少作者简介，自然语言检索将只能依赖工具声明。');
    if (blockedByFilter) warnings.push('简介命中了否定/计划中/敏感词或注入符号过滤规则，该句不会作为能力证据入库。');
    if (desc && tokenCount < 4) warnings.push('简介有效词元较少（<4），建议补充具体动作与使用场景。');
    report.descriptionCheck = { indexedTokens: tokenCount, blockedByFilter, warnings };
  }

  if (Array.isArray(input.proposedTools)) {
    const issues: string[] = [];
    let validNames = 0;
    let usableClaims = 0;
    for (const tool of input.proposedTools.slice(0, 20)) {
      const name = typeof tool?.name === 'string' ? tool.name.trim() : '';
      const desc = typeof tool?.description === 'string' ? tool.description.trim() : '';
      const nameOk = VALID_TOOL_NAME_RE.test(name);
      if (nameOk) validNames++;
      else issues.push(`工具名「${name || '(空)'}」不符合 ^[\\w.-]{1,96}$ 规范`);

      if (!desc) {
        issues.push(`工具「${name || '(空)'}」缺少 description，无法生成能力证据`);
      } else if (UNSUITABLE_RE.test(desc)) {
        issues.push(`工具「${name}」的 description 命中过滤词（否定/计划中/密钥/特殊符号），将被降级跳过`);
      } else if (nameOk && key(desc).length >= 2) {
        usableClaims++;
      }
    }
    report.toolsCheck = { total: input.proposedTools.length, validNames, usableClaims, issues: issues.slice(0, 8) };
  }

  return report;
}

/**
 * Provide concrete, verifiable authoring guidance based on Compass's actual
 * indexing rules so a developer knows how to write discoverable declarations.
 */
export function buildDraftGuidance(_query: string) {
  return {
    avoidInClaims: ['计划支持 / 待实现 / TODO', '暂不支持 / 不具备等否定句（易被索引降级）', '密码 / 密钥 / URL / <>` 等敏感或注入符号'],
    tip: '建议在作者简介与工具 description 中用完整动宾短语写清核心动作、输入来源与输出结果（每个工具聚焦单一可核实动作），避免使用“计划支持”或占位符。',
  };
}

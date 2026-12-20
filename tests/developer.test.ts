import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chatReceipt } from '../src/compass/chat.ts';
import { auditExtensionDraft } from '../src/compass/developer.ts';
import type { Catalog } from '../src/compass/types.ts';

const catalog: Catalog = JSON.parse(readFileSync('data/enhanced-catalog.json', 'utf8'));

test('developer audit flags exact package conflict, filter-blocked prose, and invalid tool names', () => {
  const existingId = catalog.packages[0].id;
  const report = auditExtensionDraft(catalog, {
    proposedId: existingId,
    proposedDescription: '计划支持全自动控制',
    proposedTools: [
      { name: 'valid_tool', description: '按用户要求定时提醒并发送桌面通知' },
      { name: 'bad tool!', description: '合法描述' },
      { name: 'missing_desc' },
      { name: 'secret_leak', description: '需要填写密码才能使用' },
    ],
  });
  assert.equal(report.idCheck?.exactConflict, true);
  assert.equal(report.descriptionCheck?.blockedByFilter, true);
  assert.equal(report.toolsCheck?.total, 4);
  assert.equal(report.toolsCheck?.validNames, 3);
  assert.equal(report.toolsCheck?.usableClaims, 1);
  assert.equal(report.toolsCheck?.issues.length, 3);
});

test('compass_check_idea keeps baseline receipt when no draft is passed and attaches developerAudit when passed', () => {
  const plain = JSON.parse(chatReceipt(catalog, 'compass_check_idea', '表情包管理', 'darwin', true));
  assert.equal(plain.developerAudit, undefined);

  const withDraft = JSON.parse(
    chatReceipt(catalog, 'compass_check_idea', '表情包管理', 'darwin', true, undefined, false, false, {}, {
      proposedId: 'cortico-world-fresh-helper-demo',
      proposedDescription: '帮助用户在本地快速检索并整理个人收藏的图片与表情包',
      proposedTools: [{ name: 'helper_search', description: '按标签和文件名搜索本地图片集合' }],
    }),
  );
  assert.equal(withDraft.developerAudit.idCheck.exactConflict, false);
  assert.equal(withDraft.developerAudit.idCheck.validFormat, true);
  assert.equal(withDraft.developerAudit.descriptionCheck.blockedByFilter, false);
  assert.equal(withDraft.developerAudit.toolsCheck.usableClaims, 1);
  assert.ok(Array.isArray(plain.coveredCapabilities));
  assert.ok(typeof plain.draftGuidance.tip === 'string' && plain.draftGuidance.tip.length > 0);
  assert.ok(plain.draftGuidance.avoidInClaims.length >= 2);
});

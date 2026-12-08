#!/usr/bin/env node
/**
 * One-command fast release script for cortico-world-compass.
 *
 * Usage:
 *   node scripts/release.mjs <version> [--local-publish] [--dry-run]
 *
 * Default mode (fastest):
 *   bumps package.json + package-lock.json -> checks CHANGELOG -> runs verify
 *   -> runs Cortico check:extension (if CORTICO_REPO is set) -> commits & pushes
 *   main + v<version> tag so GitHub Actions finishes Release + gh-pages + npm.
 *
 * Local publish mode (--local-publish):
 *   also packs tarball, creates GitHub Release, syncs gh-pages, and runs npm publish
 *   interactively in your local terminal.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const version = args.find((a) => !a.startsWith('--'));
const localPublish = args.includes('--local-publish');
const dryRun = args.includes('--dry-run');

if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error('Usage: node scripts/release.mjs <semver> [--local-publish] [--dry-run]');
  process.exit(1);
}

const tag = `v${version}`;
const isPrerelease = version.includes('-');
const npmTag = isPrerelease ? 'next' : 'latest';
const root = process.cwd();

const run = (cmd, cmdArgs, opts = {}) => {
  console.log(`$ ${cmd} ${cmdArgs.join(' ')}`);
  if (dryRun) return '';
  return execFileSync(cmd, cmdArgs, { stdio: 'inherit', cwd: root, ...opts });
};

// 1. Check CHANGELOG.md heading
const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
if (!new RegExp(`^##\\s+${version.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\b`, 'm').test(changelog)) {
  console.error(`ERROR: CHANGELOG.md is missing a "## ${version}" heading.`);
  process.exit(1);
}

// 2. Sync package.json & package-lock.json version
const pkgPath = join(root, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
pkg.version = version;
if (!dryRun) writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`);

const lockPath = join(root, 'package-lock.json');
if (existsSync(lockPath)) {
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  lock.version = version;
  if (lock.packages?.['']) lock.packages[''].version = version;
  if (!dryRun) writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
}

// 3. Verify build, types, and tests
run('npm', ['run', 'verify']);

// 4. Optional Cortico extension check
const corticoRepo = process.env.CORTICO_REPO;
if (corticoRepo && existsSync(corticoRepo)) {
  run('pnpm', ['--dir', corticoRepo, 'check:extension', root]);
}

// 5. Commit, tag, and push to GitHub
run('git', ['add', '-A']);
run('git', ['commit', '-m', `Release ${version}`]);
run('git', ['tag', '-a', tag, '-m', `Release ${version}`]);
run('git', ['push', 'origin', 'main', tag]);

if (!localPublish) {
  console.log(`\nPushed ${tag}. GitHub Actions (.github/workflows/release.yml) will create the Release, sync gh-pages, and publish to npm (${npmTag}).`);
  process.exit(0);
}

// 6. Local fallback publish (GitHub Release + gh-pages + npm)
const tarball = dryRun
  ? `${pkg.name}-${version}.tgz`
  : execFileSync('npm', ['pack', '--ignore-scripts', '--pack-destination', '/tmp'], { cwd: root, encoding: 'utf8' })
      .trim()
      .split('\n')
      .at(-1);
const tarballPath = `/tmp/${tarball}`;

const ghArgs = ['release', 'create', tag, tarballPath, '--title', `扩展指南针 ${tag}`, '--generate-notes'];
if (isPrerelease) ghArgs.push('--prerelease');
run('gh', ghArgs);

run('npm', ['publish', tarballPath, '--tag', npmTag, '--registry=https://registry.npmjs.org/']);
console.log(`\nPublished ${pkg.name}@${version} (${npmTag}).`);

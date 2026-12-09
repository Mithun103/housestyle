'use strict';
// End-to-end smoke test: runs the real CLI in a throwaway folder and a throwaway HOME.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const cli = path.join(__dirname, '..', 'bin', 'cli.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'housestyle-'));
const fakeHome = path.join(tmp, 'home');
const proj = path.join(tmp, 'proj');
fs.mkdirSync(fakeHome);
fs.mkdirSync(proj);
const env = { ...process.env, HOME: fakeHome, USERPROFILE: fakeHome, NO_COLOR: '1' };
const run = (...args) => execFileSync(process.execPath, [cli, ...args], { cwd: proj, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const has = (...p) => fs.existsSync(path.join(proj, ...p));
const sk = (root) => path.join(root, 'skills', 'housestyle', 'SKILL.md');

execFileSync('git', ['init', '-q'], { cwd: proj });

// install (project, both tools)
run('install', '--tool', 'all', '--project', '-y');
assert(has('.agent', 'skills', 'housestyle', 'SKILL.md'), 'antigravity skill');
assert(has('.agent', 'workflows', 'learn-codebase.md'), 'antigravity learn command');
assert(has('.agent', 'workflows', 'check-staged.md'), 'antigravity check command');
assert(has('.claude', 'skills', 'housestyle', 'references', 'categories.md'), 'claude categories');
assert(has('.claude', 'commands', 'check-staged.md'), 'claude check command');

// status + doctor
assert(/Antigravity\s+project/.test(run('status')), 'status shows install');
run('doctor');

// update is idempotent and never touches .housestyle
fs.mkdirSync(path.join(proj, '.housestyle'));
fs.writeFileSync(path.join(proj, '.housestyle', 'conventions.md'), 'Generated: 2026-01-01\nCommit: abc1234\n#### C01-01 test\n');
assert(/Updated/.test(run('update')), 'update runs');
assert(has('.housestyle', 'conventions.md'), 'conventions untouched by update');

// uninstall keeps conventions; purge removes them
run('uninstall', '--tool', 'all', '--project', '-y');
assert(!has('.agent', 'skills', 'housestyle', 'SKILL.md'), 'skill removed');
assert(!has('.claude', 'commands', 'learn-codebase.md'), 'command removed');
assert(has('.housestyle', 'conventions.md'), 'conventions kept on uninstall');
run('uninstall', '--tool', 'all', '--project', '-y', '--purge');
assert(!has('.housestyle'), 'conventions purged');

// global install goes to the (fake) home only
run('install', '--tool', 'all', '--global', '-y');
assert(fs.existsSync(sk(path.join(fakeHome, '.claude'))), 'global claude skill');
assert(fs.existsSync(sk(path.join(fakeHome, '.gemini', 'antigravity'))), 'global antigravity skill');
assert(!has('.claude'), 'global install did not touch project');

// bad input fails loudly
assert.throws(() => run('--tool', 'nope', '-y'), 'unknown tool must exit non-zero');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('smoke test passed');

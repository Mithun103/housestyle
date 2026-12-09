#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');
const { execFileSync } = require('child_process');
const pkg = require('../package.json');

const NAME = 'housestyle';
const TEMPLATES = path.join(__dirname, '..', 'templates');
const HOME = os.homedir();
const CMD_FILES = ['learn-codebase.md', 'check-staged.md'];
const CONVENTIONS_REL = path.join('.housestyle', 'conventions.md');

// ---------- color helpers (no dependencies) ----------
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : String(s));
const bold = c('1'), dim = c('2'), red = c('31'), green = c('32'), yellow = c('33'), cyan = c('36');

// ---------- supported tools ----------
const TOOLS = {
  antigravity: {
    label: 'Antigravity',
    hint: '.agent/skills + .agent/workflows',
    project: { skill: ['.agent', 'skills', NAME], commands: ['.agent', 'workflows'] },
    global: {
      skill: [HOME, '.gemini', 'antigravity', 'skills', NAME],
      commands: [HOME, '.gemini', 'antigravity', 'global_workflows'],
    },
  },
  claude: {
    label: 'Claude Code',
    hint: '.claude/skills + .claude/commands',
    project: { skill: ['.claude', 'skills', NAME], commands: ['.claude', 'commands'] },
    global: {
      skill: [HOME, '.claude', 'skills', NAME],
      commands: [HOME, '.claude', 'commands'],
    },
  },
};
const SCOPES = ['project', 'global'];

// ---------- args ----------
const COMMANDS = ['install', 'update', 'uninstall', 'status', 'doctor'];

function parseArgs(argv) {
  const a = { command: null, tools: null, scope: null, purge: false, dry: false, yes: false, help: false, version: false, bad: [] };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (COMMANDS.includes(x) && !a.command) a.command = x;
    else if (x === '--uninstall') a.command = 'uninstall';
    else if (x === '--purge') a.purge = true;
    else if (x === '--global' || x === '-g') a.scope = 'global';
    else if (x === '--project' || x === '-p') a.scope = 'project';
    else if (x === '--dry-run') a.dry = true;
    else if (x === '--yes' || x === '-y') a.yes = true;
    else if (x === '--help' || x === '-h') a.help = true;
    else if (x === '--version' || x === '-v') a.version = true;
    else if (x === '--tool' || x === '-t') {
      const v = (argv[++i] || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      a.tools = v.includes('all') ? Object.keys(TOOLS) : v;
    } else a.bad.push(x);
  }
  return a;
}

function help() {
  console.log(`
${bold(NAME)} v${pkg.version}
Learns your codebase's real conventions, then checks staged changes against them.
Adds ${cyan('/learn-codebase')} and ${cyan('/check-staged')} to your AI coding agent.

${bold('Usage')}
  npx github:<owner>/${NAME} [command] [options]

${bold('Commands')}
  install      interactive install (default)
  update       refresh installed skill and commands (keeps your rules)
  uninstall    remove skill and commands (keeps .housestyle/ unless --purge)
  status       show what is installed and how fresh your conventions are
  doctor       check Node, git and folder permissions

${bold('Options')}
  -t, --tool <list>   antigravity, claude, or all (comma separated)
  -p, --project       current project (default)
  -g, --global        all your projects
  -y, --yes           skip prompts and confirmation
      --purge         with uninstall, also delete .housestyle/
      --dry-run       show what would happen, change nothing
  -h, --help          show this help
  -v, --version       show version
`);
}

// ---------- interactive prompts (arrow keys, space, enter) ----------
function select({ message, choices, multi = false }) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) return reject(new Error('NO_TTY'));
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();

    let cursor = 0;
    const picked = new Set(multi ? [0] : []);
    let drawn = 0;

    const render = () => {
      if (drawn) process.stdout.write(`\x1b[${drawn}A\x1b[0J`);
      const lines = [`${green('?')} ${bold(message)} ${dim(multi ? '(space to toggle, enter to confirm)' : '(arrows, enter to confirm)')}`];
      choices.forEach((ch, i) => {
        const on = i === cursor;
        const mark = multi ? (picked.has(i) ? green('[x]') : '[ ]') : on ? cyan('(*)') : '( )';
        lines.push(`  ${on ? cyan('>') : ' '} ${mark} ${on ? cyan(ch.label) : ch.label}${ch.hint ? dim('  ' + ch.hint) : ''}`);
      });
      process.stdout.write(lines.join('\n') + '\n');
      drawn = lines.length;
    };

    const finish = (value) => {
      process.stdin.removeListener('keypress', onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write(`\x1b[${drawn}A\x1b[0J`);
      const shown = multi ? value.map((v) => v.label).join(', ') : value.label;
      process.stdout.write(`${green('✔')} ${bold(message)} ${cyan(shown)}\n`);
      resolve(value);
    };

    const onKey = (_s, key) => {
      if (!key) return;
      if (key.ctrl && key.name === 'c') {
        process.stdin.setRawMode(false);
        process.stdout.write('\n');
        process.exit(130);
      }
      if (key.name === 'up' || key.name === 'k') cursor = (cursor - 1 + choices.length) % choices.length;
      else if (key.name === 'down' || key.name === 'j') cursor = (cursor + 1) % choices.length;
      else if (key.name === 'space' && multi) picked.has(cursor) ? picked.delete(cursor) : picked.add(cursor);
      else if (key.name === 'return') {
        if (multi) {
          if (picked.size === 0) return;
          return finish([...picked].sort().map((i) => choices[i]));
        }
        return finish(choices[cursor]);
      }
      render();
    };

    process.stdin.on('keypress', onKey);
    render();
  });
}

const confirm = (message) =>
  select({ message, choices: [{ label: 'Yes', value: true }, { label: 'No', value: false }] }).then((r) => r.value);

// ---------- filesystem helpers ----------
const resolveDir = (parts) => (path.isAbsolute(parts[0]) ? path.join(...parts) : path.join(process.cwd(), ...parts));
const dirs = (toolKey, scope) => {
  const t = TOOLS[toolKey][scope];
  return { skillDir: resolveDir(t.skill), cmdDir: resolveDir(t.commands) };
};

function copyTree(src, dest, dry, log) {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyTree(s, d, dry, log);
    else {
      const existed = fs.existsSync(d);
      const same = existed && fs.readFileSync(d, 'utf8') === fs.readFileSync(s, 'utf8');
      log.push({ file: d, status: same ? 'unchanged' : existed ? 'updated' : 'created' });
      if (!dry && !same) {
        fs.mkdirSync(path.dirname(d), { recursive: true });
        fs.copyFileSync(s, d);
      }
    }
  }
}

function isInstalled(toolKey, scope) {
  const { skillDir, cmdDir } = dirs(toolKey, scope);
  return fs.existsSync(path.join(skillDir, 'SKILL.md')) && CMD_FILES.every((f) => fs.existsSync(path.join(cmdDir, f)));
}

function installedVersion(toolKey, scope) {
  try {
    return fs.readFileSync(path.join(dirs(toolKey, scope).skillDir, '.version'), 'utf8').trim();
  } catch (_) {
    return null;
  }
}

function install(toolKey, scope, dry) {
  const { skillDir, cmdDir } = dirs(toolKey, scope);
  const log = [];
  copyTree(path.join(TEMPLATES, 'skill'), skillDir, dry, log);
  copyTree(path.join(TEMPLATES, 'commands'), cmdDir, dry, log);
  const vfile = path.join(skillDir, '.version');
  if (!dry) fs.writeFileSync(vfile, pkg.version + '\n');
  if (!dry) {
    const must = [path.join(skillDir, 'SKILL.md'), path.join(skillDir, 'references', 'categories.md'), ...CMD_FILES.map((f) => path.join(cmdDir, f))];
    for (const f of must) if (!fs.existsSync(f)) throw new Error(`Verification failed, file missing: ${f}`);
  }
  return log;
}

function uninstall(toolKey, scope, dry) {
  const { skillDir, cmdDir } = dirs(toolKey, scope);
  const log = [];
  const targets = [
    path.join(skillDir, 'SKILL.md'),
    path.join(skillDir, 'references', 'categories.md'),
    path.join(skillDir, '.version'),
    ...CMD_FILES.map((f) => path.join(cmdDir, f)),
  ];
  for (const f of targets) {
    if (fs.existsSync(f)) {
      log.push({ file: f, status: 'removed' });
      if (!dry) fs.unlinkSync(f);
    }
  }
  if (!dry) {
    const stop = scope === 'global' ? HOME : process.cwd();
    for (const d of [path.join(skillDir, 'references'), skillDir, cmdDir]) pruneEmpty(d, stop);
  }
  return log;
}

// remove a folder if empty, then its parents, never going above `stop`
function pruneEmpty(dir, stop) {
  let cur = path.resolve(dir);
  const root = path.resolve(stop);
  while (cur.startsWith(root + path.sep) && cur !== root) {
    try { fs.rmdirSync(cur); } catch (_) { return; } // not empty or missing
    cur = path.dirname(cur);
  }
}

function purgeConventions(dry) {
  const dir = path.join(process.cwd(), '.housestyle');
  const log = [];
  if (fs.existsSync(dir)) {
    log.push({ file: dir, status: 'removed' });
    if (!dry) fs.rmSync(dir, { recursive: true, force: true });
  } else log.push({ file: dir, status: 'not found' });
  return log;
}

function printLog(log) {
  const col = { created: green, updated: yellow, unchanged: dim, removed: red };
  for (const { file, status } of log) {
    console.log(`  ${(col[status] || dim)(status.padEnd(10))} ${path.relative(process.cwd(), file) || file}`);
  }
}

// ---------- git helpers ----------
function git(args) {
  try {
    return execFileSync('git', args, { stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' }).trim();
  } catch (_) {
    return null;
  }
}

// ---------- status ----------
function conventionsInfo() {
  const top = git(['rev-parse', '--show-toplevel']) || process.cwd();
  const file = path.join(top, CONVENTIONS_REL);
  if (!fs.existsSync(file)) return { file, exists: false };
  const text = fs.readFileSync(file, 'utf8');
  const gen = (text.match(/^Generated:\s*(.+)$/m) || [])[1];
  const commit = (text.match(/^Commit:\s*([0-9a-f]{7,40})/m) || [])[1];
  let behind = null;
  if (commit) {
    const n = git(['rev-list', '--count', `${commit}..HEAD`]);
    if (n !== null && /^\d+$/.test(n)) behind = Number(n);
  }
  const rules = (text.match(/^#### C\d{2}-\d+/gm) || []).length;
  return { file, exists: true, gen, commit, behind, rules };
}

function status(args) {
  console.log(bold('Installed'));
  let any = false;
  for (const key of args.tools || Object.keys(TOOLS)) {
    for (const scope of args.scope ? [args.scope] : SCOPES) {
      if (isInstalled(key, scope)) {
        any = true;
        const v = installedVersion(key, scope);
        const note = v && v !== pkg.version ? yellow(` (v${v}, update available: run "update")`) : dim(` v${v || '?'}`);
        console.log(`  ${green('✔')} ${TOOLS[key].label.padEnd(12)} ${scope.padEnd(8)}${note}`);
      } else console.log(`  ${dim('-')} ${TOOLS[key].label.padEnd(12)} ${scope.padEnd(8)}${dim(' not installed')}`);
    }
  }
  if (!any) console.log(dim(`  Nothing installed yet. Run: npx github:<owner>/${NAME}`));

  console.log('\n' + bold('Conventions'));
  const info = conventionsInfo();
  if (!info.exists) {
    console.log(`  ${yellow('!')} ${path.relative(process.cwd(), info.file)} not found. Type ${cyan('/learn-codebase')} in your agent.`);
    return;
  }
  const stale = info.behind !== null && info.behind > 50;
  console.log(`  ${green('✔')} ${path.relative(process.cwd(), info.file)}`);
  console.log(`    rules: ${info.rules}   generated: ${info.gen || 'unknown'}`);
  if (info.behind !== null) {
    console.log(`    ${stale ? yellow('stale') : green('fresh')}: ${info.behind} commit(s) behind HEAD${stale ? ` ${dim('(re-run /learn-codebase)')}` : ''}`);
  } else console.log(dim('    freshness unknown (no Commit: line or not a git repo)'));
}

// ---------- doctor ----------
function doctor() {
  let failed = 0;
  const row = (ok, label, fix) => {
    if (!ok) failed++;
    console.log(`  ${ok ? green('✔') : red('✘')} ${label}${!ok && fix ? dim('\n      fix: ' + fix) : ''}`);
  };
  const major = Number(process.versions.node.split('.')[0]);
  row(major >= 16, `Node ${process.versions.node} (need >= 16)`, 'install the current LTS from nodejs.org');
  const gv = git(['--version']);
  row(!!gv, gv || 'git installed', 'install git from git-scm.com');
  const top = git(['rev-parse', '--show-toplevel']);
  row(!!top, top ? `inside a git repo (${top})` : 'inside a git repo', 'run from your project folder (needs a .git directory)');
  let writable = true;
  try { fs.accessSync(process.cwd(), fs.constants.W_OK); } catch (_) { writable = false; }
  row(writable, 'current folder is writable', 'check folder permissions');
  const intact = ['skill/SKILL.md', 'skill/references/categories.md', ...CMD_FILES.map((f) => 'commands/' + f)].every((f) => fs.existsSync(path.join(TEMPLATES, f)));
  row(intact, 'package templates intact', 'reinstall the package');
  const staged = top ? git(['diff', '--staged', '--name-only']) : null;
  if (top) console.log(`  ${dim('i')} ${staged ? staged.split('\n').length : 0} staged file(s) ready for /check-staged`);
  console.log(failed ? red(`\n${failed} problem(s) found.`) : green('\nAll good.'));
  if (failed) process.exitCode = 1;
}

// ---------- main ----------
async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.version) return console.log(pkg.version);
  if (args.help || args.bad.length) {
    if (args.bad.length) console.error(red(`Unknown option or command: ${args.bad.join(', ')}`));
    help();
    if (args.bad.length) process.exitCode = 1;
    return;
  }

  const command = args.command || 'install';
  console.log(`\n${bold(cyan(NAME))} ${dim('v' + pkg.version)}\n`);

  if (args.tools) {
    const bad = args.tools.filter((x) => !TOOLS[x]);
    if (bad.length) {
      console.error(red(`Unknown tool: ${bad.join(', ')}. Choose from: ${Object.keys(TOOLS).join(', ')}, all`));
      process.exit(1);
    }
  }

  if (command === 'status') return status(args);
  if (command === 'doctor') return doctor();

  let tools = args.tools;
  let scope = args.scope;
  const interactive = !args.yes && process.stdin.isTTY;

  if (command === 'update') {
    // act on whatever is already installed, unless narrowed by flags
    const found = [];
    for (const key of tools || Object.keys(TOOLS)) {
      for (const sc of scope ? [scope] : SCOPES) if (isInstalled(key, sc)) found.push([key, sc]);
    }
    if (!found.length) return console.log(yellow('Nothing to update. Run install first.'));
    for (const [key, sc] of found) {
      console.log(bold(`${TOOLS[key].label} (${sc})`));
      printLog(install(key, sc, args.dry));
      console.log('');
    }
    return console.log(args.dry ? dim('Dry run: nothing written.') : green('✔ Updated.') + ' Your .housestyle/ rules were not touched.');
  }

  try {
    if (!tools) {
      if (!interactive) tools = ['antigravity'];
      else {
        const r = await select({
          message: 'Which agent(s) do you want to set up?',
          multi: true,
          choices: Object.entries(TOOLS).map(([value, t]) => ({ value, label: t.label, hint: t.hint })),
        });
        tools = r.map((x) => x.value);
      }
    }
    if (!scope) {
      if (!interactive) scope = 'project';
      else {
        const r = await select({
          message: 'Where should it be installed?',
          choices: [
            { value: 'project', label: 'This project', hint: process.cwd() },
            { value: 'global', label: 'Global', hint: 'available in all your projects' },
          ],
        });
        scope = r.value;
      }
    }
    if (interactive) {
      const verb = command === 'uninstall' ? 'Uninstall from' : 'Install into';
      const ok = await confirm(`${verb} ${tools.map((x) => TOOLS[x].label).join(' + ')} (${scope})?`);
      if (!ok) return console.log(dim('\nCancelled. Nothing was changed.'));
    }
  } catch (e) {
    if (e.message === 'NO_TTY') { tools = tools || ['antigravity']; scope = scope || 'project'; }
    else throw e;
  }

  if (args.dry) console.log(yellow('Dry run: nothing will be written.\n'));

  if (command === 'uninstall') {
    for (const key of tools) {
      console.log(bold(`${TOOLS[key].label} (${scope})`));
      printLog(uninstall(key, scope, args.dry));
      console.log('');
    }
    if (args.purge) { console.log(bold('Conventions')); printLog(purgeConventions(args.dry)); console.log(''); }
    else console.log(dim('Kept .housestyle/ (your learned conventions). Use --purge to delete it.\n'));
    return console.log(green('Done.'));
  }

  for (const key of tools) {
    console.log(bold(`${TOOLS[key].label} (${scope})`));
    printLog(install(key, scope, args.dry));
    console.log('');
  }
  if (args.dry) return console.log(dim('Re-run without --dry-run to apply.'));

  console.log(green('✔ Installed.') + ' Existing .housestyle/ rules (if any) were left untouched.\n');
  console.log(bold('Next steps'));
  console.log(`  1. Restart or reopen your agent session in this project.`);
  console.log(`  2. Type ${cyan('/learn-codebase')} to learn and save your conventions.`);
  console.log(`     Narrow it with a path, e.g. ${cyan('/learn-codebase src/api')}`);
  console.log(`  3. Review ${dim('.housestyle/conventions.md')}, add your own rules under "Manual rules (preserved)", and commit it.`);
  console.log(`  4. Stage your changes, then type ${cyan('/check-staged')} before every commit.\n`);
  console.log(dim(`Run "status" any time to see what is installed. If commands do not appear, check your tool's docs: folder paths can change between versions.\n`));
}

main().catch((e) => {
  console.error(red(`\nError: ${e.message}`));
  process.exit(1);
});

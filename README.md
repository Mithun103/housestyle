# housestyle

> Your codebase already has rules. Nobody wrote them down.
> **housestyle** learns them from the code itself, then checks your staged changes against them.

housestyle adds two slash commands to your AI coding agent (**Antigravity** and **Claude Code**):

| Command | What it does |
|---|---|
| `/learn-codebase [path]` | Reads your codebase and saves every convention to `.housestyle/conventions.md`. Each rule comes with file:line evidence and a frequency count (for example "41 of 44 places"). |
| `/check-staged` | Reviews your **staged git changes** against those rules and reports each inconsistency with evidence and a suggested fix. Read-only: it never edits, unstages, or commits anything. |

## Install

Requires [Node.js](https://nodejs.org) 16+ and git.

```bash
npx github:Mithun103/housestyle
```

Pick your agent(s) with the arrow keys and space, choose where to install (this project or global), then restart your agent session.

## Quick start

1. Install with the command above.
2. In your agent, type `/learn-codebase` to learn and save your conventions.
3. Review `.housestyle/conventions.md`, add your own rules under **Manual rules (preserved)**, and **commit it** so your whole team shares the same rules.
4. Make your changes and stage them with `git add`.
5. Type `/check-staged` before you commit.

Tip: in a big monorepo, narrow the scan with a path, for example `/learn-codebase src/api`.

## What it learns

`/learn-codebase` covers 20 categories:

| | | |
|---|---|---|
| Structure | Naming | Imports |
| **Function signatures and argument passing** | **Initialization and config** | **Validation** |
| **DB queries** | Error handling | Logging |
| API contracts | Async and concurrency | Types and data modeling |
| Constants | Comments and docs | Testing |
| Dependencies | Security | Performance |
| Reuse registry (helpers you should reuse) | Git and release conventions | |

## How it stays honest

- **The codebase is the source of truth**, never generic best practice.
- A pattern only becomes a rule if it appears in 2+ places and covers at least 70% of comparable code. Otherwise it is marked **Mixed** or **Legacy**, and `/check-staged` will not flag it.
- Every claim cites file:line. Anything unverified is marked `[uncertain]`.
- `/learn-codebase` writes only `.housestyle/conventions.md`. `/check-staged` writes nothing.

## What `/check-staged` reports

1. **Verdict:** consistent, minor deviations, or major deviations, plus whether your rules file is fresh or stale.
2. **Findings** grouped as Must fix, Should fix, and Nit, each with the rule, the evidence, and a suggested fix.
3. **Verified consistent:** what was checked and matched.
4. **No matching rule:** new patterns that your rules file does not cover yet.
5. **Reuse opportunities:** existing helpers your change should use instead of new code.

## CLI

```bash
npx github:Mithun103/housestyle                 # interactive install
npx github:Mithun103/housestyle install --tool all --project -y
npx github:Mithun103/housestyle status          # what is installed, how fresh your rules are
npx github:Mithun103/housestyle doctor          # check Node, git, and permissions
npx github:Mithun103/housestyle update          # refresh the skill, keep your rules
npx github:Mithun103/housestyle uninstall       # keeps .housestyle/ (add --purge to delete it)
```

Options:

| Option | Meaning |
|---|---|
| `-t, --tool <list>` | `antigravity`, `claude`, or `all` (comma separated) |
| `-p, --project` | Install into the current project (default) |
| `-g, --global` | Install for all your projects |
| `-y, --yes` | Skip prompts and confirmation |
| `--dry-run` | Show what would happen, change nothing |
| `--purge` | With `uninstall`, also delete `.housestyle/` |

To pin a version: `npx github:Mithun103/housestyle#v1.0.0`

## Where files go

| Agent | Skill | Commands |
|---|---|---|
| Antigravity (project) | `.agent/skills/housestyle/` | `.agent/workflows/` |
| Claude Code (project) | `.claude/skills/housestyle/` | `.claude/commands/` |
| Your learned rules | `.housestyle/conventions.md` (commit this) | |

## Troubleshooting

- **`/learn-codebase` does not appear:** restart your agent session, then run `npx github:Mithun103/housestyle status`. If it shows as installed, check your agent's docs. Folder paths for skills and commands can change between versions, and they are listed in the `TOOLS` block at the top of `bin/cli.js`.
- **`/check-staged` says there are no staged changes:** run `git add` on the files first.
- **`/check-staged` says conventions are missing:** run `/learn-codebase` first.
- **A stale warning:** your codebase has moved on since the rules were learned. Run `/learn-codebase` again. Your manual rules are kept.
- **Something else is wrong:** run `npx github:Mithun103/housestyle doctor`.

## Safety

housestyle runs inside an AI agent that has real access to your files. It is designed to be read-only on your source code and only writes `.housestyle/conventions.md`, but you should skim `templates/skill/SKILL.md` before your first run to confirm the limits suit your project.

## License

MIT

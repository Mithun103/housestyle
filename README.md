# housestyle

Your codebase already has rules. Nobody wrote them down. **housestyle** learns them from the code itself, then checks your staged changes against them.

It adds two slash commands to your AI coding agent (Antigravity, Claude Code):

| Command | What it does |
|---|---|
| `/learn-codebase [path]` | Reads your whole codebase and saves every convention to `.housestyle/conventions.md`: function signatures and argument passing, initialization, validation, DB queries, error handling, naming, tests, and more. Each rule has file:line evidence and a frequency count (for example "41 of 44 places"). |
| `/check-staged` | Reviews your **staged git changes** against those rules and reports each inconsistency with evidence and a suggested fix. Read-only: it never edits, unstages, or commits. |

## Install

Requires Node.js 16+ and git.

```bash
npx github:YOURNAME/housestyle
```

Pick your agent(s) and where to install, then restart your agent session.

## Use

1. `/learn-codebase`  learn and save your conventions (once, then whenever the codebase changes a lot)
2. Review `.housestyle/conventions.md`, add your own rules under **Manual rules (preserved)**, and **commit it** so your whole team shares the same rules
3. `git add` your changes, then `/check-staged` before each commit

## CLI

```bash
npx github:YOURNAME/housestyle              # interactive install
npx github:YOURNAME/housestyle install --tool all --project -y
npx github:YOURNAME/housestyle status       # what is installed, how fresh your rules are
npx github:YOURNAME/housestyle doctor       # check Node, git, permissions
npx github:YOURNAME/housestyle update       # refresh the skill, keep your rules
npx github:YOURNAME/housestyle uninstall    # keeps .housestyle/ (add --purge to delete)
```

Options: `--tool antigravity|claude|all`, `--project`, `--global`, `--yes`, `--dry-run`.

## How it stays honest

- The codebase is the source of truth, never generic best practice.
- A pattern is only a rule if it is used in 2+ places and covers at least 70% of comparable code. Otherwise it is marked Mixed or Legacy, and `/check-staged` will not flag it.
- Every claim cites file:line.
- `/learn-codebase` writes only `.housestyle/conventions.md`. `/check-staged` writes nothing.

## License

MIT

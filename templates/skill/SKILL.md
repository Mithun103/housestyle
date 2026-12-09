---
name: housestyle
description: Learns a codebase's real coding conventions and checks staged git changes against them. Two modes. LEARN (/learn-codebase [path]) scans the codebase, extracts every established convention (function signatures and argument passing, initialization, validation, DB queries, error handling, logging, naming, structure, tests) with file:line evidence, and saves them to .housestyle/conventions.md in the repository root. CHECK (/check-staged) reviews staged changes against that file and reports every inconsistency. Use whenever the user types /learn-codebase or /check-staged, or mentions house rules, coding standards, or style consistency, or asks to learn, document, or verify codebase conventions or the consistency of staged changes, even if they do not use those exact words.
---

# housestyle

## Mode routing
- `/learn-codebase [path]` → Mode A. Scope = `path` if given (package or folder), else the whole repo.
- `/check-staged` → Mode B.
- Unclear → ask ONE question: "Learn conventions (/learn-codebase) or check staged changes (/check-staged)?"

## Global rules (both modes)
- The codebase is the source of truth. NEVER apply generic best practice unless the codebase already follows it.
- Every claim MUST cite file:line. If unverified, write [uncertain].
- NEVER edit project source files. NEVER run `git add/restore/reset/commit/stash/checkout/clean`, install dependencies, run migrations, or touch any database or network.
- ALLOWED: read files, search, `git diff --staged`, `git status`, `git log`, `git blame`, `git grep`, `git rev-parse`, `git ls-files`, and listing/counting commands.
- The ONLY file this skill may write is `.housestyle/conventions.md` at the repository root (`git rev-parse --show-toplevel`), and only in Mode A. Create the `.housestyle/` folder if missing. Tell the user the file is meant to be committed so the whole team shares the same rules.
- STOP and ask before running any command not listed above.

---

## MODE A: LEARN

### A1. Plan
Read `references/categories.md` (the 20 convention categories C01-C20 and the rule entry format). Produce a short plan Artifact: languages and frameworks detected, modules and layers to sample, categories to cover. Then proceed without waiting.

### A2. Inventory
Read in this order: dependency manifests, directory tree, entry points, config and env handling, lint/format/type configs (eslint, prettier, ruff, black, editorconfig, tsconfig, mypy, etc.), CI files, test setup, DB layer (ORM, schema, migrations, seeds), API layer, shared utils. Record every rule already enforced by tooling under "Tooling-enforced rules".

### A3. Sampling and classification
- Sample EVERY layer and module (routes/controllers, services, repositories/DAOs, models, utils, jobs, tests, scripts).
- Measure frequency with `git grep` counts and report "N of M comparable instances".
- Use `git log` to see which pattern the NEWEST code uses; note migration direction when patterns conflict.
- Classify each pattern:
  - **Established**: at least 2 locations AND at least 70% of comparable instances.
  - **Mixed**: no pattern reaches 70%. Record competing patterns, counts, newer direction.
  - **Legacy**: older pattern being replaced.
- NEVER invent a rule. If nothing is found, record "Not found".

### A4. Write `.housestyle/conventions.md`
Structure:
1. `# Codebase Conventions`
2. `## Meta`: the first two lines MUST be exactly `Generated: <ISO date>` and `Commit: <full output of git rev-parse HEAD>` (tools parse these), then scope, languages/frameworks, files sampled, per-category coverage table.
3. `## Tooling-enforced rules`
4. `## Rules by category` (C01-C20, entries in the format from `references/categories.md`)
5. `## Canonical reference files`: the 5-10 best files to copy patterns from, with reasons.
6. `## Legacy and inconsistent zones`: paths whose patterns must NOT be copied.
7. `## Not found / not applicable`
8. `## Manual rules (preserved)`: if the file already exists, copy this section forward UNCHANGED. Merge new findings elsewhere, add a `## Changelog` entry, and never silently drop an existing rule.

### A5. Self-check, then report
- Every category C01-C20 has rules or an explicit "Not found / N/A" line.
- Every rule has 2+ evidence locations and a frequency count.
- No rule is generic or invented.
- Tell the user: coverage table, rule counts by status, top 5 inconsistent areas, file path written, and "run /check-staged before committing".

### A stop conditions
- Very large repo (about 2,000+ source files): work module by module, write sections incrementally, report coverage, and ask before skipping any module.
- Multiple languages or services: one section per language or service.

---

## MODE B: CHECK

### B1. Preconditions
- No `.housestyle/conventions.md` at the repository root → STOP; tell the user to run `/learn-codebase` first.
- Empty `git diff --staged` → STOP; report "No staged changes."
- Staleness: compare the `Commit:` hash in Meta with `git rev-parse HEAD`. If more than about 50 commits behind, or touched paths changed since, WARN to refresh with `/learn-codebase`, then continue.
- Diff over about 40 files → ask to review in batches by directory.

### B2. Plan
Short Artifact: staged files with change type, constructs to check, applicable categories.

### B3. Compare
- For each changed construct, load the matching rules. For rules with Medium/Low confidence, or if the file is stale, re-verify with 2 live examples from current code.
- Check all applicable categories, with extra depth on: signatures and argument passing (C04), initialization (C05), validation (C06), DB queries (C07), error handling (C08), reuse registry (C19), tests (C15).
- Also check readability and reliability: function length, nesting, dead code, missing awaits, unhandled edge cases, resource leaks, N+1 risk.
- Mixed rules: NEVER flag as a deviation. Matching the newer direction is fine; otherwise list under "No matching rule".
- No personal preferences, no generic best practice.

### B4. Output
1. **Verdict**: CONSISTENT / MINOR DEVIATIONS / MAJOR DEVIATIONS, counts per severity, conventions commit hash, stale or fresh.
2. **Findings** grouped as **Must fix** (reliability or bug risk), **Should fix** (clear convention mismatch), **Nit**. Each finding:
   - Where: staged file:line
   - Rule: ID and title (e.g., C07-03)
   - Established convention: one sentence + 2 reference file:line
   - Deviation: what the staged code does instead
   - Suggested fix: corrected snippet as text only. NEVER apply it.
3. **Verified consistent**: per category, what was checked and matched.
4. **No matching rule**: new patterns with no rule, with a suggestion to run `/learn-codebase` or add a manual rule.
5. **Reuse opportunities**: existing helpers the staged code should use instead of new code.

### B stop conditions
Stop and report if: no conventions file, no staged changes, or a needed baseline cannot be found. NEVER guess a convention.

## Done when
- Mode A: conventions.md written, self-check passed, coverage report delivered.
- Mode B: every staged file compared, every finding has a rule ID and file:line evidence, all report sections present, no project file modified.

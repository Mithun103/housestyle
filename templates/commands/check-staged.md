---
description: Check staged git changes against the saved housestyle conventions
---
1. Run the `housestyle` skill in CHECK mode (Mode B) on the staged changes (`git diff --staged`).
2. Read-only. Do not modify, unstage, or commit anything.
3. If `.housestyle/conventions.md` is missing, tell the user to run /learn-codebase first.

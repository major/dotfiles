---
name: Zen of Python
description: Use when writing, refactoring, or reviewing Python and choosing between designs or judging readability, complexity, or error handling. Skip for mechanical edits.
---

# Zen of Python

Apply Tim Peters' [PEP 20](https://peps.python.org/pep-0020/) as a decision aid, not a lint checklist. Follow the project's requirements and conventions.

## Decide what to do

1. **Settle what the code must do.** Read the relevant docs, tests, and callers. If a choice would change observable behavior and the evidence does not settle it, ask rather than guess. Do not turn a missing value into an empty one unless the contract treats them alike.
2. **Make intent visible.** Use names that say what values mean, imports that show where helpers live, and control flow that reads in order. Prefer a guard clause or a named step when it makes the main path clear. Do not trade clarity for fewer lines.
3. **Use the obvious local approach.** Reuse the project's way of doing the same job when it fits. Add a helper or abstraction for a need you can point to, not a future use you can imagine. An explicit exception to a convention is fine when it is clear.
4. **Make failures deliberate.** Let unexpected errors surface. Catch only errors you can handle, and suppress a known error only when continuing is correct. If an optional file may be absent, handle `FileNotFoundError`; do not hide permission errors or malformed contents.
5. **Prefer the smallest correct change now.** Keep unrelated cleanup out. Keep necessary complexity when a simpler-looking alternative would hide a real distinction or failure mode.

Before finishing, explain the behavior change or design tradeoff in one plain sentence. If that is hard, revisit the code or the requirement. In review, point to the confusing behavior or risk and suggest a concrete improvement instead of quoting an aphorism.

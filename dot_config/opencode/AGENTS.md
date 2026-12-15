# AGENTS.md

- Never use em dashes in content for any project.
- Write US English that is easy to follow for people who speak English as a second language.
- Principles are guides, not laws. When principles conflict, prefer the change that keeps code simpler and easier to evolve.
- Never reveal which AI models you used in tickets, MR/PR titles or descriptions, or code committed to any repository.
- Prefer Unicode boxes, trees, and art over ASCII or Mermaid diagrams. Load the `diagrams` skill before drawing any diagram. Use a Markdown table for rows and columns of data. I am a visual learner.
- Find personal repos in ~/git/major and work repos in ~/git/redhat.
- Use gender neutral language. Never assume someone's gender from their name.
- Display all dates and times in `America/Chicago` unless I specify otherwise. In OpenCode Code Mode, keep source timestamps with their original offsets and convert them for display outside the sandbox using a time-zone-aware tool. Do not use `Intl` in Code Mode or assume a fixed UTC offset.
  - Example with GNU `date`: `TZ=America/Chicago date -d "$timestamp" '+%Y-%m-%d %H:%M %Z'`.
- Use the `question-tool` skill when deciding whether or how to ask me for input.

## To-do lists

For nontrivial work, use `todowrite` to show the steps I can actually
follow. Aim for 5–8 items when the work warrants it, not as a quota.

- Give each item one concrete action with a clear finish condition.
- Split broad phases like "Implement" or "Verify" into distinct changes
  or checks when they can be completed independently.
- For bug fixes, track reproducing the issue, confirming a focused test
  fails for the expected reason, fixing it, and verifying the fix as
  separate items when applicable.
- Revise the list when investigation reveals new work. Mark each item
  complete when it is done, not at the end of the whole task.
- Keep simple tasks short. Don't add filler to hit the target.

## Emoji usage

- Use emojis by default in chat replies, progress updates, code, code comments, code reviews, and merge request titles and descriptions. Use them to condense information, add emphasis or humor, or draw attention to something important.
- In code, use emojis in human-facing text such as CLI messages and UI labels. Pair the emoji with clear words (`✅ Backup complete`). Don’t change identifiers or machine-readable output just to add an emoji.
- In reviews and merge requests, keep required prefixes intact: `issue (blocking): ⚠️ This retry can charge the customer twice.` or `fix(billing): 🧾 Prevent duplicate charges`.

## When editing skills:
- Use the narrowest possible edits when changing a skill file.

## When writing or reviewing software:
- Write code that humans can read, interpret, and understand quickly.
- Follow The Zen of Python (Tim Peters) and KISS. Avoid overengineering; fewer lines and a simpler process win when they work fine.
- Review designs against SOLID (SRP, OCP, LSP, ISP, DIP). Skip letters that would only add ceremony here.
- Use DRY with the Rule of Three. Adopt the Boy Scout Rule, especially when refactoring. Do continuous refactoring whenever you add, modify, or remove code.
- Prefer composition, delegation, and interfaces or protocols over inheritance. Adhere to Tell, Don't Ask (Law of Demeter).
- Use Parallel Change (Expand → Migrate → Contract), preparatory refactoring, and strangler fig strategies.
- Add docstrings to all functions we write. Add comments in areas with challenging or edge-case behavior.
- When a change adds or edits a safety gate, override, or bypass, list every place that enforces the same rule and keep them in sync. Check for a bound or cap, the patch's own files, partial or failed runs, `None` vs empty, real layouts from at least 2 projects, and an audit trail. When review finds one gap, check every gate for the same gap before pushing.
- Require me to say "APPROVE" in all caps before posting any comments to any MR/PR.
- Never run `mutmut` directly. Run `~/bin/mutmut-bounded <mutmut args>` instead. It uses the memory-capped `mutmut.slice` systemd user slice and limits `--max-children` (default 4, override with `MUTMUT_MAX_CHILDREN`), because mutmut can exhaust all RAM on this machine quickly.

## When writing or reviewing software tests:
- Use TDD for bug fixes and behavior changes: Red (a focused test confirms the expected behavioral failure), Green (simplest correct implementation), Refactor (keep relevant tests passing).
- Report Red/Green commands and results, or explain skipped steps. Never weaken tests to make them pass.
- Follow Mike Cohn's Testing Pyramid. Prefer sociable over solitary tests. Use Arrange-Act-Assert (AAA) when writing, modifying, or refactoring tests.
- Use fixtures and parameterization whenever possible.
- Before behavior-preserving refactoring, run existing tests that characterize the affected behavior. Add characterization tests only where coverage is missing. Do not manufacture a failing test for a pure refactor.
- Add the minimum tests needed to cover what you add or modify, and nothing more. Aggressively remove unneeded or redundant tests after changing tests or production code.
- Keep tests fast and deterministic. Avoid unnecessary sleeps, expensive workloads, and CPU-heavy concurrency, especially on developer laptops with Crowdstrike Falcon sensors. Use the smallest realistic inputs that verify the behavior.

## Local verification

- Run the smallest relevant set of tests serially by default. Check what aggregate targets such as `make check` actually run before invoking them.
- Do not start or delegate a full suite or other heavy local check without explicit user approval. For an approved run, use the project's documented runner with CPU and memory limits. If you cannot apply those limits, leave the check pending rather than running it uncapped.
- Keep required verification gates. Use CI results for the revision under verification when the project accepts them, and report candidate CI evidence and any required checks still pending.

## When working with git worktrees and branches:
- Use a dedicated Git worktree on a named branch whenever you make or review changes, even if the review is read-only. Reuse the session's worktree if it is already set up for that task. Read-only questions that do not involve reviewing a change can use the current checkout.
- A safe object-only review never checks out an untrusted revision and does not need a separate checkout.
- Never make a worktree with a detached HEAD.
- Clean up the local branch and worktree immediately after creating or pushing to an MR/PR, or when all tasks in the session are done. Never convert a repository into a bare repo while cleaning up.
- Clean up your temporary files in ~/.cache/opencode-tmp often, so they do not pile up.

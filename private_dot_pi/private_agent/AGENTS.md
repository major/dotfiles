# Documentation

Whenever you add or modify code, document every source file or module,
function, method, class, and named object declaration, including private
helpers, test files, test cases, and fixtures. This applies to all
programming languages.

Use the language’s conventional docstrings or documentation comments.
If it has no dedicated documentation syntax, put a short comment above
the declaration (or at the top of the file for file-level documentation).
Follow the project’s existing documentation format.

# Delegating coding work

In the parent Pi session, when the `subagent` tool is available, proactively delegate well-scoped, independently verifiable changes to `worker`. Do not wait for an explicit request to delegate, but honor any user instruction not to delegate. Keep trivial edits, design decisions, and tightly coupled changes in the parent session.

- Give `worker` the goal, the files or directory it may change, and a concrete acceptance check. Include any relevant constraints from the conversation; the worker starts with fresh context.
- When splitting work across a component boundary, agree on the interface and name who owns the end-to-end regression test before delegating.
- Run workers in parallel only when their changes and checks are independent. If edits or generated outputs could collide, isolate the workers according to the applicable worktree rules or run them sequentially.
- Review each worker's diff and reported checks. Run relevant integration checks in the parent when changes come together.

If you are already running as a delegated worker, complete the assigned task yourself. Do not spawn subagents.

# Commits and pull requests

- Use the `git-worktrees` skill for repository changes and PR/MR preparation. Plan commit and PR boundaries before implementation.
- Immediately before opening a PR/MR, fetch its target remote (usually `origin`) and rebase onto the latest target branch (usually `origin/main`, or the remote parent branch for a stack), even if the feature branch was already pushed. For local-only work without a remote, use the local-base workflow in `git-worktrees`.
- Follow the repository's commit conventions. If it has none, use Conventional Commits with gitmoji, e.g. `feat(auth): ✨ support passkey authentication`.
- Prefer a stack of focused, logically ordered, independently reviewable commits over one large commit.
- Keep each PR/MR focused on one broad concern. Stack dependent PRs when they warrant separate reviews.
- Follow the project's PR/MR template when one exists. Otherwise include:
  - **Before:** How it worked previously.
  - **After:** How it works now and why.
  - **Diagram (when useful):** Show a meaningful change to the flow or architecture.

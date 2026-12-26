---
name: git-worktrees
description: 'Use whenever a task changes a git repository: create branches or worktrees, commit, push, open PRs/MRs, sync with origin, and clean up. Enforces a read-only main checkout and isolated worktrees for standalone and stacked PRs.'
compatibility: Requires git and bash. PR/MR helpers optionally use gh or glab.
---

# Git worktrees

All repository changes happen in a linked worktree on a new branch. The main checkout is read-only. Read `references/safety.md` before touching an existing repository, `references/lifecycle.md` for edge cases, and `references/prs.md` before planning a stack or preparing a PR/MR.

## Workflow

1. Locate the main worktree with `git worktree list --porcelain` (the first entry). Never assume the current directory is the main checkout.
2. Fetch and fast-forward the main checkout:
   ```sh
   git -C "$MAIN" fetch --prune origin
   git -C "$MAIN" merge --ff-only "origin/$DEFAULT"
   ```
   If the main checkout is dirty or diverged, stop and report it; never stash, reset, or force it.
3. Create a new branch outside the main checkout. For a dependent PR/MR, use the parent branch procedure in `references/prs.md` instead. For standalone work and stack roots, branch from `origin/$DEFAULT`:
   ```sh
   bash "$SKILL_DIR/scripts/new-worktree.sh" <type>/<short-topic>
   ```
   It uses `$GIT_WORKTREE_ROOT`, or defaults to `<parent>/<repo>-worktrees/<branch-with-slashes-as-dashes>`. Without `origin/HEAD`, it falls back to `origin/main` then `origin/master`.
4. Do all edits, builds, tests, commits, and generated files inside the worktree path printed by the script. Never write into the main checkout. Never commit or push directly to the default branch.
5. Follow `references/prs.md` to refresh the target branch, review commits and the description, push, and open the PR/MR (`gh`, `glab`, or compare URL).
6. When the work is merged or explicitly abandoned, clean up:
   ```sh
   bash "$SKILL_DIR/scripts/cleanup-worktree.sh" <branch>
   ```
   It removes the worktree, deletes the local branch only if merged into `origin/$DEFAULT`, prunes metadata, and verifies `git worktree list`. If the branch is unmerged, the worktree is removed but the branch is kept so work is not lost. Only pass `--force` when the user explicitly confirms discarding uncommitted or unmerged work.
7. Report the branch, worktree path, commits, PR/MR link, and cleanup result.

## Hard rules

- Branch only from freshly fetched `origin/$DEFAULT` or, for a dependent PR/MR, its immediate parent on `origin`. Never use a stale local branch.
- Never write files, install dependencies, run generators, or leave untracked artifacts in the main checkout. Only git metadata and fast-forward sync may change there.
- Never remove the main worktree. Never force-remove a dirty worktree or delete an unmerged branch without explicit user approval.
- Keep the main checkout synced at every opportunity (start of task, before PR, after cleanup). Sync only with `fetch` and `--ff-only`.
- Never reuse or repurpose an existing worktree or branch for unrelated work; create a fresh one.

## Command notes

- Prefer `git -C <path>` over `cd`; the agent may be running from another worktree.
- Determine the default branch from `git symbolic-ref refs/remotes/origin/HEAD` (strip `refs/remotes/`); fall back to `origin/main`, then `origin/master`.
- Run bundled scripts with `bash` and resolve paths relative to this skill directory.

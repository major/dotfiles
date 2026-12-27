# Main-checkout safety

The **main worktree** is the checkout whose git dir is its own `.git` directory (normally the repository's original clone). Every linked worktree shares the same object store and refs, so changes in one are visible to the others; the working files are not shared.

## Read-only main checkout

Allowed in the main checkout:

- `git fetch --prune origin`
- `git merge --ff-only origin/<default>` (checkout/ref update from sync)
- `git status`, `git log`, `git show`, `git diff`, `git worktree list`, `git branch --list`, `git remote -v`
- reading files

Forbidden in the main checkout:

- editing, creating, or deleting files
- untracked files, generated artifacts, caches, build output
- `npm install`, `pip install -r`, dependency installs, code generators, formatters
- creating/switching/deleting branches, committing, merging non-ff, rebasing, stashing, resetting
- `git pull --rebase`, `git clean`, `git checkout -- .`, and any forced operation

If a command might write anything (tests, linters with `--fix`, builds), run it in the worktree, never the main checkout. Check with `git -C "$MAIN" status --porcelain` before and after any main-checkout operation.

## Sync policy

1. Resolve the main checkout path from `git worktree list --porcelain` (first `worktree` entry).
2. If no remotes are configured, skip sync and use the local-base workflow in `SKILL.md`. Otherwise resolve the selected remote's default branch (`origin` shown here):
   ```sh
   git -C "$MAIN" symbolic-ref refs/remotes/origin/HEAD
   # -> refs/remotes/origin/main  => default = origin/main
   ```
   Fall back to `origin/main`, then `origin/master`.
3. Sync:
   ```sh
   git -C "$MAIN" fetch --prune origin
   git -C "$MAIN" merge --ff-only origin/$DEFAULT
   ```
4. If `merge --ff-only` fails, the main checkout is dirty, diverged, or on a different branch. Report the exact state and stop. Do not stash, reset, rebase, or force. Work can still proceed from the fetched `origin/$DEFAULT` if the user agrees, but surface the warning.

## Recovery scenarios

- **Main checkout is dirty:** do not clean it. Report `git -C "$MAIN" status --short` to the user. Create the worktree from `origin/$DEFAULT` only after telling them main could not be synced.
- **Main branch diverged:** report `git -C "$MAIN" log --oneline --left-right HEAD...origin/$DEFAULT`. Ask the user before any history change.
- **Detached main checkout:** report it; do not attach or check out branches in main unless asked.
- **Accidentally wrote to main:** stop. Do not clean up silently. Show the diff/untracked files, move the intended work into a worktree if the user wants, and let the user decide how to restore main.
- **Missing `origin`:** if there are no remotes, use the local-base workflow. If another remote is configured, confirm the intended remote and target if unclear. A failed fetch is not a missing remote.

## Worktree ownership

- One task per worktree/branch. Do not switch an existing worktree to unrelated work.
- Worktrees live outside the main checkout (default sibling `<repo>-worktrees/<branch>`), never nested inside the repository.
- Shared object store means `git gc`/refs affect everything; avoid destructive git commands in any worktree.

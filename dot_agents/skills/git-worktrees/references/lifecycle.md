# Worktree lifecycle

## Resolve repository facts

Run from anywhere inside the repository, or substitute the main checkout path:

```sh
MAIN=$(git worktree list --porcelain | awk '/^worktree /{print $2; exit}')
DEFAULT=$(git -C "$MAIN" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null || true)
DEFAULT=${DEFAULT#origin/}
[ -n "$DEFAULT" ] || { git -C "$MAIN" rev-parse --verify -q origin/main >/dev/null && DEFAULT=main; }
[ -n "$DEFAULT" ] || { git -C "$MAIN" rev-parse --verify -q origin/master >/dev/null && DEFAULT=master; }
```

If `DEFAULT` is still empty, stop and report that no `origin` default branch was found.

## Create

For a dependent PR/MR, sync main as usual but use the parent branch procedure in `prs.md` instead of the default-branch examples below.

```sh
git -C "$MAIN" fetch --prune origin
git -C "$MAIN" merge --ff-only "origin/$DEFAULT"   # stop and report on failure
bash "$SKILL_DIR/scripts/new-worktree.sh" feature/short-topic
```

The helper prints `worktree=<path>`, `branch=<branch>`, and `base=origin/<default>`.

Manual equivalent:

```sh
ROOT=${GIT_WORKTREE_ROOT:-"$(dirname "$MAIN")/$(basename "$MAIN")-worktrees"}
DIR="$ROOT/${BRANCH//\//-}"
mkdir -p "$ROOT"
git -C "$MAIN" worktree add --no-track -b "$BRANCH" "$DIR" "origin/$DEFAULT"
cd "$DIR"
```

### Branch and path rules

- New branch only, created with `-b`; never reuse an existing local branch for a new task.
- Branch names must pass `git check-ref-format --branch`.
- Worktree path sits outside the main checkout. `/` in branch names becomes `-` in the directory name.
- One active worktree per branch; `git worktree list` shows existing ones.

## Edge cases

| Situation | Action |
|---|---|
| Worktree path already exists or is registered | Stop; show `git worktree list`. Pick a new branch or ask whether the old worktree is finished. |
| Local branch already exists | Stop. Inspect `git log origin/$DEFAULT..$BRANCH`; do not reuse unless the user confirms this is the same task. |
| Branch checked out in another worktree | Stop; report the worktree path. |
| Worktree root is inside the main checkout | Refuse; set `GIT_WORKTREE_ROOT` outside the repository. |
| Main checkout dirty/diverged | Report and stop per `safety.md`; do not force sync. |
| Main sync succeeds but `origin/$DEFAULT` equals existing local branch | Normal; worktree starts from `origin/$DEFAULT`. |
| Fetch fails (network/auth) | Stop; do not branch from stale refs unless the user explicitly accepts. |
| Repo has no commits / unborn HEAD | Stop; explain that `origin/$DEFAULT` is required. |

## During work

- Use `git -C <worktree>` from outside or `cd` inside the worktree; never edit the main checkout.
- Before pushing or opening a PR/MR, follow `prs.md` to rebase onto the correct target. If the rebase conflicts, resolve in the worktree or abort (`git rebase --abort`) and report; do not touch main.
- Keep commits focused; commit only intended files.

## Cleanup

```sh
bash "$SKILL_DIR/scripts/cleanup-worktree.sh" feature/short-topic
```

Manual equivalent after the PR/MR is merged (or abandonment is confirmed):

```sh
git -C "$MAIN" worktree remove "$DIR"          # refuses if dirty
git -C "$MAIN" worktree prune
git -C "$MAIN" branch -d "$BRANCH"             # deletes only if merged
git -C "$MAIN" worktree list                   # verify only main remains
```

- If the worktree is dirty, stop and report `git -C "$DIR" status --short`; only `--force` after user approval.
- If the branch is unmerged, keep the local branch and report it. Re-run `cleanup-worktree.sh <branch>` once it is merged, or with `--force` only when the user explicitly confirms discarding it.
- The helper also accepts a local branch whose worktree is already gone, so kept branches can be cleaned up later.
- Delete the remote branch only through forge PR/MR merge settings or an explicit user request.
- After cleanup, sync main again (`fetch --prune` + `merge --ff-only`).

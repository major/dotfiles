#!/usr/bin/env bash
# Remove a linked worktree and delete its local branch only if merged.
# Usage: cleanup-worktree.sh <branch-or-path> [--force]
# Also accepts a local branch whose worktree was already removed.
# Refuses to touch the main worktree. --force discards dirty/unmerged work.
set -euo pipefail

# Report a fatal error to stderr and exit unsuccessfully.
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# The requested branch or path and optional destructive override.
TARGET=${1:-}
FORCE=${2:-}
[ -n "$TARGET" ] || die "usage: cleanup-worktree.sh <branch-or-path> [--force]"
[ -z "$FORCE" ] || [ "$FORCE" = "--force" ] || die "unknown option: $FORCE"

# Resolve the repository and the main checkout that must not be removed.
TOP=$(git rev-parse --show-toplevel 2>/dev/null) || die "not inside a git repository"
MAIN=$(git -C "$TOP" worktree list --porcelain | awk '/^worktree /{print substr($0, 10); exit}')
[ -n "$MAIN" ] || die "could not determine main worktree"

# Resolve target among registered worktrees: exact path or local branch.
ENTRY=$(git -C "$MAIN" worktree list --porcelain | awk -v t="$TARGET" '
  /^worktree / { wt = substr($0, 10) }
  /^branch refs\/heads\// { br = substr($0, 19) }
  /^$/ {
    if (wt == t || br == t) { print wt "\t" br; found=1; exit }
    wt=""; br=""
  }
  END {
    if (!found && (wt == t || br == t)) print wt "\t" br
  }')

# Keep the branch even if its worktree has already been removed.
WT=""
BRANCH=""
if [ -n "$ENTRY" ]; then
  WT=${ENTRY%%$'\t'*}
  BRANCH=${ENTRY#*$'\t'}
elif git -C "$MAIN" show-ref --verify --quiet "refs/heads/$TARGET"; then
  BRANCH=$TARGET
else
  die "no registered worktree or local branch found for: $TARGET"
fi

if [ -n "$WT" ]; then
  [ "$WT" != "$MAIN" ] || die "refusing to remove the main worktree: $WT"
  if [ "$FORCE" != "--force" ]; then
    if [ -n "$(git -C "$WT" status --porcelain)" ]; then
      printf 'error: worktree is dirty; commit, stash, or discard explicitly with --force:\n' >&2
      git -C "$WT" status --short >&2
      exit 1
    fi
  fi
  if [ "$FORCE" = "--force" ]; then
    git -C "$MAIN" worktree remove --force "$WT"
  else
    git -C "$MAIN" worktree remove "$WT"
  fi
  git -C "$MAIN" worktree prune
fi

# Record whether branch cleanup succeeded or the branch must be kept.
BRANCH_DELETED=no
BRANCH_KEPT=""
if [ -n "$BRANCH" ] && git -C "$MAIN" show-ref --verify --quiet "refs/heads/$BRANCH"; then
  # Default remote branch, if any: origin/HEAD, then origin/main, origin/master.
  DEFAULT_REF=""
  DEF=$(git -C "$MAIN" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null || true)
  if [ -n "$DEF" ]; then
    DEFAULT_REF=$DEF
  elif git -C "$MAIN" show-ref --verify --quiet refs/remotes/origin/main; then
    DEFAULT_REF=origin/main
  elif git -C "$MAIN" show-ref --verify --quiet refs/remotes/origin/master; then
    DEFAULT_REF=origin/master
  fi

  if [ "$FORCE" = "--force" ]; then
    git -C "$MAIN" branch -D "$BRANCH" >/dev/null
    BRANCH_DELETED=yes
  elif [ -n "$DEFAULT_REF" ] && git -C "$MAIN" merge-base --is-ancestor "refs/heads/$BRANCH" "$DEFAULT_REF"; then
    git -C "$MAIN" branch -D "$BRANCH" >/dev/null
    BRANCH_DELETED=yes
  elif [ -z "$DEFAULT_REF" ] && git -C "$MAIN" branch -d "$BRANCH" >/dev/null 2>&1; then
    BRANCH_DELETED=yes
  else
    BRANCH_KEPT=$BRANCH
  fi
fi

git -C "$MAIN" worktree prune
printf 'removed=%s\nbranch_deleted=%s\n' "${WT:-none}" "$BRANCH_DELETED"
if [ -n "$BRANCH_KEPT" ]; then
  printf 'branch_kept=%s (not merged into %s; delete manually when safe)\n' "$BRANCH_KEPT" "${DEFAULT_REF:-its upstream}"
fi
printf 'remaining_worktrees:\n'
git -C "$MAIN" worktree list

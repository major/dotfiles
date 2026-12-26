#!/usr/bin/env bash
# Create an isolated git worktree on a new branch from fresh origin/<default>.
# Usage: new-worktree.sh <branch> [base-ref]
# Run from anywhere inside the repository. Prints worktree/branch/base lines.
set -euo pipefail

# Report a fatal error to stderr and exit unsuccessfully.
die() { printf 'error: %s\n' "$*" >&2; exit 1; }

# The requested local branch and optional starting ref.
BRANCH=${1:-}
BASE_ARG=${2:-}
[ -n "$BRANCH" ] || die "usage: new-worktree.sh <branch> [base-ref]"
git check-ref-format --branch "$BRANCH" >/dev/null 2>&1 || die "invalid branch name: $BRANCH"

# Resolve the current repository and its primary checkout.
TOP=$(git rev-parse --show-toplevel 2>/dev/null) || die "not inside a git repository"
MAIN=$(git -C "$TOP" worktree list --porcelain | awk '/^worktree /{print substr($0, 10); exit}')
[ -n "$MAIN" ] || die "could not determine main worktree"

# Guard against putting the worktree inside the main checkout.
ROOT_DEFAULT="$(dirname "$MAIN")/$(basename "$MAIN")-worktrees"
ROOT=${GIT_WORKTREE_ROOT:-$ROOT_DEFAULT}
case "$ROOT/" in
  "$MAIN"/*) die "GIT_WORKTREE_ROOT must be outside the main checkout: $ROOT" ;;
esac

# Fresh base ref: detect origin/HEAD, then origin/main, then origin/master.
if [ -n "$BASE_ARG" ]; then
  BASE=$BASE_ARG
  git -C "$MAIN" rev-parse --verify --quiet "$BASE^{commit}" >/dev/null || die "base ref not found: $BASE"
else
  DEF=$(git -C "$MAIN" symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null || true)
  if [ -z "$DEF" ]; then
    if git -C "$MAIN" rev-parse --verify --quiet refs/remotes/origin/main >/dev/null; then
      DEF=origin/main
    elif git -C "$MAIN" rev-parse --verify --quiet refs/remotes/origin/master >/dev/null; then
      DEF=origin/master
    else
      die "cannot find origin/HEAD, origin/main, or origin/master; fetch origin or pass a base ref"
    fi
  fi
  BASE=$DEF
fi

# Default branch name (for local branch checks and main sync).
DEFAULT_BRANCH=""
case "$BASE" in
  origin/*) DEFAULT_BRANCH=${BASE#origin/} ;;
esac

# Fetch and fast-forward main when we know its default branch.
if [ "${BASE#origin/}" != "$BASE" ]; then
  git -C "$MAIN" fetch --prune origin || die "git fetch origin failed"
  if [ -n "$DEFAULT_BRANCH" ]; then
    CUR=$(git -C "$MAIN" symbolic-ref --quiet --short HEAD 2>/dev/null || true)
    if [ "$CUR" = "$DEFAULT_BRANCH" ]; then
      if ! git -C "$MAIN" merge --ff-only "$BASE" >/dev/null 2>&1; then
        printf 'warning: main checkout could not fast-forward to %s; inspect and report (do not force)\n' "$BASE" >&2
      fi
    else
      printf 'warning: main checkout is on "%s", not "%s"; skipped local fast-forward\n' "${CUR:-detached HEAD}" "$DEFAULT_BRANCH" >&2
    fi
  fi
fi

# Refuse to reuse an existing branch.
if git -C "$MAIN" show-ref --verify --quiet "refs/heads/$BRANCH"; then
  die "local branch already exists: $BRANCH (inspect it instead of reusing it)"
fi

# Derive a sibling worktree path from the branch name.
DIR="$ROOT/${BRANCH//\//-}"
if [ -e "$DIR" ]; then
  die "worktree path already exists: $DIR"
fi
if git -C "$MAIN" worktree list --porcelain | grep -Fxq "branch refs/heads/$BRANCH"; then
  die "branch is already checked out in another worktree: $BRANCH"
fi

mkdir -p "$ROOT"
git -C "$MAIN" worktree add --no-track -b "$BRANCH" "$DIR" "$BASE" >&2

printf 'worktree=%s\nbranch=%s\nbase=%s\n' "$DIR" "$BRANCH" "$BASE"

# PRs and MRs from a worktree

Open PRs/MRs only from a clean linked worktree with a configured target remote. Never open one from the main checkout. If the selected remote is not `origin`, substitute it in the commands below and follow the non-`origin` cleanup procedure in `lifecycle.md`.

## Choose the review base before implementation

- For standalone PRs and stack roots, set `BASE="$DEFAULT"`. Keep related review steps as ordered commits on that branch.
- For a dependent PR, push the parent first. Set `BASE` to the immediate parent's branch name without `origin/`. After the usual main sync, create the child's worktree from the fetched parent:

  ```sh
  PARENT_TIP=$(git -C "$MAIN" rev-parse --verify "refs/remotes/origin/$BASE^{commit}") &&
    bash "$SKILL_DIR/scripts/new-worktree.sh" "$BRANCH" "$PARENT_TIP"
  ```

  Record the parent SHA with the child branch for later restacking. Open PRs bottom-up, target each child at its parent, and link the dependency in the description where the template allows.

## Prepare the description

1. Check contribution instructions and the default branch for templates. On GitHub, look for `pull_request_template.md` and `PULL_REQUEST_TEMPLATE/` in the root, `.github/`, and `docs/` (check case variants). On GitLab, check `.gitlab/merge_request_templates/` including `Default.md`. Check for forge-provided or inherited defaults when available.
2. Use the project's designated template for the change type. If multiple templates fit and no default resolves the choice, ask. Preserve headings, instructions and checklists; mark only verified items complete.
3. Only if there is no template, write **Before** and **After** (including why) sections. Add **Diagram** when it helps explain a meaningful change to the flow or architecture. Use the `unicode-diagrams` skill to render and verify it in a fenced `text` block. Describe just this PR's changes relative to its base.

## Review before pushing

Confirm `$WT` is on `$BRANCH` and clean. For the final pre-PR refresh, fetch once with `git -C "$MAIN" fetch --prune origin` and fast-forward the main checkout per `safety.md`. Stop on failure. Linked worktrees share remote-tracking refs, so use that same fetch for the feature rebase below. If opening is substantially delayed, refresh again and repeat any checks affected by a changed base.

If a parent was rewritten or merged, follow the restacking instructions below rather than replaying parent commits. Otherwise verify `origin/$BASE` exists before proceeding.

```sh
git -C "$WT" rebase "origin/$BASE"
git -C "$WT" log --reverse --format='%h %s' "origin/$BASE..HEAD"
git -C "$WT" diff --check "origin/$BASE...HEAD"
git -C "$WT" diff "origin/$BASE...HEAD"
```

Stop on conflicts or failed checks. Verify one concern, reviewable commit order, Conventional Commits with gitmoji, and no unrelated or inherited changes. Check the description against the diff and template. Use focused checks during implementation and run the repository's full pre-PR checks on the final rebased tree. If those checks already passed on the same tree in the same environment, reuse the results. Confirm the worktree is still clean. For a child, update the recorded parent SHA after rebasing. Then push with `git -C "$WT" push -u origin "$BRANCH"`.

If remote history is unrelated, stop and report. Use `--force-with-lease` only after a rebase of the same branch and only with user awareness.

## Detect the forge

```sh
git -C "$MAIN" remote get-url origin
```

Normalize `git@host:owner/repo.git` and `https://host/owner/repo.git` to `https://host/owner/repo` for fallback URLs. Strip a trailing `.git`. Set `REPO` to the forge's `owner/repo` or `group/project` path and `TITLE` and `BODY` to the reviewed title and description.

## GitHub (`gh`)

Check `gh auth status` and `gh repo view --json nameWithOwner`; create:

```sh
gh pr create --repo "$REPO" --base "$BASE" --head "$BRANCH" \
  --title "$TITLE" --body "$BODY"
```

- Use `--draft` when the user asked for a draft or work is incomplete.
- Report the PR URL printed by `gh`.
- If `gh` is unavailable/unauthenticated, provide the compare link:
  `https://github.com/<owner>/<repo>/compare/<base>...<branch>?expand=1`

## GitLab (`glab`)

Check `glab auth status`; create:

```sh
glab mr create --repo "$REPO" --source-branch "$BRANCH" \
  --target-branch "$BASE" --title "$TITLE" --description "$BODY"
```

- Add `--draft` if requested.
- Report the MR URL printed by `glab`.
- Fallback:
  `https://<host>/<group/project>/-/merge_requests/new?merge_request[source_branch]=<branch>&merge_request[target_branch]=<base>`

## Other forges / self-hosted

Use forge-specific CLI only if installed and authenticated. Otherwise print the normalized repository URL plus the branch name and ask the user for the forge's new-PR/MR link. Never guess a non-GitHub/GitLab URL format.

## Restack after a parent changes

Before cleanup, check for open children. If a parent merged, set each child's `BASE` to the merged PR's target; if rewritten, keep the parent branch as `BASE`. Fetch the new base. In the clean child worktree, set `OLD_PARENT_TIP` to the recorded parent SHA and verify it is the boundary immediately before the child commits. If unsure, stop and ask.

Use `git -C "$WT" rebase --onto "origin/$BASE" "$OLD_PARENT_TIP"` to replay only the child commits, including after a squash merge. Record the new base SHA, repeat the review and push checks, and verify or update the forge target. Work down the stack in order.

## After merge or abandonment

1. Confirm the PR/MR is merged on the remote (or that the user confirmed abandonment).
2. Sync main (`fetch --prune`, `merge --ff-only origin/$DEFAULT`).
3. Clean up with `scripts/cleanup-worktree.sh <branch>`; merged branches are deleted locally, unmerged ones are kept.
4. Report PR/MR link, worktree path removed, branch deleted/kept, and final `git worktree list`.

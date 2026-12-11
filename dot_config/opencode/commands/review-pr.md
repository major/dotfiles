---
description: Review a GitHub pull request with gh
---

Load and follow the `code-review` skill for this GitHub pull request. Use `gh` for GitHub operations.

Read-only examples (replace placeholders using the PR URL, not the current checkout):

- Target branch, head SHA, and description: `gh pr view PR_URL --json baseRefName,headRefOid,body`
- Patch: `gh pr diff PR_URL`
- Conversation and review summaries: `gh pr view PR_URL --comments`
- Inline comments and replies: `gh api --hostname HOST --paginate repos/OWNER/REPO/pulls/NUMBER/comments`. Use GraphQL `reviewThreads` if you need thread resolution status.

Pull request URL and optional review focus: $ARGUMENTS

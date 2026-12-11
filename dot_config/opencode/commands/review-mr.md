---
description: Review a GitLab merge request with glab
---

Load and follow the `code-review` skill for this GitLab merge request. Use `glab` for GitLab operations.

Read-only examples (take `HOST` and the project-local `IID` from the MR URL; encode the full project path as `PROJECT`, such as `group%2Fsubgroup%2Frepo`):

- Target branch, head SHA, and description: `glab api --hostname HOST projects/PROJECT/merge_requests/IID` (read `target_branch`, `sha`, and `description`)
- Changed files and patches: `glab api --hostname HOST --paginate projects/PROJECT/merge_requests/IID/diffs`
- Discussion threads, replies, and resolution status: `glab api --hostname HOST --paginate projects/PROJECT/merge_requests/IID/discussions`

Merge request URL and optional review focus: $ARGUMENTS

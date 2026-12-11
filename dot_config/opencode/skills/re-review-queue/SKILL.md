---
name: MR re-review queue
description: List open GitLab merge requests in the current project where the author pushed or replied after your latest review comment.
metadata:
  opencode/autoinvoke: false
---

## What counts

List open MRs by other authors where the verified acting account left a visible, non-system note and the author has since pushed to the exact source branch or replied in a discussion that account participated in. The cutoff is the acting account's latest note anywhere on the MR. Resolved discussions count. Unrelated top-level comments, edits, approvals, and unattributed source-branch changes do not establish a match. Include drafts and label them.

## Run the read-only scan

1. Load `gitlab` and follow **Verify the destination and account**. Use `origin` if it clearly identifies the project, or the project the user specified. Keep the verified host, project ID and path, and account ID for the scan.
2. After identity verification, call `list_re_review_queue` with the verified full path as `project`. Read `matches` and `unchecked` as separate TSV tables with headers. Keep empty cells. Request each next page with the same project and the returned `next_cursor` as `cursor`, even when a page has no matches.
3. Stop at explicit `next_cursor: null` or after at most 20 pages. Treat any other cursor as an opaque, nonempty string. A missing, malformed, or repeated cursor, failed or malformed page, or cap reached before `null` makes the scan incomplete. Keep only verified results and report the failure.

## Report the results

Show the verified project and account. For each match, give the linked IID, title, author, and draft status. Use `author_push_at` and `author_reply_at` to show the confirmed reasons and times. Link to `author_reply_url` when present and verified to belong to the target. An empty activity field means the tool did not prove that activity, not that it did not happen.

Report unchecked MRs separately with their reasons, such as `push_events_page_limit` or `push_events_unavailable`. Do not treat them as non-matches. If pagination did not finish or any MRs are unchecked, say the queue is partial. If the native tool is unavailable, report that and stop. This queue has no fallback. Do not guess from MR update times or diff version timestamps.

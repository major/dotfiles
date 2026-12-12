---
name: Initial MR review queue
description: List open GitLab merge requests in the current project that you did not author and have not commented on, including replies and resolved threads.
metadata:
  opencode/autoinvoke: false
---

## What counts

List open MRs by other authors with no visible, non-system note from the verified acting account. Check every thread state. Inline notes, top-level comments, and replies all count. Approval, reviewer assignment, and system notes do not count. Include drafts and label them. GitLab cannot show comments that were deleted or are not visible to the acting account.

## Run the read-only scan

1. Load `gitlab` and follow **Verify the destination and account**. Use `origin` if it clearly identifies the project, or the project the user specified. Keep the verified host, project ID and path, and account ID for the scan and any fallback.
2. After identity verification, call `list_initial_review_queue` with the verified full path as `project`. Read `matches` and `unchecked` as separate TSV tables with headers. Request each next page with the same project and the returned `next_cursor` as `cursor`, even when a page has no matches.
3. Stop at explicit `next_cursor: null` or after at most 20 pages. Treat any other cursor as an opaque, nonempty string. A missing, malformed, or repeated cursor, failed or malformed page, or cap reached before `null` makes the scan incomplete. Keep only verified results and report the failure.

## Report the results

Show the verified project and account, then list matches with the linked IID, title, author, and draft status. Report `unchecked` MRs separately with their reasons. Do not treat unchecked MRs as non-matches or claim completeness unless pagination finished and every required check succeeded.

If the native tool is unavailable or the native scan is incomplete, use the `gitlab` skill's **Read-only fallback** only with the same verified host, project, and numeric account ID. If MCP is absent, establish the expected destination and account independently before using `glab`. Do not fall back after a failed identity check.

Use JSON and explicit `--hostname`. Read all pages of open MRs and, before treating an MR as a match, all pages of visible notes, including discussion replies and resolved threads. Exclude system notes. Limit the fallback to 100 page requests total. Use the API's pagination metadata to request only valid, nonrepeating pages for the same verified resource and host. Require a confirmed terminal page for each listing. Stop on failure, invalid pagination, or the limit, and report what remains unchecked. Never infer a match from missing notes or guess from an MR's update time.

---
name: code-review
description: Review a GitHub pull request or GitLab merge request when the user explicitly requests @code-review.
metadata:
  opencode/autoinvoke: false
---

## Invocation and scope

- Start when the user asks for `@code-review`. Accept a GitHub PR or GitLab MR URL and an optional focus. Ask for the target if it is ambiguous.
- Review without editing the author's branch. Draft in chat by default.

## Understand the change

- Identify the target branch and record the head commit. Read the description, linked issue, and repository instructions to understand the intended behavior.
- Read existing threads and the author's replies. Check whether earlier findings still apply before raising them again.

## Inspect the diff

- Review the full agreed scope before sending feedback. Trace changed behavior through callers, tests, and configuration where needed.
- Prioritize correctness, security, data integrity, and compatibility. Raise maintainability or performance concerns when you can explain their practical cost.
- When you find a defect, check related paths for the same failure. Group occurrences that share a cause and fix, and list their locations together rather than revealing them one round at a time.

## Verify findings

- For each concern, identify what triggers it, what happens, and how the change causes it. Check nearby code and tests for safeguards before calling it a defect. If a material uncertainty remains, ask a focused question.
- Verify every file path and line number against the reviewed diff. Use head lines for added or current code and explicitly label base lines for removed code. For missing behavior, point to the caller, branch, or test where the gap matters. Never guess a line number.
- Check whether tests exercise the behavior at risk. Distinguish checks run locally, results observed in CI, and checks not performed.

## Draft the review

- Load `@conventional-comments` and follow its labels and blocking rules. Give **every review comment** a `path:line` or `path:start-end` reference in the chat draft, including questions and praise. For an inline post, its verified diff anchor supplies that reference; for an unanchored post, keep the reference in the text.
- Mentor the author: explain the consequence, not just the rule. For a requested fix, describe a concrete next step and how the author can tell it worked, such as a focused test or an observable result. Leave implementation choices open when several solutions would work.
- Aim for one useful round of feedback, not the largest number of comments. Present independent findings together, put blockers first, and distinguish required outcomes from optional ideas. Do not hold back a known blocker for the next pass.
- Summarize the scope, blockers, and verification limits. If there are no actionable findings, say so. On re-review, check the fixes and their effects; do not reopen resolved preferences or add unrelated polish.

## Approve and publish

- Show the exact proposed comments and their locations in chat. Post nothing to GitHub or GitLab until the user says `APPROVE` in all caps.
- Before posting, recheck the head commit and anchors. If the revision changed, revalidate the findings, show the updated draft, and obtain fresh `APPROVE`. Post only the authorized comments. Report what was posted and any failures without duplicating successful posts.
- Permission to post feedback does not authorize approving the PR or MR, resolving threads, editing code, or merging.

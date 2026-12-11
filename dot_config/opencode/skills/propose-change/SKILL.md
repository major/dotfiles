---
name: propose-change
description: Use when preparing a code change for a GitHub pull request or GitLab merge request, organizing commits for review, drafting the PR/MR description, or opening the request. For reviewing someone else's patch, use the review workflow instead.
---

# Propose a code change

## Scope the work

- Start at planning time. Read the contribution instructions, identify the target branch, and inspect changes since the merge base.
- Separate behavior to preserve from behavior to change.
- **Description only:** Inspect the existing branch. Report missing evidence and recommend fixes; do not edit code or commits, push, or publish.

## Test before editing production code

- **Baseline:** Run focused tests for behavior to preserve. Add passing characterization tests only where coverage is missing.
- **Pure refactor:** Rerun the same checks afterward.
- **Behavior change:** Write the regression test first. Observe it fail for the expected reason, implement the change, then rerun it and the preservation checks.
- **Existing branch:** Verify against the base in isolation when practical. Never claim an unobserved Red run.
- Record test commands and results.

## Stack commits in one PR/MR

1. Passing characterization tests, if added.
2. Behavior-preserving preparation, if needed.
3. Behavior change and regression test together so the commit passes independently.

- Skip empty layers. Use focused commits, not dependent requests.
- Use `conventional-commits` for messages. Do not rewrite shared history without permission.

## Choose the description template

- Check the **destination repository's** default branch and contribution instructions, not just the fork.
- **GitHub:** Check the root, `.github/`, and `docs/` for a PR template or `PULL_REQUEST_TEMPLATE/` directory. If none exists there, check for an inherited account default.
- **GitLab:** Check `.gitlab/merge_request_templates/` for named templates. Project settings or inherited templates can override `Default.md`.
- Use the requested or applicable named template, otherwise the effective default. Ask if several fit equally.
- **Lookup incomplete:** Keep the draft local and report what you could not verify.

### Template found

- Preserve its headings, checklists, and required fields.
- Fit the before/after behavior, benefit, diagram, and test evidence into its sections. Check boxes only with evidence.

### Confirmed no template

Use these headings in order:

1. `## How it worked before`
2. `## How it works with this change`
3. `## Why the change is useful`

## Diagram the same input before and after

- Load `diagrams`. Render both panels with PHART: **Before** left, **After** right, in one fenced monospace block. Pad the left panel to a fixed width and join matching lines with spaces.
- Label both `Yes` and `No` paths at every binary decision. Verify each rendered path against its version of the code.
- **Fork on one side only:** Keep the other side straight.
- **Neither side forks:** Include a real caller decision only if it explains the change. Otherwise show the actual flow locally and flag the missing fork. Open only if the user agrees to that exception.
- **Rendering fails:** Keep the draft local and report the gap.

## Review in order

1. **`@simplifier`:** Review the stack and tests. Verify suggestions. Apply useful changes only within scope and rerun affected checks.
2. **`@oracle`:** Record the reviewed base and head. Request review of that diff, commit order, description, diagram, and test results. Verify findings.

### After an Oracle correction

- **Code or tests changed:** Refresh checks and description, then rerun `@simplifier` followed by `@oracle` on the updated stack.
- **Wording only:** Recheck the description against the reviewed diff.

## Before opening, even as a draft

- [ ] Base and head still match the reviewed commits.
- [ ] Both reviews completed; no blocker remains.
- [ ] All required pre-opening checks passed on the proposed head.
- [ ] The user authorized opening the request.

If any condition is unmet, keep the draft local and name the outstanding item. Posting a separate PR/MR comment requires explicit `APPROVE` from the user.

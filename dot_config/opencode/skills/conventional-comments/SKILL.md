---
name: conventional-comments
description: Use Conventional Comments when writing, rewriting, or checking inline or standalone code review feedback for a PR, MR, or patch. Use it when asked to draft review findings, reword a review comment, or make clear which feedback blocks a merge. Do not use it for commit messages, PR titles, source-code comments, or docstrings.
---

# Conventional Comments

Use the [Conventional Comments standard](https://conventionalcomments.org/) so authors can quickly tell what kind of feedback they received and what to do about it.

## Format

```text
label (decoration,decoration): Subject

Optional fenced Unicode diagram (see below)

Optional discussion
```

Use one lowercase label. Omit the parentheses when there are no decorations. Follow the colon with a space and a short, specific subject. When more context helps, add a blank line and explain the evidence, impact, and next step. Keep file and line references outside the copy-ready comment if the review tool already anchors it to a line.

Use prose alone unless the comment describes a failure path with at least three distinct events or decisions and a diagram makes that path easier to follow. Count the trigger and the observable failure, but not alternative branches or the proposed fix.

For a diagram, load `diagrams` and render a compact Unicode block with PHART. Use `--flow-direction right` (left to right) for exactly three steps to save vertical space. For longer paths, use the `diagrams` skill's layout guidance.

Put the fenced block immediately after the subject line, with one blank line before the fence and the explanation after it. Include the same diagram in the draft and the posted comment. A diagram shown separately in chat does not count. If PHART cannot produce a readable diagram, explain the limitation and follow the `diagrams` skill's prose fallback.

## Choose the label

| Label | Use for |
| --- | --- |
| `issue` | A concrete problem. Explain when it occurs and what breaks. Suggest a fix or describe the required outcome if you can. |
| `question` | A potential concern or missing context you cannot resolve from the evidence. Ask a question that can be answered. |
| `suggestion` | A proposed improvement. Explain what to change and why it helps. |
| `nitpick` | A trivial preference. It is non-blocking. |
| `todo` | A small but necessary change. |
| `chore` | A required process step. Link the relevant instructions when available. |
| `thought` | An idea to consider, not a request. It is non-blocking. |
| `note` | Useful context with no action requested. It is non-blocking. |
| `praise` | A specific, genuine strength. Do not invent praise to fill a quota. |

Use `(blocking)` when a comment must be resolved before acceptance and `(non-blocking)` when it can be left as is or handled later. Never use both on the same comment. Use `(if-minor)` when you are asking for a change only if it turns out to be small. Use category decorations such as `test` only if they clarify or follow a project convention. Keep decorations sparse.

## Write the review

1. Check the diff and relevant context before stating a problem as fact. If you are only rewriting someone else's feedback, preserve their intended meaning and severity rather than inventing evidence or promoting an optional request to a blocker.
2. Keep one finding per comment. Address the code or its behavior, not the author. Prefer a concrete next step over a vague judgment. Do not turn an uncertain concern into a confirmed issue or a personal preference into a blocker.
3. Draft in chat unless the user has asked to post. Before posting any MR or PR comment, show the proposed comments and get explicit approval: the user must say `APPROVE` in all caps. This skill does not authorize posting.

## Examples

```text
issue (blocking): Preserve the user's locale when retrying the request

The retry builds a new request without the locale, so users can receive the response in the wrong language. Pass the original locale into the retry.
```

```text
question: Can this value be absent for records imported before the migration?

The importer does not appear to set it. If older records can reach this branch, what should the fallback be?
```

```text
suggestion (test,non-blocking): Add a case for an empty export

This would document that an empty export still includes the header row.
```

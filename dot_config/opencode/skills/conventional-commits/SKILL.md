---
name: conventional-commits
description: Draft, rewrite, or check Git commit messages using Conventional Commits. Use when the user asks what to call a commit, asks for a commit message from a diff, wants to check a message, or asks you to commit changes. Do not use for PR or MR titles, code review comments, or changelogs.
---

# Conventional Commits

Use the [Conventional Commits 1.0.0 specification](https://www.conventionalcommits.org/en/v1.0.0/#specification) as the default. In a repository, check its instructions, contributing guide, and commit lint or release rules when available. Use recent comparable commits to fill gaps, not to override explicit rules. If a local requirement conflicts with the standard, flag the difference and follow the repository rule unless the user explicitly asks for a spec-only result.

## Format

```text
<type>[optional scope][!]: <short description>

[optional explanation]

<Unicode diagram>

[optional footers]
```

- Use `feat` for a new capability and `fix` for corrected behavior. If tests accompany a fix, classify the commit as `fix`, not `test`.
- For other changes, use a type the repository accepts. Common choices are `docs` for documentation, `test` for test-only changes, `refactor` for restructuring without behavior changes, `perf` for performance, `style` for formatting, `build` for build tooling or dependencies, `ci` for automation, `chore` for maintenance, and `revert` for a rollback. The spec does not define a closed list of types or assign an implicit release bump to these other types.
- Use a scope such as `(parser)` when it identifies the affected component and fits the repository's conventions. Omit it when it adds no useful detail and is not required.
- Use `: ` between the prefix and description. Default to a lowercase type and a short, specific, imperative description with no trailing period. These are style defaults, not spec requirements. When checking against the spec, do not reject capitalization alone except in the breaking-change footer token.
- Always include a plain-text Unicode diagram in the commit body, even for small changes. Load the `diagrams` skill and render with PHART. Use left-to-right layout (`--flow-direction right`) for up to 3 boxes and top-down layout (`--flow-direction down`) for 4 or more. Try `--uniform` if the horizontal boxes do not line up. Paste the rendered diagram without Markdown fences. If PHART cannot render a readable diagram, report the blocker and ask before committing without one.
- Add an explanation if the reason, trade-off, or impact is not clear from the subject. Separate the subject, body, and footer block with blank lines. Use hyphens instead of spaces in footer tokens (except `BREAKING CHANGE`), with `: ` or ` #` before the value. Include required trailers and use verified references, such as `Refs: #42`.
- Mark a confirmed breaking change with `!` immediately before the colon, an uppercase `BREAKING CHANGE: <description>` footer, or both. `BREAKING-CHANGE:` is also valid as a footer. When using only `!`, describe what breaks in the subject. Prefer a footer when callers need migration instructions. Do not mark a change as breaking based on size or uncertainty alone.

## Workflow

1. For a supplied message, check the text first. Use the diff or the user's description to validate the type and scope if available. Distinguish spec errors, repository rule violations, and style preferences from this skill. A missing diagram is not a spec error. If the change is unknown, say what you could not verify.
2. For a message based on repository changes, check `git status --short` and read the relevant diff. Use `git diff --cached` for staged changes and inspect unstaged changes separately when needed. Base the message on what will actually be committed. If the changes serve unrelated purposes, suggest a split rather than hiding them behind a vague subject.
3. For a draft or rewrite, return a copy-ready message without changing Git state. Do not invent a scope, issue number, migration step, or test result. Ask a focused question if missing context would change the classification or the set of files.
4. Run `git commit` only when explicitly requested. Keep unrelated changes out of the commit and preserve existing staging. If staging is needed and the intended changes are clear, stage only those changes. If the index already contains unrelated changes or a file mixes intended and unrelated edits that you cannot safely separate, ask before proceeding. Verify the staged diff before committing. Honor hooks, signing, and required trailers. If the commit fails, report the failure rather than bypassing checks. After success, verify and report the hash and subject. Do not push or rewrite history unless separately requested.

## Examples

Subject lines only:

```text
fix(parser): accept empty arrays
```

```text
feat(cli): add JSON output to the status command
```

Complete commit message:

```text
feat(api)!: replace the legacy status endpoint

┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐
│     Client      │──→│   /v2/status    │──→│ Status response │
└─────────────────┘   └─────────────────┘   └─────────────────┘

BREAKING CHANGE: Clients must use /v2/status instead of /v1/status.
```

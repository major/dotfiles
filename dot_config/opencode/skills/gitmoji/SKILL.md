---
name: gitmoji
description: Choose or check a Gitmoji for a Git commit subject. Use with conventional-commits when drafting or rewriting commits, or when asked about Gitmoji placement or meaning.
---

# Gitmoji

For commit messages, load `conventional-commits` if not already loaded. It governs structure and Git operations. Use this skill for emoji choice and placement.

## Placement

By default, put exactly one Unicode emoji after `: ` and before the imperative description. Use a single space after the emoji. When rewriting, replace or move an existing emoji instead of adding another.

```text
fix(auth): 🔒️ reject expired tokens
chore(deps): ⬆️ upgrade Flux
feat(api)!: 💥 remove the legacy status endpoint
```

This is a local style, not a Conventional Commits requirement. A missing emoji alone is not a spec error. Respect explicit user preferences and repository rules, including emoji bans. For strict [Gitmoji syntax](https://gitmoji.dev/specification), put the emoji first instead and note that standard Conventional Commits parsers may not recognize the prefix.

## Choice

Choose the type first, then the most specific [Gitmoji](https://gitmoji.dev/) for the primary change. For example, prefer 🔒️ over 🐛 for a security fix, even if it includes tests. Keep the words meaningful without the emoji.

| Intent | Gitmoji |
| --- | --- |
| Feature, initial project setup | ✨ feature, 🎉 initial commit |
| Fix | 🐛 bug, 🚑️ critical hotfix, 🔒️ security |
| Performance | ⚡️ optimization |
| Code cleanup | ♻️ refactor, 🔥 removal, 🎨 formatting |
| Documentation or tests | 📝 docs, ✅ tests |
| Automation or packaging | 👷 CI, 📦️ packages |
| Maintenance | 🔧 configuration, ⬆️ upgrade, ⬇️ downgrade |
| Rollback | ⏪️ revert |
| Breaking change | 💥 incompatible change |

Never substitute 💥 for `!` or a `BREAKING CHANGE:` footer in a Conventional Commit.

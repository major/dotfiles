---
name: diagrams
description: Use before drawing or revising diagrams for interactive chat or terminal sessions, merge requests or pull requests, and documentation. Covers flowcharts, Yes/No decision trees, workflows, architecture sketches, and hierarchy trees. Render every diagram with PHART and prefer Unicode box drawing. Use a Markdown table instead for rows and columns of data.
---

# Diagrams

Default to copy-pasteable Unicode text in a fenced, monospace code block. Use Unicode boxes, connectors, and arrows. Do not default to Mermaid, images, ASCII art, or color.

## Design the diagram

1. Decide what the reader should understand at a glance. Verify actual behavior against the source material before drawing it. Label proposals as proposed.
2. Use a top-down flowchart for decisions, a tree for containment, or a small directed graph for component handoffs. Use arrows for flow or dependencies, not containment. Prefer prose when a diagram would only repeat a short list.
3. Ask each binary decision as a question. Label both outgoing arrows `Yes` and `No`, close to the fork. Keep branch placement consistent when possible, but trust the labels, not the position. Give each path a clear action or outcome. For a nonbinary decision, name the actual outcomes instead.
4. Keep labels short and specific. Prefer one idea per box. Avoid crossing lines, tabs, emoji, and color-only distinctions. Aim for 72 columns or fewer as a starting point. If the diagram gets wide or busy, shorten labels, change the layout, or split it into smaller diagrams.

## Render with PHART

Run `phart` to render every diagram you create or revise, including small trees and simple forks. Write DOT with stable IDs and display labels. Give readers the rendered Unicode text, not the DOT source or a manually drawn substitute.

```sh
phart --output-format text --layout hierarchical --flow-direction down \
  --charset unicode --bboxes --labels --edge-arrow-style unicode \
  --colors none --node-spacing 8 --layer-spacing 4 diagram.dot
```

The command was verified with PHART 2.3.1. If a flag is unavailable, check `phart --help` rather than guessing. Increase spacing if branch labels are cramped, or try `--edge-anchors ports` to separate arrows leaving the same box. Try `--binary-tree` with `side=left` and `side=right` on edges when exact child placement matters in a binary tree. If PHART is unavailable, rendering fails, or the output stays ambiguous after simplifying, explain the limitation and offer a prose equivalent instead of drawing a substitute.

## Publish and check

| Surface | What to include |
| --- | --- |
| Interactive session | The smallest useful diagram and a sentence that explains the main takeaway. |
| Merge request or pull request | A fenced diagram of the changed behavior. Say whether it shows the current or proposed state. Draft only unless authorized to post, and get an explicit `APPROVE` before posting a comment. |
| Documentation | A stable heading, fenced Unicode text, and a short prose equivalent. For diagrams that are likely to change, keep DOT and the regeneration command nearby if that fits the repository. |

Inspect the rendered text in a monospace view before sharing. Trace every path from its source to its destination. Confirm every fork label is next to the right arrow, every terminal is reachable, and no accidental junction suggests a path that does not exist. Check that the code fence preserves spaces, the lines fit the target surface, and the key outcome is understandable in prose.

## Examples

- [Interactive decision fork](references/interactive.md): why OpenCode stops scanning at a `SKILL.md` directory.
- [Merge request workflow](references/merge-request.md): nested decisions for sampling OpenCode skill files.
- [Documentation architecture](references/documentation.md): how OpenCode loads a skill, plus part of the built-in skill directory tree.

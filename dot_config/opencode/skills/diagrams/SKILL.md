---
name: diagrams
description: Create and refine copyable text diagrams with phart. Use before drawing box-and-arrow sketches, pipelines, trees, Yes/No flowcharts, architecture diagrams, or dependency graphs for OpenCode, PR/MR descriptions, reviews, commit messages, and docs. Also use to render DOT or GraphML, style or split a dense graph, or export a diagram as SVG or HTML.
compatibility: Recipes tested with phart 2.3.1. DOT, YAML styles, SVG outlines, and some graph layouts use optional dependencies available in phart[all].
---

# Diagrams with phart

1. **Pick the reader's question.** Use a short left-to-right chain for a sequence, a top-down tree for hierarchy, or a top-down decision flow for branching. Use a Markdown table for rows and columns of values. Do not add nodes or connections just to fill space.
2. **Choose the source.** Reuse an existing `.dot` or `.graphml` graph. For a new graph, start with DOT. For a one-off chat diagram, use the [copy-paste pipeline recipe](references/examples.md#1-pipeline-follow-a-request) to render from a temporary file without touching the project. For simple diagrams without DOT support, declare every node in a `.puml` file and connect them with `A --> B`. phart reads a subset of PlantUML relationships, not activity syntax such as `if`/`endif`; it can silently skip unsupported lines. Do not give phart untrusted Python files because it executes them.
3. **Render, then inspect.** Use short component names, verbs for actions, and questions for decisions. Label both exits from each Yes/No decision on the edges, not just in a key, and trace each branch to an explicit outcome. Check that every node, arrow direction, label, and endpoint is correct in the actual output.

Start with copyable Unicode text:

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered graph.dot
```

- For a straight chain, start with `--flow right --uniform --layer-spacing 4` for an aligned row. Put details about each handoff in prose unless a label is needed to read the diagram. If the row is too wide, split it at a natural handoff (such as a queue), or use `--flow down`. For a decision tree, try `--layout hierarchical --edge-anchors ports` and increase `--node-spacing` until each branch label sits clearly on its edge. Verify visual placement; source order is not a guarantee.
- For a dense graph, shorten labels or wrap them with `--node-label-width` first. Separate crowded arrows with ports and more spacing. If it still does not fit, lead with a small overview and split the details into meaningful views. Use constrained layout or pagination when the reader needs the full graph.
- Prefer thin lines and no color for copy and paste. Do not rely on color alone to convey meaning. Avoid emoji or double-width glyphs inside the drawing unless you can preview the target renderer.

| Destination | Format |
|---|---|
| OpenCode session | Plain fenced code block. Aim for about 70 columns or less. Put a short takeaway outside the fence. |
| PR/MR description or review | Plain fenced text by default. Go narrower for inline reviews, and preview on the target platform when available. |
| Commit body | Plain text without fences or ANSI escapes. Keep the drawing at or below 72 columns and do not hard-wrap its lines. Use `--charset ascii` if the destination mangles Unicode. |
| Docs, slides, or standalone preview | Use SVG when a crisp, scalable graphic is useful, or HTML for a browser preview. Add a caption or text summary describing the key relationships. |

**Choose a recipe:** [Quick examples](references/examples.md) has a pipeline, a hierarchy, and a two-stage Yes/No flow with reusable sources. [Advanced recipes](references/advanced.md) covers DOT input, attribute styling, weighted edges, dense layouts, and export from the same source.

If a command fails, check `phart --version` and `phart --help`. If a tool or extra is missing, use a supported input or a checked text fallback where practical. Do not install anything without permission, or say that an unrendered diagram came from phart.

Drafting is not posting. Follow the current approval rules for the exact text, action, and destination before sending or changing external communications.

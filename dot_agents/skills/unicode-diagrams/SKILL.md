---
name: unicode-diagrams
description: Create or repair monospace Unicode box-drawing diagrams from prose, code or DOT. Use for terminal or Markdown flowcharts, decision trees, Boolean logic, pipelines, state transitions, dependencies and architecture diagrams. Render with PHART and check the actual output.
compatibility: PHART CLI (tested on 2.6.0); helper scripts need Python 3 and wcwidth.
---

# Unicode diagrams

Use DOT as editable source and PHART as the renderer. Work relative to this skill directory for scripts and references, **not** for user files. Use absolute paths for the user's files; use a private temporary directory for one-off drafts. Never run user-provided Python or shell files as diagram inputs.

1. Identify the entry, exits, predicates, branch outcomes, loops and joins. For non-process graphs, define what an arrow means. Resolve consequential ambiguity before drawing. See [design principles](references/design-principles.md).
2. Write a small `digraph` with explicit labels. Skip examples for straightforward diagrams. Otherwise use the table below or consult [DOT authoring](references/dot-authoring.md).
3. Choose a [layout](references/layout-selection.md). Start with `flowchart` for general graphs, `pipeline` for short chains, `decision` for branches, `loop` for retries or `tree` for ordered binary trees. Default budget: 80 display columns unless the user specifies otherwise.
4. Render and **read the output**, including diagnostics. For ambiguous routing compare candidates. Run from the skill directory, substituting the actual draft path:

```sh
python3 scripts/compare.py /path/diagram.dot --presets flowchart decision compact
python3 scripts/render.py /path/diagram.dot --preset decision --max-width 80
```

5. Trace every edge against the source and check the [quality checklist](references/quality-checklist.md). A clean exit does not prove correctness. Fix the source or [styling](references/styling.md), then re-render. For missing labels, crossings, or size problems see [troubleshooting](references/troubleshooting.md). Never suppress notices, omit logic, or hand-patch the rendered lines.
6. Deliver only the selected render in a fenced `text` block, preserving indentation. Add a short caption when the entry or arrow meaning isn't obvious. Include DOT or commands if requested; for persistent documentation keep the editable source and reproduction command with the artifact. Don't embed diagnostics or overwrite an existing deliverable with an unchecked draft.

## Optional examples

Read only the matching `examples/<category>/<example>/diagram.dot` and `diagram.txt`. For rationale see `notes.md`; for a broader comparison see the [full gallery](examples/README.md).

| Category | Examples |
|---|---|
| flowcharts | process, early-return, merge |
| decisions | validation, dispatch, nested |
| pipelines | ci, etl, request |
| parallel | fan-out, fan-in, join |
| loops | retry, poll, edit |
| states | connection, job |
| architecture | tiers, services, queue |
| dependencies | packages, build |
| logic | and, compound, short-circuit |
| trees | files, binary |

## Tools

[CLI reference](references/phart-cli.md) includes direct PHART fallback, validation and regression checks. If rendering is unavailable, say so and provide DOT and a command instead of claiming a verified render.

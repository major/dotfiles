# Styling for plain text

Use thin boxes, Unicode arrowheads, regular spaces, no terminal colors. Keep the caption outside the drawing. Preserve leading spaces and avoid Markdown list indentation around fences when possible.

| Goal | Try with the direct CLI |
|---|---|
| Align a stack or a row | `--uniform` |
| Fit long text | `--node-label-width 18` (includes borders and padding) |
| Shrink a broad fan-out | `--node-spacing 2 --hpad 0` |
| Give branch text room | `--layer-spacing 5 --node-spacing 10` |
| Separate adjacent arrows | `--edge-anchors ports --shared-ports none` |
| Encourage predictable order | `--node-order preserve` or `--node-order natural` |

Start with one to three words per action. Wrap on word boundaries before abbreviating unfamiliar terms. Never truncate a predicate, unit, negation or threshold. If one long label inflates all boxes, compare a nonuniform version. Avoid emoji and mixed-width glyphs unless needed; check the target terminal when alignment matters. Don't replace meaningful non-English text just to simplify measurement.

Example of a compact readable branch (`examples/decisions/validation`):

```text
      ┌────────┐
      │ Valid? │
      └────────┘
    ┌─Yes──┴─No──┐
    ↓            ↓
┌──────┐    ┌────────┐
│ Save │    │ Reject │
└──────┘    └────────┘
```

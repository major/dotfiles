# Repair the render, not the artwork

| Symptom | Next experiment |
|---|---|
| IDs instead of names | Check `label` spelling and `--labels` |
| Missing edge or label | Keep annotations on. Increase spacing, switch direction or change layout; recheck every arrow |
| A label floats between branches | Compare `events` (shared trunk) with `decision` (ports); shorten the condition without changing meaning |
| Pipeline zigzags | Use `pipeline`; if too wide, use `column` |
| Return path looks like a join | Try `loop`, inspect the arrowhead at re-entry and caption the starting step |
| A long edge appears to enter an intermediate node | Reject the render even if checks pass. Try a different layout, sibling order or separate linked views |
| Two-way events blend together | Try `--bidirectional-mode separate` and more spacing. If still ambiguous give an explicit transition table alongside the reachability view |
| Wide graph | Reduce padding, wrap labels, remove uniform sizing, then divide into named subflows with shared boundary labels |
| Broken alignment in Markdown | Use a fenced `text` block, no tabs or ANSI, regular spaces, no line wrapping |

## Failure to recognize

`examples/decisions/dispatch` with `pipeline` produced this annotation despite PHART returning success:

```text
Edge label not shown (no room): n0 -> n2: "JSON"
```

The word JSON also occurs in a node, so a literal text search alone would miss the error. The `decision` preset restores the label on the center route. Never delete the annotation and ship the rest.

If two or three targeted attempts fail, change representation rather than running an unrestricted layout search. If exact routing remains unclear, provide the DOT and an explicit edge list or table, flagging the limitation.

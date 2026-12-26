# DOT for PHART

```dot
digraph G {
  check [label="Valid?"];
  save [label="Save"];
  reject [label="Reject"];
  check -> save [label="Yes"];
  check -> reject [label="No"];
}
```

- Use simple stable IDs and quoted display labels. Escape embedded quotes as `\"` and literal backslashes as `\\`. Don't interpolate arbitrary text into DOT syntax or commands. Use UTF-8 `.dot` files.
- Declare nodes first, then one directed edge per line. Keep related siblings together. Use the same ID for a shared destination. Distinguish repeated actions if they occur at different stages.
- Attach conditions to edges, never to their relative positions: layouts can swap siblings. Keep `--labels` enabled. For binary trees set `[side=left]` and `[side=right]` on edges and select `tree`. See `examples/trees/binary/diagram.dot`.
- In PHART 2.6.0 a probe with `rankdir=LR` and `shape=diamond` still rendered down with rectangular `--bboxes`. Choose orientation and styles on the CLI. Don't assume Graphviz coordinates, ranks, HTML labels or invisible layout edges are honored. No Graphviz `dot` command is needed for these examples.
- With existing DOT, preserve the original; simplify a copy for display. Verify parallel transitions, self-loops and reciprocal edges individually. If routes collapse, use explicitly named transitions in a companion table or separate views rather than silently dropping a case.

# Quick examples

For commands that use bundled `examples/` files, run from the skill directory or use absolute paths. The previews show phart 2.3.1 output with trailing blank lines removed.

## 1. Pipeline: follow a request

For a one-off diagram, run this block from any directory. Change the labels and arrow chain in the DOT block. phart 2.3.1 needs a file path, not `-` for stdin. The temporary file is cleaned up after rendering. Set `TMPDIR` to your approved scratch directory if needed.

```sh
(
  set -e
  scratch=$(mktemp -d "${TMPDIR:-/tmp}/phart.XXXXXX")
  trap 'rm -f "$scratch/flow.dot"; rmdir "$scratch"' EXIT
  cat > "$scratch/flow.dot" <<'DOT'
digraph {
  client [label="Client"];
  api [label="API"];
  worker [label="Worker"];
  client -> api -> worker;
}
DOT
  phart --charset unicode --colors none --edge-arrow-style unicode \
    --whitespace ascii-space --labels --bboxes --layout layered \
    --flow right --uniform --layer-spacing 4 "$scratch/flow.dot"
)
```

```text
┌────────┐   ┌────────┐   ┌────────┐
│ Client │──→│  API   │──→│ Worker │
└────────┘   └────────┘   └────────┘
```

`--uniform` keeps the boxes aligned even when the labels have different lengths. Without DOT support, use the same flags with [`examples/pipeline.puml`](../examples/pipeline.puml) instead.

## 2. Tree: show responsibilities

The two boxes are siblings, not consecutive steps. A caption such as “The CLI has two responsibilities” makes that distinction clear.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered \
  --flow down --uniform --edge-anchors ports --layer-spacing 4 examples/components.puml
```

```text
         ┌─────────────┐
         │     CLI     │
         └─────────────┘
        ┌─┘           └──┐
        │                │
        ↓                ↓
┌─────────────┐    ┌─────────────┐
│ Read config │    │   Run job   │
└─────────────┘    └─────────────┘
```

## 3. Yes/No flowchart: decide whether to publish

The second question only applies if the tests pass. In DOT, `tests -> docs [label="Yes"]` and `tests -> fix [label="No"]` tie each answer to its edge. Separate ports and wider spacing keep the choices easy to follow.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout hierarchical \
  --flow down --uniform --edge-anchors ports --node-spacing 11 \
  --layer-spacing 4 examples/release-check.dot
```

```text
                          ┌─────────────┐
                          │ Tests pass? │
                          └─────────────┘
                     ┌─Yes─┘           └─No──┐
                     │                       │
                     ↓                       ↓
             ┌─────────────┐           ┌─────────────┐
             │ Docs ready? │           │  Fix tests  │
             └─────────────┘           └─────────────┘
        ┌─Yes─┘           └─No──┐
        │                       │
        ↓                       ↓
┌─────────────┐           ┌─────────────┐
│   Publish   │           │ Update docs │
└─────────────┘           └─────────────┘
```

Takeaway for a PR description: Publish only when the tests pass and the docs are ready.

## 4. ASCII fallback: commit body or legacy renderer

Use the same source for an ASCII-only target. In a commit body, paste the drawing without the code fence.

```sh
phart --charset ascii --colors none --whitespace ascii-space \
  --labels --bboxes --layout layered --flow right --uniform \
  --layer-spacing 5 examples/pipeline.puml
```

```text
+--------+    +--------+    +--------+
| Client |--->|  API   |--->| Worker |
+--------+    +--------+    +--------+
```

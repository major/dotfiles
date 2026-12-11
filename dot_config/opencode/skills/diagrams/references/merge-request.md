# Merge request: how OpenCode lists skill files

Example request: “I'm refactoring `Skill.prepare`. Sketch the behavior that should stay the same for the MR description.”

Current behavior to preserve: virtual skills sample their supplied file list. A local `SKILL.md` skill scans and samples files in its directory. A flat local skill file returns no supporting-file list.

```text
                 ┌────────────────┐
                 │ Virtual skill? │
                 └────────────────┘
             ┌Yes─┘              └─No───┐
             │                          │
             ↓                          ↓
┌──────────────────────┐        ┌─────────────────┐
│ Sample virtual files │        │ Named SKILL.md? │
└──────────────────────┘        └─────────────────┘
                            ┌Yes─┘               └─No──┐
                            │                          │
                            ↓                          ↓
               ┌───────────────────────┐        ┌───────────────┐
               │ Scan and sample files │        │ List no files │
               └───────────────────────┘        └───────────────┘
```

Run from this reference directory to regenerate from [merge-request.dot](merge-request.dot):

```sh
phart --output-format text --layout hierarchical --flow-direction down \
  --charset unicode --bboxes --labels --edge-arrow-style unicode \
  --colors none --node-spacing 8 --layer-spacing 4 \
  --binary-tree --edge-anchors ports merge-request.dot
```

Both sampling paths sort and keep at most ten supporting paths. The diagram is about the file list, not whether the tool returns the skill instructions.

Source: [`Skill.prepare`](https://github.com/anomalyco/opencode/blob/0648721ec23a1459b325ccdfa5406084afe312bc/packages/core/src/skill.ts#L148-L184).

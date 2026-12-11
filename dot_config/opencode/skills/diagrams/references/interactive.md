# Interactive session: OpenCode skill discovery

Example request: “Why doesn't OpenCode find another skill inside my skill folder?”

If OpenCode finds a `SKILL.md` file in a directory, it records that file and stops descending into that directory. The scan can still visit other directories.

```text
              ┌─────────────────┐
              │ SKILL.md found? │
              └─────────────────┘
          ┌Yes─┘               └No──┐
          │                         │
          ↓                         ↓
┌─────────────────┐        ┌──────────────────┐
│ Record and stop │        │ Check scan rules │
└─────────────────┘        └──────────────────┘
```

Run from this reference directory to regenerate from [interactive.dot](interactive.dot):

```sh
phart --output-format text --layout hierarchical --flow-direction down \
  --charset unicode --bboxes --labels --edge-arrow-style unicode \
  --colors none --node-spacing 8 --layer-spacing 4 \
  --binary-tree --edge-anchors ports interactive.dot
```

This fork covers one directory. The `No` branch intentionally leaves out details such as accepting flat Markdown files at the root and limiting recursion depth.

Source: [`SkillScan.scan`](https://github.com/anomalyco/opencode/blob/0648721ec23a1459b325ccdfa5406084afe312bc/packages/core/src/config/plugin/skill-scan.ts#L29-L43).

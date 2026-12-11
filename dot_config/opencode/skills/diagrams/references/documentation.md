# Documentation: how OpenCode loads a skill

Example request: “Document what happens when the OpenCode agent calls the `skill` tool.”

On the success path, the tool resolves the skill ID, checks permission, loads the instructions and file metadata, and prepares the response. The response includes the instructions and a sample of supporting file paths, not the contents of those files.

```text
         ┌──────────────────┐
         │ Resolve skill ID │
         └──────────────────┘
                   │
                   ↓
         ┌──────────────────┐
         │ Check permission │
         └──────────────────┘
                   │
                   ↓
┌─────────────────────────────────────┐
│ Load instructions and file metadata │
└─────────────────────────────────────┘
                   │
                   ↓
        ┌─────────────────────┐
        │ Prepare tool output │
        └─────────────────────┘
```

Run from this reference directory to regenerate from [documentation.dot](documentation.dot):

```sh
phart --output-format text --layout hierarchical --flow-direction down \
  --charset unicode --bboxes --labels --edge-arrow-style unicode \
  --colors none --node-spacing 8 --layer-spacing 3 documentation.dot
```

Sources: [`SkillTool` execution](https://github.com/anomalyco/opencode/blob/0648721ec23a1459b325ccdfa5406084afe312bc/packages/core/src/tool/plugin/skill.ts#L45-L67) and [`Skill.toModelOutput`](https://github.com/anomalyco/opencode/blob/0648721ec23a1459b325ccdfa5406084afe312bc/packages/core/src/skill.ts#L128-L145).

## Repository layout

In [`packages/core/src/plugin/skill/`](https://github.com/anomalyco/opencode/tree/0648721ec23a1459b325ccdfa5406084afe312bc/packages/core/src/plugin/skill), `opencode.md` and `report.md` sit at the root. The `opencode/` directory contains `api.md` and an `api/` subdirectory with `skill.md` and `worktree.md`.

# Advanced phart recipes

Run these commands from the skill directory, or substitute absolute paths. `examples/job-routing.dot` is one directed graph used throughout: jobs split into standard and bulk paths, then rejoin. `label` carries the display text, `role` identifies the bulk path, and numeric `rate` holds jobs per minute. DOT input uses `pydot`, not the `dot` Python package or the Graphviz executable.

## Style a specific path

The bundled [YAML rules](../examples/job-routing.yaml) emphasize the bulk path based on its `role` attribute. This variant uses thickness without ANSI color for portable text; use `--colors attr` in place of `--colors none` to also get the color in a supporting terminal. Keep the `Bulk worker` label so the meaning survives without color or line weight. For a one-off rule, `--style-rule 'edge: role == "bulk" -> preset=thick'` is equivalent to the thickness part of the YAML. JSON rules are also supported.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered \
  --edge-anchors ports --shared-ports none --node-spacing 12 --layer-spacing 5 \
  --style-rules-file examples/job-routing.yaml examples/job-routing.dot
```

## Show a numeric difference

Use line weight for magnitude, not just decoration. `--edge-weight rate` maps the numeric `rate` to line thickness; it does not move nodes. This example deliberately shows the legend and keeps `/min` on the edges to identify the unit. With more distinct values than thickness levels, phart groups the values into bins. Keep the legend and do not imply that a shared line segment independently shows both weights.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered \
  --edge-anchors ports --shared-ports none --node-spacing 12 --layer-spacing 5 \
  --edge-weight rate --annotations always examples/job-routing.dot
```

## Fit dense graphs

Prefer `layered` for directed flow and `hierarchical` for trees. For a graph whose connections matter more than a reading direction, compare `spring`, `kamada-kawai`, or `circular`. `--node-label-width 20` wraps inside boxes; it is not a total canvas limit. For two opposite edges that represent different operations, try `--bidirectional-mode separate`, then check that the labels still map to the correct arrows.

**Partition during layout** when a full graph will not fit. Keep all panels and their labeled connectors. Canvas targets are not hard limits: panel metadata can extend beyond them, and an oversize node can overflow. Cross-panel references may replace the original edge labels; if those labels matter, keep an overview or a companion list that preserves them.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered --constrained \
  --target-canvas-width 26 --target-canvas-height 18 --node-label-width 20 \
  --panel-headers basic --connector-ref label examples/job-routing.dot
```

**Paginate after layout** when a terminal reader wants to navigate a big canvas without changing routing. `--list-pages` shows which slices exist. `--page-x` and `--page-y` select a zero-based slice; `--write-pages DIRECTORY` saves all slices. Pagination can cut through boxes and arrows, so do not pass off a single slice as the complete diagram.

```sh
phart --charset unicode --colors none --edge-arrow-style unicode \
  --whitespace ascii-space --labels --bboxes --layout layered \
  --paginate-output-width 32 --paginate-overlap 8 --list-pages examples/job-routing.dot
```

## Export the same graph

Run exports in a scratch directory with an absolute source path if the project does not need permanent artifacts. The commands below write files into the current directory. Do not publish or upload them without approval.

**SVG:** The default text mode keeps labels as text but depends on the viewer's font. Use outlined glyphs for a consistent look in slides or docs when selectable text is less important. Point `--svg-font-path` to an installed monospace font that supports the box and arrow glyphs. `fc-match` is one way to find a font on systems with Fontconfig. Preview the result and provide a caption or alt text.

```sh
font=$(fc-match -f '%{file}' monospace)
phart --output-format svg --svg-text-mode path --svg-font-path "$font" \
  --labels --bboxes --layout layered --edge-arrow-style unicode \
  --edge-anchors ports --node-spacing 12 --layer-spacing 5 \
  --output job-routing.svg examples/job-routing.dot
```

**HTML:** Use for a standalone browser preview. phart preserves the drawing as preformatted monospace text, so readers can still copy it.

```sh
phart --output-format html --labels --bboxes --layout layered \
  --edge-arrow-style unicode --edge-anchors ports --node-spacing 12 \
  --layer-spacing 5 --output job-routing.html examples/job-routing.dot
```

Use `--output-format mmd`, `ditaa`, `ditaa-puml`, or `latex-markdown` only if the destination explicitly calls for that format and its renderer supports it. These exports need their own preview; a correct terminal render does not prove the destination interprets the source the same way.

For more layout and integration options, see phart's [layout gallery](https://github.com/scottvr/phart/blob/main/LAYOUT-STRATEGIES.md) and [Python API option map](https://github.com/scottvr/phart/blob/main/docs/api-options.md). Use the CLI for ordinary diagram work, and the Python API when the graph itself must be generated from structured data.

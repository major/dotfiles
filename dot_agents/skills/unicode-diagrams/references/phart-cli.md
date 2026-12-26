# Commands

From the skill directory, with an absolute path to the draft:

```sh
phart --version
python3 scripts/compare.py /path/diagram.dot --presets flowchart column compact --max-width 72
python3 scripts/render.py /path/diagram.dot --preset column --node-label-width 18 --max-width 72
python3 scripts/validate.py /path/draft.txt --max-width 72 --expect 'Save' --expect 'Reject'
```

- `render.py`: UTF-8 diagram on stdout, dimensions and issues on stderr. Redirect stdout to a fresh draft file if needed. Nonzero means inspect before use; output can still exist. Each PHART invocation has a 30-second timeout.
- `compare.py`: prints each candidate and issues. Success means at least one passed the mechanical checks, not that all are suitable. Rerun the chosen preset with `render.py` for clean output.
- `validate.py`: reads a text file or `-` for stdin. Uses Python `wcwidth` for terminal cells. `--expect` is literal substring presence, not a proof of placement or count. Wrapped labels may require separate fragments. `--max-width` checks, never crops or reflows.
- `python3 scripts/test_gallery.py`: check all saved examples against the presets and standalone shell recipes. Review changes visually after upgrades. Snapshots normalize trailing newlines.

## Direct CLI

For custom options or when helpers are unavailable:

```sh
phart /path/diagram.dot --labels --bboxes --charset unicode \
  --edge-arrow-style unicode --whitespace ascii-space --colors none \
  --layout layered --flow down
```

Use `--flow right --uniform` instead of `--flow down` for short rows. `--charset unicode` alone can still give ASCII arrowheads. `--labels` enables both node and edge labels. `--node-label-width` requires boxes. See `scripts/render.py` for the exact preset flags and `phart --help` for locally supported options. Use only DOT input: PHART also accepts executable Python files.

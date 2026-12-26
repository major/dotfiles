"""Render DOT with PHART; stdout is diagram only, diagnostics go to stderr."""
import argparse
from pathlib import Path
import subprocess
import sys
from validate import inspect

# Output flags shared by all layouts.
BASE = '--labels --bboxes --charset unicode --edge-arrow-style unicode --colors none --whitespace ascii-space'
# Layout-specific PHART flags keyed by the CLI preset name.
PRESETS = {
    'flowchart': '--layout layered',
    'column': '--layout layered --uniform',
    'pipeline': '--layout layered --flow right --uniform',
    'compact': '--layout layered --node-spacing 2 --hpad 0',
    'decision': '--layout layered --edge-anchors ports --shared-ports none --layer-spacing 5 --node-spacing 10',
    'loop': '--layout layered --layer-spacing 5 --node-spacing 12 --edge-anchors ports',
    'events': '--layout layered --node-spacing 12 --layer-spacing 5',
    'states': '--layout layered --layer-spacing 5',
    'tree': '--binary-tree',
}


def arguments(compare=False):
    """Parse render or comparison options and resolve the DOT input path."""
    parser = argparse.ArgumentParser(description='Compare PHART presets' if compare else __doc__)
    parser.add_argument('dot', type=Path)
    parser.add_argument('--max-width', type=int, default=80)
    parser.add_argument('--node-label-width', type=int, help='total box width, including padding')
    if compare:
        parser.add_argument('--presets', choices=PRESETS, nargs='+', default=['flowchart', 'decision', 'pipeline'])
    else:
        parser.add_argument('--preset', choices=PRESETS, default='flowchart')
    args = parser.parse_args()
    args.dot = args.dot.resolve()
    if not args.dot.is_file() or args.dot.suffix != '.dot':
        parser.error('provide an existing .dot file')
    return args


def render(args, preset):
    """Run a PHART preset and return its diagram, dimensions, and issues."""
    cmd = ['phart', str(args.dot), *BASE.split(), *PRESETS[preset].split()]
    if args.node_label_width is not None:
        cmd.extend(['--node-label-width', str(args.node_label_width)])
    try:
        result = subprocess.run(cmd, capture_output=True, encoding='utf-8', timeout=30)
    except (OSError, subprocess.TimeoutExpired, UnicodeError) as exc:
        return '', 'failed', [str(exc)]
    text = result.stdout.rstrip('\n') + '\n'
    size, issues = inspect(text, args.max_width)
    if result.returncode:
        issues.append(f'PHART exited {result.returncode}')
    if result.stderr.strip():
        issues.append(result.stderr.strip())
    return text, size, issues


if __name__ == '__main__':
    # Render one preset, keeping the diagram separate from diagnostics.
    args = arguments()
    text, size, issues = render(args, args.preset)
    sys.stdout.write(text)
    print(size, *issues, sep='\n', file=sys.stderr)
    sys.exit(int(bool(issues)))

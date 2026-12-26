"""Measure terminal cells and flag common PHART text-output problems."""
import argparse
from pathlib import Path
import sys

try:
    from wcwidth import wcswidth
except ImportError:
    sys.exit('Python package wcwidth is required for display-width checks.')


def inspect(text, limit, expected=()):
    """Return diagram dimensions and issues, including absent expected labels."""
    lines = text.rstrip('\n').split('\n') if text.strip() else []
    width = max((wcswidth(line) for line in lines), default=0)
    issues = []
    if not lines:
        issues.append('empty output')
    if width > limit:
        issues.append(f'exceeds {limit} columns')
    if any(c != '\n' and (not c.isprintable() or c.isspace() and c != ' ')
           for c in text):
        issues.append('control character, ANSI escape or nonstandard whitespace')
    for line in lines:
        if line.lstrip().startswith(('Edge not drawn', 'Edge label not shown', 'To make room for ')):
            issues.append(line.strip())
    for label in expected:
        if label not in text:
            issues.append(f'missing literal: {label!r}')
    return f'{width} cols × {len(lines)} rows', issues


if __name__ == '__main__':
    # Read the diagram from a file or stdin and report its validation result.
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', help='UTF-8 text file, or - for stdin')
    parser.add_argument('--max-width', type=int, default=80)
    parser.add_argument('--expect', action='append', default=[], help='required literal; repeatable')
    args = parser.parse_args()
    text = sys.stdin.read() if args.file == '-' else Path(args.file).read_text(encoding='utf-8')
    size, issues = inspect(text, args.max_width, args.expect)
    print(size, *issues, sep='\n')
    sys.exit(int(bool(issues)))

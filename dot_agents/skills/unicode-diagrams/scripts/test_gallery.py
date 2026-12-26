"""Run with python3 scripts/test_gallery.py after PHART or preset changes."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import subprocess
from types import SimpleNamespace
import unittest
from render import render
from validate import inspect

# Checked-in DOT inputs, shell recipes, and expected renders.
GALLERY = Path(__file__).resolve().parents[1] / 'examples'


def check(dot):
    """Check both render paths against one snapshot and its required labels."""
    folder = dot.parent
    preset = re.search(r'Preset: `([^`]+)`', (folder/'notes.md').read_text())[1]
    args = SimpleNamespace(dot=dot, max_width=80, node_label_width=None)
    text, _, issues = render(args, preset)
    reference = (folder/'diagram.txt').read_text()
    raw = subprocess.check_output(['sh', str(folder/'render.sh')], encoding='utf-8', timeout=30)
    if text != reference or raw.rstrip('\n') != reference.rstrip('\n'):
        issues.append('snapshot mismatch')
    labels = re.findall(r'label="([^"]+)"', dot.read_text())
    issues.extend(inspect(text, 80, labels)[1])
    return dot.relative_to(GALLERY), issues


class Tests(unittest.TestCase):
    """Regression coverage for the diagram gallery and output validator."""

    def test_gallery(self):
        """Verify that every example still reproduces its checked-in output."""
        files = sorted(GALLERY.glob('*/*/diagram.dot'))
        self.assertGreaterEqual(len(files), 27)
        with ThreadPoolExecutor(4) as pool:
            for path, issues in pool.map(check, files):
                with self.subTest(path=path):
                    self.assertFalse(issues, issues)

    def test_checks(self):
        """Check invalid output, display-cell widths, and missing labels."""
        for text in ['', 'a\tb', '\x1b[0m', 'a\u00a0b', 'Edge not drawn (no room): a -> b',
                     'Edge label not shown (no room): a -> b']:
            self.assertTrue(inspect(text, 80)[1])
        self.assertTrue(inspect('界', 1)[1])
        self.assertFalse(inspect('e\u0301', 1)[1])
        self.assertTrue(inspect('Yes', 80, ['No'])[1])


if __name__ == '__main__':
    unittest.main()

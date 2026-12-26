"""Show all candidates; fail if none pass mechanical checks."""
import sys
from render import arguments, render

if __name__ == '__main__':
    # Read comparison options and track whether any preset passes validation.
    args = arguments(compare=True)
    passed = False
    for preset in args.presets:
        text, size, issues = render(args, preset)
        passed |= not issues
        print(f'--- {preset}: {size} | {"REVIEW" if issues else "checks passed"} ---')
        print(text, end='')
        for issue in issues:
            print('! ' + issue)
        print()
    sys.exit(int(not passed))

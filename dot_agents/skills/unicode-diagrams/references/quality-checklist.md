# Acceptance checklist

1. **Meaning:** Compare request → DOT → diagram. Trace each edge by source, condition and destination, not by arrow count: routes can share a trunk. Check entry, exits, error paths, negations, loop bounds and dependencies.
2. **Walkthrough:** Follow a normal case and each alternative. For a loop, walk through one retry and the exit. For Boolean logic check grouping and a counterexample. Confirm that any wait-for-all join is distinct from alternative outcomes.
3. **Legibility:** Can a reader assign each label to exactly one branch? Reject misleading crossings, arrows through boxes, obscured borders and feedback lines that look like joins.
4. **Transport:** Check dimensions against the destination, default 80 columns. Inspect stdout and stderr. No missing-edge or missing-label annotations, tabs, escape codes, accidental wrapping or truncated text. Verify actual leading spaces in the final fenced block.
5. **Reproduction:** Use the final render, not a candidate from an earlier draft. For saved artifacts record the DOT and precise preset or command. Keep diagnostics separate.

The scripts check text properties, not graph equivalence. A diagram can pass every automated check and still convey the wrong relationship.

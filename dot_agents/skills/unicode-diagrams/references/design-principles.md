# Design for the reader's question

- **What happens next?** Draw actions as verbs, decisions as questions, and outcomes on outgoing edges. An early return ends its own path. Don't put a shared continuation after it.
- **What must be true?** Use explicit AND, OR and NOT boxes. Preserve parentheses as intermediate gates. Check one satisfying assignment and one near miss. For `(Owner OR Admin) AND NOT Suspended`, even an owner must fail if suspended. For evaluation order or short-circuit behavior draw a decision flow instead.
- **What runs together?** A fork isn't a choice. Name a synchronization point `Wait for both` if both must complete. Compare `examples/parallel/join` with `examples/flowcharts/merge`.
- **What can change?** Put stable states in boxes, triggering events on arrows. Show both directions if both transitions exist. Reachability alone is not a substitute for requested event names.
- **What depends on what?** Caption arrows as `depends on`, `calls`, or `sends data to`; keep one convention throughout. Build order can point the opposite way from a dependency graph.

Prefer an obvious reading path over symmetry. Use the same term for the same entity throughout. Don't add gates, actions or intermediate states to force ranks. For an overview plus details, give each continuation a matching, unique name and state which conditions lead to it. Keep retry limits, failure paths and exits visible.

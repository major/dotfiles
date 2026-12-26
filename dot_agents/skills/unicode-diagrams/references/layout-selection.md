# Select by topology

| Preset | Use first for | Inspect |
|---|---|---|
| `flowchart` | General DAG, shared dependencies, logic gates | Layered, down; shared trunks can conceal a merge |
| `column` | Stacks, two parallel tracks | Uniform boxes straighten small offsets but widen all siblings |
| `pipeline` | Short linear chain | Rightward, equal boxes; long labels multiply width |
| `compact` | Tight width budget | Less padding, not fewer steps |
| `decision` | Nested tests, multiway dispatch | Distributed ports; verify the middle label |
| `events` | Named transitions | More space, shared anchors; check label ownership |
| `loop` | Feedback paths | Ports and extra spacing; state where to start |
| `states` | Simple reciprocal reachability | Coalesced arrows, not two named events |
| `tree` | True binary tree | Verify every left/right child; not for shared children |

## Observations from local renders (PHART 2.6.0)

- `flowcharts/process`: auto placed Pack above both Receive order and Ship. Explicit hierarchical and layered layouts restored chronological order. Prefer layered as a baseline.
- `pipelines/request`: rightward auto left API → Database undrawn. Layered + right + uniform produced a straight 54-column row. Rightward flow alone isn't enough.
- `decisions/dispatch`: pipeline lost the JSON edge label; decision kept all three labels within 57 columns. Compare `flowchart` for a smaller alternative.
- `loops/retry`: default, BFS and hierarchical routes crowded the return path. `loop` separated it from the branch arrows. Start at Attempt near the bottom, not the top question.
- `logic/compound`: read the inputs into OR and NOT before following their results to AND. A straight row is a poor fit for unequal branch depths.

To reproduce, run `python3 scripts/compare.py examples/decisions/dispatch/diagram.dot --presets pipeline decision flowchart`. These are fixture observations, not guarantees about arbitrary graphs.

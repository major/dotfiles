# Gallery — PHART 2.6.0

Each directory includes `diagram.dot`, actual `diagram.txt`, `notes.md` and a standalone `sh render.sh` command. Paths below are relative to `examples/`.

| Example | Preset | Reading guide |
|---|---|---|
| [flowcharts/process](flowcharts/process/diagram.txt) | `flowchart` | One action per step; no redundant Start or End. |
| [flowcharts/early-return](flowcharts/early-return/diagram.txt) | `decision` | Only the authenticated path continues. |
| [flowcharts/merge](flowcharts/merge/diagram.txt) | `decision` | Alternatives converge; only one input is needed. |
| [decisions/validation](decisions/validation/diagram.txt) | `flowchart` | A short question leaves room for labels on both branches. |
| [decisions/dispatch](decisions/dispatch/diagram.txt) | `decision` | Name the fallback rather than implying all inputs are supported. |
| [decisions/nested](decisions/nested/diagram.txt) | `decision` | Keep the second test on the in-stock branch only. |
| [pipelines/ci](pipelines/ci/diagram.txt) | `pipeline` | Read left to right; show the successful path only. |
| [pipelines/etl](pipelines/etl/diagram.txt) | `pipeline` | Use parallel verb forms for consecutive stages. |
| [pipelines/request](pipelines/request/diagram.txt) | `pipeline` | Arrows trace the request, not the response. |
| [parallel/fan-out](parallel/fan-out/diagram.txt) | `flowchart` | All subscribers receive the event; no branch conditions. |
| [parallel/fan-in](parallel/fan-in/diagram.txt) | `flowchart` | Independent sources feed one sink, without a synchronization barrier. |
| [parallel/join](parallel/join/diagram.txt) | `flowchart` | Name the barrier: unlike a conditional merge this waits for both inputs. |
| [loops/retry](loops/retry/diagram.txt) | `loop` | Follow the return edge to Attempt, not Success?. Retries are unbounded. |
| [loops/poll](loops/poll/diagram.txt) | `loop` | Put the interval on the wait action, not the return arrow. |
| [loops/edit](loops/edit/diagram.txt) | `loop` | Every edit must be validated again. |
| [states/connection](states/connection/diagram.txt) | `states` | Reachability only. For named events use separate transitions and verify both labels. |
| [states/job](states/job/diagram.txt) | `events` | State names belong in boxes; events belong on arrows. |
| [architecture/tiers](architecture/tiers/diagram.txt) | `column` | Top layer calls the layer below; do not imply replies. |
| [architecture/services](architecture/services/diagram.txt) | `column` | Keep each service above its own storage. |
| [architecture/queue](architecture/queue/diagram.txt) | `pipeline` | Data flow, not which process initiates each call. |
| [dependencies/packages](dependencies/packages/diagram.txt) | `flowchart` | Arrows mean depends on. Draw the shared library once. |
| [dependencies/build](dependencies/build/diagram.txt) | `column` | Arrows mean contributes to, unlike the package example. |
| [logic/and](logic/and/diagram.txt) | `flowchart` | Both predicates must hold. An unlabeled merge would be ambiguous. |
| [logic/compound](logic/compound/diagram.txt) | `flowchart` | Read as (Owner OR Admin) AND NOT Suspended. |
| [logic/short-circuit](logic/short-circuit/diagram.txt) | `decision` | The value is not evaluated when absent. |
| [trees/files](trees/files/diagram.txt) | `column` | Parent to child indicates containment, not execution. |
| [trees/binary](trees/binary/diagram.txt) | `tree` | Check the smaller child is on the left at every level. |

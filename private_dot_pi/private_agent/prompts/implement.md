---
description: Plan with scout and planner, then coordinate implementation in the parent session
---
1. Use `subagent` with `chain`: have `scout` find the code relevant to $@, then have `planner` plan the same request using `{previous}`. Stop the chain after the planner.
2. In the parent session, follow the repository's worktree and test workflow. Verify new or changed prerequisites once on the target runtime before dependent work. For a split across components, establish the shared interface and identify the integration check the parent owns.
3. Dispatch independent tasks in one `subagent` call using `tasks`. Give each worker the agreed interface, exclusive ownership of its files, and a focused acceptance check. Sequence tasks that need another worker's unfinished edits. If otherwise independent checks share mutable artifacts, isolate the artifacts or sequence the conflicting checks. Keep trivial or tightly coupled work in the parent rather than forcing a split.
4. Review each worker's diff and reported checks, integrate the changes, and run the parent-owned regression check.

# Session launcher tab bridge

This OpenCode V2 plugin opens explicitly tagged new top-level sessions as
background tabs. It does not create sessions, start reviews, or navigate.
The global `spawn-sessions` skill describes the API workflow.

Include this metadata when creating a session:

```json
{
  "metadata": {
    "sessionLauncher": {
      "sourceSessionID": "<open-top-level-source-session-id>"
    }
  }
}
```

The source must be cached, top-level, and open as a tab. The target must be
top-level and have the same project and directory. Untagged creations and later
metadata changes do not open tabs. Plugin unload removes the event listener.
Processed session IDs stay in TUI memory across plugin reloads, so replay does
not reopen a closed tab during that TUI's lifetime.

The plugin calls `ui.tabs.open()`, never `focus()` or router navigation. A
successful call requests opening; it does not acknowledge successful tab-state
persistence. Missed events are not recovered by scanning old sessions. Use
OpenCode's session picker to open a session manually if delivery fails.

Tab state can synchronize between TUI instances in the same scope. This bridge
does not provide strict per-terminal targeting.

Run the focused tests with OpenCode's embedded JavaScript runtime:

```sh
BUN_BE_BUN=1 opencode test ~/.config/opencode/plugins/session-launcher/tests/launcher.test.js
```

---
name: spawn-sessions
description: Spawn a list of tickets or tasks into independent OpenCode sessions and open them as background TUI tabs. Use when the user asks to spawn these in their own sessions here, launch one session per ticket, or open multiple task sessions as tabs. These are top-level sessions, not subagents.
---

# Spawn sessions as tabs

Use OpenCode V2's existing API and the global `session-launcher` TUI plugin.
Create independent conversations in the current project and open their tabs
without changing focus. Do not start ticket work merely because this skill loads.

## Prepare

1. Extract the exact requested tasks or ticket keys from the conversation. If
   the user names another session, read only its relevant text messages through
   the API. Deduplicate keys while preserving their order. Resolve an ambiguous
   list or command before creating anything.
2. Use `opencode api` for discovery and authentication. First retrieve
   `/api/session/$OPENCODE_SESSION_ID` and read its `.data` object. If that fails,
   stop: do not create sessions on an unverified server or use `--standalone`.
   For an explicit server connection, use that same server and authentication.
3. Follow `parentID`, if present, to retrieve the current session's top-level
   root. That root is the launch source. Copy its exact `location`, `agent`, and
   `model` values. The bridge requires the source root's tab to be open and
   launches targets in that root's directory.
4. Verify `session-launcher` is active through `GET /api/plugin`, scoped with
   `--header "x-opencode-directory:<source-directory>"`. If it is missing, load
   the `opencode` skill and diagnose it before promising tab opening.
5. For a slash command, list `/api/command` with the same directory header and
   confirm its exact registered name before creating any sessions. Do not guess
   or silently substitute a command. The local IVT command is currently
   `/ivt-sme-review`, not `/sme-ivt-review`; still check the live list.
6. Separate conversation independence from filesystem isolation. Sessions in
   the same directory share files. Do not invent worktrees or start heavy
   parallel reviews without considering the command's own isolation and the
   user's intended concurrency. Throttling API requests does not limit how many
   reviews keep running afterward. Ask if the requested start behavior is unclear.

## Create and start

For each requested task:

1. POST `/api/session` with a short task-specific `title`, the source root's
   exact `location`, and its defined `agent` and `model` selections. Include:

   ```json
   {
     "metadata": {
       "sessionLauncher": {
         "sourceSessionID": "<visible-source-root-session-id>"
       }
     }
   }
   ```

   This metadata must be in the creation request. The plugin listens only to
   `session.created`; adding it with PATCH afterward does not open a tab.
   Omit `parentID`. Do not copy history, permissions, other source metadata, or
   prior approvals. The new session gets the normal configured instructions.
2. Read `.data.id` from the response. Record the task-to-session mapping before
   dispatch, both in the tool output and a uniquely named JSON audit file under
   `~/.cache/opencode-tmp/session-launcher/`. Keep audit files out of repositories.
3. If asked to run a slash command, POST
   `/api/session/<new-session-id>/command` with `{"name":"<name>","text":"<arguments>"}`.
   Omit the slash from `name`. Do not send slash-command text to `/prompt`,
   which does not invoke the command callback.
4. For ordinary task text, POST `/api/session/<new-session-id>/prompt` with
   `{"text":"<task>"}`. Send only the task and necessary context. If the user
   asked for blank or staged sessions, do not submit work.
5. Update the audit status after each response. If submission fails or its
   outcome is uncertain, preserve and report the created session ID. Inspect
   its messages or inbox before retrying. Never blindly recreate or resubmit
   the batch. Consult this conversation's prior mapping and audit file when
   resuming a partially completed request.

Use JSON serialization rather than interpolating task text into shell JSON.
Each session keeps its own approval requirements. Launching sessions does not
authorize Jira comments, transitions, pushes, or other remote writes.

## Report

- Return a concise task-to-session mapping and each submission's status.
- An accepted prompt or command means submitted, not finished.
- The plugin requests a background tab without navigating. Tabs must be enabled.
  Tabs may synchronize between TUI instances sharing the same scope, so do not
  promise that only one terminal window will change.
- Do not claim visible tabs from API success alone. For the first live test,
  ask the user to confirm visibility and unchanged focus.

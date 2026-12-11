import { expect, mock, test } from "bun:test"
import { openTaskTab } from "./tabs.js"

const originSessionID = "ses_origin"
const tag = { originSessionID, taskIndex: 1, branch: "export-totals" }
const task = { sessionID: "ses_task", metadata: { "parallel-tasks": tag } }
const activeOrigin = { type: "session" as const, sessionID: originSessionID }
const home = { type: "home" as const }

/** Exposes background tab opening without offering a focus or navigation API. */
function tabsFixture(route: typeof activeOrigin | typeof home, ids: string[], enabled = true) {
  return {
    tabs: {
      enabled: () => enabled,
      list: () => ids.map((sessionID) => ({ sessionID })),
      open: mock((_sessionID: string) => true),
    },
    router: { current: () => route },
  }
}

test.each([
  { name: "the active session", route: activeOrigin, tabs: [], taskIndex: 1 },
  { name: "an open tab", route: home, tabs: [originSessionID], taskIndex: 5 },
])("opens a background tab when the origin is $name", (row) => {
  const ui = tabsFixture(row.route, row.tabs)

  openTaskTab(ui, { ...task, metadata: { "parallel-tasks": { ...tag, taskIndex: row.taskIndex } } })

  expect(ui.tabs.open.mock.calls).toEqual([[task.sessionID]])
})

test.each([
  { name: "an untagged session", event: { sessionID: task.sessionID } },
  {
    name: "a task from another TUI",
    event: { ...task, metadata: { "parallel-tasks": { ...tag, originSessionID: "ses_elsewhere" } } },
  },
  {
    name: "a routing tag without a branch",
    event: { ...task, metadata: { "parallel-tasks": { originSessionID, taskIndex: 1 } } },
  },
  {
    name: "a routing tag without a task index",
    event: { ...task, metadata: { "parallel-tasks": { originSessionID, branch: tag.branch } } },
  },
  { name: "a nested session", event: { ...task, parentID: originSessionID } },
  { name: "a task with tabs disabled", event: task, enabled: false },
])("does not open a tab for $name", (row) => {
  const ui = tabsFixture(activeOrigin, [originSessionID], row.enabled)

  openTaskTab(ui, row.event)

  expect(ui.tabs.open).not.toHaveBeenCalled()
})

test.each([0, 6, 1.5, "1"])("does not open a tab for task index %j", (taskIndex) => {
  const ui = tabsFixture(activeOrigin, [])

  openTaskTab(ui, { ...task, metadata: { "parallel-tasks": { ...tag, taskIndex } } })

  expect(ui.tabs.open).not.toHaveBeenCalled()
})

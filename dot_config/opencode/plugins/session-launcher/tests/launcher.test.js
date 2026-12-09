import { describe, expect, test } from "bun:test"
import plugin from "../tui.js"

/** Build a small fake of the external TUI API and its event stream. */
function fixture() {
  const source = {
    id: "ses_source",
    projectID: "project_test",
    location: { directory: "/projects/example" },
  }
  const sessions = new Map([[source.id, source]])
  const handlers = new Set()
  const memory = { seen: [] }
  const state = {
    enabled: true,
    tabs: [{ sessionID: source.id, active: true }],
    toasts: [],
  }
  const context = {
    storage: {
      memory: () => [memory, (update) => update(memory)],
    },
    data: {
      session: {
        get: (id) => sessions.get(id),
      },
      /** Register one listener in the fake external event stream. */
      on(type, handler) {
        expect(type).toBe("session.created")
        handlers.add(handler)
        return () => handlers.delete(handler)
      },
    },
    ui: {
      router: { current: () => ({ type: "session", sessionID: source.id }) },
      tabs: {
        enabled: () => state.enabled,
        list: () => state.tabs,
        /** Record background tab changes without altering the active tab. */
        open(id) {
          if (!state.tabs.some((tab) => tab.sessionID === id)) {
            state.tabs.push({ sessionID: id, active: false })
          }
          return state.enabled
        },
      },
      toast: { show: (toast) => state.toasts.push(toast) },
    },
  }
  const event = {
    id: "evt_created",
    created: Date.now(),
    type: "session.created",
    durable: { aggregateID: "ses_new", seq: 1, version: 1 },
    location: source.location,
    data: {
      sessionID: "ses_new",
      projectID: source.projectID,
      location: source.location,
      slug: "new-session",
      title: "Hello world",
      version: "2",
      metadata: { sessionLauncher: { sourceSessionID: source.id } },
    },
  }
  return {
    context,
    event,
    state,
    sessions,
    emit: (value = event) => handlers.forEach((handler) => handler(value)),
  }
}

describe("session launcher tab bridge", () => {
  /** The launch request opens a tab while keeping the source active. */
  test("opens a tagged root without changing focus", () => {
    const app = fixture()
    plugin.setup(app.context)

    app.emit()

    expect(app.state.tabs).toEqual([
      { sessionID: "ses_source", active: true },
      { sessionID: "ses_new", active: false },
    ])
  })

  /** Unrelated or invalid launches must not change this client's tabs. */
  test.each([
    ["untagged", (app) => { delete app.event.data.metadata }],
    ["malformed tag", (app) => { app.event.data.metadata.sessionLauncher = "yes" }],
    ["invalid source", (app) => { app.event.data.metadata.sessionLauncher.sourceSessionID = 7 }],
    ["unknown source", (app) => { app.event.data.metadata.sessionLauncher.sourceSessionID = "ses_unknown" }],
    ["child target", (app) => { app.event.data.parentID = "ses_source" }],
    ["other project", (app) => { app.event.data.projectID = "project_other" }],
    ["other directory", (app) => { app.event.data.location = { directory: "/projects/other" } }],
    ["source tab closed", (app) => { app.state.tabs = [] }],
  ])("ignores %s", (_name, change) => {
    const app = fixture()
    change(app)
    const original = structuredClone(app.state.tabs)
    plugin.setup(app.context)

    app.emit()

    expect(app.state.tabs).toEqual(original)
    expect(app.state.toasts).toEqual([])
  })

  /** Child-source launches are outside the bridge's root-only scope. */
  test("ignores a child source even when its root is open", () => {
    const app = fixture()
    app.sessions.set("ses_child", { id: "ses_child", parentID: "ses_source" })
    app.event.data.metadata.sessionLauncher.sourceSessionID = "ses_child"
    plugin.setup(app.context)

    app.emit()

    expect(app.state.tabs).toEqual([{ sessionID: "ses_source", active: true }])
  })

  /** Disabled tabs should produce guidance, not a focus-changing fallback. */
  test.each([true, false])("warns with disabled tabs, persisted source: %s", (persisted) => {
    const app = fixture()
    app.state.enabled = false
    if (!persisted) app.state.tabs = []
    plugin.setup(app.context)

    app.emit()

    expect(app.state.tabs).toHaveLength(persisted ? 1 : 0)
    expect(app.state.toasts).toEqual([
      expect.objectContaining({ variant: "warning", message: expect.stringContaining("tabs") }),
    ])
  })

  /** Replay and plugin reload must not reopen a deliberately closed tab. */
  test("deduplicates delivery across reloads", () => {
    const app = fixture()
    const cleanup = plugin.setup(app.context)
    app.emit()
    app.state.tabs.pop()
    cleanup()
    plugin.setup(app.context)

    app.emit()

    expect(app.state.tabs).toEqual([{ sessionID: "ses_source", active: true }])
  })

  /** Unloading the plugin must remove its event subscription. */
  test("unsubscribes on cleanup", () => {
    const app = fixture()
    const cleanup = plugin.setup(app.context)

    cleanup()
    app.emit()

    expect(app.state.tabs).toHaveLength(1)
  })
})

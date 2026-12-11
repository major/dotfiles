import { readTaskTag } from "./dispatch.js"

type TabUI = {
  tabs: {
    enabled(): boolean
    list(): readonly { sessionID: string }[]
    open(id: string): boolean
  }
  router: { current(): { type: string; sessionID?: string } }
}

/** Opens a tagged root session in the background only in a TUI that contains its origin. */
export function openTaskTab(ui: TabUI, event: { sessionID: string; metadata?: unknown; parentID?: string }): void {
  if (event.parentID !== undefined || !ui.tabs.enabled()) return
  const tag = readTaskTag(event.metadata)
  if (!tag) return
  const active = ui.router.current()
  if (
    (active.type === "session" && active.sessionID === tag.originSessionID) ||
    ui.tabs.list().some((tab) => tab.sessionID === tag.originSessionID)
  )
    ui.tabs.open(event.sessionID)
}

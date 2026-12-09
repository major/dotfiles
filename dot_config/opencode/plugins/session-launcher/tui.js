/** Open explicitly requested top-level sessions as background tabs. */
export default {
  id: "session-launcher",
  /** Subscribe once and release the listener when the plugin unloads. */
  setup(context) {
    // Keep replay protection when a configuration change reloads the plugin.
    const [state, update] = context.storage.memory("launches", {
      initial: { seen: [] },
    })

    return context.data.on("session.created", (event) => {
      const session = event.data
      const sourceID = session.metadata?.sessionLauncher?.sourceSessionID
      if (typeof sourceID !== "string" || session.parentID) return
      if (state.seen.includes(session.sessionID)) return

      // This bridge accepts launches from known top-level sessions only.
      const source = context.data.session.get(sourceID)
      if (!source || source.parentID || source.projectID !== session.projectID) return
      if (source.location.directory !== session.location?.directory) return
      const sourceIsOpen = context.ui.tabs.list().some((tab) => tab.sessionID === sourceID)

      if (!context.ui.tabs.enabled()) {
        const route = context.ui.router.current()
        if (sourceIsOpen || (route.type === "session" && route.sessionID === sourceID)) {
          context.ui.toast.show({
            title: "Session launcher",
            message: "Enable session tabs in OpenCode settings to show launched sessions.",
            variant: "warning",
          })
        }
        return
      }
      if (!sourceIsOpen) return

      // Opening does not focus the new tab. Never navigate as a fallback.
      if (context.ui.tabs.open(session.sessionID)) {
        update((draft) => { draft.seen.push(session.sessionID) })
      }
    })
  },
}

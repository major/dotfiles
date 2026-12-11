import { Plugin } from "@opencode/plugin/tui"
import { METADATA_KEY } from "./dispatch.js"
import { openTaskTab } from "./tabs.js"

export default Plugin.define({
  id: METADATA_KEY,
  /** Attaches tab routing to session creation and returns the event unsubscribe function. */
  setup(context) {
    return context.data.on("session.created", ({ data }) => openTaskTab(context.ui, data))
  },
})

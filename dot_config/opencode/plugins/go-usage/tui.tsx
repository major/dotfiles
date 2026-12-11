import { Plugin } from "@opencode/plugin/tui"
import { createSignal } from "solid-js"
import { label } from "./usage"

export default Plugin.define({
  id: "local.go-usage",
  /** Append workspace quota usage beside the other prompt status items. */
  setup(context) {
    const [status, setStatus] = createSignal("Go …")
    const lifetime = new AbortController()

    /** Read the active workspace's usage through the signed-in OpenCode server. */
    async function refresh() {
      try {
        const response = await context.client.experimental.usage.limits(
          { location: context.location ?? context.data.location.default() },
          { signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(20000)]) },
        )
        if (!lifetime.signal.aborted) setStatus(label(response.data?.go))
      } catch {
        if (!lifetime.signal.aborted) setStatus("Go n/a")
      }
    }

    context.ui.slot({
      append: "prompt.footer.status",
      render: () => <text fg={context.theme.text.muted} wrapMode="none">{status()}</text>,
    })
    void refresh()
    const timer = setInterval(refresh, 120000)
    return () => {
      clearInterval(timer)
      lifetime.abort()
    }
  },
})

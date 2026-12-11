import { Plugin } from "@opencode/plugin/tui"
import { createSignal } from "solid-js"
import { label as codexLabel, readLimits } from "./codex"
import { label as goLabel } from "./go"

export default Plugin.define({
  id: "local.provider-usage",
  /** Display both provider quotas together in the prompt footer. */
  setup(context) {
    const [go, setGo] = createSignal("Go …")
    const [windows, setWindows] = createSignal<Awaited<ReturnType<typeof readLimits>>>([])
    const [now, setNow] = createSignal(Date.now())
    const lifetime = new AbortController()
    /** Refresh Codex independently of the workspace quota request. */
    async function refreshCodex() {
      const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(15000)])
      const result = await readLimits(signal).catch(() => [])
      if (!lifetime.signal.aborted) {
        setNow(Date.now())
        setWindows(result)
      }
    }
    /** Fetch Go limits for the active workspace. */
    async function refreshGo() {
      const status = await context.client.experimental.usage.limits(
        { location: context.location ?? context.data.location.default() },
        { signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(20000)]) },
      ).then(response => goLabel(response.data?.go)).catch(() => "Go n/a")
      if (!lifetime.signal.aborted) setGo(status)
    }
    /** Start both independent requests on the same schedule. */
    function refresh() {
      void refreshCodex()
      void refreshGo()
    }
    refresh()
    const poll = setInterval(refresh, 120000)
    const clock = setInterval(() => setNow(Date.now()), 15000)
    context.ui.slot({
      append: "prompt.footer.status",
      render: () => (
        <text fg={context.theme.text.muted} wrapMode="none">
          {`${codexLabel(windows(), now())} · ${go()}`}
        </text>
      ),
    })
    return () => {
      clearInterval(clock)
      clearInterval(poll)
      lifetime.abort()
    }
  },
})

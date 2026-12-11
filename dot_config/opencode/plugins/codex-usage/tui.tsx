import { Plugin } from "@opencode/plugin/tui"
import { createSignal } from "solid-js"
import { label, readLimits } from "./usage"

export default Plugin.define({
  id: "local.codex-usage",
  setup(context) {
    const [windows, setWindows] = createSignal<Awaited<ReturnType<typeof readLimits>>>([])
    const [now, setNow] = createSignal(Date.now())
    const lifetime = new AbortController()
    async function refresh() {
      const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(15000)])
      const result = await readLimits(signal).catch(() => [])
      if (!lifetime.signal.aborted) {
        setNow(Date.now())
        setWindows(result)
      }
    }
    void refresh()
    const poll = setInterval(refresh, 120000)
    const clock = setInterval(() => setNow(Date.now()), 15000)
    context.ui.slot({
      append: "prompt.footer.status",
      render: () => <text fg={context.theme.text.muted} wrapMode="none">{label(windows(), now())}</text>,
    })
    return () => {
      clearInterval(clock)
      clearInterval(poll)
      lifetime.abort()
    }
  },
})

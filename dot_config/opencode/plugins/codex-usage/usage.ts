import { createInterface } from "node:readline"

type Window = { usedPercent: number; windowDurationMins: number | null; resetsAt: number | null }

export async function readLimits(signal: AbortSignal): Promise<Window[]> {
  const proc = Bun.spawn(["codex", "app-server"], { stdin: "pipe", stdout: "pipe", stderr: "ignore" })
  const stop = () => proc.kill()
  signal.addEventListener("abort", stop, { once: true })
  const lines = createInterface({ input: require("node:stream").Readable.fromWeb(proc.stdout) })
  const send = (message: object) => {
    proc.stdin.write(JSON.stringify(message) + "\n")
    proc.stdin.flush()
  }
  try {
    signal.throwIfAborted()
    send({ id: 1, method: "initialize", params: { clientInfo: { name: "opencode-codex-usage", version: "1" } } })
    for await (const line of lines) {
      const reply = JSON.parse(line)
      if (reply.error) throw new Error("Codex request failed")
      if (reply.id === 1) {
        send({ method: "initialized" })
        send({ id: 2, method: "account/rateLimits/read", params: {} })
      }
      if (reply.id === 2) {
        const limits = reply.result?.rateLimitsByLimitId?.codex ?? reply.result?.rateLimits
        return [limits?.primary, limits?.secondary].filter((w) => w && Number.isFinite(w.usedPercent))
      }
    }
    throw new Error("Codex disconnected")
  } finally {
    signal.removeEventListener("abort", stop)
    lines.close()
    stop()
  }
}

function duration(minutes: number) {
  if (minutes >= 1440) return `${Math.floor(minutes / 1440)}d${Math.floor((minutes % 1440) / 60)}h`
  if (minutes >= 60) return `${Math.floor(minutes / 60)}h${minutes % 60}m`
  return `${minutes}m`
}

export function label(windows: Window[], now: number) {
  if (!windows.length) return "Codex —"
  return "Codex " + windows.map((w) => {
    const mins = w.windowDurationMins
    const name = mins === 10080 ? "7d" : mins && mins % 60 === 0 ? `${mins / 60}h` : mins ? `${mins}m` : ""
    const remaining = w.resetsAt ? Math.ceil((w.resetsAt * 1000 - now) / 60000) : undefined
    const prefix = windows.length > 1 && name ? `${name}:` : ""
    if (remaining !== undefined && remaining <= 0) return prefix + "reset pending"
    return `${prefix}${w.usedPercent}%` + (remaining === undefined ? "" : ` ${duration(remaining)}`)
  }).join(" · ")
}

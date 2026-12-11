type GoUsage = Record<"rolling" | "weekly" | "monthly", { percent: number }>

/** Format the workspace's Go usage for the prompt footer. */
export function label(go?: GoUsage) {
  if (!go) return "Go n/a"
  return `Go ${Math.round(go.rolling.percent)}/${Math.round(go.weekly.percent)}/${Math.round(go.monthly.percent)}%`
}

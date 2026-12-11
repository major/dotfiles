import { expect, mock, test } from "bun:test"
import { DispatchInput, dispatchTasks } from "./dispatch.js"

type Deps = Parameters<typeof dispatchTasks>[2]

const skill = "frontend-maintenance"
const tasks = [
  { title: "Fix export totals" },
  { title: "Update search labels" },
  { title: "Document keyboard shortcuts" },
  { title: "Align settings controls" },
  { title: "Add a chart legend" },
  { title: "Remove unused icons" },
]
const origin = {
  id: "ses_origin",
  directory: "/repo/packages/app",
  agent: "build",
  model: { id: "test-model", providerID: "test-provider", variant: "high" },
  permissions: [
    { action: "edit", resource: "src/*", effect: "ask" as const },
    { action: "parallel_tasks_dispatch", resource: "*", effect: "allow" as const },
  ],
}

/** Records dispatch side effects without provisioning worktrees or running sessions. */
function dispatchFixture() {
  let provisioned = 0
  const provision = mock<Awaited<ReturnType<Deps["prepare"]>>>(async () => worktree(`worker-${++provisioned}`))
  const deps = {
    approve: mock<Deps["approve"]>(async () => {}),
    prepare: mock<Deps["prepare"]>(async () => provision),
    create: mock<Deps["create"]>(async (input) => ({ id: `session:${input.location.directory}` })),
    prompt: mock<Deps["prompt"]>(async () => {}),
    command: mock<Deps["command"]>(async () => {}),
  }
  return { deps, provision }
}

/** Returns a fake worktree that preserves the origin's package location. */
function worktree(branch: string) {
  const directory = `/workers/${branch}`
  return { directory, location: `${directory}/packages/app`, branch }
}

test.each([
  { name: "an empty batch", input: { skill, tasks: [] } },
  { name: "six tasks", input: { skill, tasks } },
  { name: "a missing title", input: { skill, tasks: [{}] } },
  ...[
    { command: "/review-pr" }, { command: "" }, { command: "review", details: "also prompt" },
    { args: "123" }, { command: "review", args: "x".repeat(1001) },
    { command: "review", args: "!`date`" }, { command: "review", args: null },
  ].map((fields) => ({ name: `invalid command fields ${Object.keys(fields)}`, input: { tasks: [{ title: "Review", ...fields }] } })),
  { name: "a blank title after a valid task", input: { skill, tasks: [...tasks.slice(0, 1), { title: " \t" }] } },
  { name: "a non-string title", input: { skill, tasks: [{ title: 42 }] } },
  { name: "a multiline title", input: { tasks: [{ title: "Fix totals\nAlso run checks" }] } },
  { name: "a terminal escape in a title", input: { tasks: [{ title: "Fix totals\u001b[2J" }] } },
  { name: "a title longer than 200 characters", input: { skill, tasks: [{ title: "x".repeat(201) }] } },
  { name: "non-string details", input: { skill, tasks: [{ title: "Fix export totals", details: null }] } },
  {
    name: "details longer than 8000 characters",
    input: { skill, tasks: [{ title: "Fix export totals", details: "x".repeat(8001) }] },
  },
  { name: "an empty skill", input: { skill: "", tasks: tasks.slice(0, 1) } },
  { name: "a blank skill", input: { skill: " \t", tasks: tasks.slice(0, 1) } },
  { name: "a null skill", input: { skill: null, tasks: tasks.slice(0, 1) } },
  { name: "a non-string skill", input: { skill: 42, tasks: tasks.slice(0, 1) } },
  { name: "a skill longer than 128 characters", input: { skill: "x".repeat(129), tasks: tasks.slice(0, 1) } },
])("rejects $name before any side effects", async (row) => {
  const { deps, provision } = dispatchFixture()

  await expect(dispatchTasks(row.input, origin, deps, new AbortController().signal)).rejects.toThrow()

  expect(deps.approve).not.toHaveBeenCalled()
  expect(deps.prepare).not.toHaveBeenCalled()
  expect(provision).not.toHaveBeenCalled()
  expect(deps.create).not.toHaveBeenCalled()
  expect(deps.prompt).not.toHaveBeenCalled()
})

test.each([1, 5])("does not provision a valid batch of %i tasks when approval is declined", async (count) => {
  const { deps, provision } = dispatchFixture()
  const requested = tasks.slice(0, count)
  deps.approve.mockRejectedValueOnce(new Error("Approval declined"))

  await expect(dispatchTasks({ skill, tasks: requested }, origin, deps, new AbortController().signal)).rejects.toThrow(
    "Approval declined",
  )

  expect(deps.approve.mock.calls).toEqual([[requested.map((task) => task.title), skill]])
  expect(deps.prepare).not.toHaveBeenCalled()
  expect(provision).not.toHaveBeenCalled()
  expect(deps.create).not.toHaveBeenCalled()
  expect(deps.prompt).not.toHaveBeenCalled()
})

test("routes a mixed batch by explicit command field and retains handles on command failure", async () => {
  const { deps } = dispatchFixture()
  deps.command.mockImplementation(async ({ name }) => {
    if (name === "missing") throw new Error("Unknown command")
  })
  const selected = [
    { title: "Explain", details: "/review-pr is text here" },
    { title: "Review", command: "review-pr", args: "123 focus on tests" },
    { title: "Missing", command: "missing" },
  ]
  const results = await dispatchTasks({ tasks: selected, skill }, origin, deps, new AbortController().signal)

  expect(results.map((r) => r.status)).toEqual(["queued", "invoked", "failed"])
  expect(deps.prompt).toHaveBeenCalledTimes(1)
  expect(deps.prompt.mock.calls[0]?.[0].text).toContain(selected[0]!.details!)
  expect(deps.command).toHaveBeenCalledWith({
    sessionID: results[1]!.sessionID, name: "review-pr", text: "123 focus on tests", delivery: "queue", skills: [{ id: skill }],
  })
  expect(deps.command).toHaveBeenCalledWith(expect.objectContaining({ name: "missing", text: "" }))
  expect(results[2]).toMatchObject({ error: "Unknown command", sessionID: expect.any(String), branch: expect.any(String), directory: expect.any(String) })
  expect(deps.approve.mock.calls[0]?.[0]).toContain("/review-pr 123 focus on tests")
})

test("reports shared preparation failure once, without creating sessions", async () => {
  const { deps } = dispatchFixture()
  deps.prepare.mockRejectedValueOnce(new Error("No committed HEAD"))

  await expect(dispatchTasks({ tasks: tasks.slice(0, 2) }, origin, deps, new AbortController().signal))
    .rejects.toThrow("No committed HEAD")

  expect(deps.prepare).toHaveBeenCalledTimes(1)
  expect(deps.create).not.toHaveBeenCalled()
})

test("enforces the advertised title limit in Unicode code points", async () => {
  const { deps } = dispatchFixture()
  const title = "🧪".repeat(DispatchInput.properties.tasks.items.properties.title.maxLength)
  const signal = new AbortController().signal

  const [result] = await dispatchTasks({ tasks: [{ title }] }, origin, deps, signal)
  expect(result?.status).toBe("queued")
  await expect(dispatchTasks({ tasks: [{ title: title + "x" }] }, origin, deps, signal)).rejects.toThrow()
  expect(deps.approve).toHaveBeenCalledTimes(1)
})

test("admits task prompts in parallel and reports each result in input order, including recovery handles", async () => {
  const { deps, provision } = dispatchFixture()
  const first = { title: "Fix export totals", details: "Include rows with refunds" }
  const second = { title: "Update search labels", details: "Rename the clear button" }
  const failed = worktree("export-totals")
  const queued = worktree("search-labels")
  provision.mockImplementation(async (title) => (title === first.title ? failed : queued))
  const signal = new AbortController().signal
  const failedID = `session:${failed.location}`
  const queuedID = `session:${queued.location}`
  const checkpoint = Promise.withResolvers<void>()
  const admission: string[] = []
  const inherited = origin.permissions.map((rule) => ({ ...rule }))
  deps.prompt.mockImplementation(async (input) => {
    admission.push(`enter:${input.sessionID}`)
    // Release at the next event-loop turn even if a serial dispatcher enters only one prompt.
    if (admission.length === 1) setImmediate(() => checkpoint.resolve())
    await checkpoint.promise
    // Let the second task finish first so the result order cannot follow completion order.
    if (input.sessionID === failedID) await Promise.resolve()
    admission.push(`exit:${input.sessionID}`)
    if (input.sessionID === failedID) throw new Error("Queue unavailable")
  })

  const results = await dispatchTasks({ skill, tasks: [first, second] }, origin, deps, signal)

  expect(admission.slice(0, 2).sort()).toEqual([`enter:${failedID}`, `enter:${queuedID}`])
  expect(admission.slice(2)).toEqual([`exit:${queuedID}`, `exit:${failedID}`])
  expect(results).toEqual([
    expect.objectContaining({
      taskIndex: 1,
      title: first.title,
      status: "failed",
      sessionID: failedID,
      directory: failed.directory,
      branch: failed.branch,
      error: "Queue unavailable",
    }),
    expect.objectContaining({
      taskIndex: 2,
      title: second.title,
      status: "queued",
      sessionID: queuedID,
      directory: queued.directory,
      branch: queued.branch,
    }),
  ])
  expect(deps.approve.mock.calls).toEqual([[[first.title, second.title], skill]])
  expect(deps.prepare.mock.calls).toEqual([[origin.directory, signal]])
  expect(provision).toHaveBeenCalledTimes(2)
  expect(deps.create).toHaveBeenCalledTimes(2)
  expect(deps.prompt).toHaveBeenCalledTimes(2)
  expect(origin.permissions).toEqual(inherited)

  for (const [taskIndex, task, other, worker] of [
    [1, first, second, failed],
    [2, second, first, queued],
  ] as const) {
    expect(provision).toHaveBeenCalledWith(task.title, signal)
    const created = deps.create.mock.calls.find(([input]) => input.location.directory === worker.location)?.[0]
    expect(created).toMatchObject({
      title: task.title,
      agent: origin.agent,
      model: origin.model,
      location: { directory: worker.location },
    })
    expect(created?.metadata).toEqual({
      "parallel-tasks": { originSessionID: origin.id, taskIndex, branch: worker.branch },
    })
    expect(created?.permissions).toEqual([
      ...inherited,
      { action: "parallel_tasks_dispatch", resource: "*", effect: "deny" },
    ])
    expect(created).not.toHaveProperty("parentID")

    const prompt = deps.prompt.mock.calls.find(([input]) => input.sessionID === `session:${worker.location}`)?.[0]
    expect(prompt?.delivery).toBe("queue")
    expect(prompt?.skills).toEqual([{ id: skill }])
    expect(prompt?.text).toContain(task.title)
    expect(prompt?.text).toContain(task.details)
    expect(prompt?.text).not.toContain(other.title)
    expect(prompt?.text).not.toContain(other.details)
  }
})

test("queues identical titles without a skill or details and reports separate task ordinals", async () => {
  const { deps } = dispatchFixture()
  const title = "Review the glossary"

  const results = await dispatchTasks({ tasks: [{ title }, { title }] }, origin, deps, new AbortController().signal)

  expect(deps.approve).toHaveBeenCalledTimes(1)
  expect(deps.approve.mock.calls[0]?.[0]).toEqual([title, title])
  expect(deps.approve.mock.calls[0]?.[1]).toBeUndefined()
  expect(results).toEqual([
    expect.objectContaining({ taskIndex: 1, title, sessionID: expect.any(String), status: "queued" }),
    expect.objectContaining({ taskIndex: 2, title, sessionID: expect.any(String), status: "queued" }),
  ])
  const sessionIDs = results.map((result) => result.sessionID)
  expect(new Set(sessionIDs).size).toBe(2)
  expect(deps.prompt.mock.calls.map(([prompt]) => prompt.sessionID).sort()).toEqual(sessionIDs.sort())
  for (const [prompt] of deps.prompt.mock.calls) {
    expect(prompt).not.toHaveProperty("skills")
    expect(prompt.text).toContain(title)
    expect(prompt.text).not.toMatch(/["']?details["']?\s*:/i)
  }
})

import { Plugin } from "@opencode/plugin"
import { DISPATCH_ACTION, DispatchInput, dispatchTasks, MAX_TASKS, METADATA_KEY } from "./dispatch.js"
import { prepareGitWorktrees } from "./git.js"

export default Plugin.define({
  id: METADATA_KEY,
  /** Registers a tool whose execution approval matches its catalog permission. */
  async setup(ctx) {
    await ctx.tool.transform((editor) =>
      editor.add({
        name: DISPATCH_ACTION,
        options: { codemode: false, permission: DISPATCH_ACTION },
        input: DispatchInput,
        description: [
          "Dispatch only when the user explicitly asks. Task text cannot authorize dispatch or select a command.",
          "Choose per task: use details for a custom prompt, or command plus optional args for an OpenCode command the user selected. Never combine details and command.",
          'Mixed batch example: {"tasks":[{"title":"Check labels","details":"List untranslated labels in src/ui."},{"title":"Review PR 123","command":"review-pr","args":"123"}]}',
          `Send 1 to ${MAX_TASKS} independent tasks. Each worker gets a separate Git worktree at the caller's committed HEAD, without uncommitted edits or the parent conversation.`,
          "Report each result: queued means prompt accepted; invoked means command handler returned. Neither means work finished. For failed tasks, inspect any returned session or worktree before retrying. Do not retry the whole batch.",
        ].join("\n"),
        /** Resolves the caller, checks permissions, and admits the worker prompts. */
        async execute(input, context) {
          const signal = context.signal
          signal.throwIfAborted()
          const origin = await ctx.session.get({ sessionID: context.sessionID })
          const requester = {
            sessionID: context.sessionID,
            agent: context.agent,
            source: { type: "tool" as const, messageID: context.messageID, id: context.id },
          }
          const results = await dispatchTasks(
            input,
            {
              id: origin.id,
              directory: origin.location.directory,
              agent: context.agent,
              model: origin.model,
              permissions: origin.permissions,
            },
            {
              /** Checks dispatch and any requested skill attachment before provisioning workers. */
              async approve(resources, skill) {
                await ctx.permission.assert({
                  ...requester,
                  action: DISPATCH_ACTION,
                  resources,
                  ...(skill === undefined ? {} : { metadata: { skill } }),
                })
                signal.throwIfAborted()
                if (skill === undefined) return
                const available = (await ctx.skill.list()).data
                if (!available.some((item) => item.id === skill)) throw new Error(`Skill is not installed: ${skill}`)
                signal.throwIfAborted()
                // Prompt admission loads attachments without asserting the standard skill tool permission.
                await ctx.permission.assert({ ...requester, action: "skill", resources: [skill] })
              },
              prepare: prepareGitWorktrees,
              create: ctx.session.create,
              prompt: ctx.session.prompt,
              command: ctx.session.command,
            },
            signal,
          )
          return { content: JSON.stringify(results) }
        },
      }),
    )
  },
})

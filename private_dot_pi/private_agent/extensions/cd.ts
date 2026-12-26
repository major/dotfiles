/** Switch workspaces by copying the conversation and letting Pi replace its runtime. */
/*
 * Adapted from https://github.com/petrroll/pi-petrroll/blob/main/extensions/cd/index.ts
 * Copyright (c) 2026 Petr Houška
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { existsSync, mkdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { SessionManager, type ExtensionAPI, type ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";

/** Internal command argument that cannot be a filesystem path. */
const handoff = "\0";

/** Resolve a literal path in the session workspace, including a leading home shortcut. */
function directory(path: string, cwd: string): string {
  if (!path || /[\x00-\x1f\x7f]/.test(path)) throw new Error("Expected a directory path without control characters.");
  const expanded = path === "~" ? homedir() : path.startsWith("~/") ? homedir() + path.slice(1) : path;
  const target = realpathSync(resolve(cwd, expanded));
  if (!statSync(target).isDirectory()) throw new Error(`Not a directory: ${target}`);
  return target;
}

/** Require interactive replacement with session storage enabled. */
function sessionFile(ctx: ExtensionContext): string {
  if (ctx.mode !== "tui") throw new Error("Directory changes require interactive Pi.");
  const path = ctx.sessionManager.getSessionFile();
  if (!path) throw new Error("Directory changes are unavailable with --no-session.");
  return path;
}

/** Copy all branches and make the selected leaf the parent of the new session's tip. */
function copySession(ctx: ExtensionContext, target: string): string {
  const source = sessionFile(ctx);
  /** Source session whose entry tree and branch selection are preserved. */
  const sm = ctx.sessionManager;
  const defaultDir = SessionManager.create(ctx.cwd).getSessionDir();
  const sessionDir = sm.getSessionDir() === defaultDir ? undefined : sm.getSessionDir();
  /** Destination session, either forked from disk or seeded below. */
  let copy: SessionManager;
  if (existsSync(source)) {
    copy = SessionManager.forkFrom(source, target, sessionDir);
  } else {
    /** Seed only the destination; Pi has not flushed the source's startup entries yet. */
    const fresh = SessionManager.create(target, sessionDir);
    const file = fresh.getSessionFile()!;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, [fresh.getHeader(), ...sm.getEntries()].map((entry) => JSON.stringify(entry)).join("\n") + "\n", { flag: "wx", mode: 0o600 });
    copy = SessionManager.open(file, sessionDir);
  }
  const leaf = sm.getLeafId();
  if (leaf) copy.branch(leaf);
  else copy.resetLeaf();
  // Pi reopens the last entry, so persist the branch selection without adding model context.
  copy.appendCustomEntry("cd");
  return copy.getSessionFile()!;
}

/** Register the manual command and the model's deferred handoff. */
export default function cd(pi: ExtensionAPI): void {
  /** Whether a workspace switch is already in progress. */
  let switching = false;
  /** Model-requested switch, valid only until the current run settles. */
  let pending: { target: string; signal?: AbortSignal } | undefined;

  pi.registerCommand("cd", {
    description: "Switch workspace: /cd <path>",
    /** Change cwd only after Pi has finished the run and persisted its findings. */
    async handler(args, ctx) {
      /** Deferred model request, available only for the internal handoff command. */
      const request = args === handoff ? pending : undefined;
      if (args === handoff && !request) return;
      if (switching || (pending && !request)) throw new Error("Directory change already pending.");
      pending = undefined;
      const path = args.trim();
      if (!path && !request) return ctx.ui.notify(ctx.cwd, "info");
      const signal = request?.signal ?? ctx.signal;
      switching = true;
      try {
        await ctx.waitForIdle();
        if (signal?.aborted) return ctx.ui.notify("Directory change cancelled.", "warning");
        const quoted = path.length >= 2 && ((path.startsWith('"') && path.endsWith('"')) || (path.startsWith("'") && path.endsWith("'")));
        const target = directory(request?.target ?? (quoted ? path.slice(1, -1) : path), ctx.cwd);
        if (target === realpathSync(ctx.cwd)) return ctx.ui.notify(`Already in ${target}`, "info");
        const file = copySession(ctx, target);
        /** Notify the user and resume from the new runtime once replacement completes. */
        let afterSwitch: (() => Promise<void>) | undefined;
        /** Replacement outcome determines whether to discard the destination copy. */
        const result = await ctx.switchSession(file, {
          /** Capture the rebound context; don't start a turn inside the replacement callback. */
          async withSession(next) {
            afterSwitch = async () => {
              next.ui.notify(`Changed directory to ${target}`, "info");
              if (request) await next.sendMessage({ customType: "cd", content: "Directory changed. Continue the task.", display: false }, { triggerTurn: true });
            };
          },
        });
        if (result.cancelled) {
          rmSync(file, { force: true });
          return ctx.ui.notify("Directory change cancelled.", "warning");
        }
        await afterSwitch?.();
      } finally {
        switching = false;
      }
    },
  });

  /** Dispatch the handoff after Pi's settled handlers return, not inside the tool call. */
  pi.on("agent_settled", ({ aborted }, ctx) => {
    if (!pending) return;
    if (aborted || pending.signal?.aborted) {
      pending = undefined;
      ctx.ui.notify("Directory change cancelled.", "warning");
    } else {
      pi.sendUserMessage(`/cd ${handoff}`, { expandPromptTemplates: true });
    }
  });

  pi.registerTool({
    name: "change_directory",
    label: "Change directory",
    description: "Switch Pi's workspace and resume the task. Call alone in interactive Pi.",
    exposure: "model-only",
    parameters: Type.Object({ path: Type.String() }, { additionalProperties: false }),
    /** Validate the request and stop the solo tool turn without aborting it. */
    async execute(_id, { path }, signal, _onUpdate, ctx) {
      signal?.throwIfAborted();
      sessionFile(ctx);
      if (switching || pending) throw new Error("Directory change already pending.");
      const target = directory(path, ctx.cwd);
      if (target === realpathSync(ctx.cwd)) return { content: [{ type: "text", text: "Already there." }], details: undefined };
      /** Latest assistant entry, used to reject a switch requested in a tool batch. */
      const entry = ctx.sessionManager.getBranch().findLast((item) => item.type === "message" && item.message.role === "assistant");
      if (entry?.type !== "message" || entry.message.role !== "assistant" || entry.message.content.filter((item) => item.type === "toolCall").length !== 1) {
        throw new Error("Call change_directory alone.");
      }
      pending = { target, signal };
      return { content: [{ type: "text", text: "Switch pending; Pi will resume." }], details: undefined, terminate: true };
    },
  });
}

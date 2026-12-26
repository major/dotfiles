/** Dispatch-time approval for selected repository-controlled subagent definitions. */

import type { ExtensionContext } from "@earendil-works/pi-coding-agent";
import type { AgentConfig } from "./agents.ts";

/** Quote a path, escaping terminal controls, Unicode format controls, and line separators. */
function quotePath(filePath: string): string {
	return JSON.stringify(filePath).replace(
		/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,
		(character) => `\\u{${character.codePointAt(0)!.toString(16)}}`,
	);
}

/** Return a dispatch-blocking error unless all selected project definitions receive explicit approval. */
export async function requireProjectAgentApproval(
	agents: readonly (Pick<AgentConfig, "source" | "filePath"> | undefined)[],
	ctx: Pick<ExtensionContext, "mode" | "hasUI" | "ui">,
	signal?: AbortSignal,
): Promise<string | undefined> {
	/** Definition paths in first-use order; no frontmatter is displayed. */
	const projectPaths = new Set<string>();
	for (const agent of agents) {
		if (agent?.source === "project") projectPaths.add(agent.filePath);
	}
	if (projectPaths.size === 0) return undefined;
	// RPC reports UI support, but a client can respond without asking a person.
	if (ctx.mode !== "tui" || !ctx.hasUI) {
		return 'Project-local agents require approval in the Pi TUI. Use agentScope: "user" or run Pi interactively.';
	}

	/** One separately quoted line per selected definition path. */
	const sources = Array.from(projectPaths, (filePath) => `- ${quotePath(filePath)}`).join("\n");
	/** Only a UI response authorizes this dispatch; Pi startup trust does not cover .pi/agents. */
	const approved = await ctx.ui.confirm(
		"Run project-local agents?",
		`Selected definition files:\n${sources}\n\nThese definitions are repository-controlled. Continue only if you trust these files.`,
		signal ? { signal } : undefined,
	);
	return approved === true ? undefined : "Canceled: project-local agents not approved.";
}

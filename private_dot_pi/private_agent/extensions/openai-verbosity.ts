/** Sets the user-wide output verbosity preference for OpenAI Codex in Pi. */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

/** Registers a hook that changes only the verbosity of Codex Responses requests. */
export default function openAIVerbosity(pi: ExtensionAPI) {
	/** Override an existing verbosity field without changing other request data. */
	pi.on("before_provider_request", ({ payload }, { model }) => {
		if (model?.provider !== "openai-codex" || model.api !== "openai-codex-responses") return;
		if (!payload || typeof payload !== "object" || !("text" in payload)) return;

		const { text } = payload;
		if (!text || typeof text !== "object" || !("verbosity" in text)) return;
		return { ...payload, text: { ...text, verbosity: "high" } };
	});
}

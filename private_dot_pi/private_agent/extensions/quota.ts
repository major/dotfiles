/** Displays quota for the active Pi provider in the footer and via /quota. */

import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

/** Providers with quota support. */
type QuotaProvider = "openai-codex" | "opencode-go";
/** A usage window with remaining percentage and a Unix reset time in seconds. */
type QuotaWindow = { label: string; short: string; seconds?: number; remaining: number; reset: number };
/** Normalized quota and display metadata for one provider. */
type Quota = { provider: QuotaProvider; heading: string; limited: boolean; windows: QuotaWindow[] };
/** Request authentication and the identity used to scope cached quota. */
type Credentials = { id: string; token: string; account?: string };
/** Provider-specific authentication, quota retrieval, and UI labels. */
type QuotaAdapter = {
	provider: QuotaProvider;
	name: string;
	statusKey: string;
	missingMessage: string;
	unavailableMessage: string;
	/** Resolve credentials through Pi, if available. */
	resolve(ctx: ExtensionContext): Promise<Credentials | undefined>;
	/** Fetch and normalize quota for the resolved credentials. */
	fetch(credentials: Credentials): Promise<Quota>;
};

/** Get the Codex token and associated account from Pi-managed credentials. */
async function resolveCodexAuth(ctx: ExtensionContext): Promise<Credentials | undefined> {
	try {
		const token = await ctx.modelRegistry.getApiKeyForProvider("openai-codex");
		if (!token) return;
		const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
		const account = payload?.["https://api.openai.com/auth"]?.chatgpt_account_id;
		if (typeof account === "string" && account.trim()) return { id: account, token, account };
	} catch {
		// Missing or unusable credentials. Pi owns OAuth refresh.
	}
}

/** Fetch Codex usage and normalize its primary and secondary windows. */
async function fetchCodexQuota(token: string, account: string): Promise<Quota> {
	const response = await fetch("https://chatgpt.com/backend-api/wham/usage", {
		headers: { Authorization: `Bearer ${token}`, "ChatGPT-Account-Id": account, Accept: "application/json" },
		redirect: "error",
		signal: AbortSignal.timeout(5000),
	});
	if (!response.ok) throw new Error("Quota request failed");
	const data = await response.json();
	const limit = data?.rate_limit;
	if (!limit || typeof limit !== "object" || Array.isArray(limit)) throw new Error("Invalid quota");

	/** Valid Codex windows, sorted by duration after collection. */
	const windows: QuotaWindow[] = [];
	for (const w of [limit.primary_window, limit.secondary_window]) {
		if (!w) continue;
		const { limit_window_seconds: seconds, used_percent: used, reset_at: reset } = w;
		if (!Number.isSafeInteger(seconds) || seconds <= 0 || !Number.isFinite(used)) continue;
		if (!Number.isFinite(reset) || reset <= 0) continue;
		const label = duration(seconds);
		windows.push({
			label,
			short: label,
			seconds,
			remaining: Math.max(0, Math.min(100, 100 - used)),
			reset,
		});
	}
	windows.sort((a, b) => (a.seconds ?? 0) - (b.seconds ?? 0));
	const plan = typeof data.plan_type === "string" && /^[\w -]{1,40}$/.test(data.plan_type)
		? data.plan_type.replace(/^./, (c: string) => c.toUpperCase()) : "";
	return {
		provider: "openai-codex",
		heading: plan ? `Codex — ${plan}` : "Codex",
		limited: limit.allowed === false || limit.limit_reached === true,
		windows,
	};
}

/** Resolve the OpenCode Go key from Pi's model registry. */
async function resolveOpenCodeGoAuth(ctx: ExtensionContext): Promise<Credentials | undefined> {
	try {
		const key = await ctx.modelRegistry.getApiKeyForProvider("opencode-go");
		if (typeof key === "string" && key.trim()) return { id: key, token: key };
	} catch {
		// Missing or unusable credentials.
	}
}

/** Fetch OpenCode Go usage and normalize its rolling, weekly, and monthly windows. */
async function fetchOpenCodeGoQuota(apiKey: string): Promise<Quota> {
	const response = await fetch("https://opencode.ai/zen/go/v1/usage", {
		headers: {
			Authorization: `Bearer ${apiKey}`,
			Accept: "application/json",
			// Cloudflare rejects default/non-browser user agents on this endpoint.
			"User-Agent": "pi/1.12.0",
		},
		redirect: "error",
		signal: AbortSignal.timeout(5000),
	});
	if (!response.ok) throw new Error("Quota request failed");
	const data = await response.json();
	const usage = data?.usage;
	if (!usage || typeof usage !== "object" || Array.isArray(usage)) throw new Error("Invalid quota");

	/** API window keys with full and compact labels, in display order. */
	const definitions = [
		["rolling", "Rolling", "R"],
		["weekly", "Weekly", "W"],
		["monthly", "Monthly", "M"],
	] as const;
	/** Valid OpenCode Go windows in display order. */
	const windows: QuotaWindow[] = [];
	let limited = false;
	for (const [windowKey, label, short] of definitions) {
		const w = usage[windowKey];
		if (!w || typeof w !== "object" || Array.isArray(w)) continue;
		if (w.status === "rate-limited") limited = true;
		const percent = w.percent;
		const resetMs = typeof w.resetsAt === "string" ? Date.parse(w.resetsAt) : Number.NaN;
		if (!Number.isFinite(percent) || !Number.isFinite(resetMs) || resetMs <= 0) continue;
		windows.push({
			label,
			short,
			remaining: Math.max(0, Math.min(100, 100 - percent)),
			reset: resetMs / 1000,
		});
	}
	if (!windows.length) throw new Error("Invalid quota");
	return { provider: "opencode-go", heading: "OpenCode Go", limited, windows };
}

/** Quota adapters matched against the active model provider. */
const adapters: QuotaAdapter[] = [
	{
		provider: "openai-codex",
		name: "Codex",
		statusKey: "codex-quota",
		missingMessage: "No usable openai-codex login. Run pi auth login openai-codex in a terminal. The openai login is separate.",
		unavailableMessage: "Codex quota unavailable",
		resolve: resolveCodexAuth,
		/** Fetch Codex quota only when an account ID is available. */
		fetch: ({ token, account }) => {
			if (!account) throw new Error("Missing account");
			return fetchCodexQuota(token, account);
		},
	},
	{
		provider: "opencode-go",
		name: "OpenCode Go",
		statusKey: "opencode-go-quota",
		missingMessage: "No usable opencode-go API key. Run pi auth login opencode-go in a terminal.",
		unavailableMessage: "OpenCode Go quota unavailable",
		resolve: resolveOpenCodeGoAuth,
		/** Fetch OpenCode Go quota with the resolved API key. */
		fetch: ({ token }) => fetchOpenCodeGoQuota(token),
	},
];

/** Format a duration as nonzero day, hour, minute, and second units. */
function duration(seconds: number) {
	/** Formatted units from largest to smallest. */
	const parts: string[] = [];
	for (const [size, unit] of [[86400, "d"], [3600, "h"], [60, "m"], [1, "s"]] as const) {
		const count = Math.floor(seconds / size);
		if (count) parts.push(`${count}${unit}`);
		seconds %= size;
	}
	return parts.join(" ") || "0s";
}

/** Render compact footer text or the expanded quota notification. */
function render(ctx: ExtensionContext, quota: Quota, stale: boolean, details: boolean) {
	const theme = ctx.ui.theme;
	const note = stale ? theme.fg("muted", " (stale)") : "";
	const limit = details && quota.limited ? "\nRate limited" : "";
	const name = theme.fg("accent", quota.heading);

	if (!details && quota.provider === "opencode-go") {
		// Compact view: R/W/M percentages, plus reset countdown for the tightest window.
		const tokens = quota.windows.map(({ short, remaining }) => {
			const color = stale ? "muted" : remaining > 25 ? "success" : remaining > 10 ? "warning" : "error";
			return theme.fg(stale ? "muted" : "accent", short) + theme.fg(color, `${Math.round(remaining)}%`);
		});
		let line = (quota.limited ? theme.fg(stale ? "muted" : "error", "!") + " " : "") +
			tokens.join(theme.fg("dim", " "));
		if (quota.windows.length) {
			const tight = [...quota.windows].sort((a, b) => a.remaining - b.remaining || a.reset - b.reset)[0];
			const left = Math.max(0, Math.ceil(tight.reset - Date.now() / 1000));
			const countdown = duration(left).split(" ").slice(0, 2).join(" ");
			line += theme.fg(stale ? "muted" : "dim", ` ↻${countdown}`);
		}
		return line + note;
	}

	const rows = quota.windows.map(({ label, seconds, remaining, reset }) => {
		const percent = `${Math.round(remaining)}%${details || stale ? "" : " left"}`;
		if (stale && !details) return theme.fg("muted", `${label} ${percent}`);
		const color = stale ? "muted" : remaining > 25 ? "success" : remaining > 10 ? "warning" : "error";
		const meter = theme.fg(color, percent);
		const left = Math.max(0, Math.ceil(reset - Date.now() / 1000));
		const units = details || quota.windows.length === 1 ? 2 : 1;
		const countdown = duration(left).split(" ").slice(0, units).join(" ");
		if (!details) return `${theme.fg("accent", label)} ${meter}` + theme.fg("dim", ` ↻${countdown}`);
		const title = quota.provider === "opencode-go" ? `${label} quota` : seconds === 604800 ? "Weekly" : label;
		return `${theme.fg("accent", title)}\n${meter} remaining\nUsed: ${100 - Math.round(remaining)}%\nResets in: ${countdown}`;
	});
	if (details) return `${name}${note}${limit}\n\n${rows.join("\n\n")}`;
	return rows.join(theme.fg("dim", " │ ")) + note;
}

/** Register quota refresh hooks and the interactive quota command. */
export default function (pi: ExtensionAPI) {
	let activeProvider: QuotaProvider | undefined;
	let identity: string | undefined;
	let quota: Quota | undefined;
	let expires = 0;
	let stale = false;
	let pending = Promise.resolve();
	let revision = 0;
	let statusKey: string | undefined;

	/** Remove the current provider's quota status from the footer. */
	function clearStatus(ctx: ExtensionContext) {
		if (statusKey !== undefined) ctx.ui.setStatus(statusKey, undefined);
		statusKey = undefined;
	}

	/** Replace the footer status with loading, unavailable, or quota text. */
	function display(ctx: ExtensionContext, adapter: QuotaAdapter, state: "…" | "n/a" | "ready") {
		if (statusKey !== adapter.statusKey) clearStatus(ctx);
		statusKey = adapter.statusKey;
		const text = state === "ready" && quota
			? `${adapter.name} ${render(ctx, quota, stale, false)}`
			: ctx.ui.theme.fg("muted", `${adapter.name} ${state}`);
		ctx.ui.setStatus(statusKey, text);
	}

	/** Drop cached quota and its associated provider and identity. */
	function resetQuota() {
		activeProvider = undefined;
		identity = undefined;
		quota = undefined;
		expires = 0;
		stale = false;
	}

	/** Refresh expired or requested quota and retain stale data if fetching fails. */
	async function refresh(ctx: ExtensionContext, adapter: QuotaAdapter, force: boolean, current: number) {
		const credentials = await adapter.resolve(ctx);
		if (identity !== credentials?.id || activeProvider !== adapter.provider) {
			identity = credentials?.id;
			activeProvider = adapter.provider;
			quota = undefined;
			expires = 0;
			stale = false;
		}
		/** Check whether this refresh still owns the footer status. */
		const visible = () => current === revision && ctx.model?.provider === adapter.provider;
		if (!credentials) {
			quota = undefined;
			if (visible()) display(ctx, adapter, "n/a");
			if (force) ctx.ui.notify(adapter.missingMessage, "warning");
			return;
		}
		if (force || Date.now() >= expires) {
			if (!quota && visible()) display(ctx, adapter, "…");
			try {
				quota = await adapter.fetch(credentials);
				stale = false;
			} catch {
				stale = true;
			}
			expires = Date.now() + 60_000;
		}
		if (!quota?.windows.length) {
			if (visible()) display(ctx, adapter, "n/a");
			if (force) ctx.ui.notify(adapter.unavailableMessage, "warning");
			return;
		}
		if (visible()) display(ctx, adapter, "ready");
		if (force) ctx.ui.notify(render(ctx, quota, stale, true), stale ? "warning" : "info");
	}

	// Serialize lookups, including account changes. Only the latest event may update the status.
	function update(ctx: ExtensionContext, force = false) {
		const current = ++revision;
		const adapter = adapters.find((candidate) => candidate.provider === ctx.model?.provider);
		if (!adapter) {
			resetQuota();
			clearStatus(ctx);
			if (force) ctx.ui.notify("Current provider has no quota source.", "warning");
			return pending;
		}
		if (activeProvider && activeProvider !== adapter.provider) resetQuota();
		if (statusKey !== adapter.statusKey) clearStatus(ctx);
		pending = pending.then(() => refresh(ctx, adapter, force, current)).catch(() => {});
		return pending;
	}

	/** Queue a refresh for UI sessions on automatic lifecycle events. */
	function automatic(_: unknown, ctx: ExtensionContext) {
		if (ctx.hasUI) void update(ctx);
	}
	pi.on("session_start", automatic);
	pi.on("model_select", automatic);
	pi.on("agent_end", automatic);
	pi.on("session_shutdown", (_, ctx) => { revision++; resetQuota(); clearStatus(ctx); });
	pi.registerCommand("quota", {
		description: "Refresh and show quota for the current provider",
		/** Force a refresh and display the detailed result. */
		handler: async (_, ctx) => { await update(ctx, true); },
	});
}

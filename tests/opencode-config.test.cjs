const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");

const opencode = join(__dirname, "../dot_config/opencode");

/** Keep the default agent linked to its primary agent definition. */
test("engineering-lead is the configured default agent", () => {
  // Arrange
  const source = readFileSync(join(opencode, "private_opencode.jsonc"), "utf8");

  // Act
  // Preserve strings such as URLs while removing JSONC comments and trailing commas.
  const json = source
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, "$1")
    .replace(/("(?:\\.|[^"\\])*")|,\s*(?=[}\]])/g, "$1");
  const config = JSON.parse(json);

  // Assert
  assert.equal(config.default_agent, "engineering-lead");
  assert.ok(config.agents[config.default_agent]);
  const definition = readFileSync(join(opencode, "agents", `${config.default_agent}.md`), "utf8");
  assert.match(definition, /^---\r?\n[\s\S]*?^mode:\s*primary\s*$/m);
});

/** Check the text contract for GitLab approval and train choices. */
test("code review describes the two-pin guard for GitLab choices", () => {
  // Arrange
  const skill = readFileSync(join(opencode, "skills/code-review/SKILL.md"), "utf8");
  const gitlab = readFileSync(join(opencode, "skills/gitlab/SKILL.md"), "utf8");

  // Act
  const clean = skill.match(/^- \*\*Clean and eligible:\*\*[^\r\n]*/m)?.[0];
  const execution = skill
    .split("### GitLab approval and train admission")[1]
    ?.split(/\r?\n#{1,3} /)[0];
  const guardedWrites = gitlab.split("## Guarded writes")[1]?.split(/\r?\n## /)[0];

  // Assert
  assert.ok(clean, "Missing clean and eligible outcome");
  for (const marker of [
    "`APPROVE only`",
    "`APPROVE and add to train`",
    "`APPROVE train admission`",
    "verified server-side guard",
    "both the pinned MR head and target tip",
    "Omit these choices if the guard is unavailable",
  ]) {
    assert.ok(clean.includes(marker), `Missing clean outcome marker: ${marker}`);
  }
  assert.ok(execution, "Missing GitLab approval and train admission section");
  assert.ok(execution.includes("source-head-only SHA guard is not sufficient"));
  assert.ok(guardedWrites?.includes("- Keep `glab` read-only."), "GitLab must keep glab read-only");
});

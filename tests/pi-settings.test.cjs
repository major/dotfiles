/** Test the Pi settings modifier against a disposable chezmoi destination. */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

/** The checked-in modifier applied to each synthetic home. */
const modifier = 'private_dot_pi/private_agent/modify_private_settings.json';

/** Preferences intentionally managed by chezmoi on every host. */
const portable = {
  defaultProvider: 'openai-codex',
  defaultModel: 'gpt-6.2-sol',
  defaultThinkingLevel: 'high',
  theme: 'tokyo-night',
  packages: ['npm:@juicesharp/rpiv-btw', 'npm:@juicesharp/rpiv-ask-user-question', 'npm:pi-fast', 'npm:pi-powerline-footer'],
  hideThinkingBlock: true,
};

/** Set up an isolated source, home, cache, and state database under the ignored tests tree. */
function sandbox(t) {
  const repo = path.resolve(__dirname, '..');
  const root = fs.mkdtempSync(path.join(__dirname, '.pi-settings-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  const source = path.join(root, 'source');
  const configDir = path.join(root, 'config');
  const config = path.join(configDir, 'chezmoi.toml');
  const agent = path.join(home, '.pi/agent');
  const settings = path.join(agent, 'settings.json');
  const cache = path.join(root, 'cache');
  fs.mkdirSync(agent, { recursive: true });
  fs.mkdirSync(path.dirname(path.join(source, modifier)), { recursive: true });
  fs.mkdirSync(configDir);
  fs.writeFileSync(config, '');
  fs.copyFileSync(path.join(repo, modifier), path.join(source, modifier));

  /** Run chezmoi without the user's config, environment, or destination. */
  function chezmoi(...args) {
    return spawnSync('chezmoi', [
      '-c', config, '-S', source, '-D', home, '-W', source,
      '--cache', cache, '--persistent-state', path.join(configDir, 'state.db'), ...args,
    ], {
      cwd: root, encoding: 'utf8',
      env: { PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: configDir, XDG_CACHE_HOME: cache },
    });
  }

  return { agent, settings, chezmoi };
}

/** Check that a new installation gets only the portable preferences. */
test('Pi settings modifier creates private settings without host-specific state', (t) => {
  const { settings, chezmoi } = sandbox(t);
  const result = chezmoi('apply', settings);
  assert.equal(result.status, 0, result.stderr || String(result.error ?? ''));
  assert.deepEqual(JSON.parse(fs.readFileSync(settings, 'utf8')), portable);
  assert.equal(fs.statSync(settings).mode & 0o777, 0o600);
});

/** Check that managed keys update without erasing host-specific Pi settings. */
test('Pi settings modifier preserves local state and is idempotent', (t) => {
  const { settings, chezmoi } = sandbox(t);
  /** Synthetic preferences and runtime state written by a local installation. */
  const local = {
    defaultModel: 'previous-model', packages: ['npm:previous-package'],
    deviceId: 'fixture-device-id', lastChangelogVersion: '0.0.1',
    extensionChangelogVersions: { 'fixture-package': '0.0.2' },
    terminal: { showImages: false },
  };
  fs.writeFileSync(settings, JSON.stringify(local));
  const result = chezmoi('apply', settings);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(fs.readFileSync(settings, 'utf8')), { ...local, ...portable });
  const diff = chezmoi('diff', settings);
  assert.equal(diff.status, 0, diff.stderr);
  assert.equal(diff.stdout, '');
});

/** A full apply must not expose unmanaged state even if its own file is readable. */
test('Pi directories and local state stay protected during a full apply', (t) => {
  const { agent, chezmoi } = sandbox(t);
  const root = path.dirname(agent);
  fs.chmodSync(root, 0o700);
  fs.chmodSync(agent, 0o700);
  const local = path.join(agent, 'sessions', 'synthetic.jsonl');
  fs.mkdirSync(path.dirname(local));
  fs.writeFileSync(local, 'synthetic session\n', { mode: 0o644 });
  const result = chezmoi('apply');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.statSync(root).mode & 0o777, 0o700);
  assert.equal(fs.statSync(agent).mode & 0o777, 0o700);
  assert.equal(fs.readFileSync(local, 'utf8'), 'synthetic session\n');
});

/** Unknown JSON numbers must not lose precision when managed keys change. */
test('Pi settings modifier preserves the exact digits in unmanaged numbers', (t) => {
  const { settings, chezmoi } = sandbox(t);
  fs.writeFileSync(settings, '{"theme":"old","nested":{"large":9223372036854775807}}');
  const result = chezmoi('apply', settings);
  assert.equal(result.status, 0, result.stderr);
  const actual = fs.readFileSync(settings, 'utf8');
  assert.equal(JSON.parse(actual).theme, portable.theme);
  assert.match(actual, /"large":\s*9223372036854775807\b/);
});

/** Reject invalid settings and ambiguous duplicate keys without losing local state. */
test('Pi settings modifier does not overwrite malformed or ambiguous local settings', (t) => {
  const { settings, chezmoi } = sandbox(t);
  const cases = ['{"unterminated":', '[]', 'null', '  \n', '{"theme":"old","theme":"duplicate"}'];
  for (const content of cases) {
    fs.writeFileSync(settings, content);
    const result = chezmoi('apply', settings);
    assert.equal(result.status, 1, result.stderr);
    assert.equal(fs.readFileSync(settings, 'utf8'), content);
  }
});

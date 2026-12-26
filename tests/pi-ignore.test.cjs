/** Verify the Git and chezmoi boundaries for Pi's local state using synthetic files. */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

/** Locate the checked-out ignore rules and keep sandbox writes in this worktree. */
const repo = path.resolve(__dirname, '..');

/** List Pi files that must remain local, using paths relative to ~/.pi. */
const localFiles = [
  'agent/auth.json', 'agent/trust.json', 'agent/models-store.json',
  'agent/extensions/pi-fast-install.json',
];

/** List Pi directories whose contents must remain local. */
const localDirs = ['agent/sessions', 'agent/install', 'agent/bin', 'agent/npm', 'agent/git', 'context-mode'];

/** Isolate fixtures under the ignored tests tree, outside concurrent source scans. */
function sandbox(t) {
  const directory = fs.mkdtempSync(path.join(__dirname, '.pi-ignore-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

/** Write a synthetic file without reading any live Pi data. */
function fixture(root, name, content = 'fixture\n') {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return file;
}

/** Generate chezmoi paths with each component independently marked private. */
function sourceVariants(name) {
  return `dot_pi/${name}`.split('/').reduce((parents, component) => (
    parents.flatMap((parent) => [path.posix.join(parent, component), path.posix.join(parent, `private_${component}`)])
  ), ['']);
}

/** Enumerate settings source paths with ordered, optional chezmoi attributes. */
function settingsVariants(isModifier) {
  const attributes = isModifier
    ? ['private_', 'readonly_', 'executable_']
    : ['private_', 'readonly_', 'empty_', 'executable_'];
  const prefixes = attributes.reduce((names, attribute) => (
    names.flatMap((name) => [name, `${name}${attribute}`])
  ), [isModifier ? 'modify_' : '']);

  return sourceVariants('agent').flatMap((directory) => prefixes.flatMap((prefix) => {
    const name = `${directory}/${prefix}settings.json`;
    return [name, `${name}.tmpl`];
  }));
}

/** Check that only intended source paths match the repo's Git ignore rules. */
test('Git ignores Pi runtime state and raw settings, but not managed config', (t) => {
  const cwd = sandbox(t);
  // Isolate fixture results from user/system Git config and repository overrides.
  const env = { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  const init = spawnSync('git', ['init', '--quiet'], { cwd, env, encoding: 'utf8' });
  assert.equal(init.status, 0, init.stderr);
  fs.copyFileSync(path.join(repo, '.gitignore'), path.join(cwd, '.gitignore'));

  const blocked = [
    ...localFiles.flatMap(sourceVariants).flatMap((name) => [name, `${name}.tmpl`]),
    ...localDirs.flatMap(sourceVariants).map((name) => `${name}/nested/state.json`),
    ...settingsVariants(false),
  ];
  const allowed = [
    ...settingsVariants(true),
    'dot_pi/agent/extensions/pi-fast-install.ts', 'dot_pi/agent/extensions/pi-fast-install.json.example',
    'dot_pi/agent/auth.json.example', 'dot_pi/agent/oauth.json', 'dot_pi/agent/install-docs/README.md',
    'dot_pi/agent/settings.json.example', 'private_dot_pi/private_agent/private_executable_settings.json.tmpl.example',
    'dot_pi/agent/editor_settings.json', 'dot_pi/agent/extensions/settings.json',
    'dot_pi/agent/extensions/executable_settings.json',
    'dot_pi/not_agent/executable_settings.json', 'not_dot_pi/agent/executable_settings.json',
    'dot_pi/not_agent/auth.json', 'not_dot_pi/agent/auth.json',
    'dot_config/other/auth.json', 'dot_agents/skills/example/SKILL.md',
  ];
  const command = ['-c', 'core.excludesFile=/dev/null', 'check-ignore', '--no-index', '--stdin'];
  const ignored = spawnSync('git', command, { cwd, env, encoding: 'utf8', input: `${blocked.join('\n')}\n` });
  assert.equal(ignored.status, 0, ignored.stderr);
  assert.deepEqual(ignored.stdout.trim().split('\n'), blocked);
  const notIgnored = spawnSync('git', command, { cwd, env, encoding: 'utf8', input: `${allowed.join('\n')}\n` });
  assert.equal(notIgnored.status, 1, notIgnored.stderr || notIgnored.stdout);
  assert.equal(notIgnored.stdout, '');
});

/** Check recursive and direct add plus management of pre-existing source entries. */
test('chezmoi skips Pi runtime state while keeping the settings modifier and shared skills', (t) => {
  const cwd = sandbox(t);
  const home = path.join(cwd, 'home');
  const source = path.join(cwd, 'source');
  const configDir = path.join(cwd, 'config');
  const config = fixture(configDir, 'chezmoi.toml', '');
  const args = [
    '-c', config, '-S', source, '-D', home, '-W', source,
    '--cache', path.join(cwd, 'cache'), '--persistent-state', path.join(configDir, 'state.db'),
  ];
  // Pass only a command search path and sandbox-local user directories.
  const env = {
    PATH: process.env.PATH, HOME: home, XDG_CONFIG_HOME: configDir, XDG_CACHE_HOME: path.join(cwd, 'cache'),
    XDG_DATA_HOME: path.join(cwd, 'data'), XDG_STATE_HOME: path.join(cwd, 'state'),
  };
  fs.mkdirSync(source);
  fs.copyFileSync(path.join(repo, '.chezmoiignore'), path.join(source, '.chezmoiignore'));

  /** Run chezmoi against only the temporary home and source. */
  function chezmoi(...command) {
    const result = spawnSync('chezmoi', [...args, ...command], { cwd, env, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || String(result.error ?? ''));
    return result.stdout.trim().split('\n');
  }

  const local = [...localFiles, ...localDirs.map((name) => `${name}/nested/state.json`)];
  const excluded = local.map((name) => fixture(home, `.pi/${name}`));
  const allowed = [
    '.agents/skills/example/SKILL.md', '.pi/agent/auth.json.example',
    '.pi/agent/extensions/pi-fast-install.ts', '.pi/agent/sessions-extra/example.json',
  ];
  for (const name of allowed) fixture(home, name);

  chezmoi('add', path.join(home, '.pi'), path.join(home, '.agents'));
  chezmoi('add', ...excluded);
  assert.deepEqual(chezmoi('managed', '--include=files'), allowed);
  assert.equal(fs.readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile()).length, allowed.length + 1); // Includes .chezmoiignore.

  for (const name of local) fixture(source, `dot_pi/${name}`);
  fixture(source, 'dot_pi/agent/modify_settings.json.tmpl', '#!/bin/sh\ncat\n');
  assert.deepEqual(chezmoi('managed'), [
    '.agents', '.agents/skills', '.agents/skills/example', allowed[0],
    '.pi', '.pi/agent', allowed[1], '.pi/agent/extensions', allowed[2],
    '.pi/agent/sessions-extra', allowed[3], '.pi/agent/settings.json',
  ]);
});

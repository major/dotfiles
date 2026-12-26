/** Exercise the subagent dispatch gate without loading Pi, discovering live agents, or starting children. */
const assert = require('node:assert/strict');
const { registerHooks } = require('node:module');
const { before, test } = require('node:test');

/** Synthetic definitions returned by the discovery stub. */
const definitions = [
  { name: 'user', source: 'user', filePath: '/fixture/user/user.md', systemPrompt: '' },
  { name: 'project', source: 'project', filePath: '/fixture/.pi/agents/project.md', systemPrompt: '' },
  {
    name: 'untrusted\nfrontmatter name', source: 'project',
    filePath: '/fixture/.pi/agents/special\x1b\x85\u202e\n.md', systemPrompt: '',
  },
  { name: 'unselected', source: 'project', filePath: '/fixture/.pi/agents/unselected.md', systemPrompt: '' },
];

/** Turn a dependency stub into a self-contained ES module without writing files. */
function stub(source) {
  return `data:text/javascript,${encodeURIComponent(source)}`;
}

/** Stub only the dispatch boundary and imports required to register the tool. */
const stubs = {
  './agents.ts': stub(`
    /** Discover synthetic agents in the requested scope. */
    export function discoverAgents(_cwd, scope) {
      return {
        agents: ${JSON.stringify(definitions)}.filter(({ source }) => scope === 'both' || scope === source),
        projectAgentsDir: '/fixture/.pi/agents',
      };
    }
  `),
  'node:fs': stub(`
    /** Resolve fixture paths without consulting the filesystem. */
    export const realpathSync = (path) => path, existsSync = () => false;
  `),
  'node:child_process': stub(`
    /** Track attempts without starting any subprocess. */
    export const attempts = [];
    /** Simulate an immediately successful child process. */
    export function spawn() {
      attempts.push(true);
      return {
        /** Emit only the close event needed to report a successful child. */
        on(event, callback) { if (event === 'close') queueMicrotask(() => callback(0, null)); },
      };
    }
  `),
  '@earendil-works/pi-coding-agent': stub(`
    /** Minimal stand-ins for Pi's registration and result formatting APIs. */
    export const CONFIG_DIR_NAME = '.pi', DEFAULT_MAX_BYTES = 50000, DEFAULT_MAX_LINES = 2000;
    export const getAgentDir = () => '/fixture/user', truncateHead = () => ({ truncated: false });
    export const formatReadLineRange = null, getMarkdownTheme = null, withFileMutationQueue = null;
  `),
  '@earendil-works/pi-ai': stub('/** Stand-in for the schema enum factory. */ export const StringEnum = () => ({});'),
  '@earendil-works/pi-tui': stub('/** Unused rendering exports. */ export const Container = null, Markdown = null, Spacer = null, Text = null;'),
  'typebox': stub(`
    /** Preserve schema property names for assertions; no runtime validation is needed here. */
    export const Type = { Object: (properties) => ({ properties }), Optional: (schema) => schema,
      String: () => ({}), Boolean: () => ({}), Array: () => ({}) };
  `),
};

/** Tool registered through the production extension entry point. */
let tool;
/** Spawn attempts recorded by the stub. */
let attempts;

/** Load the real extension with synthetic dependencies instead of starting Pi. */
before(async () => {
  const hooks = registerHooks({
    /** Redirect only dependencies listed above, leaving the extension and helper real. */
    resolve(specifier, context, nextResolve) {
      if (Object.hasOwn(stubs, specifier)) return { url: stubs[specifier], shortCircuit: true };
      return nextResolve(specifier, context);
    },
  });
  try {
    ({ attempts } = await import(stubs['node:child_process']));
    const { default: register } = await import('../private_dot_pi/private_agent/extensions/subagent/index.ts');
    register({
      /** Ignore the result hook; assertions inspect the returned details directly. */
      on() {},
      /** Capture the real tool definition. */
      registerTool(definition) { tool = definition; },
    });
  } finally {
    hooks.deregister();
  }
});

/** Execute with a context that reports trusted, as Pi may do implicitly for .pi/agents alone. */
function dispatch(params, hasUI, confirm = () => assert.fail('unexpected prompt'), mode = hasUI ? 'tui' : 'json') {
  return tool.execute('fixture', params, undefined, undefined, {
    cwd: '/fixture', mode, hasUI, isProjectTrusted: () => true, ui: { confirm },
  });
}

/** Repeatedly invoking a trusted project's agent still requires a new affirmative response. */
test('interactive approval is required for each dispatch even when Pi reports trust', async () => {
  const beforeDispatch = attempts.length;
  let prompts = 0;
  for (let i = 0; i < 2; i++) {
    const result = await dispatch({ agentScope: 'project', agent: 'project', task: 'fixture' }, true, (_title, message) => {
      assert.equal(attempts.length, beforeDispatch + i, 'approval precedes spawn');
      assert.match(message, /\/fixture\/\.pi\/agents\/project\.md/);
      prompts++;
      return true;
    });
    assert.equal(result.details.results[0].status, 'completed');
  }
  assert.equal(prompts, 2);
  assert.equal(attempts.length, beforeDispatch + 2);
});

/** Denial blocks even earlier user steps and cannot be bypassed with legacy input. */
test('denial blocks a whole chain despite a legacy false confirmation parameter', async () => {
  const beforeDispatch = attempts.length;
  let prompts = 0;
  const result = await dispatch({
    agentScope: 'both', confirmProjectAgents: false,
    chain: [{ agent: 'user', task: 'first' }, { agent: 'project', task: '{previous}' }],
  }, true, () => { prompts++; return false; });
  assert.equal(prompts, 1);
  assert.equal(attempts.length, beforeDispatch);
  assert.match(result.content[0].text, /not approved/);
  assert.deepEqual(result.details, { mode: 'chain', isError: true, results: [] });
  assert.equal(Object.hasOwn(tool.parameters.properties, 'confirmProjectAgents'), false);
});

/** A headless dispatch with any selected project definition fails closed. */
test('headless parallel dispatch rejects the whole batch and offers alternatives', async () => {
  const beforeDispatch = attempts.length;
  const result = await dispatch({
    agentScope: 'both', tasks: [{ agent: 'user', task: 'fixture' }, { agent: 'project', task: 'fixture' }],
  }, false);
  assert.equal(attempts.length, beforeDispatch);
  assert.match(result.content[0].text, /agentScope: "user" or run Pi interactively/);
  assert.deepEqual(result.details, { mode: 'parallel', isError: true, results: [] });
});

/** RPC clients must not grant project approval even if they expose a confirmation API. */
test('RPC cannot approve a project-local dispatch despite reporting UI support', async () => {
  const beforeDispatch = attempts.length;
  const result = await dispatch({ agentScope: 'project', agent: 'project', task: 'fixture' }, true,
    () => assert.fail('RPC must not be asked to approve'), 'rpc');
  assert.equal(attempts.length, beforeDispatch);
  assert.match(result.content[0].text, /require approval in the Pi TUI/);
  assert.deepEqual(result.details, { mode: 'single', isError: true, results: [] });
});

/** Discovering project definitions does not require consent when none was selected. */
test('user-only selection under both scope never prompts or blocks', async () => {
  const beforeDispatch = attempts.length;
  for (const [mode, hasUI] of [['tui', true], ['json', false], ['rpc', true]]) {
    const result = await dispatch({ agentScope: 'both', agent: 'user', task: 'fixture' }, hasUI, undefined, mode);
    assert.equal(result.details.results[0].agentSource, 'user');
    assert.equal(result.details.results[0].status, 'completed');
  }
  assert.equal(attempts.length, beforeDispatch + 3);
});

/** One prompt lists each selected project definition path once and escapes unsafe characters. */
test('parallel prompt only shows distinct selected definition paths, not raw frontmatter', async () => {
  const beforeDispatch = attempts.length;
  const prompts = [];
  const selected = { agent: definitions[2].name, task: 'fixture' };
  await dispatch({
    agentScope: 'both', agent: 'unselected', tasks: [selected, selected, { agent: 'project', task: 'fixture' }],
  }, true, (_title, message) => { prompts.push(message); return false; });
  assert.equal(attempts.length, beforeDispatch);
  assert.equal(prompts.length, 1);
  assert.deepEqual(prompts[0].split('\n').filter((line) => line.startsWith('- ')), [
    '- "/fixture/.pi/agents/special\\u001b\\u{85}\\u{202e}\\n.md"',
    '- "/fixture/.pi/agents/project.md"',
  ]);
  assert.doesNotMatch(prompts[0], /unselected|frontmatter name|[\x1b\x85\u202e]/u);
});

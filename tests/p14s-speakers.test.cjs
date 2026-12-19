const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const repo = path.resolve(__dirname, '..');
const target = 'setup-p14s-speakers.sh';
const script = path.join(repo, `run_onchange_after_${target}`);
const preset = 'Dolby_Dynamic_Balanced';

/** Create a private test directory that is removed after the case. */
function temporaryDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'p14s-speakers-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

/** List managed scripts with a synthetic chezmoi hostname. */
function managedScripts(hostname, destination) {
  const args = [
    '-S', repo, '--override-data', JSON.stringify({ chezmoi: { hostname } }),
  ];
  if (destination) args.push('-D', destination);
  const result = spawnSync('chezmoi', [...args, 'managed', '--include', 'scripts'], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split('\n');
}

test('chezmoi schedules the audio setup only on legolas and for its real home', (t) => {
  const alternate = temporaryDirectory(t);
  assert.ok(managedScripts('legolas').includes(target));
  assert.ok(!managedScripts('zorro').includes(target));
  assert.ok(!managedScripts('legolas', alternate).includes(target));
});

for (const layout of ['complete', 'partial', 'symlinked-parent']) {
  test(`audio setup leaves a ${layout} install untouched without downloading`, (t) => {
    const home = temporaryDirectory(t);
    const bin = path.join(home, 'bin');
    const config = path.join(home, '.config');
    const pipewire = path.join(config, 'pipewire');
    const confd = path.join(pipewire, 'pipewire.conf.d');
    const log = path.join(home, 'curl-called');
    const check = path.join(confd, `${preset}.conf`);
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, 'hostname'), '#!/bin/sh\nprintf "legolas\\n"\n', { mode: 0o755 });
    fs.writeFileSync(path.join(bin, 'curl'), '#!/bin/sh\ntouch "$CURL_LOG"\nexit 1\n', { mode: 0o755 });
    if (layout === 'symlinked-parent') {
      const elsewhere = path.join(home, 'elsewhere');
      fs.mkdirSync(elsewhere);
      fs.symlinkSync(elsewhere, config);
    }
    fs.mkdirSync(confd, { recursive: true });
    fs.writeFileSync(check, 'original config\n');
    if (layout !== 'partial') {
      fs.writeFileSync(path.join(confd, `${preset}.irs`), 'original impulse\n');
    }
    const before = fs.readdirSync(confd).sort();

    const result = spawnSync('bash', [script], {
      cwd: home,
      encoding: 'utf8',
      env: { HOME: home, PATH: `${bin}:${process.env.PATH}`, CURL_LOG: log },
    });

    assert.equal(result.status, layout === 'complete' ? 0 : 1, result.stderr);
    if (layout !== 'complete') assert.match(result.stderr, /partial|symlink/i);
    assert.ok(!fs.existsSync(log));
    assert.deepEqual(fs.readdirSync(confd).sort(), before);
    assert.equal(fs.readFileSync(check, 'utf8'), 'original config\n');
    if (layout !== 'partial') {
      assert.equal(fs.readFileSync(path.join(confd, `${preset}.irs`), 'utf8'), 'original impulse\n');
    }
  });
}

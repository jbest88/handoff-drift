import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, unlinkSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./drift.mjs', import.meta.url));
test('check a real temporary Git repository', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'drift-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd });
  const write = (name, data) => writeFileSync(join(cwd, name), data);
  function run(status, args = [], dir = cwd) {
    const p = spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(p.status, status, p.stderr + p.stdout);
    return p.stdout.trim();
  }
  const snapshot = () => {
    const result = run(0);
    assert.match(result, /^hd1-[a-f0-9]{64}$/);
    return result;
  };
  run(2);
  git('init', '-q', '-b', 'main');
  run(2, ['oops']);
  const empty = snapshot();
  const file = 'café notes.txt';
  write(file, 'one');
  run(1, [empty]);
  const newFile = snapshot();
  write(file, 'two');
  run(1, [newFile]);
  write('.gitignore', 'private.log\n');
  git('add', '.');
  const staged = snapshot();
  write('private.log', 'ignored');
  run(0, [staged]);
  git('-c', 'user.name=Example', '-c', 'user.email=test@example.org',
    '-c', 'commit.gpgSign=false', 'commit', '-qm', 'base');
  run(1, [staged]);
  const clean = snapshot();
  mkdirSync(join(cwd, 'nested'));
  run(0, [clean], join(cwd, 'nested'));
  git('switch', '-q', '-c', 'another');
  run(1, [clean]);
  write(file, 'three');
  const edited = snapshot();
  write(file, 'four!');
  run(1, [edited]);
  const beforeStage = snapshot();
  git('add', file);
  run(1, [beforeStage]);
  const afterStage = snapshot();
  unlinkSync(join(cwd, file));
  run(1, [afterStage]);
});

#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readlink } from 'node:fs/promises';

function git(...args) {
  return execFileSync('git', ['--no-optional-locks', ...args], {
    stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024
  });
}

async function fingerprint() {
  process.chdir(git('rev-parse', '--show-toplevel').toString().replace(/\r?\n$/, ''));
  const hash = createHash('sha256');
  function add(value) {
    const bytes = Buffer.from(value);
    hash.update(String(bytes.length) + ':').update(bytes);
  }
  add('handoff-drift-v1');
  add(git('status', '--porcelain=v2', '--branch', '--no-renames',
    '--untracked-files=all', '--ignore-submodules=none', '-z'));
  add(git('ls-files', '--stage', '-z'));
  // A status code alone misses a second edit to an already dirty file.
  const paths = git('ls-files', '-z', '--modified', '--others', '--exclude-standard', '--deduplicate');
  const names = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(paths);
  for (const path of names.split('\0').filter(Boolean).sort()) {
    add(path);
    // A tracked directory might have been replaced with a symlink.
    for (let i = path.indexOf('/'); i !== -1; i = path.indexOf('/', i + 1)) {
      const parent = await lstat(path.slice(0, i)).catch(error => {
        if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
        throw error;
      });
      if (parent?.isSymbolicLink()) throw new Error('Linked parent directory');
      if (!parent) break;
    }
    const stat = await lstat(path).catch(error => {
      if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
      throw error;
    });
    if (!stat) add('missing');
    else if (stat.isSymbolicLink()) {
      add('link');
      add(await readlink(path, { encoding: 'buffer' }));
    } else if (stat.isFile()) {
      add('file');
      const contents = createHash('sha256');
      for await (const chunk of createReadStream(path)) contents.update(chunk);
      add(contents.digest());
    } else if (stat.isDirectory()) add('directory');
    else throw new Error('Unsupported file type');
  }
  return 'hd1-' + hash.digest('hex');
}

const [expected, ...extra] = process.argv.slice(2);
if (extra.length || (expected !== undefined && !/^hd1-[a-f0-9]{64}$/.test(expected))) {
  console.error('Usage: node drift.mjs [hd1-<64 lowercase hex digits>]');
  process.exitCode = 2;
} else {
  try {
    const actual = await fingerprint();
    if (!expected) console.log(actual);
    else if (expected === actual) console.log('Match. No drift detected.');
    else {
      console.log('Changed. Review git status and git diff before resuming.');
      process.exitCode = 1;
    }
  } catch {
    console.error('Cannot check this workspace. Verify Git, file access and UTF-8 paths.');
    process.exitCode = 2;
  }
}

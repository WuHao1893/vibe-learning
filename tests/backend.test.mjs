import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startCodex } from '../backends/codex.mjs';
import { learningFiles } from '../backends/files.mjs';
import { codexCommand } from '../runtime.mjs';

let root, cwd, outside, previous;
before(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'vibe-test-'));
  cwd = path.join(root, '中文 learning');
  outside = path.join(root, 'outside');
  fs.mkdirSync(cwd); fs.mkdirSync(outside);
  fs.writeFileSync(path.join(cwd, 'material.txt'), '学习资料', 'utf8');
  fs.writeFileSync(path.join(outside, 'private.txt'), 'private');
  previous = process.env.VIBE_LEARNING_CODEX;
  process.env.VIBE_LEARNING_CODEX = fileURLToPath(new URL('./fake-codex.mjs', import.meta.url));
});
after(async () => {
  if (previous === undefined) delete process.env.VIBE_LEARNING_CODEX; else process.env.VIBE_LEARNING_CODEX = previous;
  // taskkill 是异步的，等待测试子进程释放临时目录。
  for (let i = 0; i < 30; i++) {
    try { fs.rmSync(root, { recursive: true, force: true }); return; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  fs.rmSync(root, { recursive: true, force: true });
});
const run = (prompt, extra = {}) => startCodex({ prompt, cwd, tools: 'learn', settings: { codex: { timeoutMs: 10000 } }, ...extra });

test('stream preserves Chinese, excludes commentary and avoids duplicating completion', async () => {
  const chunks = [];
  const result = await run('stream', { onDelta: (delta) => chunks.push(delta) }).done;
  assert.equal(result.text, '{"t":"text","md":"中文回答"}');
  assert.equal(chunks.length, 2);
  assert.equal(chunks.join(''), result.text);
  assert.equal(result.model, 'mock-model');
});
test('completed-only message still reaches the page once', async () => {
  const chunks = [];
  const result = await run('no-deltas', { onDelta: (delta) => chunks.push(delta) }).done;
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0], result.text);
});
test('dynamic file tool reaches the model', async () => {
  const result = await run('read').done;
  assert.equal(result.text, '学习资料');
  assert.equal(result.error, undefined);
});
test('failed turns preserve rate-limit classification', async () => {
  assert.equal((await run('rate-limit').done).error, 'rate_limited');
});
test('cancel returns without waiting for the model', async () => {
  const request = run('hang');
  setTimeout(() => request.kill(), 100);
  assert.equal((await request.done).error, 'cancelled');
});
test('timeout stops a stuck backend', async () => {
  const result = await run('hang', { settings: { codex: { timeoutMs: 300 } } }).done;
  assert.equal(result.error, 'network');
});
test('file tools restrict reads, traversal and writes', () => {
  const files = learningFiles({ cwd, writable: true });
  assert.equal(files.call('read_learning_file', { path: 'material.txt' }), '学习资料');
  assert.throws(() => files.call('read_learning_file', { path: '../outside/private.txt' }));
  assert.throws(() => files.call('save_learning_note', { path: '../../outside/pwn.txt', content: 'bad' }));
  assert.throws(() => files.call('save_learning_note', { path: '../topic.json', content: 'bad' }));
  files.call('save_learning_note', { path: '中文笔记.md', content: '中文笔记' });
  assert.equal(fs.readFileSync(path.join(cwd, 'files', '中文笔记.md'), 'utf8'), '中文笔记');
  assert.throws(() => learningFiles({ cwd }).call('save_learning_note', { path: 'x', content: 'x' }));
});
test('specified materials can be read and junctions cannot escape note storage', () => {
  const files = learningFiles({ cwd, sources: [outside], writable: true });
  assert.equal(files.call('read_learning_file', { path: '../outside/private.txt' }), 'private');
  const link = path.join(cwd, 'files', 'escape');
  fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => files.call('save_learning_note', { path: 'escape/pwn.txt', content: 'bad' }));
  assert.equal(fs.existsSync(path.join(outside, 'pwn.txt')), false);
});
test('npm Codex is resolved without executing Windows shell shims', () => {
  const bin = path.join(root, 'npm path');
  const js = path.join(bin, 'node_modules', '@openai', 'codex', 'bin', 'codex.js');
  fs.mkdirSync(path.dirname(js), { recursive: true }); fs.writeFileSync(js, '');
  assert.deepEqual(codexCommand({ PATH: bin }, 'win32'), { file: process.execPath, args: [js] });
});

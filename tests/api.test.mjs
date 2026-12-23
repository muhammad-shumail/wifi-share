// Runs against the production build: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const port = 5317;
const base = `http://127.0.0.1:${port}`;
const cwd = mkdtempSync(join(tmpdir(), 'wifi-share-')); // keeps test uploads out of the repo
const uploads = () => (existsSync(join(cwd, 'uploads')) ? readdirSync(join(cwd, 'uploads')) : []);
let server;

before(async () => {
  server = spawn('node', [resolve('dist/index.js')], {
    cwd,
    env: { ...process.env, NODE_ENV: 'production', PORT: String(port) },
    stdio: 'ignore',
  });
  for (let i = 0; ; i++) {
    try {
      await fetch(`${base}/api/network`);
      return;
    } catch (error) {
      if (i > 50) throw error;
      await new Promise((r) => setTimeout(r, 100));
    }
  }
});
after(() => server.kill());

const postText = (body) =>
  fetch(`${base}/api/shares/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const postFile = (name, data) => {
  const form = new FormData();
  form.append('file', new Blob([data], { type: 'text/plain' }), name);
  return fetch(`${base}/api/shares/file`, { method: 'POST', body: form });
};

test('a text share can be created, read and deleted', async () => {
  const share = await (await postText({ title: 'Note', content: 'hello', autoExpire: true })).json();
  assert.match(share.id, /^[\w-]{8}$/);
  assert.equal((await (await fetch(`${base}/api/shares/${share.id}`)).json()).content, 'hello');
  assert.equal((await fetch(`${base}/api/shares/${share.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await fetch(`${base}/api/shares/${share.id}`)).status, 404);
});

test('missing or non-text fields are refused', async () => {
  for (const body of [{}, { title: 'a' }, { content: 'a' }, { title: 'a', content: { x: 1 } }]) {
    assert.equal((await postText(body)).status, 400, JSON.stringify(body));
  }
});

test('a file keeps its name and contents, and is removed with its share', async () => {
  const share = await (await postFile('رپورٹ 1.txt', 'file body')).json();
  assert.equal(share.fileName, 'رپورٹ 1.txt');
  const download = await fetch(`${base}/api/shares/${share.id}/download`);
  assert.equal(await download.text(), 'file body');
  assert.match(download.headers.get('content-disposition'), /^attachment;/);
  assert.equal(uploads().length, 1);
  await fetch(`${base}/api/shares/${share.id}`, { method: 'DELETE' });
  assert.equal(uploads().length, 0);
});

test('a file over 100 MB is refused and the server keeps running', async () => {
  const res = await postFile('big.bin', new Uint8Array(100 * 1024 * 1024 + 1));
  assert.equal(res.status, 413);
  assert.equal((await fetch(`${base}/api/shares`)).status, 200);
  assert.equal(uploads().length, 0);
});

test('deep links serve the app', async () => {
  const res = await fetch(`${base}/some/deep/link`);
  assert.equal(res.status, 200);
  assert.ok((await res.text()).includes('id="root"'));
});

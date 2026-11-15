import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { type TestContext } from 'node:test';
import { setTimeout } from 'node:timers/promises';

const root = join(import.meta.dirname, '..');

/** Starts the real Astro dev server over `contentDirectory` and returns its URL. */
async function dev(t: TestContext, contentDirectory: string) {
  // --ignore-lock keeps the server in the foreground and independent of any dev server already running.
  const child = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'dev', '--port', '0', '--ignore-lock'], {
    cwd: root,
    env: { ...process.env, CONTENT_DIR: contentDirectory, GITHUB_SHA: 'a'.repeat(40) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  child.stdout.on('data', data => { output += data; });
  child.stderr.on('data', data => { output += data; });
  t.after(async () => {
    if (child.exitCode !== null) return;
    const exited = once(child, 'exit');
    child.kill();
    await exited;
  });
  for (let attempt = 0; attempt < 400; attempt++) {
    const url = output.match(/http:\/\/localhost:\d+/)?.[0];
    if (url) return url;
    if (child.exitCode !== null) break;
    await setTimeout(50);
  }
  throw new Error(`Dev server did not start:\n${output}`);
}

test('dev serves the CMS and the uploaded media live from the content directory', { timeout: 60_000 }, async t => {
  const content = await mkdtemp(join(tmpdir(), 'desidia-dev-'));
  t.after(() => rm(content, { recursive: true, force: true }));
  await mkdir(join(content, 'media'));
  const url = await dev(t, content);

  const admin = await fetch(`${url}/admin/`);
  assert.equal(admin.status, 200);
  assert.match(await admin.text(), /sveltia/i);

  // Uploaded after the server started, as the CMS does.
  const image = Buffer.from([0, 255, 137, 80, 78, 71]);
  await mkdir(join(content, 'media/nested'));
  await writeFile(join(content, 'media/nested/image #1.png'), image);
  await writeFile(join(content, 'media/README.md'), 'auxiliary');
  const response = await fetch(`${url}/content/media/nested/image%20%231.png`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/png');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), image);

  for (const path of ['README.md', 'missing.png', '..%2F..%2Fpackage.json']) {
    assert.equal((await fetch(`${url}/content/media/${path}`)).status, 404, path);
  }
});

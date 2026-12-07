import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { parse } from 'parse5';

function elements(html, tag, className) {
  const matches = [];
  function visit(node) {
    const classes = node.attrs?.find(attr => attr.name === 'class')?.value.split(/\s+/) ?? [];
    if (node.tagName === tag && (!className || classes.includes(className))) matches.push(node);
    node.childNodes?.forEach(visit);
  }
  visit(typeof html === 'string' ? parse(html) : html);
  return matches;
}

function text(node) {
  return node.nodeName === '#text' ? node.value : (node.childNodes ?? []).map(text).join('');
}

/** Text of the items in the first `<ul class="...">`. */
function items(html, className) {
  const [list] = elements(html, 'ul', className);
  if (!list) return [];
  const found = [];
  (function visit(node) {
    if (node.tagName === 'li') found.push(text(node));
    node.childNodes?.forEach(visit);
  })(list);
  return found;
}

const artist = (name, extra = {}) => JSON.stringify({ es: { name, ...extra.es }, ...(extra.en && { en: extra.en }) });
const mural = (title, artists, extra = {}) => JSON.stringify({
  es: { title, year: 2020, location: { address: 'Calle 1', lat: 39.47, lng: -0.37 }, artists, ...extra.es },
  ...(extra.en && { en: extra.en }),
});

async function temporaryDirectory(t) {
  const root = await mkdtemp(join(tmpdir(), 'desidia-build-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

async function fixture(t) {
  const root = await temporaryDirectory(t);
  for (const path of ['scripts/content-path.mjs', 'scripts/commit.mjs', 'src', 'public/admin', 'astro.config.mjs', 'tsconfig.json', 'package.json', 'pnpm-workspace.yaml', 'pnpm-lock.yaml']) {
    await mkdir(join(root, path, '..'), { recursive: true });
    await cp(new URL(`../${path}`, import.meta.url), join(root, path), { recursive: true });
  }
  await symlink(new URL('../node_modules', import.meta.url), join(root, 'node_modules'), 'dir');
  // Fixtures borrow installed tools; pnpm must not relink that shared directory.
  await appendFile(join(root, 'pnpm-workspace.yaml'), '\nverifyDepsBeforeRun: false\n');
  return root;
}

async function content(directory, { artists = {}, murals = {} }) {
  for (const [folder, files] of [['artists', artists], ['murals', murals]]) {
    await mkdir(join(directory, folder), { recursive: true });
    for (const [file, body] of Object.entries(files)) await writeFile(join(directory, folder, file), body);
  }
}

function build(root, contentDirectory) {
  const env = { ...process.env, GITHUB_SHA: 'a'.repeat(40) };
  delete env.CONTENT_DIR;
  if (contentDirectory !== undefined) env.CONTENT_DIR = contentDirectory;
  const { status, stdout, stderr } = spawnSync('pnpm', ['build'], { cwd: root, env, encoding: 'utf8' });
  if (status !== 0) throw new Error(`Build failed (${status})\n${stdout}\n${stderr}`);
  return stdout + stderr;
}

const page = (root, path) => readFile(join(root, 'dist', path, 'index.html'), 'utf8');

test('/ redirects to /es/ and the CMS is served at /admin/ with the bundled field type after it', async t => {
  const root = await fixture(t);
  build(root);
  assert.match(await page(root, ''), /url=\/es\//);
  assert.equal(await readFile(join(root, 'dist/admin/config.yml'), 'utf8'),
    await readFile(join(root, 'public/admin/config.yml'), 'utf8'));

  const admin = await page(root, 'admin');
  const sources = elements(admin, 'script').map(node => node.attrs.find(attr => attr.name === 'src')?.value);
  assert.equal(sources.length, 2);
  assert.match(sources[0], /^https:\/\/unpkg\.com\/@sveltia\/cms@/);
  assert.match(sources[1], /^\/_astro\/.+\.js$/);
  const bundle = await readFile(join(root, 'dist', sources[1]), 'utf8');
  assert.match(bundle, /poi-editor/);
  assert.ok(elements(admin, 'link').some(node =>
    node.attrs.some(attr => attr.name === 'rel' && attr.value === 'stylesheet')), 'Leaflet CSS is linked');
});

test('build escapes names, resolves relations, derives artist murals, and skips unknown artists', async t => {
  const root = await fixture(t);
  const hostile = '  <script>alert("x")</script> & \' {{COMMIT_SHA}} $&  ';
  await content(join(root, 'content'), {
    artists: { 'a1.json': artist(hostile), 'a2.json': artist('Bea') },
    murals: {
      'm1.json': mural('Uno', ['a1', 'missing', 'a2']),
      'm2.json': mural('Dos', ['a2']),
    },
  });
  const output = build(root);
  assert.match(output, /Mural m1 references unknown artist missing/);

  const home = await page(root, 'es');
  assert.deepEqual(items(home, 'artists'), ['Bea', hostile].sort((a, b) => a.localeCompare(b, 'es')));
  assert.deepEqual(items(home, 'murals'), ['Dos (2020)', 'Uno (2020)']);
  assert.equal(elements(home, 'script').length, 0);
  assert.deepEqual(elements(home, 'code').map(text), ['a'.repeat(40)]);

  assert.deepEqual(items(await page(root, 'es/murals/m1'), 'artists'), [hostile, 'Bea']);
  assert.deepEqual(items(await page(root, 'en/artists/a2'), 'murals'), ['Dos (2020)', 'Uno (2020)']);
  assert.deepEqual(items(await page(root, 'en/artists/a1'), 'murals'), ['Uno (2020)']);
});

test('artist pages list own media plus only the mural media featuring them', async t => {
  const root = await fixture(t);
  const url = name => `https://pub-x.r2.dev/${name}`;
  await content(join(root, 'content'), {
    artists: {
      'a.json': artist('A', { es: { images: [url('a-own.jpg'), url('shared.jpg')], audios: [url('a.mp3')] } }),
      'b.json': artist('B'),
      'c.json': artist('C'),
    },
    murals: {
      'm.json': mural('M', ['a', 'b'], { es: {
        images: [
          { url: url('both.jpg'), featured_artists: ['a', 'b'] },
          { url: url('only-b.jpg'), featured_artists: ['b'] },
          { url: url('shared.jpg'), featured_artists: ['a'] },
          { url: url('not-credited.jpg'), featured_artists: ['c'] },
        ],
        videos: [{ url: url('a.mp4'), featured_artists: ['a'] }],
      } }),
    },
  });
  const output = build(root);
  assert.match(output, /Mural m tags .*not-credited\.jpg with artist c, who is not credited on it/);

  const sources = (html, kind, tag) => elements(elements(html, 'section', kind)[0] ?? {}, tag)
    .map(node => node.attrs.find(attr => attr.name === 'src').value);
  const a = await page(root, 'es/artists/a');
  assert.deepEqual(sources(a, 'images', 'img'), [url('a-own.jpg'), url('shared.jpg'), url('both.jpg')]);
  assert.deepEqual(sources(a, 'audios', 'audio'), [url('a.mp3')]);
  assert.deepEqual(sources(a, 'videos', 'video'), [url('a.mp4')]);
  assert.deepEqual(elements(elements(a, 'section', 'images')[0], 'figcaption').map(text), ['M']);
  assert.deepEqual(sources(await page(root, 'es/artists/b'), 'images', 'img'), [url('both.jpg'), url('only-b.jpg')]);
  assert.deepEqual(sources(await page(root, 'es/artists/c'), 'images', 'img'), []);
  assert.deepEqual(sources(await page(root, 'es/murals/m'), 'images', 'img'),
    ['both.jpg', 'only-b.jpg', 'shared.jpg', 'not-credited.jpg'].map(url));
});

test('translated fields fall back to Spanish when English is empty', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    artists: {
      'a.json': artist('A', { es: { bio: 'Hola' }, en: { bio: 'Hello' } }),
      'b.json': artist('B', { es: { bio: 'Solo español' }, en: { bio: '' } }),
    },
    murals: { 'm.json': mural('M', ['a'], { es: { description: 'Descripción' } }) },
  });
  build(root);
  const bio = async path => elements(await page(root, path), 'p', 'bio').map(text);
  assert.deepEqual(await bio('es/artists/a'), ['Hola']);
  assert.deepEqual(await bio('en/artists/a'), ['Hello']);
  assert.deepEqual(await bio('en/artists/b'), ['Solo español']);
  assert.deepEqual(elements(await page(root, 'en/murals/m'), 'p', 'description').map(text), ['Descripción']);
  assert.deepEqual(elements(await page(root, 'en'), 'h2').map(text), ['Murals', 'Artists']);
});

test('map page lists placed murals as popups and bundles Leaflet only there', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    artists: { 'a.json': artist('<Ana>'), 'b.json': artist('Bea') },
    murals: {
      'm1.json': mural('Uno', ['a', 'b'], { es: { position: { x: 0.25, y: 0.75 } } }),
      'm2.json': mural('Sin colocar', ['a']),
    },
  });
  build(root);

  const home = await page(root, 'en');
  assert.ok(elements(home, 'a').some(node => node.attrs.some(attr => attr.name === 'href' && attr.value === '/en/map/')));

  const map = await page(root, 'en/map');
  const [item, ...rest] = elements(map, 'li');
  assert.equal(rest.length, 0, 'unplaced murals are left out');
  const attr = (node, name) => node.attrs.find(a => a.name === name)?.value;
  assert.deepEqual([attr(item, 'data-x'), attr(item, 'data-y')], ['0.25', '0.75']);
  const [popup] = elements(item, 'article', 'mural-popup');
  assert.deepEqual(elements(popup, 'a').map(node => [attr(node, 'href'), text(node)]), [
    ['/en/murals/m1/', 'Uno'],
    ['/en/artists/a/', '<Ana>'],
    ['/en/artists/b/', 'Bea'],
    ['https://www.google.com/maps/search/?api=1&query=39.47,-0.37', 'View on Google Maps'],
  ]);
  assert.match(text(popup), /Year: 2020/);

  const sources = elements(map, 'script').map(node => attr(node, 'src'));
  assert.equal(sources.length, 1);
  const script = await readFile(join(root, 'dist', sources[0]), 'utf8');
  for (const used of ['visitor-map', 'bindPopup']) assert.ok(script.includes(used), used);
  assert.equal(elements(home, 'script').length, 0);
  assert.ok(!elements(home, 'link').some(node => attr(node, 'rel') === 'stylesheet'), 'Leaflet CSS stays off other pages');
});

test('build supports missing and empty collection directories', async t => {
  const root = await fixture(t);
  build(root);
  assert.match(await page(root, 'es'), /Todavía no hay murales\.[\s\S]*Todavía no hay artistas\./);
  await content(join(root, 'content'), {});
  for (const file of ['README.md', '.gitkeep']) await writeFile(join(root, 'content/artists', file), 'not JSON');
  build(root);
  assert.match(await page(root, 'en'), /No murals yet\.[\s\S]*No artists yet\./);
});

test('build uses external content through absolute and relative paths without falling back to local content', async t => {
  const root = await fixture(t);
  const external = join(await temporaryDirectory(t), 'content #1');
  await content(join(root, 'content'), { artists: { 'local.json': artist('local only') } });
  await content(external, { artists: { 'ext.json': artist('test <external>') } });

  for (const directory of [external, relative(root, external)]) {
    build(root, directory);
    const html = await page(root, 'es');
    assert.deepEqual(items(html, 'artists'), ['test <external>']);
    assert.ok(!html.includes('local only'));
  }
  build(root);
  assert.deepEqual(items(await page(root, 'es'), 'artists'), ['local only']);
});

test('build rejects invalid content paths instead of generating an empty site', async t => {
  const root = await fixture(t);
  await writeFile(join(root, 'not-a-directory'), 'file');
  for (const directory of ['', ' ', join(root, 'missing'), join(root, 'not-a-directory')]) {
    assert.throws(() => build(root, directory), /CONTENT_DIR|ENOENT/);
  }
});

test('build rejects malformed or invalid artists', async t => {
  const root = await fixture(t);
  const external = await temporaryDirectory(t);
  await content(external, { artists: { 'a.json': artist('valid') } });
  build(root, external);

  for (const value of ['{broken', '{}', '{"name":"flat"}', artist(' '), '{"es":{"name":123}}', 'null',
    artist('x', { es: { images: ['not a url'] } }),
    artist('x', { es: { links: [{ platform: 'Web', url: 'javascript:alert(1)' }] } })]) {
    await writeFile(join(external, 'artists/a.json'), value);
    assert.throws(() => build(root, external), undefined, value);
  }
});

test('build rejects invalid murals', async t => {
  const root = await fixture(t);
  const external = await temporaryDirectory(t);
  await content(external, { artists: { 'a.json': artist('A') }, murals: { 'm.json': mural('M', ['a']) } });
  build(root, external);
  for (const position of [null, { x: 0, y: 1 }]) {
    await writeFile(join(external, 'murals/m.json'), mural('M', ['a'], { es: { position } }));
    build(root, external);
  }

  const location = { address: 'Calle 1', lat: 0, lng: 0 };
  for (const es of [
    { title: ' ' },
    { year: 2020.5 },
    { year: '2020' },
    { artists: [] },
    { location: { ...location, lat: 91 } },
    { location: { ...location, lng: -181 } },
    { location: { ...location, address: '' } },
    { videos: [{ url: 'ftp://example.com/v.mp4', featured_artists: ['a'] }] },
    { images: [{ url: 'https://example.com/i.jpg', featured_artists: [] }] },
    { images: [{ url: 'https://example.com/i.jpg' }] },
    { images: ['https://example.com/i.jpg'] },
    { position: { x: 1.1, y: 0 } },
    { position: { x: 0.5, y: -0.1 } },
    { position: { x: 0.5 } },
    { position: { x: '0.5', y: 0.5 } },
  ]) {
    await writeFile(join(external, 'murals/m.json'), mural('M', ['a'], { es }));
    assert.throws(() => build(root, external), undefined, JSON.stringify(es));
  }
});

test('cached builds switch content roots and clear missing directories', async t => {
  const root = await fixture(t);
  const a = join(root, 'snapshot-a');
  const b = join(root, 'snapshot-b');
  await content(a, { artists: { 'old.json': artist('old') } });
  build(root, a);
  await content(b, { artists: { 'x.json': artist('Zoe'), 'y.json': artist('ana'), 'z.json': artist('Álvaro') } });
  await mkdir(join(b, 'artists/nested'));
  await writeFile(join(b, 'artists/nested/ignored.json'), '{broken');
  build(root, b);
  assert.deepEqual(items(await page(root, 'es'), 'artists'), ['Álvaro', 'ana', 'Zoe']);
  await assert.rejects(stat(join(root, 'dist/es/artists/old')), { code: 'ENOENT' });
  await rm(join(b, 'artists'), { recursive: true });
  for (const directory of [b, undefined]) {
    build(root, directory);
    const html = await page(root, 'es');
    assert.deepEqual(items(html, 'artists'), []);
    assert.match(html, /Todavía no hay artistas\./);
  }
});

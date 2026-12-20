import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFile, cp, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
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
  es: { title, year: 2020, location: { address: 'Calle 1', lat: 39.47, lng: -0.37 }, position: { x: 0.5, y: 0.5 }, artists, ...extra.es },
  ...(extra.en && { en: extra.en }),
});

/** A minimal valid `site.json`: every page reads it, so every content root needs one. */
const siteJson = ({ es = {}, en } = {}) => JSON.stringify({
  es: {
    socials: [
      { platform: 'Instagram', url: 'https://www.instagram.com/desidiamural/' },
      { platform: 'Facebook', url: 'https://www.facebook.com/profile.php?id=61562414491451' },
      { platform: 'TikTok', url: 'https://www.tiktok.com/@desidiamural' },
      { platform: 'YouTube', url: 'https://www.youtube.com/@desidiamural' },
    ],
    association: { name: 'Asociación Cultural Desidia', cif: 'G72459126' },
    email: 'hola@example.com',
    ...es,
  },
  ...(en && { en }),
});

const project = (title, extra = {}) => JSON.stringify({
  es: { title, year: 2025, place: 'Lanzarote', images: [`https://pub-x.r2.dev/${title}.jpg`], description: `Sobre ${title}`, ...extra.es },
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
  // Only site.json: the collection directories stay missing unless a test writes them.
  await mkdir(join(root, 'content'));
  await writeFile(join(root, 'content/site.json'), siteJson());
  return root;
}

async function content(directory, { artists = {}, murals = {}, projects = {}, site = siteJson() }) {
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, 'site.json'), site);
  for (const [folder, files] of [['artists', artists], ['murals', murals], ['projects', projects]]) {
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

/** Titles of the festival collection: "NN" number followed by the mural title. */
const collection = html => elements(elements(html, 'ul', 'murals')[0] ?? {}, 'h3').map(text);

const attr = (node, name) => node.attrs.find(a => a.name === name)?.value;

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
  assert.match(bundle, /mural-placement/);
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

  const festival = await page(root, 'es/festival');
  assert.deepEqual(items(festival, 'artists'), ['Bea', hostile].sort((a, b) => a.localeCompare(b, 'es')));
  assert.deepEqual(collection(festival), ['01Dos', '02Uno']);
  assert.deepEqual(elements(festival, 'code').map(text), ['a'.repeat(40)]);

  assert.deepEqual(items(await page(root, 'es/murals/m1'), 'artists'), [hostile, 'Bea']);
  // Artist pages show their murals in the same carousel as the festival, keeping the collection numbers.
  assert.deepEqual(collection(await page(root, 'en/artists/a2')), ['01Dos', '02Uno']);
  assert.deepEqual(collection(await page(root, 'en/artists/a1')), ['02Uno']);
});

test('artist pages list only their own media; mural media stays on the mural page', async t => {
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
  assert.deepEqual(sources(a, 'images', 'img'), [url('a-own.jpg'), url('shared.jpg')]);
  assert.deepEqual(sources(a, 'videos', 'video'), []);
  // Audio is short, so it sits in the summary under the name instead of a section of its own.
  assert.deepEqual(elements(a, 'section', 'audios'), []);
  assert.deepEqual(elements(elements(a, 'div', 'artist-summary')[0], 'audio').map(node => attr(node, 'src')), [url('a.mp3')]);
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
  assert.deepEqual(elements(await page(root, 'en/festival'), 'p', 'dialog-description').map(text), ['Descripción']);
  assert.deepEqual(elements(await page(root, 'es/festival'), 'h2', 'display').map(text), ['Una isla.\nMuchas\nhistorias.', 'En los muros.', 'Quién pinta.']);
});

test('festival map has a preview and a dialog per mural, and loads Leaflet only when the map is reached', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    artists: { 'a.json': artist('<Ana>'), 'b.json': artist('Bea') },
    murals: { 'm1.json': mural('Uno', ['a', 'b'], { es: { position: { x: 0.25, y: 0.75 } } }) },
  });
  build(root);

  const festival = await page(root, 'en/festival');
  assert.deepEqual(elements(elements(festival, 'nav', 'festival-nav')[0], 'a').map(node => attr(node, 'href')), ['#map', '#murals', '#artists']);

  const [preview, ...rest] = elements(elements(festival, 'section').find(node => attr(node, 'id') === 'map'), 'article', 'map-preview');
  assert.equal(rest.length, 0);
  assert.deepEqual([attr(preview, 'data-x'), attr(preview, 'data-y'), attr(preview, 'data-number')], ['0.25', '0.75', '01']);
  assert.equal(attr(preview, 'hidden'), undefined, 'no mural is selected: each card is popover content');
  assert.deepEqual(elements(festival, 'p', 'map-count').map(node => text(node).replace(/\s+/g, ' ').trim()), ['Showing 01 of 01 Murals']);

  // Every trigger is a real link to the mural page, so it still works without JavaScript.
  const triggers = elements(festival, 'a').filter(node => attr(node, 'data-open-mural') === 'm1');
  assert.ok(triggers.length >= 3);
  for (const node of triggers) assert.equal(attr(node, 'href'), '/en/murals/m1/');

  const [dialog, ...others] = elements(festival, 'dialog', 'mural-dialog');
  assert.equal(others.length, 0);
  assert.equal(attr(dialog, 'id'), 'mural-m1');
  assert.deepEqual(elements(dialog, 'a').map(node => [attr(node, 'href'), text(node)]), [
    ['/en/artists/a/', '<Ana>'],
    ['/en/artists/b/', 'Bea'],
    ['/en/murals/m1/', 'View full page ↗'],
    ['https://www.google.com/maps/search/?api=1&query=39.47,-0.37', 'View on Google Maps ↗'],
  ]);
  assert.match(text(dialog), /2020/);

  // The page's entry scripts stay small; Leaflet sits in a chunk one of them imports on demand.
  const sources = elements(festival, 'script').map(node => attr(node, 'src')).filter(Boolean);
  assert.ok(sources.length >= 1);
  const asset = name => readFile(join(root, 'dist/_astro', name), 'utf8');
  const entries = await Promise.all(sources.map(source => readFile(join(root, 'dist', source), 'utf8')));
  for (const entry of entries) assert.ok(!entry.includes('leaflet-container'), 'Leaflet is not in an entry script');
  const lazy = entries.flatMap(entry => [...entry.matchAll(/import\(["'`]\.\/([\w.-]+\.js)["'`]\)/g)].map(match => match[1]));
  assert.equal(lazy.length, 1);
  const mapChunk = await asset(lazy[0]);
  assert.ok(mapChunk.includes('data-map-canvas'));
  const leaflet = await Promise.all([...mapChunk.matchAll(/from["'`]\.\/([\w.-]+\.js)["'`]/g)].map(match => asset(match[1])));
  assert.ok(leaflet.some(code => code.includes('leaflet-container')), 'the lazy chunk brings Leaflet');

  // Detail pages never load Leaflet; mural pages ship no JavaScript at all (artist pages need it for their carousel).
  assert.equal(elements(await page(root, 'en/murals/m1'), 'script').length, 0);
  for (const path of ['en/murals/m1', 'en/artists/a']) {
    const html = await page(root, path);
    for (const node of elements(html, 'script').filter(node => attr(node, 'src'))) {
      assert.ok(!(await readFile(join(root, 'dist', attr(node, 'src')), 'utf8')).match(/leaflet-container|import\(/), path);
    }
    for (const node of elements(html, 'link').filter(node => attr(node, 'rel') === 'stylesheet')) {
      assert.ok(!(await readFile(join(root, 'dist', attr(node, 'href')), 'utf8')).includes('.leaflet-'), path);
    }
  }
});

test('festival map offers year and artist filters, hidden until the map loads', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    artists: { 'a.json': artist('Zoe'), 'b.json': artist('Ana') },
    murals: {
      'm1.json': mural('Uno', ['a', 'b'], { es: { year: 2019 } }),
      'm2.json': mural('Dos', ['a'], { es: { year: 2023 } }),
      'm3.json': mural('Tres', ['b'], { es: { year: 2019 } }),
    },
  });
  build(root);

  const festival = await page(root, 'en/festival');
  const [form] = elements(festival, 'form', 'map-filters');
  assert.ok(form);
  assert.notEqual(attr(form, 'hidden'), undefined, 'filters need JavaScript');
  const options = name => elements(elements(form, 'select').find(node => attr(node, 'name') === name), 'option')
    .map(node => [attr(node, 'value'), text(node)]);
  assert.deepEqual(options('year'), [['', 'All'], ['2023', '2023'], ['2019', '2019']]);
  assert.deepEqual(options('artist'), [['', 'All'], ['b', 'Ana'], ['a', 'Zoe']]);

  const previews = elements(festival, 'article', 'map-preview').map(node => [attr(node, 'data-year'), attr(node, 'data-artists')]);
  assert.deepEqual(previews.sort(), [['2019', 'a b'], ['2019', 'b'], ['2023', 'a']]);
});

test('build supports missing and empty collection directories', async t => {
  const root = await fixture(t);
  build(root);
  assert.match(await page(root, 'es/festival'), /Todavía no hay murales\.[\s\S]*Todavía no hay artistas\./);
  await content(join(root, 'content'), {});
  for (const file of ['README.md', '.gitkeep']) await writeFile(join(root, 'content/artists', file), 'not JSON');
  build(root);
  assert.match(await page(root, 'en/festival'), /No murals yet\.[\s\S]*No artists yet\./);
});

test('build uses external content through absolute and relative paths without falling back to local content', async t => {
  const root = await fixture(t);
  const external = join(await temporaryDirectory(t), 'content #1');
  await content(join(root, 'content'), { artists: { 'local.json': artist('local only') } });
  await content(external, { artists: { 'ext.json': artist('test <external>') } });

  for (const directory of [external, relative(root, external)]) {
    build(root, directory);
    const html = await page(root, 'es/festival');
    assert.deepEqual(items(html, 'artists'), ['test <external>']);
    assert.ok(!html.includes('local only'));
  }
  build(root);
  assert.deepEqual(items(await page(root, 'es/festival'), 'artists'), ['local only']);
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
  await writeFile(join(external, 'murals/m.json'), mural('M', ['a'], { es: { position: { x: 0, y: 1 } } }));
  build(root, external);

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
    { position: undefined },
    { position: null },
    { position: { x: 1.1, y: 0 } },
    { position: { x: 0.5, y: -0.1 } },
    { position: { x: 0.5 } },
    { position: { x: '0.5', y: 0.5 } },
  ]) {
    await writeFile(join(external, 'murals/m.json'), mural('M', ['a'], { es }));
    assert.throws(() => build(root, external), undefined, JSON.stringify(es));
  }
});

test('build rejects projects without images, team members without a photo and repeated edition years', async t => {
  const root = await fixture(t);
  const external = await temporaryDirectory(t);
  const project = images => JSON.stringify({ es: { title: 'P', year: 2025, place: 'Lanzarote', images, description: 'D' } });
  const site = team => JSON.stringify({ es: { team, association: { name: 'A', cif: 'G1' }, email: 'a@example.com' } });
  const edition = JSON.stringify({ es: { year: 2026 } });
  await mkdir(join(external, 'projects'), { recursive: true });
  await mkdir(join(external, 'editions'), { recursive: true });
  await writeFile(join(external, 'projects/p.json'), project(['https://example.com/p.jpg']));
  await writeFile(join(external, 'site.json'), site([{ name: 'Ana', role: 'Coordinación', photo: 'https://example.com/a.jpg' }]));
  await writeFile(join(external, 'editions/2026.json'), edition);
  build(root, external);

  await writeFile(join(external, 'projects/p.json'), project([]));
  assert.throws(() => build(root, external), /Project must have at least one image/);
  await writeFile(join(external, 'projects/p.json'), project(['https://example.com/p.jpg']));

  await writeFile(join(external, 'site.json'), site([{ name: 'Ana', role: 'Coordinación' }]));
  assert.throws(() => build(root, external), /Team member must have a photo/);
  await writeFile(join(external, 'site.json'), site([]));

  await writeFile(join(external, 'editions/copy.json'), edition);
  assert.throws(() => build(root, external), /Editions \S+ and \S+ share the year 2026/);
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
  assert.deepEqual(items(await page(root, 'es/festival'), 'artists'), ['Álvaro', 'ana', 'Zoe']);
  await assert.rejects(stat(join(root, 'dist/es/artists/old')), { code: 'ENOENT' });
  await rm(join(b, 'artists'), { recursive: true });
  for (const directory of [b, undefined]) {
    build(root, directory);
    const html = await page(root, 'es/festival');
    assert.deepEqual(items(html, 'artists'), []);
    assert.match(html, /Todavía no hay artistas\./);
  }
});

test('every page has the main nav, marking its section, and the footer with the socials and the association', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), { artists: { 'a.json': artist('A') }, murals: { 'm.json': mural('M', ['a']) } });
  build(root);

  const titles = {
    es: { '': 'Colectivo Desidia', festival: 'Festival Desidia', projects: 'Proyectos', about: 'Sobre nosotras', contact: 'Contacto' },
    en: { '': 'Desidia Collective', festival: 'Desidia Festival', projects: 'Projects', about: 'About us', contact: 'Contact' },
  };
  for (const [lang, pages] of Object.entries(titles)) {
    for (const [section, heading] of Object.entries(pages)) {
      const html = await page(root, `${lang}/${section}`);
      assert.match(text(elements(html, 'title')[0]), new RegExp(heading), `${lang}/${section}`);
      const [h1] = elements(html, 'h1');
      assert.equal(section === 'festival' ? attr(elements(h1, 'img')[0], 'alt') : text(h1), heading, `${lang}/${section}`);
    }
  }

  const nav = async path => elements(elements(await page(root, path), 'nav', 'site-nav')[0], 'a')
    .map(node => [attr(node, 'href'), text(node), attr(node, 'aria-current')]);
  const links = (current, value) => [
    ['/en/festival/', 'Desidia Festival'],
    ['/en/projects/', 'Projects'],
    ['/en/about/', 'About us'],
    ['/en/contact/', 'Contact'],
  ].map(([href, label]) => [href, label, href === `/en/${current}/` ? value : undefined]);
  assert.deepEqual(await nav('en'), [...links(), ['/es/', 'Español', undefined]]);
  assert.deepEqual(await nav('en/projects'), [...links('projects', 'page'), ['/es/projects/', 'Español', undefined]]);
  assert.deepEqual(await nav('en/festival'), [...links('festival', 'page'), ['/es/festival/', 'Español', undefined]]);
  // Murals and artists belong to the festival without being its page.
  assert.deepEqual(await nav('en/murals/m'), [...links('festival', 'true'), ['/es/murals/m/', 'Español', undefined]]);
  assert.deepEqual(await nav('en/artists/a'), [...links('festival', 'true'), ['/es/artists/a/', 'Español', undefined]]);

  for (const path of ['es', 'en/contact', 'es/festival', 'en/murals/m', 'es/artists/a']) {
    const html = await page(root, path);
    assert.equal(attr(elements(html, 'a', 'wordmark')[0], 'href'), `/${path.slice(0, 2)}/`, path);
    const [footer] = elements(html, 'footer', 'site-footer');
    assert.deepEqual(elements(footer, 'a').map(node => [attr(node, 'href'), attr(node, 'target'), attr(node, 'rel')]), [
      'https://www.instagram.com/desidiamural/',
      'https://www.facebook.com/profile.php?id=61562414491451',
      'https://www.tiktok.com/@desidiamural',
      'https://www.youtube.com/@desidiamural',
    ].map(url => [url, '_blank', 'noopener']), path);
    assert.match(text(footer), new RegExp(`Asociación Cultural Desidia\\s*© ${new Date().getFullYear()}`), path);
  }
});

test('home carousel shows the festival, then the open call, then the projects by order, each with its link', async t => {
  const root = await fixture(t);
  const pdf = 'https://pub-x.r2.dev/bases.pdf';
  const call = extra => ({ title: 'Convocatoria 2026', image: 'https://pub-x.r2.dev/call.jpg', ...extra });
  const site = callFields => siteJson({
    es: { festival_image: 'https://pub-x.r2.dev/festival.jpg', festival_description: 'El festival', bio_short: 'Bio corta', call: call(callFields) },
    en: { bio_short: '', call: { title: 'Open call 2026' } },
  });
  await content(join(root, 'content'), {
    projects: {
      'p1.json': project('Segundo', { es: { order: 2 } }),
      'p2.json': project('Primero', { es: { order: 1 }, en: { title: 'First' } }),
      'p3.json': project('Sin orden', { es: { year: 2020 } }),
    },
    site: site({ active: true, file: pdf, url: 'https://example.com/call' }),
  });
  build(root);

  const slides = html => elements(html, 'li', 'slide').map(node => {
    const [link] = elements(node, 'a', 'slide-link');
    const [img] = elements(node, 'img');
    return { kind: attr(node, 'data-slide'), title: text(elements(node, 'h2')[0]), href: attr(link, 'href'),
      target: attr(link, 'target'), rel: attr(link, 'rel'), download: attr(link, 'download'), alt: attr(img, 'alt') };
  });
  const home = await page(root, 'en');
  assert.deepEqual(slides(home).map(({ kind, title, href }) => [kind, title, href]), [
    ['festival', 'Desidia Festival', '/en/festival/'],
    ['call', 'Open call 2026', pdf],
    ['project', 'First', '/en/projects/#p2'],
    ['project', 'Segundo', '/en/projects/#p1'],
    ['project', 'Sin orden', '/en/projects/#p3'],
  ]);
  for (const slide of slides(home)) assert.ok(slide.alt, `${slide.title} image has alt text`);
  const [pdfSlide] = slides(home).filter(({ kind }) => kind === 'call');
  assert.deepEqual([pdfSlide.download, pdfSlide.target], ['', undefined], 'the PDF downloads in place');

  // The carousel is labelled and its controls are buttons with a name.
  const [carousel] = elements(home, 'div', 'carousel');
  assert.equal(attr(carousel, 'aria-label'), 'Featured');
  assert.deepEqual(elements(carousel, 'button').map(text).map(label => label.replace(/[‹›]/g, '').trim()), ['Prev', 'Next']);

  // Home blocks: the short bio (falling back to Spanish), the definition and the contact.
  assert.deepEqual(elements(home, 'p', 'bio-text').map(text), ['Bio corta']);
  assert.match(text(elements(home, 'p', 'definition')[0]).replace(/\s+/g, ' '), /Desidia\. From Latin desidia\. n\. Neglect, lack of care\./);
  assert.match(text(elements(await page(root, 'es'), 'p', 'definition')[0]).replace(/\s+/g, ' '), /Desidia\. Del lat\. desidia\. f\. Negligencia, falta de cuidado\./);
  const [contact] = elements(home, 'section', 'home-contact');
  assert.deepEqual(elements(contact, 'a').map(node => attr(node, 'href')).at(-1), '/en/contact/');
  assert.equal(elements(contact, 'a').length, 5, 'the four socials and the contact page');

  await writeFile(join(root, 'content/site.json'), site({ active: true, url: 'https://example.com/call' }));
  build(root);
  const [urlSlide] = slides(await page(root, 'es')).filter(({ kind }) => kind === 'call');
  assert.deepEqual([urlSlide.href, urlSlide.target, urlSlide.rel, urlSlide.download], ['https://example.com/call', '_blank', 'noopener', undefined]);

  await writeFile(join(root, 'content/site.json'), site({ active: false, file: pdf }));
  build(root);
  assert.deepEqual(slides(await page(root, 'es')).map(({ kind }) => kind), ['festival', 'project', 'project', 'project']);
});

test('projects page has one card per project, in order, with an anchor, its images and no empty credits', async t => {
  const root = await fixture(t);
  const images = ['https://pub-x.r2.dev/a.jpg', 'https://pub-x.r2.dev/b.jpg'];
  await content(join(root, 'content'), {
    projects: {
      'p1.json': project('Taller', { es: { order: 2, place: 'El Hierro', credits: 'Cabildo' }, en: { title: 'Workshop', credits: '' } }),
      'p2.json': project('Mural', { es: { order: 1, year: 2020, images, description: 'Uno\n\nDos' } }),
    },
    site: siteJson({ es: { projects_description: 'Desarrollamos proyectos.' } }),
  });
  build(root);

  const html = await page(root, 'en/projects');
  assert.deepEqual(elements(html, 'p', 'intro').map(text), ['Desarrollamos proyectos.']);
  const cards = elements(html, 'article', 'project-card');
  assert.deepEqual(cards.map(node => attr(node, 'id')), ['p2', 'p1']);
  const [mural, workshop] = cards;
  assert.deepEqual(elements(mural, 'h2').map(text), ['Mural']);
  assert.deepEqual(elements(workshop, 'h2').map(text), ['Workshop']);
  assert.match(text(elements(workshop, 'p', 'project-meta')[0]), /2025 · El Hierro/);
  // Credits fall back to Spanish; a project without credits has no credits line.
  assert.match(text(elements(workshop, 'p', 'project-credits')[0]), /Credits:\s+Cabildo/);
  assert.deepEqual(elements(mural, 'p', 'project-credits'), []);
  assert.deepEqual(elements(elements(mural, 'div', 'project-description')[0], 'p').map(text), ['Uno', 'Dos']);
  // Several images go in a mini carousel; a single one does not.
  assert.equal(elements(mural, 'div', 'carousel').length, 1);
  assert.deepEqual(elements(mural, 'img').map(node => attr(node, 'src')), images);
  assert.equal(elements(workshop, 'div', 'carousel').length, 0);
  for (const node of elements(html, 'article').flatMap(card => elements(card, 'img'))) assert.ok(attr(node, 'alt'));
});

test('about page shows the long bio, the permanent team and the goals from site', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    site: siteJson({
      es: {
        bio_long: 'Uno.\n\nDos.\n\nTres.\n\nCuatro.',
        objectives: 'Objetivos del colectivo.',
        team: [
          { name: 'Ana', role: 'Coordinación', photo: 'https://pub-x.r2.dev/ana.jpg' },
          { name: 'Bea', role: 'Producción', photo: 'https://pub-x.r2.dev/bea.jpg' },
        ],
      },
      en: { team: [{ role: 'Coordination' }, { role: '' }] },
    }),
  });
  build(root);

  const html = await page(root, 'en/about');
  assert.deepEqual(elements(elements(html, 'div', 'about-bio')[0], 'p').map(text), ['Uno.', 'Dos.', 'Tres.', 'Cuatro.']);
  const team = elements(html, 'li', 'team-member');
  assert.deepEqual(team.map(node => [attr(elements(node, 'img')[0], 'alt'), text(elements(node, 'p', 'team-role')[0])]),
    [['Ana', 'Coordination'], ['Bea', 'Producción']]);
  assert.deepEqual(elements(elements(html, 'section', 'about-objectives')[0], 'p').map(text), ['Objetivos del colectivo.']);

  // Without a team the section is not rendered.
  await writeFile(join(root, 'content/site.json'), siteJson({ es: { bio_long: 'Uno.' } }));
  build(root);
  assert.deepEqual(elements(await page(root, 'es/about'), 'section', 'about-team'), []);
});

test('contact page and footer read the association, email and socials from site', async t => {
  const root = await fixture(t);
  await content(join(root, 'content'), {
    site: siteJson({ es: {
      email: 'colectivo@example.com',
      association: { name: 'Asociación Prueba', cif: 'G123' },
      socials: [{ platform: 'Mastodon', url: 'https://example.social/@desidia' }],
    } }),
  });
  build(root);

  const html = await page(root, 'es/contact');
  const [main] = elements(html, 'main');
  assert.deepEqual(elements(main, 'a', 'contact-email').map(node => [attr(node, 'href'), text(node)]),
    [['mailto:colectivo@example.com', 'colectivo@example.com']]);
  assert.match(text(main), /Asociación Prueba\s*CIF G123/);
  for (const path of ['es/contact', 'en']) {
    const links = elements(await page(root, path), 'ul', 'socials').flatMap(list => elements(list, 'a'))
      .map(node => [attr(node, 'href'), attr(node, 'target'), attr(node, 'rel')]);
    assert.ok(links.length >= 2, path);
    for (const link of links) assert.deepEqual(link, ['https://example.social/@desidia', '_blank', 'noopener'], path);
  }
  const [footer] = elements(html, 'footer', 'site-footer');
  assert.match(text(footer), /Asociación Prueba/);
  assert.deepEqual(elements(footer, 'a').map(node => attr(node, 'href')), ['https://example.social/@desidia']);
});

test('no page of the real content publishes a phone number', async t => {
  const root = await fixture(t);
  build(root, fileURLToPath(new URL('../content/', import.meta.url)));
  const pages = [];
  const visit = async directory => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.name.endsWith('.html')) pages.push(path);
    }
  };
  await visit(join(root, 'dist'));
  assert.ok(pages.length > 10);

  // Spanish numbers (9 digits from 6–9, optionally +34 and grouped) and international ones, plus tel: links.
  const phone = /(?:\+\d{1,3}[\s.-]?)?\b[6-9]\d{2}(?:[\s.-]?\d{2,3}){2,3}\b|\+\d{1,3}(?:[\s.-]?\d{2,4}){3,}/;
  const visible = node => node.nodeName === '#text' ? node.value
    : ['script', 'style'].includes(node.tagName) ? '' : (node.childNodes ?? []).map(visible).join(' ');
  for (const path of pages) {
    const html = await readFile(path, 'utf8');
    const document = parse(html);
    assert.doesNotMatch(visible(document), phone, relative(root, path));
    assert.ok(!elements(document, 'a').some(node => attr(node, 'href')?.startsWith('tel:')), relative(root, path));
  }
});

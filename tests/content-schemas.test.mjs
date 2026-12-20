import assert from 'node:assert/strict';
import test from 'node:test';
import { callLink, siteSchema } from '../src/collective/domain.ts';
import { editionCatalog, editionCover, editionSchema, editionSegments, latestEdition, listEditions, minimalEdition, programByDate } from '../src/edition/domain.ts';
import { muralSchema } from '../src/mural/domain.ts';
import { compareProjects, projectSchema } from '../src/project/domain.ts';

const url = 'https://example.com/a.jpg';
const pdf = 'https://example.com/a.pdf';

/** Messages of the issues that make `schema` reject `input`. */
function errors(schema, input) {
  const result = schema.safeParse(input);
  assert.equal(result.success, false, 'expected the input to be rejected');
  return result.error.issues.map(({ message }) => message);
}

const site = (es = {}, en) => ({
  es: { association: { name: 'Asociación Cultural Desidia', cif: 'G72459126' }, email: 'hola@example.com', ...es },
  ...(en && { en }),
});

test('site pairs translated texts and team roles, falling back to empty English', () => {
  const data = siteSchema.parse(site(
    {
      bio_short: 'Bio',
      objectives: 'Objetivos',
      team: [{ name: 'Ana', role: 'Coordinación', photo: url }, { name: 'Bea', role: 'Diseño', photo: url }],
      socials: [{ platform: 'Instagram', url: 'https://instagram.com/desidia' }],
    },
    { bio_short: 'Short bio', objectives: '', team: [{ role: 'Coordination' }] },
  ));
  assert.deepEqual(data.bio_short, { es: 'Bio', en: 'Short bio' });
  assert.deepEqual(data.objectives, { es: 'Objetivos', en: undefined });
  assert.deepEqual(data.team.map(({ role }) => role), [{ es: 'Coordinación', en: 'Coordination' }, { es: 'Diseño', en: undefined }]);
  assert.equal(data.socials.length, 1);
  assert.equal(data.call, undefined);
});

test('site accepts no English and no optional lists', () => {
  const data = siteSchema.parse(site());
  assert.deepEqual(data.team, []);
  assert.deepEqual(data.socials, []);
  assert.deepEqual(data.bio_long, { es: undefined, en: undefined });
});

test('site rejects a team member without a photo, with a clear message', () => {
  for (const photo of [undefined, '', null]) {
    assert.ok(errors(siteSchema, site({ team: [{ name: 'Ana', role: 'Coordinación', photo }] })).includes('Team member must have a photo'));
  }
});

test('site rejects an invalid email, a missing association and unsafe links', () => {
  assert.ok(errors(siteSchema, site({ email: 'not-an-email' })).includes('The contact email must be a valid address'));
  assert.equal(siteSchema.safeParse({ es: { email: 'a@b.co' } }).success, false);
  assert.equal(siteSchema.safeParse(site({ socials: [{ platform: 'X', url: 'javascript:alert(1)' }] })).success, false);
  assert.equal(siteSchema.safeParse(site({ call: { title: 'C', active: true, url: 'javascript:alert(1)' } })).success, false);
});

test('the open call links to the PDF over the URL, and to nothing when inactive or empty', () => {
  const call = (fields) => siteSchema.parse(site({ call: { title: 'Convocatoria', ...fields } })).call;
  assert.deepEqual(callLink(call({ active: true, file: pdf, url })), { kind: 'file', href: pdf });
  assert.deepEqual(callLink(call({ active: true, file: '', url })), { kind: 'url', href: url });
  assert.equal(callLink(call({ active: true, file: '', url: '' })), undefined);
  assert.equal(callLink(call({ active: false, file: pdf, url })), undefined);
  assert.equal(callLink(call({ file: pdf })), undefined, 'a call is inactive unless activated');
  assert.equal(callLink(undefined), undefined);
});

const project = (es = {}, en) => ({
  es: { title: 'Mural', year: 2025, place: 'Lanzarote', images: [url], description: 'Descripción', ...es },
  ...(en && { en }),
});

test('project localizes title, credits and description and keeps the rest untranslated', () => {
  const data = projectSchema.parse(project({ credits: 'Colectivo Desidia', order: 2 }, { title: 'Mural EN', credits: '' }));
  assert.deepEqual(data.title, { es: 'Mural', en: 'Mural EN' });
  assert.deepEqual(data.credits, { es: 'Colectivo Desidia', en: undefined });
  assert.deepEqual(data.description, { es: 'Descripción', en: undefined });
  assert.equal(data.order, 2);
  assert.equal(projectSchema.parse(project()).order, undefined);
});

test('project rejects missing or empty images, with a clear message', () => {
  for (const images of [undefined, null, []]) {
    assert.ok(errors(projectSchema, project({ images })).includes('Project must have at least one image'));
  }
  assert.equal(projectSchema.safeParse(project({ images: ['not a url'] })).success, false);
});

test('project rejects a missing title, place, description or a non-integer year', () => {
  for (const field of ['title', 'place', 'description']) {
    assert.equal(projectSchema.safeParse(project({ [field]: ' ' })).success, false, field);
  }
  assert.equal(projectSchema.safeParse(project({ year: 2025.5 })).success, false);
});

test('projects sort by order, then newest year first, with unset order last', () => {
  const projects = [
    { id: 'unset-old', order: undefined, year: 2020 },
    { id: 'second', order: 2, year: 2026 },
    { id: 'first-old', order: 1, year: 2020 },
    { id: 'unset-new', order: undefined, year: 2024 },
    { id: 'first-new', order: 1, year: 2025 },
  ];
  assert.deepEqual(projects.sort(compareProjects).map(({ id }) => id), ['first-new', 'first-old', 'second', 'unset-new', 'unset-old']);
});

test('edition with only its year is valid and empty', () => {
  assert.deepEqual(editionSchema.parse({ es: { year: 2026 } }), minimalEdition(2026));
});

test('edition pairs translated roles and activities by position', () => {
  const data = editionSchema.parse({
    es: {
      year: 2025,
      identity: { images: [url], text: 'Identidad' },
      team: [{ name: 'Ana', role: 'Producción' }],
      program: [{ date: '2025-05-10', time: '18:30', title: 'Inauguración', place: 'Argana', description: '' }],
      program_pdf: pdf,
      sponsors: [{ name: 'Cabildo', logo: url, url: '' }],
    },
    en: { identity: { text: 'Identity' }, team: [{ role: 'Production' }], program: [{ title: 'Opening' }] },
  });
  assert.deepEqual(data.identity, { images: [url], text: { es: 'Identidad', en: 'Identity' } });
  assert.deepEqual(data.team, [{ name: 'Ana', role: { es: 'Producción', en: 'Production' } }]);
  assert.deepEqual(data.program, [{
    date: '2025-05-10', time: '18:30', place: 'Argana',
    title: { es: 'Inauguración', en: 'Opening' }, description: { es: undefined, en: undefined },
  }]);
  assert.equal(data.program_pdf, pdf);
  assert.deepEqual(data.sponsors, [{ name: 'Cabildo', logo: url, url: undefined }]);
});

test('edition rejects malformed activities and sponsors without a logo', () => {
  const edition = (es) => ({ es: { year: 2025, ...es } });
  const activity = { date: '2025-05-10', title: 'Charla' };
  assert.equal(editionSchema.safeParse(edition({ program: [activity] })).success, true, 'time is optional');
  assert.equal(editionSchema.safeParse(edition({ program: [{ ...activity, date: '10/05/2025' }] })).success, false);
  assert.equal(editionSchema.safeParse(edition({ program: [{ ...activity, time: '25:00' }] })).success, false);
  assert.equal(editionSchema.safeParse(edition({ program: [{ ...activity, title: '' }] })).success, false);
  assert.ok(errors(editionSchema, edition({ sponsors: [{ name: 'Cabildo' }] })).includes('Sponsor must have a logo'));
  assert.equal(editionSchema.safeParse({ es: { year: '2025' } }).success, false);
});

test('editions join entry years and mural years, newest first, with minimal editions for murals only', () => {
  const full = { ...minimalEdition(2026), program_pdf: pdf };
  const editions = listEditions([{ id: '2026', data: full }], [2024, 2025, 2024, 2026]);
  assert.deepEqual(editions.map(({ year }) => year), [2026, 2025, 2024]);
  assert.equal(editions[0], full);
  assert.deepEqual(editions[1], minimalEdition(2025));
  assert.deepEqual(listEditions([], []), []);
});

test('two editions with the same year are rejected', () => {
  assert.throws(
    () => listEditions([{ id: '2026', data: minimalEdition(2026) }, { id: 'copy', data: minimalEdition(2026) }], []),
    /Editions 2026 and copy share the year 2026/,
  );
});

test('the latest edition is the one with the highest year', () => {
  assert.equal(latestEdition([minimalEdition(2024), minimalEdition(2027), minimalEdition(2025)]).year, 2027);
  assert.equal(latestEdition([]), undefined);
});

test('every edition, the latest too, lives at /festival/[year]/', () => {
  const editions = listEditions([{ id: '2026', data: minimalEdition(2026) }, { id: '2027', data: minimalEdition(2027) }], [2025]);
  assert.deepEqual(editions.map((edition) => editionSegments(edition)), [['festival', '2027'], ['festival', '2026'], ['festival', '2025']]);
});

test("an edition's cover is its identity image, else the first mural image of its year, else none", () => {
  const murals = [
    { year: 2025, images: [] },
    { year: 2024, images: [{ url: 'old.jpg' }] },
    { year: 2025, images: [{ url: 'first.jpg' }, { url: 'second.jpg' }] },
  ];
  const withIdentity = { ...minimalEdition(2025), identity: { images: ['poster.jpg'], text: { es: undefined, en: undefined } } };
  assert.equal(editionCover(withIdentity, murals), 'poster.jpg');
  assert.equal(editionCover(minimalEdition(2025), murals), 'first.jpg');
  assert.equal(editionCover(minimalEdition(2026), murals), undefined);
});

test('an edition keeps the murals of its year and the artists with a mural that year', () => {
  const murals = [{ id: 'a', year: 2025 }, { id: 'b', year: 2024 }, { id: 'c', year: 2025 }];
  const artists = [
    { id: 'both', murals: [{ year: 2024 }, { year: 2025 }] },
    { id: 'old', murals: [{ year: 2024 }] },
    { id: 'none', murals: [] },
  ];
  const edition = editionCatalog({ murals, artists }, 2025);
  assert.deepEqual(edition.murals.map(({ id }) => id), ['a', 'c']);
  assert.deepEqual(edition.artists.map(({ id }) => id), ['both']);
  assert.deepEqual(editionCatalog({ murals, artists }, 2026), { murals: [], artists: [] });
});

test('program activities are sorted by date and then time, untimed ones first on their day', () => {
  const activity = (date, time, title) => ({ date, time, title: { es: title }, description: {} });
  const sorted = programByDate([
    activity('2025-05-11', '10:00', 'D'),
    activity('2025-05-10', '18:30', 'C'),
    activity('2025-05-10', '09:00', 'B'),
    activity('2025-05-10', undefined, 'A'),
  ]);
  assert.deepEqual(sorted.map(({ title }) => title.es), ['A', 'B', 'C', 'D']);
});

test('murals validate with and without LSE videos', () => {
  const mural = (es) => ({
    es: { title: 'M', year: 2025, location: { address: 'C', lat: 0, lng: 0 }, position: { x: 0, y: 0 }, artists: ['a'], ...es },
  });
  assert.deepEqual(muralSchema.parse(mural()).lse_videos, []);
  assert.deepEqual(muralSchema.parse(mural({ lse_videos: [{ url, featured_artists: ['a'] }] })).lse_videos, [{ url, featured_artists: ['a'] }]);
});

test('the initial content validates: site texts, the six projects in order and the 2025 and 2026 editions', async () => {
  const { readFile, readdir } = await import('node:fs/promises');
  const read = async (path) => JSON.parse(await readFile(new URL(`../content/${path}`, import.meta.url), 'utf8'));
  const folder = async (name) => Promise.all((await readdir(new URL(`../content/${name}/`, import.meta.url))).map((file) => read(`${name}/${file}`)));

  const data = siteSchema.parse(await read('site.json'));
  assert.equal(data.bio_long.es.split('\n\n').length, 4);
  assert.equal(data.bio_long.en.split('\n\n').length, 4);
  assert.equal(data.association.cif, 'G72459126');
  assert.equal(data.socials.length, 4);
  assert.equal(callLink(data.call)?.kind, 'file', 'the 2027 call is published with its PDF');

  const projects = (await folder('projects')).map((entry) => projectSchema.parse(entry)).sort(compareProjects);
  assert.equal(projects.length, 6);
  assert.match(projects[0].title.es, /E-lección\/Entorno/);
  assert.match(projects[5].title.es, /InfluenSERs/);
  for (const { title } of projects) assert.ok(title.en, `${title.es} has an English title`);

  assert.deepEqual((await folder('editions')).map((entry) => editionSchema.parse(entry).year).sort(), [2025, 2026]);
});

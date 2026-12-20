import assert from 'node:assert/strict';
import test from 'node:test';
import { pendingContent, PROVISIONAL_EMAIL } from '../scripts/launch-check.mjs';

const site = es => ({ file: 'site.json', data: { es: { festival_image: 'https://example.com/f.jpg', team: [{ name: 'Ana' }], ...es } } });

test('launch check: finds lorem ipsum, the provisional email and photos shared between projects, with their field', () => {
  const copy = 'https://example.com/copy.jpg';
  const pending = pendingContent([
    site({ objectives: 'Lorem ipsum dolor sit amet', email: PROVISIONAL_EMAIL }),
    { file: 'projects/p.json', data: { es: { images: ['https://example.com/real.jpg', copy] }, en: { description: 'lorem ipsum' } } },
    { file: 'projects/q.json', data: { es: { images: [copy] } } },
    // A mural may show the same photo as a project: only projects are compared.
    { file: 'murals/m.json', data: { es: { images: [{ url: 'https://example.com/real.jpg' }] } } },
  ]);
  assert.deepEqual(pending, [
    { file: 'site.json', field: 'es.objectives', problem: 'lorem ipsum' },
    { file: 'site.json', field: 'es.email', problem: 'email provisional' },
    { file: 'projects/p.json', field: 'es.images.1', problem: 'foto repetida en 2 proyectos' },
    { file: 'projects/p.json', field: 'en.description', problem: 'lorem ipsum' },
    { file: 'projects/q.json', field: 'es.images.0', problem: 'foto repetida en 2 proyectos' },
  ]);
});

test('launch check: a site without the festival image or the permanent team is pending', () => {
  assert.deepEqual(pendingContent([site({ festival_image: '', team: [] })]).map(item => item.field), ['es.festival_image', 'es.team']);
  assert.deepEqual(pendingContent([site({ email: 'hola@desidia.org' })]), []);
});

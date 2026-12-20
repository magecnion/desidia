import assert from 'node:assert/strict';
import test from 'node:test';
import { homeSlides } from '../src/home/slides.ts';
import { paragraphs } from '../src/text.ts';

const project = (id, image = `https://example.com/${id}.jpg`) => ({ id, title: { es: id }, images: [image, 'https://example.com/other.jpg'] });
const site = call => ({ festival_description: { es: 'Festival' }, festival_image: 'https://example.com/f.jpg', call });
const call = extra => ({ title: { es: 'Convocatoria' }, text: {}, active: true, ...extra });

test('home slides: festival first, then the call, then the projects in the given order with their first image', () => {
  const slides = homeSlides(site(call({ file: 'https://example.com/bases.pdf' })), [project('b'), project('a')]);
  assert.deepEqual(slides.map(slide => slide.kind), ['festival', 'call', 'project', 'project']);
  assert.deepEqual(slides[1].link, { kind: 'file', href: 'https://example.com/bases.pdf' });
  assert.deepEqual(slides.slice(2).map(slide => [slide.id, slide.image]), [['b', 'https://example.com/b.jpg'], ['a', 'https://example.com/a.jpg']]);
});

test('home slides: no call slide when there is no call, it is inactive, or it has neither a PDF nor a link', () => {
  for (const value of [null, undefined, call({ active: false, url: 'https://example.com' }), call({})]) {
    assert.deepEqual(homeSlides(site(value), [project('a')]).map(slide => slide.kind), ['festival', 'project'], JSON.stringify(value));
  }
  assert.deepEqual(homeSlides(site(call({ url: 'https://example.com' })), []).map(slide => slide.kind), ['festival', 'call']);
});

test('paragraphs split on blank lines and drop empty ones', () => {
  assert.deepEqual(paragraphs('Uno.\n\nDos.\n  \nTres.\nsigue'), ['Uno.', 'Dos.', 'Tres.\nsigue']);
  assert.deepEqual(paragraphs(undefined), []);
  assert.deepEqual(paragraphs('  '), []);
});

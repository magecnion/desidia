import assert from 'node:assert/strict';
import test from 'node:test';
import { locales, ui } from '../src/i18n.ts';

test('every interface label has a non-empty text in every locale', () => {
  const keys = new Set(locales.flatMap((locale) => Object.keys(ui[locale])));
  for (const locale of locales) {
    for (const key of keys) assert.ok(ui[locale][key]?.trim(), `${locale}.${key} is missing`);
  }
});

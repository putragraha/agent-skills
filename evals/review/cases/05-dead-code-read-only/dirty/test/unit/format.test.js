import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeTitle } from '../../src/utils/format.js';

test('normalizeTitle trims and collapses whitespace', () => {
  assert.equal(normalizeTitle('  first   note '), 'first note');
});

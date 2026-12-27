import test from 'node:test';
import assert from 'node:assert/strict';
import { formatNoteTitle } from '../../src/utils/format.js';

test('formatNoteTitle trims and collapses whitespace', () => {
  assert.equal(formatNoteTitle('  first   note '), 'first note');
});

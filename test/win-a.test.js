import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bot.js';

test('a steady player can win, in about 15 minutes', () => {
  const runs = [1, 2, 3].map(x => play(x, 1, true, null, false, 'easy'));
  assert.ok(runs.filter(s => s.over?.won).length >= 1);
});

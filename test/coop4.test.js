import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bot.js';

test('a 4-player co-op match plays to an end', () => assert.ok(play(7, 4, true).over));

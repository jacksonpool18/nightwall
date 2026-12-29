import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bot.js';

test('a 2-player co-op match plays to an end', () => assert.ok(play(7, 2, true).over));

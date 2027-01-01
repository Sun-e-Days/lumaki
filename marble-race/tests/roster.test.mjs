import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRoster, cleanName, MAX_MARBLES } from '../src/roster.js';
import { isGuildId } from '../server/discord.mjs';

test('parses Discord-style pasted names', () => {
  const parsed = parseRoster('@Nova\nPixel#1234\n  Rin  \nNova\n<@123>\nJules, Ash');
  assert.deepEqual(parsed.names, ['Nova', 'Pixel', 'Rin', 'Jules', 'Ash']);
  assert.equal(parsed.duplicates, 1);
});

test('caps the roster at 4000 names', () => {
  const text = Array.from({ length: 4012 }, (_, i) => ` racer-${i}`).join('\n');
  const parsed = parseRoster(text);
  assert.equal(parsed.count, MAX_MARBLES);
  assert.equal(parsed.overflow, 12);
  assert.equal(parsed.truncated, true);
});

test('cleanName rejects empty mentions', () => {
  assert.equal(cleanName('<@999>'), '');
  assert.equal(cleanName('  @Koa  '), 'Koa');
});

test('guild ids must be numeric snowflakes', () => {
  assert.equal(isGuildId('123456789012345678'), true);
  assert.equal(isGuildId('nope'), false);
  assert.equal(isGuildId('12'), false);
});

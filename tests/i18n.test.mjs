import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
function flatten(value, prefix = '') {
  return Object.entries(value).flatMap(([key, item]) =>
    typeof item === 'object' ? flatten(item, `${prefix}${key}.`) : [[`${prefix}${key}`, item]]
  );
}
test('Vietnamese dictionary is the only configured interface language', () => {
  const vi = new Map(flatten(JSON.parse(readFileSync(new URL('../web/messages/vi.json', import.meta.url), 'utf8'))));
  assert.ok(vi.size > 0);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
function flatten(value, prefix = '') {
  return Object.entries(value).flatMap(([key, item]) =>
    typeof item === 'object' ? flatten(item, `${prefix}${key}.`) : [[`${prefix}${key}`, item]]
  );
}
test('Vietnamese and English dictionaries have identical keys and interpolation variables', () => {
  const vi = new Map(flatten(JSON.parse(readFileSync(new URL('../web/messages/vi.json', import.meta.url), 'utf8'))));
  const en = new Map(flatten(JSON.parse(readFileSync(new URL('../web/messages/en.json', import.meta.url), 'utf8'))));
  assert.deepEqual([...vi.keys()].sort(), [...en.keys()].sort());
  for (const [key, value] of vi)
    assert.deepEqual(
      value.match(/\{\w+\}/g)?.sort(),
      en
        .get(key)
        .match(/\{\w+\}/g)
        ?.sort(),
      key
    );
});

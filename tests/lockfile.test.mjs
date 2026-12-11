import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));

test('lockfile includes optional dependencies for every platform', () => {
  for (const [location, entry] of Object.entries(packages)) {
    for (const name of Object.keys(entry.optionalDependencies ?? {})) {
      // npm may install a dependency locally or hoist it to an ancestor.
      let ancestor = location;
      while (!packages[`${ancestor}/node_modules/${name}`] && ancestor.includes('node_modules/')) {
        ancestor = ancestor.slice(0, ancestor.lastIndexOf('node_modules/')).replace(/\/$/, '');
      }
      assert.ok(
        packages[`${ancestor ? `${ancestor}/` : ''}node_modules/${name}`],
        `${location} is missing optional dependency ${name}; keep all platform variants in package-lock.json`
      );
    }
  }
});

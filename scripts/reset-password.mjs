// Break-glass: writes SQL that resets one user's password and signs them out everywhere.
// Does not connect to any database. Read the new password from stdin so it never appears in process arguments.
import { writeFile } from 'node:fs/promises';
import { hashPassword } from '../api/src/lib/password.ts';

const [email, output] = process.argv.slice(2);
if (!email || !output)
  throw new Error('Usage: node --experimental-strip-types scripts/reset-password.mjs email output.sql. Supply the new password on stdin.');
let password = '';
for await (const chunk of process.stdin) password += chunk;
password = password.replace(/\r?\n$/, '');
if (password.length < 12 || password.length > 128) throw new Error('Password must be 12–128 characters');
const quote = (value) => `'${value.replaceAll("'", "''")}'`;
const who = `(SELECT id FROM users WHERE email = ${quote(email.toLowerCase())})`;
const statements = [
  // Order matters: revoke sessions while the id subquery still resolves. Both are no-ops for an unknown email.
  `DELETE FROM sessions WHERE user_id = ${who};`,
  `UPDATE users SET password_hash = ${quote(await hashPassword(password))}, must_change_password = 1, password_changed_at = unixepoch(), active = 1 WHERE email = ${quote(email.toLowerCase())};`
];
await writeFile(output, statements.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
console.log(
  `Reset SQL written to ${output}. Review, apply to the intended database, then delete the file. The user must change this password at next login.`
);

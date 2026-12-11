// Produces a SQL seed with a password hash; does not connect to any database.
// Read the password from stdin so it never appears in process arguments.
import { writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { hashPassword } from '../api/src/lib/password.ts';

const [email, name, role, output] = process.argv.slice(2);
if (!email || !name || !output || !['super_admin', 'branch_manager'].includes(role)) {
  throw new Error(
    'Usage: node --experimental-strip-types scripts/create-user.mjs email name super_admin|branch_manager output.sql. Supply password on stdin.'
  );
}
let password = '';
for await (const chunk of process.stdin) password += chunk;
password = password.replace(/\r?\n$/, '');
if (password.length < 12 || password.length > 128) throw new Error('Password must be 12–128 characters');
const encoded = await hashPassword(password);
const quote = (value) => `'${value.replaceAll("'", "''")}'`;
const id = randomUUID();
const statements = [
  `INSERT INTO users(id,email,name,password_hash,role) VALUES (${[id, email.toLowerCase(), name, encoded, role].map(quote).join(',')});`
];
await writeFile(output, statements.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
console.log(`User seed written to ${output}. Review and apply to the intended database.`);

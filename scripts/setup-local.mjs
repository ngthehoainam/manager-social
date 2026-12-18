import { mkdir, writeFile, access } from 'node:fs/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../api/src/lib/password.ts';

const root = new URL('../', import.meta.url);
const sqlQuote = (value) => `'${value.replaceAll("'", "''")}'`;
async function createIfMissing(path, data) {
  try {
    await writeFile(new URL(path, root), data, { flag: 'wx', mode: 0o600 });
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return false;
  }
}
await mkdir(new URL('.local/', root), { recursive: true, mode: 0o700 });
await createIfMissing(
  'api/.dev.vars',
  `JWT_SECRET=${randomBytes(48).toString('base64url')}\nSOCIAL_SECRET_KEY=${randomBytes(32).toString('hex')}\n`
);
await createIfMissing('web/.dev.vars', 'NEXTJS_ENV=development\n');
try {
  await access(new URL('.local/admin.sql', root));
  console.log('Local admin seed already exists; existing credentials preserved.');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const email = 'admin@manager-social.local';
  const password = randomBytes(18).toString('base64url');
  const encoded = await hashPassword(password);
  await createIfMissing(
    '.local/admin.sql',
    `-- Local development only. Never apply to production.\nINSERT OR IGNORE INTO users(id,email,name,password_hash,role) VALUES (${sqlQuote(randomUUID())},${sqlQuote(email)},'Quản trị Manager Social',${sqlQuote(encoded)},'super_admin');\n`
  );
  await createIfMissing('.local/admin-credentials.txt', `Email: ${email}\nPassword: ${password}\n`);
}
console.log(`Local configuration ready. Credentials: ${fileURLToPath(new URL('.local/admin-credentials.txt', root))}`);
console.log('Next: npm run db:migrate && npm run db:admin --workspace @manager-social/api && npm run typegen && npm run dev');

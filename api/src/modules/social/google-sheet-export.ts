type Cell = string | number | null;

function base64Url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

async function accessToken(credentials: string) {
  const parsed: unknown = JSON.parse(credentials);
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('client_email' in parsed) ||
    typeof parsed.client_email !== 'string' ||
    !('private_key' in parsed) ||
    typeof parsed.private_key !== 'string'
  ) {
    throw new Error('Invalid Google service account credentials');
  }
  const { client_email, private_key } = parsed;
  const encoder = new TextEncoder();
  const tokenUrl = 'https://oauth2.googleapis.com/token';
  const issuedAt = Math.floor(Date.now() / 1000);
  const encode = (value: object) => base64Url(encoder.encode(JSON.stringify(value)));
  const claims = encode({
    iss: client_email,
    aud: tokenUrl,
    scope: 'https://www.googleapis.com/auth/drive.file',
    iat: issuedAt,
    exp: issuedAt + 300
  });
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${claims}`;
  const keyBytes = Uint8Array.from(
    atob(private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '')),
    (character) => character.charCodeAt(0)
  );
  const key = await crypto.subtle.importKey('pkcs8', keyBytes, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(unsigned));
  const response = await fetch(tokenUrl, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${base64Url(new Uint8Array(signature))}`
    })
  });
  if (!response.ok) throw new Error('Google authorization failed');
  const token = await response.json<{ access_token?: string }>();
  if (!token.access_token) throw new Error('Google returned no access token');
  return token.access_token;
}

export function sheetCsv(rows: Cell[][]) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const value = String(cell ?? '');
          // Google imports CSV expressions as formulas. Keep source text inert.
          const literal = typeof cell === 'string' && /^[\s\uFEFF]*[=+@-]/u.test(cell) ? `'${value}` : value;
          return `"${literal.replaceAll('"', '""')}"`;
        })
        .join(',')
    )
    .join('\r\n');
}

export async function createGoogleSheet(folderId: string, credentials: string, csv: string) {
  const token = await accessToken(credentials);
  const boundary = crypto.randomUUID();
  const name = `Bài viết - ${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)} UTC`;
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify({ name, mimeType: 'application/vnd.google-apps.spreadsheet', parents: [folderId] }),
    `--${boundary}`,
    'Content-Type: text/csv; charset=UTF-8',
    '',
    csv,
    `--${boundary}--`,
    ''
  ].join('\r\n');
  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body
  });
  if (!response.ok) throw new Error('Google Drive could not create the spreadsheet');
  const { id } = await response.json<{ id?: string }>();
  if (!id) throw new Error('Google Drive returned no spreadsheet ID');
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/edit`;
}

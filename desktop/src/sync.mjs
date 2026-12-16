import { createHash } from 'node:crypto';

export function chunkEntries(entries, maxBytes = 60 * 1024) {
  const chunks = [];
  let current = [];
  for (const entry of entries) {
    const next = [...current, entry];
    const bytes = Buffer.byteLength(JSON.stringify({ clientBatchId: 'x'.repeat(120), entries: next }), 'utf8');
    if (bytes > maxBytes || next.length > 100) {
      if (current.length === 0) throw new Error('A source row is too large for the API');
      chunks.push(current);
      current = [entry];
    } else current = next;
  }
  if (current.length) chunks.push(current);
  return chunks;
}

function apiOrigin(value) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('System URL must use HTTPS');
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw new Error('System URL must be an origin');
  return url.origin;
}

async function jsonResponse(response, stage) {
  if (!response.ok) {
    if ([401, 403].includes(response.status)) throw new Error(`${stage}: access denied or expired (${response.status})`);
    throw new Error(`${stage}: HTTP ${response.status}`);
  }
  return response.json();
}

async function sendWithRetry(fetcher, url, token, body) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetcher(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body
      });
      if (response.status === 409) throw new Error('Batch key was reused with different data');
      return (await jsonResponse(response, 'Import')).data;
    } catch (error) {
      lastError = error;
      if (error instanceof Error && /access denied|Batch key/.test(error.message)) break;
    }
  }
  throw lastError;
}

export async function runSync({ systemUrl, connectionId, desktopToken }, { fetcher = fetch, status = () => {} } = {}) {
  const origin = apiOrigin(systemUrl);
  if (!/^[0-9a-f-]{36}$/i.test(connectionId)) throw new Error('Invalid connection ID');
  if (!/^[0-9a-f]{64}$/i.test(desktopToken)) throw new Error('Invalid desktop token');
  status({ stage: 'access' });
  const accessResponse = await fetcher(`${origin}/api/v1/desktop/connections/${connectionId}/access`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${desktopToken}` }
  });
  const access = (await jsonResponse(accessResponse, 'Connection')).data;
  if (access.connectorType !== 'fixture') throw new Error('Unsupported connector');
  const source = apiOrigin(access.sourceBaseUrl);
  if (access.expiresAt && access.expiresAt <= Date.now() / 1000) throw new Error('Source connection expired');
  const records = [];
  for (const [scope, path] of [
    ['posts:read', '/posts'],
    ['comments:read', '/comments']
  ]) {
    if (!access.allowedScopes.includes(scope)) continue;
    status({ stage: 'reading', scope });
    const response = await fetcher(`${source}${path}`, { headers: { Authorization: `Bearer ${access.secret}` } });
    const payload = await jsonResponse(response, 'Source');
    if (!Array.isArray(payload.data)) throw new Error('Source returned invalid data');
    for (const record of payload.data) records.push({ sourceRow: records.length + 1, record });
  }
  const chunks = chunkEntries(records);
  const results = [];
  for (let index = 0; index < chunks.length; index++) {
    const entries = chunks[index];
    const clientBatchId = createHash('sha256').update(JSON.stringify({ connectionId, index, entries })).digest('hex');
    status({ stage: 'sending', current: index + 1, total: chunks.length });
    const body = JSON.stringify({ clientBatchId, entries });
    results.push(await sendWithRetry(fetcher, `${origin}/api/v1/desktop/import-batches`, desktopToken, body));
  }
  status({ stage: 'complete', batches: results.length });
  return { sourceRows: records.length, batches: results };
}

import { normalizeCount, type SocialRecordInput } from './social';

export interface CsvEntry {
  sourceRow: number;
  record: SocialRecordInput;
}

export interface CsvIssue {
  sourceRow: number;
  reasonCode: string;
}

export interface ParsedSocialCsv {
  type: 'post' | 'comment';
  headerRow: number;
  entries: CsvEntry[];
  issues: CsvIssue[];
}

interface CsvRow {
  line: number;
  cells: string[];
}

function parseRows(input: string): CsvRow[] {
  const text = input.replace(/^\uFEFF/u, '');
  const rows: CsvRow[] = [];
  let cells: string[] = [];
  let cell = '';
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (!quoted && cell.length === 0) quoted = true;
      else if (quoted) quoted = false;
      else throw new Error(`Invalid CSV quote at line ${line}`);
    } else if (char === ',' && !quoted) {
      cells.push(cell);
      cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      cells.push(cell);
      cell = '';
      if (cells.some((value) => value.trim())) rows.push({ line: rowLine, cells });
      cells = [];
      if (char === '\r' && text[index + 1] === '\n') index++;
      line++;
      rowLine = line;
    } else {
      cell += char;
      if (char === '\n') line++;
    }
  }
  if (quoted) throw new Error(`Unclosed CSV quote at line ${rowLine}`);
  cells.push(cell);
  if (cells.some((value) => value.trim())) rows.push({ line: rowLine, cells });
  return rows;
}

function label(value: string): string {
  return value.trim().toLocaleLowerCase('vi-VN').replace(/\s+/gu, ' ');
}

function optional(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed || undefined;
}

export function parseSocialCsv(input: string, sourceTimezone: string, groupId?: string): ParsedSocialCsv {
  const rows = parseRows(input);
  const header = rows.find(
    (row) => (row.line === 1 || row.line === 3) && row.cells.some((value) => label(value) === 'id bình luận' || label(value) === 'id')
  );
  if (!header) throw new Error('CSV header must be on line 1 or 3');
  const columns = new Map(header.cells.map((cell, index) => [label(cell), index]));
  const type = columns.has('id bình luận') ? 'comment' : 'post';
  const required = type === 'post' ? ['id', 'nội dung', 'ngày đăng'] : ['id bình luận', 'id bài viết', 'nội dung'];
  if (required.some((name) => !columns.has(name))) throw new Error('CSV header is missing required columns');
  const entries: CsvEntry[] = [];
  const issues: CsvIssue[] = [];
  for (const row of rows.filter((item) => item.line > header.line)) {
    const get = (name: string) => optional(row.cells[columns.get(name) ?? -1]);
    try {
      if (type === 'post') {
        const externalPostId = get('id');
        if (!externalPostId) throw new Error('MISSING_POST_ID');
        const metrics = { interactions: normalizeCount(get('lượt tương tác')), commentsReported: normalizeCount(get('lượt bình luận')) };
        entries.push({
          sourceRow: row.line,
          record: {
            type: 'post',
            externalPostId,
            groupId,
            groupName: get('nhóm'),
            sourceUrl: get('link'),
            content: get('nội dung'),
            publishedAt: get('ngày đăng'),
            sourceTimezone,
            observedAt: get('thu thập lúc'),
            metrics,
            author: get('chủ sở hữu') ? { displayName: get('chủ sở hữu') } : undefined
          }
        });
      } else {
        const externalCommentId = get('id bình luận');
        const externalPostId = get('id bài viết');
        if (!externalCommentId || !externalPostId) throw new Error('MISSING_COMMENT_REFERENCE');
        entries.push({
          sourceRow: row.line,
          record: {
            type: 'comment',
            externalPostId,
            externalCommentId,
            parentExternalCommentId: get('id bình luận cha'),
            sourceUrl: get('link'),
            content: get('nội dung'),
            publishedAt: get('ngày đăng'),
            sourceTimezone,
            author: get('tác giả') || get('link tác giả') ? { displayName: get('tác giả'), profileUrl: get('link tác giả') } : undefined
          }
        });
      }
    } catch (error) {
      issues.push({ sourceRow: row.line, reasonCode: String(error instanceof Error ? error.message : error) });
    }
  }
  return { type, headerRow: header.line, entries, issues };
}

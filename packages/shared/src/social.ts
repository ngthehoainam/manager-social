import { z } from 'zod';

const id = z.string().trim().min(1).max(256);
const optionalText = z.string().trim().max(10000).nullable().optional();
const nullableCount = z.number().int().nonnegative().nullable().optional();

export const socialMetricsSchema = z.object({
  interactions: nullableCount,
  likes: nullableCount,
  shares: nullableCount,
  commentsReported: nullableCount,
  views: nullableCount
});

export const socialAuthorSourceSchema = z.object({
  displayName: z.string().trim().max(500).nullable().optional(),
  externalId: id.nullable().optional(),
  identityNamespace: id.nullable().optional(),
  profileUrl: z.url().max(2000).nullable().optional()
});

export const socialPostInputSchema = z.object({
  type: z.literal('post'),
  externalPostId: id,
  groupId: id.nullable().optional(),
  groupExternalId: id.nullable().optional(),
  groupName: z.string().trim().max(500).nullable().optional(),
  sourceUrl: z.url().max(2000).nullable().optional(),
  content: optionalText,
  publishedAt: z.string().nullable().optional(),
  sourceTimezone: z.string().min(1).max(100),
  observedAt: z.string().nullable().optional(),
  metrics: socialMetricsSchema.optional(),
  author: socialAuthorSourceSchema.optional()
});

export const socialCommentInputSchema = z.object({
  type: z.literal('comment'),
  externalPostId: id,
  externalCommentId: id,
  parentExternalCommentId: id.nullable().optional(),
  sourceUrl: z.url().max(2000).nullable().optional(),
  content: optionalText,
  publishedAt: z.string().nullable().optional(),
  sourceTimezone: z.string().min(1).max(100),
  author: socialAuthorSourceSchema.optional()
});

export const socialRecordSchema = z.discriminatedUnion('type', [socialPostInputSchema, socialCommentInputSchema]);
export type SocialRecordInput = z.infer<typeof socialRecordSchema>;
export type SocialMetrics = z.infer<typeof socialMetricsSchema>;

export function normalizeSocialId(value: string): string {
  return id.parse(value);
}

export function groupIdentity(platformId: string, externalGroupId: string): string {
  return `${normalizeSocialId(platformId)}\u0000${normalizeSocialId(externalGroupId)}`;
}

export function normalizeCount(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return z.number().int().nonnegative().parse(value);
  const trimmed = value.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[.,\s]/g, '');
  if (!/^\d+$/.test(digits)) throw new Error('Invalid social count');
  return z.number().int().nonnegative().parse(Number(digits));
}

export interface NormalizedSocialDate {
  value: string;
  precision: 'date' | 'datetime';
  timezone: string;
}

function localParts(timestamp: number, timezone: string): [number, number, number, number, number, number] {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(timestamp);
  const values = Object.fromEntries(parts.map((part) => [part.type, Number(part.value)]));
  return [values.year!, values.month!, values.day!, values.hour!, values.minute!, values.second!];
}

export function normalizeSocialDate(input: string | null | undefined, timezone: string): NormalizedSocialDate | null {
  if (!input?.trim()) return null;
  // Validate the source timezone even for date-only values.
  localParts(Date.now(), timezone);
  const value = input.trim();
  const vietnamese = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/u.exec(value);
  const isoLocal = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/u.exec(value);
  if (vietnamese || isoLocal) {
    const p = vietnamese ?? isoLocal!;
    const year = Number(vietnamese ? p[3] : p[1]);
    const month = Number(p[2]);
    const day = Number(vietnamese ? p[1] : p[3]);
    const hour = p[4] === undefined ? null : Number(p[4]);
    const minute = Number(p[5] ?? 0);
    const second = Number(p[6] ?? 0);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day)
      throw new Error('Invalid social date');
    const dayValue = `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    if (hour === null) return { value: dayValue, precision: 'date', timezone };
    if (hour > 23 || minute > 59 || second > 59) throw new Error('Invalid social time');
    const wanted = [year, month, day, hour, minute, second];
    const localMillis = Date.UTC(...([year, month - 1, day, hour, minute, second] as [number, number, number, number, number, number]));
    let utcMillis = localMillis;
    for (let attempt = 0; attempt < 3; attempt++) {
      const actual = localParts(utcMillis, timezone);
      const actualAsUtc = Date.UTC(actual[0], actual[1] - 1, actual[2], actual[3], actual[4], actual[5]);
      utcMillis += localMillis - actualAsUtc;
    }
    if (localParts(utcMillis, timezone).some((part, index) => part !== wanted[index])) throw new Error('Invalid local social time');
    return { value: new Date(utcMillis).toISOString(), precision: 'datetime', timezone };
  }
  if (!/(Z|[+-]\d{2}:\d{2})$/iu.test(value)) throw new Error('Social datetime needs an offset');
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error('Invalid social date');
  return { value: parsed.toISOString(), precision: 'datetime', timezone };
}

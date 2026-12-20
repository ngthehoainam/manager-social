export interface SocialPost {
  id: string;
  platform_id: string;
  platform_name: string;
  group_id: string | null;
  group_name: string | null;
  external_post_id: string;
  source_url: string | null;
  content: string | null;
  published_at: string | null;
  published_precision: 'date' | 'datetime' | null;
  author_id: string | null;
  author_name: string | null;
  source_author_name: string | null;
  is_follow: number;
  category: string | null;
  category_id: string | null;
  category_name: string | null;
  notes: string | null;
  interactions: number | null;
  likes: number | null;
  shares: number | null;
  comments_reported: number | null;
  comments_imported: number;
  latest_observed_at: string | null;
}
export interface SocialComment {
  id: string;
  external_comment_id: string;
  parent_comment_id: string | null;
  source_url: string | null;
  content: string | null;
  published_at: string | null;
  author_id: string | null;
  author_name: string | null;
  source_author_name: string | null;
}
export interface SocialAuthor {
  id: string;
  platform_id: string;
  platform_name?: string;
  display_name: string | null;
  external_id: string | null;
  identity_namespace: string | null;
  profile_url: string | null;
  notes: string | null;
  identity_evidence: string | null;
  group_id: string | null;
  group_name: string | null;
  category_id: string | null;
  category_name: string | null;
}
export interface SocialPlatform {
  id: string;
  code: string;
  name: string;
  active: number;
}
export interface SocialGroup {
  id: string;
  platform_id: string;
  external_id: string | null;
  name: string;
}
export interface SocialCategory {
  id: string;
  name: string;
}
export interface SocialConnection {
  id: string;
  platformId: string;
  connectorType: string;
  displayName: string;
  sourceBaseUrl: string;
  allowedScopes: string[];
  secretLabel: string | null;
  expiresAt: number | null;
  active: boolean;
  revokedAt: number | null;
}
export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

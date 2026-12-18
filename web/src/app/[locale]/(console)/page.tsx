import { getTranslations } from 'next-intl/server';
import { ArrowRight, BookmarkCheck, FileText, Upload, UserRound, TrendingUp } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Link } from '@/i18n/navigation';
import { requireUser } from '@/lib/server/session';
import { socialGet } from '@/features/social/server';
import type { PageResult, SocialPost } from '@/features/social/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type PostCounts = { months: { month: string; count: number }[]; total: number };

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const user = await requireUser(locale);
  const t = await getTranslations();
  const shortcuts =
    user.role === 'super_admin'
      ? [
          { href: '/posts', title: t('nav.posts'), description: t('dashboard.posts'), icon: FileText },
          { href: '/followed', title: t('nav.followed'), description: t('dashboard.followed'), icon: BookmarkCheck },
          { href: '/imports', title: t('nav.imports'), description: t('dashboard.imports'), icon: Upload }
        ]
      : [{ href: '/account', title: t('account.title'), description: t('account.description'), icon: UserRound }];
  let counts: PostCounts | null = null;
  let posts: SocialPost[] | null = null;
  if (user.role === 'super_admin') {
    [counts, posts] = await Promise.all([
      socialGet<PostCounts>('/dashboard/post-counts').catch(() => null),
      socialGet<PageResult<SocialPost>>('/posts?page=1')
        .then((result) => result.items.slice(0, 7))
        .catch(() => null)
    ]);
  }

  return (
    <div className="grid gap-6">
      <section className="flex items-center justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs sm:p-8">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t('nav.dashboard')}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground wrap-anywhere">{t('dashboard.greeting', { name: user.name })}</p>
        </div>
        <BrandLogo variant="badge" />
      </section>
      {user.role === 'super_admin' && (
        <>
          <Card>
            <CardHeader className="flex-row items-center gap-3">
              <span className="rounded-full border p-3">
                <TrendingUp size={20} />
              </span>
              <div>
                <CardDescription>Bài viết trong 12 tháng</CardDescription>
                <CardTitle className="mt-1 text-2xl">{counts?.total ?? '—'}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {counts ? (
                <div className="grid grid-cols-6 gap-2 sm:grid-cols-12" aria-label="Số bài đăng theo tháng">
                  {counts.months.map(({ month, count }) => (
                    <div key={month} className="grid justify-items-center gap-2 text-xs text-muted-foreground">
                      <div className="flex h-40 w-full items-end rounded bg-muted">
                        <div
                          className="w-full rounded bg-primary"
                          style={{
                            height: `${Math.max(2, counts.total ? (count / Math.max(...counts.months.map((item) => item.count))) * 100 : 2)}%`
                          }}
                          title={`${month}: ${count}`}
                        />
                      </div>
                      <span>{month.slice(5)}</span>
                      <span className="sr-only">{count} bài</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p role="status">Không tải được thống kê bài viết. Tải lại trang để thử lại.</p>
              )}
              {counts?.total === 0 && <p className="mt-3 text-sm text-muted-foreground">Chưa có bài viết trong kỳ.</p>}
            </CardContent>
          </Card>
          <Card className="gap-0 py-0">
            <CardHeader className="flex-row items-center justify-between border-b py-5">
              <div>
                <CardTitle>Bài viết gần đây</CardTitle>
                <CardDescription className="mt-2">Các bài đăng mới nhất đã nhập</CardDescription>
              </div>
              <Link href="/posts" className="text-sm font-medium text-primary hover:underline">
                Xem tất cả
              </Link>
            </CardHeader>
            {posts === null ? (
              <CardContent className="py-6">
                <p role="status">Không tải được danh sách bài viết. Tải lại trang để thử lại.</p>
              </CardContent>
            ) : posts.length === 0 ? (
              <CardContent className="py-6">
                <p>Chưa có bài viết.</p>
              </CardContent>
            ) : (
              <Table aria-label="Bài viết gần đây">
                <TableHeader>
                  <TableRow>
                    <TableHead>Nội dung</TableHead>
                    <TableHead>Nền tảng</TableHead>
                    <TableHead>Ngày đăng</TableHead>
                    <TableHead>Theo dõi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {posts.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell>
                        <Link href={`/posts/${post.id}`} className="text-primary hover:underline">
                          {post.content?.trim().slice(0, 100) || 'Không có nội dung'}
                        </Link>
                      </TableCell>
                      <TableCell>{post.platform_name}</TableCell>
                      <TableCell>{post.published_at || 'Chưa có ngày đăng'}</TableCell>
                      <TableCell>{post.is_follow ? 'Đang theo dõi' : 'Chưa theo dõi'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <CardFooter className="border-t py-4">
              <Link href="/posts" className="text-sm font-medium text-primary hover:underline">
                Mở danh sách bài viết
              </Link>
            </CardFooter>
          </Card>
        </>
      )}
      <section aria-labelledby="dashboard-shortcuts" className="grid gap-3">
        <h2 id="dashboard-shortcuts" className="text-base font-semibold">
          {t('dashboard.shortcuts')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Card className="h-full gap-3 transition-colors group-hover:border-primary/40 group-hover:bg-accent/40">
                <CardHeader className="gap-3">
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-accent p-2.5 text-primary">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <ArrowRight size={18} className="text-primary" aria-hidden="true" />
                  </div>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{description}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

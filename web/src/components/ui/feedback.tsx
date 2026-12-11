'use client';
import type { ReactNode } from 'react';
import { CircleAlert, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription } from './alert';
import { Button } from './button';
import { Card } from './card';
import { Skeleton } from './skeleton';

export function ErrorNotice({ children, onRetry }: { children?: ReactNode; onRetry?: () => void }) {
  const t = useTranslations('ui');
  return children ? (
    <Alert variant="destructive" className="error-notice">
      <CircleAlert aria-hidden="true" />
      <AlertDescription>
        <span>{children}</span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            <RotateCcw />
            {t('retry')}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  ) : null;
}
export function LoadingState({ children }: { children: ReactNode }) {
  return (
    <Card className="loading-state" role="status" aria-busy="true">
      <span className="sr-only">{children}</span>
      <div aria-hidden="true">
        <Skeleton className="mb-6 h-5 w-40" />
        {Array.from({ length: 4 }, (_, i) => (
          <div className="loading-row" key={i}>
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
    </Card>
  );
}

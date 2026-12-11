'use client';

import type { ReactNode } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from './button';
import { Badge } from './badge';
import { Input } from './input';

export function ListToolbar({
  title,
  count,
  search,
  onSearch,
  searchLabel,
  onRefresh,
  children
}: {
  title: string;
  count: number;
  search?: string;
  onSearch?: (value: string) => void;
  searchLabel?: string;
  onRefresh?: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations('ui');
  return (
    <div className="list-toolbar">
      <div className="list-title">
        <h2>{title}</h2>
        <Badge variant="secondary" aria-label={t('results', { count })} aria-live="polite">
          {count}
        </Badge>
      </div>
      <div className="list-tools">
        {onSearch && (
          <div className="search-field">
            <Search size={16} aria-hidden="true" />
            <Input value={search} onChange={(event) => onSearch(event.target.value)} placeholder={searchLabel} aria-label={searchLabel} />
            {search && (
              <Button variant="ghost" size="icon-sm" onClick={() => onSearch('')} aria-label={t('clearSearch')}>
                <X />
              </Button>
            )}
          </div>
        )}
        {children}
        {onRefresh && (
          <Button variant="outline" size="icon" onClick={onRefresh} aria-label={t('refresh')}>
            <RefreshCw />
          </Button>
        )}
      </div>
    </div>
  );
}

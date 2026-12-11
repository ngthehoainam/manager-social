'use client';
import type { ReactNode } from 'react';
import { Inbox, SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Card } from './card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './table';

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}
interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly TableColumn<T>[];
  rowKey: (row: T) => string;
  emptyLabel: string;
  footer?: ReactNode;
  toolbar?: ReactNode;
  filtered?: boolean;
}
export function DataTable<T>({ rows, columns, rowKey, emptyLabel, footer, toolbar, filtered }: DataTableProps<T>) {
  const t = useTranslations('ui');
  const EmptyIcon = filtered ? SearchX : Inbox;
  return (
    <Card className="data-grid gap-0 py-0">
      {toolbar}
      <Table aria-label={t('dataTable')}>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead scope="col" key={column.key}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key}>{column.render(row)}</TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length}>
                <div className="table-empty">
                  <span className="empty-icon">
                    <EmptyIcon aria-hidden="true" />
                  </span>
                  <p>{filtered ? t('noResults') : emptyLabel}</p>
                  <span>{t(filtered ? 'noResultsHint' : 'emptyHint')}</span>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {footer}
    </Card>
  );
}

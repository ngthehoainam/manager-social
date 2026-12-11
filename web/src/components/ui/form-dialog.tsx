'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './dialog';

export function FormDialog({
  open,
  onOpenChange,
  title,
  description,
  saving,
  wide,
  children,
  trigger
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  saving: boolean;
  wide?: boolean;
  children: ReactNode;
  trigger?: ReactNode;
}) {
  const t = useTranslations('ui');
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) onOpenChange(value);
      }}
    >
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        className={wide ? 'form-dialog sm:max-w-3xl' : 'form-dialog sm:max-w-lg'}
        showCloseButton={!saving}
        closeLabel={t('close')}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

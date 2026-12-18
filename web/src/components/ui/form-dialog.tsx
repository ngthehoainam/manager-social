'use client';

import type { ReactNode, RefObject } from 'react';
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
  trigger,
  returnFocusRef
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  saving: boolean;
  wide?: boolean;
  children: ReactNode;
  trigger?: ReactNode;
  returnFocusRef?: RefObject<HTMLElement | null>;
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
        onCloseAutoFocus={(event) => {
          if (returnFocusRef?.current?.isConnected) {
            event.preventDefault();
            returnFocusRef.current.focus();
          }
        }}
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

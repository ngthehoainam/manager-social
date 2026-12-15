'use client';

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

const Toaster = ({ ...props }: ToasterProps) => {
  const t = useTranslations('common');

  return (
    <Sonner
      theme="light"
      containerAriaLabel={t('notifications')}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />
      }}
      style={
        {
          '--normal-bg': 'var(--popover)',
          '--normal-text': 'var(--popover-foreground)',
          '--normal-border': 'var(--border)',
          '--success-bg': 'var(--success-soft)',
          '--success-text': 'var(--success-text)',
          '--success-border': 'var(--success-outline)',
          '--info-bg': 'var(--accent)',
          '--info-text': 'var(--accent-foreground)',
          '--info-border': 'var(--border)',
          '--warning-bg': 'var(--warning-soft)',
          '--warning-text': 'var(--warning-text)',
          '--warning-border': 'var(--warning-outline)',
          '--error-bg': 'var(--destructive-soft)',
          '--error-text': 'var(--destructive-text)',
          '--error-border': 'var(--destructive-border)',
          '--border-radius': 'var(--radius)'
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };

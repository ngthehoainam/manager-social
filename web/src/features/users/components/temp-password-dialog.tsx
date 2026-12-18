'use client';
import { useState } from 'react';
import type { RefObject } from 'react';
import { Check, Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { TemporaryPasswordResult } from '../users.types';
import { Button } from '@/components/ui/button';
import { FormDialog } from '@/components/ui/form-dialog';

// The server returns the password exactly once; it only lives in this component's props until dismissed.
export function TempPasswordDialog({
  result,
  onClose,
  returnFocusRef
}: {
  result: TemporaryPasswordResult | null;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}) {
  const t = useTranslations();
  const [copied, setCopied] = useState(false);
  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.temporaryPassword);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  return (
    <FormDialog
      open={Boolean(result)}
      onOpenChange={(open) => {
        if (!open) {
          setCopied(false);
          onClose();
        }
      }}
      title={t('users.tempTitle')}
      description={result ? t('users.tempDesc', { name: result.user.name }) : ''}
      saving={false}
      returnFocusRef={returnFocusRef}
    >
      {result && (
        <div className="editor-form">
          <div className="temp-password">
            <code>{result.temporaryPassword}</code>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void copy();
              }}
            >
              {copied ? <Check /> : <Copy />}
              {t(copied ? 'users.copied' : 'users.copy')}
            </Button>
          </div>
          <div className="form-actions">
            <Button
              onClick={() => {
                setCopied(false);
                onClose();
              }}
            >
              {t('users.close')}
            </Button>
          </div>
        </div>
      )}
    </FormDialog>
  );
}

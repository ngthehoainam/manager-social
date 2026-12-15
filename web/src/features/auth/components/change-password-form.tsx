'use client';
import { useId, useState } from 'react';
import { ArrowRight, Check, Circle, Eye, EyeOff, LoaderCircle, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { changePasswordSchema } from '@manager-social/shared';
import { changePassword } from '../auth.api';
import { passwordErrorKey } from '@/lib/client/errors';
import type { UiErrorKey } from '@/lib/client/errors';
import { Button } from '@/components/ui/button';
import { FormField, Input } from '@/components/ui/form-field';
import { ErrorNotice } from '@/components/ui/feedback';

type FieldError = 'account.mismatch' | 'account.tooShort' | 'account.same';

// A password input with its own show/hide toggle.
function PasswordInput({
  label,
  hint,
  error,
  value,
  onChange,
  autoComplete,
  autoFocus,
  name
}: {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  autoFocus?: boolean;
  name: string;
}) {
  const t = useTranslations('ui');
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="password-group">
      <FormField label={label} required hint={hint} error={error}>
        <Input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required
          maxLength={128}
          className="pr-12"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </FormField>
      <Button
        className={hint || error ? 'password-toggle password-toggle-raised' : 'password-toggle'}
        variant="ghost"
        size="icon-sm"
        aria-label={t(visible ? 'hidePassword' : 'showPassword')}
        aria-pressed={visible}
        aria-controls={id}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}

// Change the signed-in user's password. `forced` is the first sign-in with a temporary password: the current
// password is labelled as the temporary one and the form ends with a single full-width "set and continue" action.
export function ChangePasswordForm({ onDone, mode = 'account' }: { onDone: () => void; mode?: 'account' | 'forced' }) {
  const t = useTranslations();
  const forced = mode === 'forced';
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<UiErrorKey | null>(null);
  const [fieldError, setFieldError] = useState<FieldError | null>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  // Live checklist; each rule only lights up once there is something to judge.
  const rules = [
    { key: 'length', label: t('account.ruleLength'), met: next.length >= 12 && next.length <= 128 },
    {
      key: 'different',
      label: t(forced ? 'account.ruleDifferentForced' : 'account.ruleDifferent'),
      met: next.length > 0 && current.length > 0 && next !== current
    },
    { key: 'match', label: t('account.ruleMatch'), met: confirm.length > 0 && confirm === next }
  ];
  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setFieldError(null);
    setError(null);
  };

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError(null);
    setFieldError(null);
    if (next !== confirm) {
      setFieldError('account.mismatch');
      return;
    }
    const parsed = changePasswordSchema.safeParse({ currentPassword: current, newPassword: next });
    if (!parsed.success) {
      setFieldError(next === current ? 'account.same' : 'account.tooShort');
      return;
    }
    setPending(true);
    try {
      await changePassword(parsed.data);
      onDone();
    } catch (cause) {
      setError(passwordErrorKey(cause));
    } finally {
      setPending(false);
    }
  }

  const submitLabel = t(pending ? 'common.loading' : forced ? 'account.forcedSubmit' : 'account.submit');
  return (
    <form
      className={forced ? 'password-form password-form-forced' : 'editor-form password-form'}
      onSubmit={submit}
      aria-busy={pending}
      noValidate
    >
      {!forced && <p className="field-hint">{t('account.passwordHint')}</p>}
      <fieldset disabled={pending} className="form-grid form-grid-single">
        <PasswordInput
          name="currentPassword"
          label={t(forced ? 'account.temporaryPassword' : 'account.currentPassword')}
          hint={forced ? t('account.temporaryHint') : undefined}
          autoComplete="current-password"
          autoFocus={forced}
          value={current}
          onChange={edit(setCurrent)}
        />
        <PasswordInput
          name="newPassword"
          label={t('account.newPassword')}
          error={fieldError === 'account.tooShort' || fieldError === 'account.same' ? t(fieldError) : undefined}
          autoComplete="new-password"
          value={next}
          onChange={edit(setNext)}
        />
        <PasswordInput
          name="confirmPassword"
          label={t('account.confirmPassword')}
          error={fieldError === 'account.mismatch' ? t(fieldError) : undefined}
          autoComplete="new-password"
          value={confirm}
          onChange={edit(setConfirm)}
        />
        <ul className="password-rules" aria-label={t('account.rulesLabel')} aria-live="polite">
          {rules.map((rule) => (
            <li key={rule.key} className={rule.met ? 'is-met' : undefined}>
              {rule.met ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
              <span>{rule.label}</span>
              <span className="sr-only">{t(rule.met ? 'account.ruleMet' : 'account.ruleNotMet')}</span>
            </li>
          ))}
        </ul>
      </fieldset>
      <ErrorNotice>{error && t(error)}</ErrorNotice>
      {forced ? (
        <>
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending && <LoaderCircle className="animate-spin" />}
            {submitLabel}
            {!pending && <ArrowRight />}
          </Button>
          <p className="field-hint password-devices-hint">{t('account.devicesHint')}</p>
        </>
      ) : (
        <div className="form-actions">
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="animate-spin" /> : <Save />}
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  );
}

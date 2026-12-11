'use client';
import { ChevronDown, Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { Button } from './button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from './dropdown-menu';

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useTranslations('ui');
  const pathname = usePathname();
  const router = useRouter();
  function changeLanguage(nextLocale: string) {
    if ((nextLocale === 'vi' || nextLocale === 'en') && nextLocale !== locale) {
      router.replace(`${pathname}${window.location.search}${window.location.hash}`, { locale: nextLocale });
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="language-trigger"
          aria-label={`${t('language')}: ${locale === 'vi' ? 'Tiếng Việt' : 'English'}`}
        >
          <Languages aria-hidden="true" />
          <span>{locale.toUpperCase()}</span>
          <ChevronDown className="language-chevron" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>{t('language')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={locale} onValueChange={changeLanguage}>
          <DropdownMenuRadioItem value="vi" lang="vi">
            Tiếng Việt
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en" lang="en">
            English
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

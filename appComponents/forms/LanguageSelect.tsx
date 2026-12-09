'use client';

import { useTransition } from 'react';
import { GlobeIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FormField from '@/appComponents/common/FormField';
import { usePathname, useRouter } from '@/i18n/navigation';
import { LOCALE_NAMES, routing, type Locale } from '@/i18n/routing';

const LOCALE_ITEMS = routing.locales.map((value) => ({ value, label: LOCALE_NAMES[value] }));

type LanguageSelectProps = {
  /** A small globe & language code button, for headers of public pages */
  compact?: boolean;
};

/** Switches the app language right away; next-intl remembers the choice in the NEXT_LOCALE cookie */
function LanguageSelect({ compact = false }: LanguageSelectProps) {
  const t = useTranslations('UI');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const handleChange = (value: Locale | null) => {
    if (!value || value === locale) return;
    // Keeps the query, e.g. "?home" so signed-in users stay on the home page
    startTransition(() => router.replace(`${pathname}${window.location.search}`, { locale: value }));
  };

  const select = (
    <Select items={LOCALE_ITEMS} value={locale} onValueChange={handleChange} disabled={isPending}>
      {compact ? (
        <SelectTrigger aria-label={t('language')} className="h-10 gap-1.5 px-3">
          <GlobeIcon aria-hidden="true" />
          <span className="font-medium uppercase">{locale}</span>
        </SelectTrigger>
      ) : (
        <SelectTrigger id="language" className="w-full">
          <SelectValue />
        </SelectTrigger>
      )}
      <SelectContent alignItemWithTrigger={!compact} align={compact ? 'end' : 'center'}>
        {LOCALE_ITEMS.map(({ value, label }) => (
          <SelectItem key={value} value={value} lang={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  if (compact) return select;

  return (
    <FormField id="language" label={t('language')} className="sm:max-w-[calc(50%-0.5rem)]">
      {select}
    </FormField>
  );
}

export default LanguageSelect;

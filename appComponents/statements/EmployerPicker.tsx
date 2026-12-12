'use client';

import { useTranslations } from 'next-intl';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import FormField from '@/appComponents/common/FormField';
import { useRouter } from '@/i18n/navigation';
import type { DateKey, EmployerData } from '@/lib/types';

function EmployerPicker({
  employers,
  employerId,
  from,
  to,
}: {
  employers: EmployerData[];
  employerId: string | null;
  from: DateKey;
  to: DateKey;
}) {
  const t = useTranslations('Reports');
  const router = useRouter();

  if (!employers.length) return null;

  return (
    <FormField id="reportEmployer" label={t('employerLabel')}>
      <Select
        items={employers.map(({ id, name }) => ({ value: id, label: name }))}
        value={employerId ?? ''}
        onValueChange={(value) => {
          if (value) router.replace(`/reports/new?from=${from}&to=${to}&employer=${value}`, { scroll: false });
        }}
      >
        <SelectTrigger id="reportEmployer" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {employers.map(({ id, name }) => (
            <SelectItem key={id} value={id}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FormField>
  );
}

export default EmployerPicker;

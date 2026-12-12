import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { useTranslations } from 'next-intl';
import { calcEntryEarnings } from '@/lib/commonUtils';
import type { Formatters } from '@/lib/formatters';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { EmployerData, EntryData, SettingsData, StatementData } from '@/lib/types';

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica', color: '#111' },
  title: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  muted: { color: '#666' },
  section: { marginTop: 20 },
  sectionTitle: { fontSize: 12, fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  row: { flexDirection: 'row', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: '#ddd' },
  headerRow: { flexDirection: 'row', paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: '#111' },
  colDate: { width: '22%' },
  colDetails: { width: '53%' },
  colAmount: { width: '25%', textAlign: 'right' },
  bold: { fontFamily: 'Helvetica-Bold' },
  totalRow: { flexDirection: 'row', paddingVertical: 4 },
  grandTotal: {
    flexDirection: 'row',
    paddingTop: 8,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#111',
    fontSize: 13,
  },
});

type PdfTranslations = ReturnType<typeof useTranslations<'Statements.pdf'>>;

type StatementPdfProps = {
  statement: StatementData;
  entries: EntryData[];
  settings: SettingsData;
  employer: EmployerData | null;
  /** Translations & formatters are passed in, as the PDF is rendered outside the NextIntlClientProvider */
  t: PdfTranslations;
  f: Formatters;
};

function EntryRows({ entries, t, f }: { entries: EntryData[]; t: PdfTranslations; f: Formatters }) {
  return entries.map((entry) => (
    <View key={entry.id} style={styles.row} wrap={false}>
      <Text style={styles.colDate}>{f.dateKey(entry.date)}</Text>
      <Text style={styles.colDetails}>
        {entry.type === ENTRY_TYPES.hours
          ? `${f.entryHours(entry)} × ${f.cents(entry.hourlyRateCents ?? 0)}`
          : `${entry.description || t('treatment')} (${f.cents(entry.amountCents ?? 0)} × ${entry.cutPercent}%)`}
        {entry.note ? `\n${entry.note}` : ''}
      </Text>
      <Text style={styles.colAmount}>{f.cents(calcEntryEarnings(entry))}</Text>
    </View>
  ));
}

/**
 * Printable PDF version of a statement
 */
function StatementPdf({ statement, entries, settings, employer, t, f }: StatementPdfProps) {
  const { totals } = statement;
  const hourEntries = entries.filter(({ type }) => type === ENTRY_TYPES.hours);
  const treatmentEntries = entries.filter(({ type }) => type === ENTRY_TYPES.treatment);

  return (
    <Document
      title={t('documentTitle', { from: statement.periodStart, to: statement.periodEnd })}
      author={settings.displayName}
    >
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>{t('title')}</Text>
        {settings.displayName && <Text>{settings.displayName}</Text>}
        {employer?.name && <Text style={styles.muted}>{t('for', { name: employer.name })}</Text>}
        <Text style={styles.muted}>
          {t('period', { period: f.period(statement.periodStart, statement.periodEnd) })}
        </Text>

        {hourEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('hours')}</Text>
            <View style={styles.headerRow}>
              <Text style={[styles.colDate, styles.bold]}>{t('date')}</Text>
              <Text style={[styles.colDetails, styles.bold]}>{t('hoursTimesRate')}</Text>
              <Text style={[styles.colAmount, styles.bold]}>{t('amount')}</Text>
            </View>
            <EntryRows entries={hourEntries} t={t} f={f} />
            <View style={styles.totalRow}>
              <Text style={[styles.colDate, styles.bold]}>{t('subtotal')}</Text>
              <Text style={styles.colDetails}>{f.hours(totals.totalHours)}</Text>
              <Text style={[styles.colAmount, styles.bold]}>{f.cents(totals.hoursPayCents)}</Text>
            </View>
          </View>
        )}

        {treatmentEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('treatments')}</Text>
            <View style={styles.headerRow}>
              <Text style={[styles.colDate, styles.bold]}>{t('date')}</Text>
              <Text style={[styles.colDetails, styles.bold]}>{t('treatmentAmountCut')}</Text>
              <Text style={[styles.colAmount, styles.bold]}>{t('amount')}</Text>
            </View>
            <EntryRows entries={treatmentEntries} t={t} f={f} />
            <View style={styles.totalRow}>
              <Text style={[styles.colDate, styles.bold]}>{t('subtotal')}</Text>
              <Text style={styles.colDetails}>
                {t('treatmentsSubtotal', { count: totals.treatmentCount, gross: f.cents(totals.treatmentGrossCents) })}
              </Text>
              <Text style={[styles.colAmount, styles.bold]}>{f.cents(totals.treatmentEarningsCents)}</Text>
            </View>
          </View>
        )}

        <View style={styles.grandTotal}>
          <Text style={[styles.colDate, styles.bold]}>{t('total')}</Text>
          <Text style={styles.colDetails} />
          <Text style={[styles.colAmount, styles.bold]}>{f.cents(totals.totalCents)}</Text>
        </View>

        {statement.note && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('note')}</Text>
            <Text>{statement.note}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}

export default StatementPdf;

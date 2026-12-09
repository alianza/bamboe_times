import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  calcEntryEarnings,
  formatCents,
  formatDateKey,
  formatEntryHours,
  formatHours,
  formatPeriod,
} from '@/lib/commonUtils';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import type { EntryData, SettingsData, StatementData } from '@/lib/types';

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

type StatementPdfProps = { statement: StatementData; entries: EntryData[]; settings: SettingsData };

function EntryRows({ entries }: { entries: EntryData[] }) {
  return entries.map((entry) => (
    <View key={entry.id} style={styles.row} wrap={false}>
      <Text style={styles.colDate}>{formatDateKey(entry.date)}</Text>
      <Text style={styles.colDetails}>
        {entry.type === ENTRY_TYPES.hours
          ? `${formatEntryHours(entry)} × ${formatCents(entry.hourlyRateCents ?? 0)}`
          : `${entry.description || 'Treatment'} (${formatCents(entry.amountCents ?? 0)} × ${entry.cutPercent}%)`}
        {entry.note ? `\n${entry.note}` : ''}
      </Text>
      <Text style={styles.colAmount}>{formatCents(calcEntryEarnings(entry))}</Text>
    </View>
  ));
}

/**
 * Printable PDF version of a statement
 */
function StatementPdf({ statement, entries, settings }: StatementPdfProps) {
  const { totals } = statement;
  const hourEntries = entries.filter(({ type }) => type === ENTRY_TYPES.hours);
  const treatmentEntries = entries.filter(({ type }) => type === ENTRY_TYPES.treatment);

  return (
    <Document title={`Work report ${statement.periodStart} - ${statement.periodEnd}`} author={settings.displayName}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Work report</Text>
        {settings.displayName && <Text>{settings.displayName}</Text>}
        {settings.employerName && <Text style={styles.muted}>For: {settings.employerName}</Text>}
        <Text style={styles.muted}>Period: {formatPeriod(statement.periodStart, statement.periodEnd)}</Text>

        {hourEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hours</Text>
            <View style={styles.headerRow}>
              <Text style={[styles.colDate, styles.bold]}>Date</Text>
              <Text style={[styles.colDetails, styles.bold]}>Hours × rate</Text>
              <Text style={[styles.colAmount, styles.bold]}>Amount</Text>
            </View>
            <EntryRows entries={hourEntries} />
            <View style={styles.totalRow}>
              <Text style={[styles.colDate, styles.bold]}>Subtotal</Text>
              <Text style={styles.colDetails}>{formatHours(totals.totalHours)}</Text>
              <Text style={[styles.colAmount, styles.bold]}>{formatCents(totals.hoursPayCents)}</Text>
            </View>
          </View>
        )}

        {treatmentEntries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Treatments</Text>
            <View style={styles.headerRow}>
              <Text style={[styles.colDate, styles.bold]}>Date</Text>
              <Text style={[styles.colDetails, styles.bold]}>Treatment (amount × cut)</Text>
              <Text style={[styles.colAmount, styles.bold]}>Amount</Text>
            </View>
            <EntryRows entries={treatmentEntries} />
            <View style={styles.totalRow}>
              <Text style={[styles.colDate, styles.bold]}>Subtotal</Text>
              <Text style={styles.colDetails}>
                {totals.treatmentCount} treatments, {formatCents(totals.treatmentGrossCents)} gross
              </Text>
              <Text style={[styles.colAmount, styles.bold]}>{formatCents(totals.treatmentEarningsCents)}</Text>
            </View>
          </View>
        )}

        <View style={styles.grandTotal}>
          <Text style={[styles.colDate, styles.bold]}>Total</Text>
          <Text style={styles.colDetails} />
          <Text style={[styles.colAmount, styles.bold]}>{formatCents(totals.totalCents)}</Text>
        </View>

        {statement.note && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Note</Text>
            <Text>{statement.note}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
}

export default StatementPdf;

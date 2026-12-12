'use client';

import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { CopyIcon, FileDownIcon, Loader2Icon, MessageCircleIcon, Share2Icon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { setStatementStatus } from '@/lib/actions/statements';
import { buildReportText, buildWhatsAppUrl } from '@/lib/commonUtils';
import { useFormatters } from '@/lib/formatters';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { EmployerData, EntryData, SettingsData, StatementData } from '@/lib/types';

type ShareButtonsProps = {
  statement: StatementData;
  entries: EntryData[];
  settings: SettingsData;
  employer: EmployerData | null;
};

const subscribeNoop = () => () => {};

let canShareFilesResult: boolean | undefined;
/** File sharing is mainly supported on phones, where it can send the PDF straight to WhatsApp */
const canShareFiles = () =>
  (canShareFilesResult ??=
    navigator.canShare?.({ files: [new File([], 'report.pdf', { type: 'application/pdf' })] }) ?? false);

function ShareButtons({ statement, entries, settings, employer }: ShareButtonsProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const isDraft = statement.status === STATEMENT_STATUSES.draft;
  const t = useTranslations('Statements.share');
  const tReport = useTranslations('ReportText');
  const tPdf = useTranslations('Statements.pdf');
  const f = useFormatters();

  const text = buildReportText({
    settings,
    periodStart: statement.periodStart,
    periodEnd: statement.periodEnd,
    entries,
    totals: statement.totals,
    t: tReport,
    f,
  });
  const fileName = t('fileName', { from: statement.periodStart, to: statement.periodEnd });

  /** After sharing a draft, offer to mark it as sent */
  const offerMarkAsSent = () => {
    if (!isDraft) return;
    toast(t('didYouSend'), {
      duration: 15000,
      action: {
        label: t('markAsSent'),
        onClick: async () => {
          const result = await setStatementStatus(statement.id, STATEMENT_STATUSES.sent);
          if (result.success) toast.success(result.message);
          else toast.error(result.error);
        },
      },
    });
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('copied'));
      offerMarkAsSent();
    } catch {
      toast.error(t('copyFailed'));
    }
  };

  const shareText = async () => {
    try {
      await navigator.share({ text });
      offerMarkAsSent();
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error(t('shareFailed'));
    }
  };

  const generatePdf = async () => {
    const [{ pdf }, { default: StatementPdf }] = await Promise.all([
      import('@react-pdf/renderer'),
      import('./StatementPdf'),
    ]);
    // Rendered outside the React tree (no NextIntlClientProvider), so pass the translations along
    return pdf(
      <StatementPdf statement={statement} entries={entries} settings={settings} employer={employer} t={tPdf} f={f} />,
    ).toBlob();
  };

  const withPdf = async (handle: (blob: Blob) => Promise<void>) => {
    setIsGeneratingPdf(true);
    try {
      await handle(await generatePdf());
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      console.error(error);
      toast.error(t('pdfFailed'));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const downloadPdf = () =>
    withPdf(async (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      offerMarkAsSent();
    });

  const sharePdf = () =>
    withPdf(async (blob) => {
      const file = new File([blob], fileName, { type: 'application/pdf' });
      await navigator.share({ files: [file], title: t('pdfTitle') });
      offerMarkAsSent();
    });

  const canShare = useSyncExternalStore(
    subscribeNoop,
    () => 'share' in navigator,
    () => false,
  );
  const canSharePdf = useSyncExternalStore(subscribeNoop, canShareFiles, () => false);

  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={buildWhatsAppUrl(text, employer?.phone || undefined)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={offerMarkAsSent}
        className={buttonVariants({ className: 'bg-[#25D366] text-white hover:bg-[#1ebe5b]' })}
      >
        <MessageCircleIcon /> WhatsApp
      </a>
      <Button variant="outline" onClick={downloadPdf} disabled={isGeneratingPdf}>
        {isGeneratingPdf ? <Loader2Icon className="animate-spin" /> : <FileDownIcon />} PDF
      </Button>
      {canSharePdf && (
        <Button variant="outline" onClick={sharePdf} disabled={isGeneratingPdf}>
          <Share2Icon /> {t('sharePdf')}
        </Button>
      )}
      <Button variant="outline" onClick={copyText}>
        <CopyIcon /> {t('copyText')}
      </Button>
      {canShare && (
        <Button variant="outline" onClick={shareText}>
          <Share2Icon /> {t('share')}
        </Button>
      )}
    </div>
  );
}

export default ShareButtons;

'use client';

import { useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { CopyIcon, FileDownIcon, Loader2Icon, MessageCircleIcon, Share2Icon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { setStatementStatus } from '@/lib/actions/statements';
import { buildReportText, buildWhatsAppUrl } from '@/lib/commonUtils';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';
import type { EntryData, SettingsData, StatementData } from '@/lib/types';

type ShareButtonsProps = { statement: StatementData; entries: EntryData[]; settings: SettingsData };

const subscribeNoop = () => () => {};

let canShareFilesResult: boolean | undefined;
/** File sharing is mainly supported on phones, where it can send the PDF straight to WhatsApp */
const canShareFiles = () =>
  (canShareFilesResult ??=
    navigator.canShare?.({ files: [new File([], 'report.pdf', { type: 'application/pdf' })] }) ?? false);

function ShareButtons({ statement, entries, settings }: ShareButtonsProps) {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const isDraft = statement.status === STATEMENT_STATUSES.draft;

  const text = buildReportText({
    settings,
    periodStart: statement.periodStart,
    periodEnd: statement.periodEnd,
    entries,
    totals: statement.totals,
  });
  const fileName = `work-report-${statement.periodStart}-${statement.periodEnd}.pdf`;

  /** After sharing a draft, offer to mark it as sent */
  const offerMarkAsSent = () => {
    if (!isDraft) return;
    toast('Did you send the report?', {
      duration: 15000,
      action: {
        label: 'Mark as sent',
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
      toast.success('Report copied');
      offerMarkAsSent();
    } catch {
      toast.error('Could not copy the report');
    }
  };

  const shareText = async () => {
    try {
      await navigator.share({ text });
      offerMarkAsSent();
    } catch (error) {
      if ((error as Error).name !== 'AbortError') toast.error('Could not share the report');
    }
  };

  const generatePdf = async () => {
    const [{ pdf }, { default: StatementPdf }] = await Promise.all([
      import('@react-pdf/renderer'),
      import('./StatementPdf'),
    ]);
    return pdf(<StatementPdf statement={statement} entries={entries} settings={settings} />).toBlob();
  };

  const withPdf = async (handle: (blob: Blob) => Promise<void>) => {
    setIsGeneratingPdf(true);
    try {
      await handle(await generatePdf());
    } catch (error) {
      if ((error as Error).name === 'AbortError') return;
      console.error(error);
      toast.error('Could not create the PDF');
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
      await navigator.share({ files: [file], title: 'Work report' });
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
        href={buildWhatsAppUrl(text, settings.employerPhone || undefined)}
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
          <Share2Icon /> Share PDF
        </Button>
      )}
      <Button variant="outline" onClick={copyText}>
        <CopyIcon /> Copy text
      </Button>
      {canShare && (
        <Button variant="outline" onClick={shareText}>
          <Share2Icon /> Share
        </Button>
      )}
    </div>
  );
}

export default ShareButtons;

import React, { useState, useMemo } from 'react';
import {
  X,
  Share2,
  Download,
  FileText,
  Calendar,
  MessageSquare,
  Copy,
  Check,
  Printer,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Building2,
  Clock
} from 'lucide-react';
import { Customer, Transaction } from '../types';
import { Language } from '../translations';
import { BRAND, MeezanFlowLogo, PartyAvatar } from '../brand';
import { motion, useReducedMotion } from 'motion/react';
import {
  computeCustomerStatementData,
  generateCustomerStatementPdf,
  buildConciseReportSummaryText,
  formatRs,
  formatBalanceWithStatus
} from '../utils/customerReportPdf';

interface CustomerAccountReportModalProps {
  customer: Customer;
  allTransactions: Transaction[];
  businessName: string;
  language: Language;
  initialStartDate?: string;
  initialEndDate?: string;
  onClose: () => void;
}

type DatePreset = 'all' | 'thisMonth' | 'last30' | 'last90' | 'custom';

export default function CustomerAccountReportModal({
  customer,
  allTransactions,
  businessName,
  language,
  initialStartDate = '',
  initialEndDate = '',
  onClose
}: CustomerAccountReportModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const [datePreset, setDatePreset] = useState<DatePreset>(() =>
    initialStartDate || initialEndDate ? 'custom' : 'all'
  );
  const [startDate, setStartDate] = useState<string>(initialStartDate);
  const [endDate, setEndDate] = useState<string>(initialEndDate);

  // Action states & feedback banner
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'info' | 'success' | 'error';
    message: string;
  } | null>(null);

  // Apply date range presets
  const handleSelectPreset = (preset: DatePreset) => {
    setDatePreset(preset);
    setFeedbackBanner(null);

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'thisMonth') {
      const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const yyyy = firstOfMonth.getFullYear();
      const mm = String(firstOfMonth.getMonth() + 1).padStart(2, '0');
      setStartDate(`${yyyy}-${mm}-01`);
      setEndDate(todayStr);
    } else if (preset === 'last30') {
      const d = new Date(today);
      d.setDate(today.getDate() - 30);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(todayStr);
    } else if (preset === 'last90') {
      const d = new Date(today);
      d.setDate(today.getDate() - 90);
      setStartDate(d.toISOString().split('T')[0]);
      setEndDate(todayStr);
    }
  };

  // Compute full isolated customer statement data
  const statement = useMemo(() => {
    return computeCustomerStatementData({
      customer,
      allTransactions,
      businessName,
      startDate,
      endDate
    });
  }, [customer, allTransactions, businessName, startDate, endDate]);

  // Concise text summary for "Share Summary"
  const conciseSummaryText = useMemo(() => {
    return buildConciseReportSummaryText(statement, language);
  }, [statement, language]);

  // Helper: Trigger browser download of a Blob
  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  // =========================================================================
  // 1. DOWNLOAD PDF STATEMENT
  // =========================================================================
  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    setFeedbackBanner(null);
    try {
      const { blob, fileName } = generateCustomerStatementPdf(statement);
      triggerBlobDownload(blob, fileName);
      setFeedbackBanner({
        type: 'success',
        message:
          language === 'en'
            ? `PDF statement "${fileName}" has been downloaded to your device.`
            : `پی ڈی ایف اسٹیٹمنٹ (${fileName}) آپ کے ڈیوائس میں محفوظ کر دی گئی ہے۔`
      });
    } catch (err: any) {
      console.error('PDF generation failed:', err);
      setFeedbackBanner({
        type: 'error',
        message:
          language === 'en'
            ? `Could not generate PDF: ${err?.message || 'Unexpected error'}. Please try again.`
            : 'پی ڈی ایف تیار کرنے میں مسئلہ پیش آیا۔ دوبارہ کوشش کریں۔'
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // =========================================================================
  // 2. SHARE PDF (Native Web Share API with PDF file attachment)
  // =========================================================================
  const handleSharePdf = async () => {
    setIsGeneratingPdf(true);
    setFeedbackBanner(null);
    try {
      const { blob, file, fileName } = generateCustomerStatementPdf(statement);
      const shareTitle = `${BRAND.displayName} — Account Statement (${customer.name})`;
      const shareText = `Official ${BRAND.displayName} Account Statement for ${customer.name} (${statement.periodLabel}). Final Balance: ${formatBalanceWithStatus(statement.closingBalance)}`;

      const nav = navigator as any;

      // Check if device/browser supports sharing PDF files via native share sheet
      if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        try {
          await nav.share({
            files: [file],
            title: shareTitle,
            text: shareText
          });
          setFeedbackBanner({
            type: 'info',
            message:
              language === 'en'
                ? 'Native share sheet completed. Please confirm in your chosen app (WhatsApp, Email, etc.) that the message was sent.'
                : 'شیئر مینو کھل گیا۔ براہ کرم اپنی منتخب کردہ ایپ میں بھیجنے کی تصدیق کریں۔'
          });
          return;
        } catch (shareErr: any) {
          if (shareErr?.name === 'AbortError') {
            setFeedbackBanner({
              type: 'info',
              message:
                language === 'en'
                  ? 'Sharing was cancelled before sending.'
                  : 'شیئر کرنے کا عمل مکمل ہونے سے پہلے منسوخ کر دیا گیا۔'
            });
            return;
          }
          // Fall through to fallback if iframe/browser blocked file share
        }
      }

      // Fallback when browser does not support native file sharing:
      // Download the PDF automatically and invoke text share (if supported)
      triggerBlobDownload(blob, fileName);

      if (typeof nav.share === 'function') {
        try {
          await nav.share({
            title: shareTitle,
            text: conciseSummaryText
          });
          setFeedbackBanner({
            type: 'info',
            message:
              language === 'en'
                ? `PDF downloaded ("${fileName}") and share menu opened. Attach the downloaded PDF in your app to send the file.`
                : `پی ڈی ایف ڈاؤن لوڈ ہو گئی ہے (${fileName})۔ اپنی ایپ میں اس فائل کو منسلک کر کے بھیجیں۔`
          });
          return;
        } catch (textShareErr: any) {
          if (textShareErr?.name === 'AbortError') {
            setFeedbackBanner({
              type: 'info',
              message:
                language === 'en'
                  ? `Share menu closed. Your PDF statement ("${fileName}") was downloaded so you can share it manually.`
                  : `پی ڈی ایف فائل (${fileName}) آپ کے ڈیوائس پر ڈاؤن لوڈ کر دی گئی ہے۔`
            });
            return;
          }
        }
      }

      setFeedbackBanner({
        type: 'info',
        message:
          language === 'en'
            ? `Your browser does not support direct PDF file attachment in the system share sheet. We downloaded "${fileName}" to your device so you can attach it in WhatsApp or Email.`
            : `پی ڈی ایف فائل (${fileName}) آپ کے ڈیوائس میں محفوظ کر دی گئی ہے۔ آپ اسے واٹس ایپ یا ای میل میں اٹیچ کر کے بھیج سکتے ہیں۔`
      });
    } catch (err: any) {
      console.error('Share PDF error:', err);
      setFeedbackBanner({
        type: 'error',
        message:
          language === 'en'
            ? `Failed to prepare PDF for sharing: ${err?.message || 'Unknown error'}.`
            : 'پی ڈی ایف شیئر کرنے میں خرابی پیش آئی۔'
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // =========================================================================
  // 3. SHARE SUMMARY (Concise Text Summary via Native Share or Clipboard)
  // =========================================================================
  const handleShareSummary = async () => {
    setFeedbackBanner(null);
    const nav = navigator as any;
    const shareTitle = `${BRAND.displayName} — ${customer.name} Account Summary`;

    if (typeof nav.share === 'function') {
      try {
        await nav.share({
          title: shareTitle,
          text: conciseSummaryText
        });
        setFeedbackBanner({
          type: 'info',
          message:
            language === 'en'
              ? 'Account summary shared via your device share menu.'
              : 'کھاتہ خلاصہ شیئر مینو کے ذریعے کھول دیا گیا۔'
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          setFeedbackBanner({
            type: 'info',
            message:
              language === 'en'
                ? 'Summary sharing was cancelled.'
                : 'خلاصہ شیئر کرنے کا عمل منسوخ کر دیا گیا۔'
          });
          return;
        }
      }
    }

    // Fallback: Copy summary to clipboard
    try {
      await navigator.clipboard.writeText(conciseSummaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
      setFeedbackBanner({
        type: 'success',
        message:
          language === 'en'
            ? 'Account summary copied to clipboard! You can now paste it into WhatsApp, SMS, or Email.'
            : 'کھاتہ کا خلاصہ کاپی ہو گیا ہے! اب آپ اسے واٹس ایپ یا میسج میں پیسٹ کر سکتے ہیں۔'
      });
    } catch {
      setFeedbackBanner({
        type: 'error',
        message:
          language === 'en'
            ? 'Unable to access clipboard automatically. Please use the WhatsApp button below.'
            : 'کلپ بورڈ تک رسائی ممکن نہیں۔ براہ کرم نیچے واٹس ایپ بٹن استعمال کریں۔'
      });
    }
  };

  // =========================================================================
  // 4. WHATSAPP SHARING (Native PDF Share for WhatsApp OR PDF Download + wa.me)
  // =========================================================================
  const handleShareViaWhatsApp = async () => {
    setIsGeneratingPdf(true);
    setFeedbackBanner(null);

    try {
      const { blob, file, fileName } = generateCustomerStatementPdf(statement);
      const nav = navigator as any;

      // On mobile devices that support sharing files natively, open the native share sheet
      // so the user can pick WhatsApp and send the actual PDF file directly.
      if (
        typeof nav.share === 'function' &&
        typeof nav.canShare === 'function' &&
        nav.canShare({ files: [file] })
      ) {
        try {
          await nav.share({
            files: [file],
            title: `${BRAND.displayName} Statement — ${customer.name}`,
            text: conciseSummaryText
          });
          setFeedbackBanner({
            type: 'info',
            message:
              language === 'en'
                ? 'Share sheet opened with the PDF file. Select WhatsApp and tap Send inside WhatsApp to complete sending.'
                : 'پی ڈی ایف فائل کے ساتھ شیئر مینو کھل گیا۔ واٹس ایپ منتخب کر کے بھیجنے کا عمل مکمل کریں۔'
          });
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            setFeedbackBanner({
              type: 'info',
              message:
                language === 'en'
                  ? 'WhatsApp PDF sharing was cancelled before sending.'
                  : 'واٹس ایپ شیئرنگ مکمل ہونے سے پہلے منسوخ کر دی گئی۔'
            });
            return;
          }
        }
      }

      // If native file share is not supported (e.g. desktop web), download the PDF first
      // and open WhatsApp with the full formatted account statement text.
      triggerBlobDownload(blob, fileName);

      const cleanPhone = (customer.phone || '').replace(/[^0-9]/g, '');
      const waUrl = cleanPhone
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(conciseSummaryText)}`
        : `https://wa.me/?text=${encodeURIComponent(conciseSummaryText)}`;

      window.open(waUrl, '_blank', 'noopener,noreferrer');

      setFeedbackBanner({
        type: 'info',
        message:
          language === 'en'
            ? `PDF statement "${fileName}" has been saved to your device and WhatsApp has been opened. Attach the downloaded PDF in WhatsApp and press Send to complete sharing.`
            : `پی ڈی ایف فائل (${fileName}) ڈاؤن لوڈ ہو گئی ہے اور واٹس ایپ کھول دیا گیا ہے۔ واٹس ایپ میں پی ڈی ایف فائل اٹیچ کر کے سینڈ بٹن دبائیں۔`
      });
    } catch (err: any) {
      console.error('WhatsApp share error:', err);
      setFeedbackBanner({
        type: 'error',
        message:
          language === 'en'
            ? `Could not prepare WhatsApp report: ${err?.message || 'Unknown error'}.`
            : 'واٹس ایپ رپورٹ تیار کرنے میں مسئلہ پیش آیا۔'
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Copy concise summary helper
  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(conciseSummaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
      setFeedbackBanner({
        type: 'success',
        message:
          language === 'en'
            ? 'Concise account summary copied to clipboard.'
            : 'کھاتہ کا خلاصہ کلپ بورڈ پر کاپی ہو گیا۔'
      });
    } catch {
      // ignore
    }
  };

  // Open PDF in a new tab / print dialog
  const handlePrintStatement = () => {
    try {
      const { blob, fileName } = generateCustomerStatementPdf(statement);
      const blobUrl = URL.createObjectURL(blob);
      const printWin = window.open(blobUrl, '_blank');
      if (!printWin) {
        triggerBlobDownload(blob, fileName);
        setFeedbackBanner({
          type: 'info',
          message:
            language === 'en'
              ? `Popup was blocked by your browser, so "${fileName}" was downloaded directly for printing.`
              : `پرنٹ کے لیے پی ڈی ایف فائل (${fileName}) ڈاؤن لوڈ کر دی گئی ہے۔`
        });
      }
    } catch (err: any) {
      setFeedbackBanner({
        type: 'error',
        message: err?.message || 'Unable to print statement.'
      });
    }
  };

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={shouldReduceMotion ? undefined : { opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-center items-start sm:items-center p-2 sm:p-4 overflow-y-auto"
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="bg-[var(--bg)] border border-[var(--line)] rounded-3xl w-full max-w-5xl max-h-[94vh] flex flex-col shadow-2xl overflow-hidden my-auto text-[var(--ink)]"
      >
        {/* TOP MODAL BAR */}
        <div className="bg-[var(--bg2)] border-b border-[var(--line)] text-[var(--ink)] px-4 py-3.5 sm:px-6 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <MeezanFlowLogo size={36} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black tracking-wide truncate text-[var(--ink)]">
                {language === 'en'
                  ? 'Complete Customer Account Report & Share'
                  : 'مکمل گاہک کھاتہ رپورٹ اور شیئرنگ'}
              </h2>
              <p className="text-[11px] sm:text-xs text-[var(--mute)] font-bold truncate">
                {statement.appName} • {customer.name} ({customer.phone || 'No Phone'})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="p-2 rounded-full bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] text-[var(--ink)] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* SCROLLABLE BODY: CONTROLS + SHARING + LIVE FULL STATEMENT */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 space-y-5">
          {/* 1. DATE RANGE & REPORTING PERIOD BAR */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[var(--gold)]" />
                <span className="text-xs sm:text-sm font-extrabold text-[var(--ink)]">
                  {language === 'en' ? 'Select Reporting Period' : 'رپورٹ کی مدت منتخب کریں'}
                </span>
              </div>

              {/* Date Range Preset Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', labelEn: 'Complete History', labelUr: 'مکمل ریکارڈ' },
                    { id: 'thisMonth', labelEn: 'This Month', labelUr: 'اس ماہ' },
                    { id: 'last30', labelEn: 'Last 30 Days', labelUr: 'پچھلے 30 دن' },
                    { id: 'last90', labelEn: 'Last 90 Days', labelUr: 'پچھلے 90 دن' },
                    { id: 'custom', labelEn: 'Custom Dates', labelUr: 'مخصوص تاریخ' }
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      datePreset === preset.id
                        ? 'bg-[var(--gold)] text-[var(--gi)]'
                        : 'bg-[var(--bg2)] text-[var(--mute)] hover:text-[var(--ink)] border border-[var(--line)]'
                    }`}
                  >
                    {language === 'en' ? preset.labelEn : preset.labelUr}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Start & End Date Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 items-end">
              <div>
                <label className="block text-[11px] font-extrabold text-[var(--mute)] uppercase mb-1">
                  {language === 'en' ? 'Start Date (From)' : 'شروع کی تاریخ'}
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setDatePreset('custom');
                    setStartDate(e.target.value);
                  }}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-xs font-mono font-bold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[var(--mute)] uppercase mb-1">
                  {language === 'en' ? 'End Date (To)' : 'آخری تاریخ'}
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setDatePreset('custom');
                    setEndDate(e.target.value);
                  }}
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--bg)] text-xs font-mono font-bold text-[var(--ink)] focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
                />
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2">
                {(startDate || endDate) && (
                  <button
                    type="button"
                    onClick={() => handleSelectPreset('all')}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[var(--line)] bg-[var(--bg2)] text-xs font-bold text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer"
                  >
                    {language === 'en' ? 'Reset to All History' : 'مکمل ریکارڈ دکھائیں'}
                  </button>
                )}
                <div className="text-end">
                  <span className="block text-[11px] text-[var(--mute)] font-bold">
                    {language === 'en' ? 'Active Period' : 'منتخب مدت'}
                  </span>
                  <span className="text-xs font-extrabold text-[var(--good)]">
                    {statement.periodLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SHARING & EXPORT ACTION BUTTONS GRID */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-extrabold text-[var(--ink)]">
                {language === 'en'
                  ? 'Share or Export Official Statement'
                  : 'رپورٹ شیئر یا ڈاؤن لوڈ کریں'}
              </span>
              <span className="text-[11px] font-bold text-[var(--mute)]">
                {statement.rows.length}{' '}
                {language === 'en' ? 'transaction(s) in report' : 'لین دین شامل ہیں'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Option 1: Share PDF */}
              <button
                id="report-share-pdf-btn"
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleSharePdf}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl bg-[var(--gold)] text-[var(--gi)] font-extrabold text-xs sm:text-sm hover:brightness-105 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
              >
                <Share2 className="h-4 w-4 shrink-0" />
                <span>
                  {language === 'en' ? 'SHARE PDF' : 'پی ڈی ایف شیئر کریں'}
                </span>
              </button>

              {/* Option 2: Download PDF */}
              <button
                id="report-download-pdf-btn"
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleDownloadPdf}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl border-2 border-[var(--good)] bg-[var(--good)]/10 text-[var(--good)] font-extrabold text-xs sm:text-sm hover:bg-[var(--good)]/20 transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span>{language === 'en' ? 'Download PDF' : 'پی ڈی ایف ڈاؤن لوڈ'}</span>
              </button>

              {/* Option 3: WhatsApp PDF / Statement Share */}
              <button
                id="report-whatsapp-share-btn"
                type="button"
                disabled={isGeneratingPdf}
                onClick={handleShareViaWhatsApp}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl bg-[var(--good)] text-[#06241b] font-extrabold text-xs sm:text-sm hover:brightness-105 transition-all cursor-pointer disabled:opacity-50"
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span>
                  {language === 'en' ? 'WHATSAPP SHARE' : 'واٹس ایپ شیئر'}
                </span>
              </button>

              {/* Option 4: Share Summary Text */}
              <button
                id="report-share-summary-btn"
                type="button"
                onClick={handleShareSummary}
                className="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] font-extrabold text-xs sm:text-sm hover:border-[var(--gold)] transition-all cursor-pointer"
              >
                <FileText className="h-4 w-4 text-[var(--gold)] shrink-0" />
                <span>{language === 'en' ? 'Share Summary' : 'خلاصہ شیئر کریں'}</span>
              </button>
            </div>

            {/* Secondary Quick Utility Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg2)] transition-colors cursor-pointer"
                >
                  {copiedSummary ? (
                    <Check className="h-3.5 w-3.5 text-[var(--good)]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[var(--mute)]" />
                  )}
                  <span>
                    {copiedSummary
                      ? language === 'en'
                        ? 'Summary Copied!'
                        : 'خلاصہ کاپی ہو گیا!'
                      : language === 'en'
                      ? 'Copy Text Summary'
                      : 'خلاصہ کاپی کریں'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintStatement}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--ink)] hover:bg-[var(--bg2)] transition-colors cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[var(--good)]" />
                  <span>{language === 'en' ? 'Print / Open PDF' : 'پرنٹ کریں'}</span>
                </button>
              </div>

              <span className="text-[11px] text-[var(--mute)]">
                {language === 'en'
                  ? 'Supports WhatsApp, Email, Bluetooth & system share sheet'
                  : 'واٹس ایپ، ای میل اور بلوٹوتھ کے ذریعے شیئر کریں'}
              </span>
            </div>

            {/* Honest Status Feedback Banner */}
            {feedbackBanner && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold flex items-start gap-2.5 ${
                  feedbackBanner.type === 'success'
                    ? 'bg-[var(--good)]/10 border-[var(--good)]/30 text-[var(--good)]'
                    : feedbackBanner.type === 'error'
                    ? 'bg-[#b91c1c]/10 border-[#b91c1c]/30 dark:border-[#f08a6b]/40 text-[#b91c1c] dark:text-[#f08a6b]'
                    : 'bg-[var(--bg2)] border-[var(--line)] text-[var(--ink)]'
                }`}
              >
                {feedbackBanner.type === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#b91c1c] dark:text-[#f08a6b]" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--good)]" />
                )}
                <span className="flex-1 leading-relaxed">{feedbackBanner.message}</span>
                <button
                  type="button"
                  onClick={() => setFeedbackBanner(null)}
                  className="text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* 3. COMPLETE ACCOUNT STATEMENT DOCUMENT PREVIEW */}
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-2xl overflow-hidden shadow-sm">
            {/* Statement Document Branded Header */}
            <div className="bg-[#0b3327] border-b border-[#1b4a3b] text-[#f4efe2] p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <MeezanFlowLogo size={44} />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xl sm:text-2xl font-black tracking-wide text-[#f4efe2]">
                        {statement.appName}
                      </h3>
                      {statement.businessName &&
                        statement.businessName.toLowerCase() !==
                          statement.appName.toLowerCase() && (
                          <span className="text-xs font-extrabold bg-[#d9b449]/20 text-[#d9b449] border border-[#d9b449]/35 px-2.5 py-0.5 rounded-full">
                            {statement.businessName}
                          </span>
                        )}
                    </div>
                    <p className="text-xs text-[#9fb8ac] font-semibold mt-0.5">
                      {BRAND.tagline}
                    </p>
                  </div>
                </div>

                <div className="sm:text-end border-t sm:border-t-0 border-[#1b4a3b] pt-3 sm:pt-0">
                  <div className="text-xs font-black uppercase tracking-wider text-[#d9b449]">
                    {language === 'en' ? 'OFFICIAL ACCOUNT STATEMENT' : 'مکمل کھاتہ اسٹیٹمنٹ'}
                  </div>
                  <div className="text-xs font-bold text-[#f4efe2]/95 mt-1 flex sm:justify-end items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#5fd6a0]" />
                    <span>
                      {language === 'en' ? 'Generated:' : 'تاریخ اجرا:'}{' '}
                      {statement.generatedAtFormatted}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#9fb8ac] mt-0.5">
                    {language === 'en' ? 'Period:' : 'مدت:'} {statement.periodLabel}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              {/* Customer Contact Info & Final Status Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-[var(--bg)] border border-[var(--line)]">
                <div className="flex items-start gap-3.5">
                  <PartyAvatar name={customer.name} size="lg" />
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--mute)] block">
                      {language === 'en' ? 'Customer Account Holder' : 'گاہک کی تفصیل'}
                    </span>
                    <h4 className="text-base sm:text-lg font-extrabold text-[var(--ink)] break-words">
                      {customer.name}
                    </h4>
                    <div className="space-y-1 mt-1 text-xs text-[var(--ink)]">
                      <div className="flex items-center gap-1.5 font-mono">
                        <Phone className="h-3.5 w-3.5 text-[var(--good)] shrink-0" />
                        <span>{customer.phone || 'Not provided'}</span>
                      </div>
                      {customer.email && (
                        <div className="flex items-center gap-1.5 break-all">
                          <Mail className="h-3.5 w-3.5 text-[var(--good)] shrink-0" />
                          <span>{customer.email}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--mute)]">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {language === 'en' ? 'Managed by:' : 'کاروبار:'}{' '}
                          {statement.businessName}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-center md:items-end md:text-end border-t md:border-t-0 pt-3 md:pt-0 border-[var(--line)]">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--mute)]">
                    {language === 'en' ? 'Final Outstanding Balance' : 'حتمی بقایا بیلنس'}
                  </span>
                  <div
                    className={`text-2xl sm:text-3xl font-black tabular-nums mt-0.5 ${
                      statement.balanceDirection === 'receivable'
                        ? 'text-[#b91c1c] dark:text-[#f08a6b]'
                        : statement.balanceDirection === 'payable'
                        ? 'text-[var(--good)]'
                        : 'text-[var(--mute)]'
                    }`}
                  >
                    {formatRs(Math.abs(statement.closingBalance))}
                  </div>
                  <span className="text-xs text-[var(--mute)] mt-1">
                    {statement.balanceDirection === 'receivable'
                      ? language === 'en'
                        ? "Customer Owes Business (You'll Get)"
                        : 'گاہک کے ذمہ واجب الادا (آپ لیں گے)'
                      : statement.balanceDirection === 'payable'
                      ? language === 'en'
                        ? "Business Owes Customer (You'll Give)"
                        : 'کاروبار کے ذمہ واجب الادا (آپ دیں گے)'
                      : language === 'en'
                      ? 'Account Settled (Zero Balance)'
                      : 'کھاتہ بے باق ہے'}
                  </span>
                </div>
              </div>

              {/* 4 Key Accounting Metrics Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. Opening Balance */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg2)] border border-[var(--line)]">
                  <span className="text-[11px] font-extrabold text-[var(--mute)] uppercase block">
                    {language === 'en' ? 'Opening Balance' : 'ابتدائی بیلنس'}
                  </span>
                  <span className="text-base sm:text-lg font-extrabold tabular-nums text-[var(--ink)] mt-1 block">
                    {formatRs(Math.abs(statement.openingBalance))}
                  </span>
                  <span className="text-[11px] text-[var(--mute)]">
                    {statement.openingBalance > 0
                      ? language === 'en'
                        ? "Receivable (You'll Get)"
                        : 'وصول طلب'
                      : statement.openingBalance < 0
                      ? language === 'en'
                        ? "Payable (You'll Give)"
                        : 'واجب الادا'
                      : language === 'en'
                      ? 'Zero / Settled'
                      : 'بے باق'}
                  </span>
                </div>

                {/* 2. Total Credit */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--line)]">
                  <span className="text-[11px] font-extrabold text-[var(--mute)] uppercase block">
                    {language === 'en'
                      ? 'Total Credit (Payment Given)'
                      : 'کل ادھار / دیا گیا (Credit)'}
                  </span>
                  <span className="text-base sm:text-lg font-extrabold tabular-nums text-[#b91c1c] dark:text-[#f08a6b] mt-1 block">
                    {formatRs(statement.totalCredit)}
                  </span>
                  <span className="text-[11px] text-[var(--mute)]">
                    {statement.rows.filter((r) => r.type === 'credit').length}{' '}
                    {language === 'en' ? 'credit entries' : 'ادھار اندراجات'}
                  </span>
                </div>

                {/* 3. Total Debit */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--line)]">
                  <span className="text-[11px] font-extrabold text-[var(--mute)] uppercase block">
                    {language === 'en'
                      ? 'Total Debit (Payment Received)'
                      : 'کل وصولی (Payment Received)'}
                  </span>
                  <span className="text-base sm:text-lg font-extrabold tabular-nums text-[var(--good)] mt-1 block">
                    {formatRs(statement.totalDebit)}
                  </span>
                  <span className="text-[11px] text-[var(--mute)]">
                    {statement.rows.filter((r) => r.type === 'debit').length}{' '}
                    {language === 'en' ? 'payment entries' : 'وصولی اندراجات'}
                  </span>
                </div>

                {/* 4. Final Closing Balance */}
                <div className="p-3.5 rounded-2xl bg-[var(--bg)] border border-[var(--line)]">
                  <span className="text-[11px] font-extrabold text-[var(--mute)] uppercase block">
                    {language === 'en' ? 'Closing Balance' : 'حتمی بقایا بیلنس'}
                  </span>
                  <span
                    className={`text-base sm:text-lg font-extrabold tabular-nums mt-1 block ${
                      statement.balanceDirection === 'receivable'
                        ? 'text-[#b91c1c] dark:text-[#f08a6b]'
                        : statement.balanceDirection === 'payable'
                        ? 'text-[var(--good)]'
                        : 'text-[var(--ink)]'
                    }`}
                  >
                    {formatRs(Math.abs(statement.closingBalance))}
                  </span>
                  <span className="text-[11px] text-[var(--mute)]">
                    {statement.balanceDirection === 'receivable'
                      ? language === 'en'
                        ? 'Customer Owes You'
                        : 'گاہک نے دینے ہیں'
                      : statement.balanceDirection === 'payable'
                      ? language === 'en'
                        ? 'You Owe Customer'
                        : 'آپ نے دینے ہیں'
                      : language === 'en'
                      ? 'Account Settled'
                      : 'حساب برابر'}
                  </span>
                </div>
              </div>

              {/* Complete Chronological Ledger Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs sm:text-sm font-extrabold text-[var(--ink)] uppercase tracking-wider">
                    {language === 'en'
                      ? 'Itemized Transaction Ledger & Running Balance'
                      : 'مکمل لین دین اور بقایا بیلنس کی تفصیل'}
                  </h4>
                  <span className="text-xs text-[var(--mute)]">
                    {language === 'en' ? 'Chronological Order' : 'تاریخ وار ترتیب'}
                  </span>
                </div>

                <div className="overflow-x-auto border border-[var(--line)] rounded-2xl">
                  <table className="w-full text-start border-collapse min-w-[720px]">
                    <thead>
                      <tr className="bg-[#0b3327] text-[#f4efe2] text-[11px] font-extrabold uppercase">
                        <th className="py-3 px-3 text-center w-10">#</th>
                        <th className="py-3 px-3">{language === 'en' ? 'Date & Time' : 'تاریخ و وقت'}</th>
                        <th className="py-3 px-3">{language === 'en' ? 'Ref #' : 'حوالہ نمبر'}</th>
                        <th className="py-3 px-3">{language === 'en' ? 'Type' : 'قسم'}</th>
                        <th className="py-3 px-3">{language === 'en' ? 'Description' : 'تفصیل'}</th>
                        <th className="py-3 px-3 text-end">
                          {language === 'en' ? 'Credit / Given (Rs)' : 'ادھار / دیا گیا'}
                        </th>
                        <th className="py-3 px-3 text-end">
                          {language === 'en' ? 'Debit / Received (Rs)' : 'وصولی'}
                        </th>
                        <th className="py-3 px-3 text-end">
                          {language === 'en' ? 'Running Balance' : 'بقایا بیلنس'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)] text-xs">
                      {/* Explicit Opening Balance Row */}
                      <tr className="bg-[var(--bg2)] font-bold">
                        <td className="py-2.5 px-3 text-center text-[var(--mute)]">—</td>
                        <td className="py-2.5 px-3 font-mono text-[var(--ink)]">
                          {statement.startDate || (language === 'en' ? 'Account Start' : 'شروع سے')}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[var(--mute)]">OPEN-BAL</td>
                        <td className="py-2.5 px-3 text-[var(--ink)]">
                          {language === 'en' ? 'Opening Balance' : 'ابتدائی بیلنس'}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--mute)]">
                          {language === 'en'
                            ? 'Balance brought forward at start of reporting period'
                            : 'منتخب مدت کے آغاز پر ابتدائی بیلنس'}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono text-[#b91c1c] dark:text-[#f08a6b]">
                          {statement.openingBalance > 0 ? formatRs(statement.openingBalance) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono text-[var(--good)]">
                          {statement.openingBalance < 0
                            ? formatRs(Math.abs(statement.openingBalance))
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-end font-mono font-extrabold text-[var(--ink)]">
                          {formatRs(Math.abs(statement.openingBalance))}{' '}
                          <span className="text-[10px] text-[var(--mute)]">
                            {statement.openingBalance > 0
                              ? '(Dr)'
                              : statement.openingBalance < 0
                              ? '(Cr)'
                              : ''}
                          </span>
                        </td>
                      </tr>

                      {/* Transaction Rows */}
                      {statement.rows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 px-4 text-center text-[var(--mute)] italic"
                          >
                            {language === 'en'
                              ? 'No transactions recorded during the selected reporting period.'
                              : 'اس منتخب مدت کے دوران کوئی لین دین درج نہیں ہے۔'}
                          </td>
                        </tr>
                      ) : (
                        statement.rows.map((row) => {
                          const isCredit = row.type === 'credit';
                          return (
                            <tr
                              key={row.id}
                              className="hover:bg-[var(--bg2)]/60 transition-colors"
                            >
                              <td className="py-3 px-3 text-center font-mono text-[var(--mute)]">
                                {row.index}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <div className="font-bold text-[var(--ink)] font-mono">
                                  {row.date}
                                </div>
                                {row.time !== '—' && (
                                  <div className="text-[11px] text-[var(--mute)] font-mono">
                                    {row.time}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono text-[11px] text-[var(--mute)] whitespace-nowrap">
                                {row.referenceNumber}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 font-extrabold ${
                                    isCredit ? 'text-[#b91c1c] dark:text-[#f08a6b]' : 'text-[var(--good)]'
                                  }`}
                                >
                                  {isCredit ? (
                                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <ArrowDownLeft className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {isCredit
                                      ? language === 'en'
                                        ? 'Credit (Gave)'
                                        : 'ادھار (Credit)'
                                      : language === 'en'
                                      ? 'Payment (Got)'
                                      : 'وصولی (Payment)'}
                                  </span>
                                </span>
                              </td>
                              <td className="py-3 px-3 text-[var(--ink)] max-w-xs break-words">
                                {row.description}
                              </td>
                              <td className="py-3 px-3 text-end font-mono font-extrabold text-[#b91c1c] dark:text-[#f08a6b] whitespace-nowrap">
                                {row.paymentGiven > 0 ? formatRs(row.paymentGiven) : '—'}
                              </td>
                              <td className="py-3 px-3 text-end font-mono font-extrabold text-[var(--good)] whitespace-nowrap">
                                {row.paymentReceived > 0 ? formatRs(row.paymentReceived) : '—'}
                              </td>
                              <td className="py-3 px-3 text-end font-mono font-extrabold text-[var(--ink)] whitespace-nowrap">
                                {formatRs(Math.abs(row.runningBalance))}{' '}
                                <span
                                  className={`text-[10px] ${
                                    row.runningBalance > 0
                                      ? 'text-[#b91c1c] dark:text-[#f08a6b]'
                                      : row.runningBalance < 0
                                      ? 'text-[var(--good)]'
                                      : 'text-[var(--mute)]'
                                  }`}
                                >
                                  {row.runningBalance > 0
                                    ? '(Dr)'
                                    : row.runningBalance < 0
                                    ? '(Cr)'
                                    : ''}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-[var(--bg2)] border-t-2 border-[var(--line)] font-extrabold text-xs">
                        <td colSpan={4} className="py-3.5 px-3 text-[var(--ink)] uppercase">
                          {language === 'en' ? 'Period Totals & Closing Balance' : 'میزان اور حتمی بیلنس'}
                        </td>
                        <td className="py-3.5 px-3 text-[var(--mute)]">
                          {statement.rows.length}{' '}
                          {language === 'en' ? 'Transaction(s)' : 'لین دین'}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono text-[#b91c1c] dark:text-[#f08a6b] whitespace-nowrap">
                          {formatRs(statement.totalCredit)}
                        </td>
                        <td className="py-3.5 px-3 text-end font-mono text-[var(--good)] whitespace-nowrap">
                          {formatRs(statement.totalDebit)}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-end font-mono whitespace-nowrap ${
                            statement.balanceDirection === 'receivable'
                              ? 'text-[#b91c1c] dark:text-[#f08a6b]'
                              : statement.balanceDirection === 'payable'
                              ? 'text-[var(--good)]'
                              : 'text-[var(--ink)]'
                          }`}
                        >
                          {formatRs(Math.abs(statement.closingBalance))}{' '}
                          <span className="text-[10px]">
                            {statement.closingBalance > 0
                              ? '(Dr)'
                              : statement.closingBalance < 0
                              ? '(Cr)'
                              : ''}
                          </span>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Professional End-of-Statement Summary Box */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg2)] border border-[var(--line)] space-y-2">
                <h5 className="text-xs sm:text-sm font-black uppercase tracking-wider text-[var(--good)]">
                  {language === 'en'
                    ? 'Final Account Summary & Reconciliation'
                    : 'کھاتہ کا حتمی خلاصہ اور تصدیق'}
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[var(--ink)]">
                  <div>
                    • <strong>{language === 'en' ? 'Opening Balance:' : 'ابتدائی بیلنس:'}</strong>{' '}
                    {formatBalanceWithStatus(statement.openingBalance)}
                  </div>
                  <div>
                    •{' '}
                    <strong>
                      {language === 'en'
                        ? 'Total Credit / Payment Given:'
                        : 'کل ادھار / دیا گیا:'}
                    </strong>{' '}
                    <span className="text-[#b91c1c] dark:text-[#f08a6b] font-extrabold">
                      {formatRs(statement.totalCredit)}
                    </span>
                  </div>
                  <div>
                    •{' '}
                    <strong>
                      {language === 'en'
                        ? 'Total Debit / Payment Received:'
                        : 'کل وصولی:'}
                    </strong>{' '}
                    <span className="text-[var(--good)] font-extrabold">
                      {formatRs(statement.totalDebit)}
                    </span>
                  </div>
                  <div>
                    •{' '}
                    <strong>
                      {language === 'en' ? 'Final Outstanding Balance:' : 'حتمی بقایا بیلنس:'}
                    </strong>{' '}
                    <span
                      className={`font-extrabold ${
                        statement.balanceDirection === 'receivable'
                          ? 'text-[#b91c1c] dark:text-[#f08a6b]'
                          : statement.balanceDirection === 'payable'
                          ? 'text-[var(--good)]'
                          : ''
                      }`}
                    >
                      {formatRs(Math.abs(statement.closingBalance))} ({statement.balanceDirectionLabel})
                    </span>
                  </div>
                </div>
                <p className="text-xs font-extrabold text-[var(--ink)] pt-2 border-t border-[var(--line)]">
                  {statement.balanceSummarySentence}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

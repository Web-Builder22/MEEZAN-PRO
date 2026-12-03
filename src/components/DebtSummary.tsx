import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  MessageSquare,
  PlusCircle,
  Send,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Truck,
  UserCheck,
  Users
} from 'lucide-react';
import { Customer, Supplier, Transaction } from '../types';
import { Language, translations } from '../translations';
import { PartyAvatar } from '../brand';
import { motion, useReducedMotion } from 'motion/react';

export type RiskLevel = 'high' | 'medium' | 'low';

export interface CategorizedAccount {
  id: string;
  name: string;
  phone: string;
  amount: number;
  sharePercent: number;
  riskLevel: RiskLevel;
  riskReasonEn: string;
  riskReasonUr: string;
  updatedAt: string;
  daysSinceActivity: number | null;
  accountType: 'customer' | 'supplier' | 'customer-advance' | 'supplier-advance';
  rawCustomer?: Customer;
}

interface DebtSummaryProps {
  customers: Customer[];
  suppliers: Supplier[];
  transactions: Transaction[];
  lang: Language;
  getSingleSmsLink: (customerName: string, phone: string, balance: number) => string;
  getWhatsAppLink: (customerName: string, phone: string, balance: number) => string;
  onQuickRecordPayment: (customer: Customer) => void;
  onNavigateToAccount: (tab: 'customers' | 'suppliers', searchName: string) => void;
}

export default function DebtSummary({
  customers,
  suppliers,
  transactions,
  lang,
  getSingleSmsLink,
  getWhatsAppLink,
  onQuickRecordPayment,
  onNavigateToAccount
}: DebtSummaryProps) {
  const shouldReduceMotion = useReducedMotion();
  const t = translations[lang];
  const [riskFilter, setRiskFilter] = useState<'all' | 'high'>('all');
  const [showAllDebtors, setShowAllDebtors] = useState(false);
  const [showAllCreditors, setShowAllCreditors] = useState(false);

  const getDaysSince = (dateStr?: string): number | null => {
    if (!dateStr) return null;
    const parsed = new Date(dateStr).getTime();
    if (isNaN(parsed)) return null;
    const diffMs = Date.now() - parsed;
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  const lastTxByCustomer = useMemo(() => {
    const map: Record<string, string> = {};
    transactions.forEach((tx) => {
      if (!tx.customerId || !tx.date) return;
      if (!map[tx.customerId] || tx.date > map[tx.customerId]) {
        map[tx.customerId] = tx.date;
      }
    });
    return map;
  }, [transactions]);

  const evaluateAccountRisk = (
    amount: number,
    sharePercent: number,
    daysSinceActivity: number | null
  ): { level: RiskLevel; reasonEn: string; reasonUr: string } => {
    if (amount >= 25000 || (amount >= 10000 && sharePercent >= 30) || (amount >= 10000 && (daysSinceActivity ?? 0) >= 30)) {
      if ((daysSinceActivity ?? 0) >= 30) {
        return {
          level: 'high',
          reasonEn: `${daysSinceActivity}d overdue • High exposure`,
          reasonUr: `${daysSinceActivity} دن پرانا • بڑی رقم`
        };
      }
      if (sharePercent >= 30) {
        return {
          level: 'high',
          reasonEn: `${sharePercent.toFixed(0)}% concentration risk`,
          reasonUr: `کل ادھار کا ${sharePercent.toFixed(0)}% حصہ`
        };
      }
      return {
        level: 'high',
        reasonEn: 'Exceeds Rs 25,000 limit',
        reasonUr: '25,000 روپے سے زائد بقایا'
      };
    }

    if (amount >= 10000 || sharePercent >= 20 || (daysSinceActivity ?? 0) >= 14) {
      return {
        level: 'medium',
        reasonEn: `${sharePercent.toFixed(0)}% of total • Follow up`,
        reasonUr: `کل کا ${sharePercent.toFixed(0)}% • یاد دہانی کریں`
      };
    }

    return {
      level: 'low',
      reasonEn: 'Within normal credit limit',
      reasonUr: 'معمول کی حد کے اندر'
    };
  };

  const categorizedDebtors = useMemo<CategorizedAccount[]>(() => {
    const rawDebtors: {
      id: string;
      name: string;
      phone: string;
      amount: number;
      updatedAt: string;
      accountType: 'customer' | 'supplier-advance';
      rawCustomer?: Customer;
    }[] = [];

    customers.forEach((c) => {
      if (c && typeof c.balance === 'number' && c.balance > 0) {
        rawDebtors.push({
          id: c.id,
          name: c.name,
          phone: c.phone,
          amount: c.balance,
          updatedAt: lastTxByCustomer[c.id] || c.updatedAt,
          accountType: 'customer',
          rawCustomer: c
        });
      }
    });

    suppliers.forEach((s) => {
      if (s && typeof s.balance === 'number' && s.balance < 0) {
        rawDebtors.push({
          id: s.id,
          name: s.name,
          phone: s.phone,
          amount: Math.abs(s.balance),
          updatedAt: s.updatedAt,
          accountType: 'supplier-advance'
        });
      }
    });

    const totalReceivableAmount = rawDebtors.reduce((sum, item) => sum + item.amount, 0);

    return rawDebtors
      .sort((a, b) => b.amount - a.amount)
      .map((item) => {
        const sharePercent = totalReceivableAmount > 0 ? (item.amount / totalReceivableAmount) * 100 : 0;
        const days = getDaysSince(item.updatedAt);
        const risk = evaluateAccountRisk(item.amount, sharePercent, days);
        return {
          ...item,
          sharePercent,
          daysSinceActivity: days,
          riskLevel: risk.level,
          riskReasonEn: risk.reasonEn,
          riskReasonUr: risk.reasonUr
        };
      });
  }, [customers, suppliers, lastTxByCustomer]);

  const categorizedCreditors = useMemo<CategorizedAccount[]>(() => {
    const rawCreditors: {
      id: string;
      name: string;
      phone: string;
      amount: number;
      updatedAt: string;
      accountType: 'supplier' | 'customer-advance';
    }[] = [];

    suppliers.forEach((s) => {
      if (s && typeof s.balance === 'number' && s.balance > 0) {
        rawCreditors.push({
          id: s.id,
          name: s.name,
          phone: s.phone,
          amount: s.balance,
          updatedAt: s.updatedAt,
          accountType: 'supplier'
        });
      }
    });

    customers.forEach((c) => {
      if (c && typeof c.balance === 'number' && c.balance < 0) {
        rawCreditors.push({
          id: c.id,
          name: c.name,
          phone: c.phone,
          amount: Math.abs(c.balance),
          updatedAt: lastTxByCustomer[c.id] || c.updatedAt,
          accountType: 'customer-advance'
        });
      }
    });

    const totalPayableAmount = rawCreditors.reduce((sum, item) => sum + item.amount, 0);

    return rawCreditors
      .sort((a, b) => b.amount - a.amount)
      .map((item) => {
        const sharePercent = totalPayableAmount > 0 ? (item.amount / totalPayableAmount) * 100 : 0;
        const days = getDaysSince(item.updatedAt);
        const risk = evaluateAccountRisk(item.amount, sharePercent, days);
        return {
          ...item,
          sharePercent,
          daysSinceActivity: days,
          riskLevel: risk.level,
          riskReasonEn: risk.reasonEn,
          riskReasonUr: risk.reasonUr
        };
      });
  }, [suppliers, customers, lastTxByCustomer]);

  const totalReceivables = useMemo(
    () => categorizedDebtors.reduce((sum, d) => sum + d.amount, 0),
    [categorizedDebtors]
  );
  const totalPayables = useMemo(
    () => categorizedCreditors.reduce((sum, c) => sum + c.amount, 0),
    [categorizedCreditors]
  );

  const highRiskDebtors = useMemo(
    () => categorizedDebtors.filter((d) => d.riskLevel === 'high'),
    [categorizedDebtors]
  );
  const highRiskCreditors = useMemo(
    () => categorizedCreditors.filter((c) => c.riskLevel === 'high'),
    [categorizedCreditors]
  );

  const highRiskDebtorExposure = useMemo(
    () => highRiskDebtors.reduce((sum, d) => sum + d.amount, 0),
    [highRiskDebtors]
  );
  const highRiskCreditorExposure = useMemo(
    () => highRiskCreditors.reduce((sum, c) => sum + c.amount, 0),
    [highRiskCreditors]
  );

  const filteredDebtors = useMemo(() => {
    const list = riskFilter === 'high' ? highRiskDebtors : categorizedDebtors;
    return showAllDebtors ? list : list.slice(0, 5);
  }, [categorizedDebtors, highRiskDebtors, riskFilter, showAllDebtors]);

  const filteredCreditors = useMemo(() => {
    const list = riskFilter === 'high' ? highRiskCreditors : categorizedCreditors;
    return showAllCreditors ? list : list.slice(0, 5);
  }, [categorizedCreditors, highRiskCreditors, riskFilter, showAllCreditors]);

  const totalDebtorsMatchingFilter = riskFilter === 'high' ? highRiskDebtors.length : categorizedDebtors.length;
  const totalCreditorsMatchingFilter = riskFilter === 'high' ? highRiskCreditors.length : categorizedCreditors.length;

  const netPosition = totalReceivables - totalPayables;
  const combinedVolume = totalReceivables + totalPayables;
  const receivableRatio = combinedVolume > 0 ? Math.round((totalReceivables / combinedVolume) * 100) : 50;

  const getRiskBadge = (level: RiskLevel) => {
    if (level === 'high') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#b91c1c]/10 text-[#b91c1c] dark:text-[#f08a6b] border border-[#b91c1c]/30 dark:border-[#f08a6b]/40">
          <ShieldAlert className="h-2.5 w-2.5 shrink-0" />
          {t.highRisk}
        </span>
      );
    }
    if (level === 'medium') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-[var(--gold)] border border-[var(--gold)]/30">
          <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
          {t.mediumRisk}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-[var(--good)]/10 text-[var(--good)] border border-[var(--good)]/30">
        <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
        {t.lowRisk}
      </span>
    );
  };

  return (
    <motion.section
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.3 }}
      id="debt-summary-section"
      aria-label={t.debtSummaryTitle}
      className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-5"
    >
      {/* Section Header & Risk Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 border-b border-[var(--line)] pb-4">
        <div className="min-w-0">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--bg2)] border border-[var(--line)] text-[var(--gold)] flex items-center justify-center shrink-0">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--ink)] tracking-tight flex flex-wrap items-center gap-2">
                <span>{t.debtSummaryTitle}</span>
                {(highRiskDebtors.length > 0 || highRiskCreditors.length > 0) && (
                  <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-md bg-[#b91c1c]/10 text-[#b91c1c] dark:text-[#f08a6b] border border-[#b91c1c]/30 dark:border-[#f08a6b]/40">
                    {highRiskDebtors.length + highRiskCreditors.length} {t.highRisk}
                  </span>
                )}
              </h2>
              <p className="text-xs text-[var(--mute)] mt-0.5">
                {t.debtSummarySubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Filter Segmented Control */}
        <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto bg-[var(--bg2)] p-1 rounded-xl border border-[var(--line)]">
          <button
            type="button"
            id="debt-filter-all"
            onClick={() => setRiskFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer text-center truncate ${
              riskFilter === 'all'
                ? 'bg-[var(--gold)] text-[var(--gi)]'
                : 'text-[var(--mute)] hover:text-[var(--ink)]'
            }`}
          >
            {t.filterAllRisk} ({categorizedDebtors.length + categorizedCreditors.length})
          </button>
          <button
            type="button"
            id="debt-filter-high-risk"
            onClick={() => setRiskFilter('high')}
            className={`flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer truncate ${
              riskFilter === 'high'
                ? 'bg-[#b91c1c] dark:bg-[#f08a6b] text-white dark:text-[#06241b]'
                : 'text-[#b91c1c] dark:text-[#f08a6b] hover:bg-[#b91c1c]/10'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {t.filterHighRiskOnly} ({highRiskDebtors.length + highRiskCreditors.length})
            </span>
          </button>
        </div>
      </div>

      {/* High-Level Risk & Exposure Overview Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Card 1: High-Risk Debtor Exposure */}
        <div className="p-4 rounded-2xl bg-[var(--bg2)] border border-[#b91c1c]/30 dark:border-[#f08a6b]/35 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#b91c1c] dark:text-[#f08a6b]">
            <span>{lang === 'en' ? "You'll Get (High-Risk)" : 'ہائی رسک وصول طلب ادھار'}</span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[var(--card)] text-[#b91c1c] dark:text-[#f08a6b] border border-[var(--line)]">
              {highRiskDebtors.length} {lang === 'en' ? 'parties' : 'کھاتے'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-xl font-extrabold tabular-nums text-[#b91c1c] dark:text-[#f08a6b]">
              Rs {highRiskDebtorExposure.toLocaleString()}
            </span>
            <span className="text-[11px] font-bold text-[var(--mute)]">
              {totalReceivables > 0
                ? `${Math.round((highRiskDebtorExposure / totalReceivables) * 100)}% ${t.ofTotalReceivables}`
                : '0%'}
            </span>
          </div>
        </div>

        {/* Card 2: High-Risk Creditor Exposure */}
        <div className="p-4 rounded-2xl bg-[var(--bg2)] border border-[var(--good)]/35 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-extrabold text-[var(--good)]">
            <span>{lang === 'en' ? "You'll Give (Payables)" : 'واجب الادا قرض'}</span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[var(--card)] text-[var(--good)] border border-[var(--line)]">
              {highRiskCreditors.length} {lang === 'en' ? 'parties' : 'کھاتے'}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-xl font-extrabold tabular-nums text-[var(--good)]">
              Rs {highRiskCreditorExposure.toLocaleString()}
            </span>
            <span className="text-[11px] font-bold text-[var(--mute)]">
              {totalPayables > 0
                ? `${Math.round((highRiskCreditorExposure / totalPayables) * 100)}% ${t.ofTotalPayables}`
                : '0%'}
            </span>
          </div>
        </div>

        {/* Card 3: Net Position */}
        <div className="p-4 rounded-2xl bg-[var(--bg2)] border border-[var(--line)] flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-extrabold text-[var(--mute)]">
            <span>{t.netPosition}</span>
            <span
              className={`inline-flex items-center gap-0.5 text-[11px] font-extrabold ${
                netPosition >= 0 ? 'text-[#b91c1c] dark:text-[#f08a6b]' : 'text-[var(--good)]'
              }`}
            >
              {netPosition >= 0 ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {netPosition >= 0
                ? lang === 'en'
                  ? "Net You'll Get"
                  : 'وصولی زیادہ ہے'
                : lang === 'en'
                ? "Net You'll Give"
                : 'ادائیگی زیادہ ہے'}
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span
              className={`text-xl font-extrabold tabular-nums ${
                netPosition >= 0 ? 'text-[#b91c1c] dark:text-[#f08a6b]' : 'text-[var(--good)]'
              }`}
            >
              Rs {Math.abs(netPosition).toLocaleString()}
            </span>
            <span className="text-[10px] font-mono text-[var(--mute)]">
              {receivableRatio}% / {100 - receivableRatio}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-[var(--good)]/25 overflow-hidden flex">
            <div
              className="h-full bg-[#b91c1c] dark:bg-[#f08a6b] transition-all duration-300"
              style={{ width: `${receivableRatio}%` }}
              title={`${t.receivables}: Rs ${totalReceivables.toLocaleString()}`}
            />
          </div>
        </div>
      </div>

      {/* Categorized Columns: Top Debtors vs Top Creditors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT COLUMN: TOP DEBTORS */}
        <div className="flex flex-col border border-[var(--line)] rounded-2xl overflow-hidden bg-[var(--bg)]">
          <div className="p-4 bg-[var(--card)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-[#b91c1c]/10 text-[#b91c1c] dark:text-[#f08a6b] flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[var(--ink)] flex items-center gap-2">
                  <span>{t.topDebtors}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--bg2)] text-[var(--mute)]">
                    {totalDebtorsMatchingFilter}
                  </span>
                </h3>
                <p className="text-[11px] text-[var(--mute)]">
                  {lang === 'en' ? 'You will get:' : 'کل وصول طلب:'}{' '}
                  <strong className="text-[#b91c1c] dark:text-[#f08a6b] font-extrabold">
                    Rs {totalReceivables.toLocaleString()}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateToAccount('customers', '')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--gold)] text-[var(--ink)] text-[11px] font-bold transition-all cursor-pointer bg-[var(--bg2)]"
            >
              <Users className="h-3 w-3 text-[var(--good)]" />
              <span>{lang === 'en' ? 'Customers' : 'گاہک کھاتہ'}</span>
            </button>
          </div>

          <div className="divide-y divide-[var(--line)] flex-1">
            {filteredDebtors.length > 0 ? (
              filteredDebtors.map((debtor) => (
                <div
                  key={`${debtor.accountType}-${debtor.id}`}
                  className="p-3.5 sm:p-4 bg-[var(--card)] hover:bg-[var(--bg2)]/60 transition-colors flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PartyAvatar name={debtor.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-extrabold text-[var(--ink)] truncate">
                            {debtor.name}
                          </span>
                          {getRiskBadge(debtor.riskLevel)}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--mute)] mt-0.5 flex-wrap">
                          {debtor.phone && <span className="font-mono">{debtor.phone}</span>}
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-[var(--mute)]">
                            <Clock className="h-3 w-3" />
                            {lang === 'en' ? debtor.riskReasonEn : debtor.riskReasonUr}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <div className="text-sm sm:text-base font-extrabold tabular-nums text-[#b91c1c] dark:text-[#f08a6b]">
                        Rs {debtor.amount.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[var(--mute)]">
                        {lang === 'en' ? "You'll Get" : 'وصولی'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex-1 max-w-[160px] h-1.5 bg-[var(--bg2)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#b91c1c] dark:bg-[#f08a6b]"
                        style={{ width: `${Math.min(100, Math.max(8, debtor.sharePercent))}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {debtor.accountType === 'customer' && debtor.rawCustomer && (
                        <>
                          <button
                            type="button"
                            onClick={() => onQuickRecordPayment(debtor.rawCustomer!)}
                            className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-[var(--good)]/15 text-[var(--good)] hover:bg-[var(--good)]/25 transition-colors cursor-pointer"
                            title={t.recordRecovery}
                          >
                            <PlusCircle className="h-3 w-3" />
                            <span>{t.recordRecovery}</span>
                          </button>
                          {debtor.phone && (
                            <>
                              <a
                                href={getSingleSmsLink(debtor.name, debtor.phone, debtor.amount)}
                                className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-amber-500/15 text-[var(--gold)] hover:bg-amber-500/25 transition-colors"
                                title={t.sendSMS}
                              >
                                <Send className="h-2.5 w-2.5" />
                                <span>SMS</span>
                              </a>
                              <a
                                href={getWhatsAppLink(debtor.name, debtor.phone, debtor.amount)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2.5 py-1 rounded-md bg-[var(--good)]/15 text-[var(--good)] hover:bg-[var(--good)]/25 transition-colors"
                                title={t.whatsappReminder}
                              >
                                <MessageSquare className="h-2.5 w-2.5" />
                                <span>WA</span>
                              </a>
                            </>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToAccount(
                            debtor.accountType === 'customer' ? 'customers' : 'suppliers',
                            debtor.name
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--bg2)] transition-colors cursor-pointer"
                      >
                        <span>{t.viewAccount}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-[var(--mute)] flex flex-col items-center gap-2">
                <UserCheck className="h-6 w-6 text-[var(--good)]" />
                <span>{t.noDebtors}</span>
              </div>
            )}
          </div>

          {totalDebtorsMatchingFilter > 5 && (
            <button
              type="button"
              onClick={() => setShowAllDebtors(!showAllDebtors)}
              className="w-full py-2.5 px-4 bg-[var(--bg2)] hover:brightness-95 text-xs font-bold text-[var(--ink)] flex items-center justify-center gap-1.5 border-t border-[var(--line)] transition-all cursor-pointer"
            >
              <span>
                {showAllDebtors
                  ? lang === 'en'
                    ? 'Show Top 5 Only'
                    : 'صرف ٹاپ 5 دکھائیں'
                  : lang === 'en'
                  ? `View All ${totalDebtorsMatchingFilter} Parties`
                  : `تمام ${totalDebtorsMatchingFilter} کھاتے دیکھیں`}
              </span>
              {showAllDebtors ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* RIGHT COLUMN: TOP CREDITORS */}
        <div className="flex flex-col border border-[var(--line)] rounded-2xl overflow-hidden bg-[var(--bg)]">
          <div className="p-4 bg-[var(--card)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-[var(--good)]/15 text-[var(--good)] flex items-center justify-center">
                <ArrowDownLeft className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[var(--ink)] flex items-center gap-2">
                  <span>{t.topCreditors}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--bg2)] text-[var(--mute)]">
                    {totalCreditorsMatchingFilter}
                  </span>
                </h3>
                <p className="text-[11px] text-[var(--mute)]">
                  {lang === 'en' ? 'You will give:' : 'کل واجب الادا:'}{' '}
                  <strong className="text-[var(--good)] font-extrabold">
                    Rs {totalPayables.toLocaleString()}
                  </strong>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateToAccount('suppliers', '')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--line)] hover:border-[var(--gold)] text-[var(--ink)] text-[11px] font-bold transition-all cursor-pointer bg-[var(--bg2)]"
            >
              <Truck className="h-3 w-3 text-[var(--good)]" />
              <span>{lang === 'en' ? 'Suppliers' : 'سپلائرز کھاتہ'}</span>
            </button>
          </div>

          <div className="divide-y divide-[var(--line)] flex-1">
            {filteredCreditors.length > 0 ? (
              filteredCreditors.map((creditor) => (
                <div
                  key={`${creditor.accountType}-${creditor.id}`}
                  className="p-3.5 sm:p-4 bg-[var(--card)] hover:bg-[var(--bg2)]/60 transition-colors flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <PartyAvatar name={creditor.name} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-extrabold text-[var(--ink)] truncate">
                            {creditor.name}
                          </span>
                          {getRiskBadge(creditor.riskLevel)}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[var(--mute)] mt-0.5 flex-wrap">
                          {creditor.phone && <span className="font-mono">{creditor.phone}</span>}
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 text-[var(--mute)]">
                            <Clock className="h-3 w-3" />
                            {lang === 'en' ? creditor.riskReasonEn : creditor.riskReasonUr}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <div className="text-sm sm:text-base font-extrabold tabular-nums text-[var(--good)]">
                        Rs {creditor.amount.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-[var(--mute)]">
                        {lang === 'en' ? "You'll Give" : 'ادائیگی'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex-1 max-w-[160px] h-1.5 bg-[var(--bg2)] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--good)]"
                        style={{ width: `${Math.min(100, Math.max(8, creditor.sharePercent))}%` }}
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateToAccount(
                            creditor.accountType === 'supplier' ? 'suppliers' : 'customers',
                            creditor.name
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-[var(--bg2)] hover:border-[var(--gold)] border border-[var(--line)] text-[var(--ink)] transition-colors cursor-pointer"
                      >
                        <span>{t.viewAccount}</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-[var(--mute)] flex flex-col items-center gap-2">
                <CheckCircle2 className="h-6 w-6 text-[var(--good)]" />
                <span>{t.noCreditors}</span>
              </div>
            )}
          </div>

          {totalCreditorsMatchingFilter > 5 && (
            <button
              type="button"
              onClick={() => setShowAllCreditors(!showAllCreditors)}
              className="w-full py-2.5 px-4 bg-[var(--bg2)] hover:brightness-95 text-xs font-bold text-[var(--ink)] flex items-center justify-center gap-1.5 border-t border-[var(--line)] transition-all cursor-pointer"
            >
              <span>
                {showAllCreditors
                  ? lang === 'en'
                    ? 'Show Top 5 Only'
                    : 'صرف ٹاپ 5 دکھائیں'
                  : lang === 'en'
                  ? `View All ${totalCreditorsMatchingFilter} Parties`
                  : `تمام ${totalCreditorsMatchingFilter} کھاتے دیکھیں`}
              </span>
              {showAllCreditors ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>
    </motion.section>
  );
}

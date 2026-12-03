import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  User,
  Customer,
  Supplier,
  Transaction,
  CashBookEntry,
  StockItem,
  Invoice,
  FinancialStats
} from '../types';
import { Language } from '../translations';
import { ShieldAlert } from 'lucide-react';

export type AnalyticsTimeRange = '7d' | '30d' | '90d' | 'yearly';

export type AppTab =
  | 'dashboard'
  | 'intelligence'
  | 'business-operations'
  | 'customers'
  | 'suppliers'
  | 'transactions'
  | 'cashbook'
  | 'inventory'
  | 'invoices'
  | 'receivables'
  | 'payables'
  | 'staff-overview'
  | 'staff-directory'
  | 'staff-attendance'
  | 'staff-payroll'
  | 'staff-salary-history'
  | 'staff-reports'
  | 'settings';

interface BusinessDashboardProps {
  user: User;
  language: Language;
  stats: FinancialStats | null;
  analytics: any;
  customers: Customer[];
  suppliers: Supplier[];
  transactions: Transaction[];
  cashbook: CashBookEntry[];
  inventory: StockItem[];
  invoices: Invoice[];
  isSyncing: boolean;
  lastSync: string;
  hideBalance: boolean;
  onNavigateTab: (tab: AppTab) => void;
  onSelectCustomer: (customerId: string | null) => void;
  onOpenModal: (
    modal: 'customer' | 'supplier' | 'transaction' | 'cashbook' | 'inventory' | 'invoice' | 'backups' | null
  ) => void;
  onOpenCreditSale: () => void;
  onOpenRecordPayment: (customer?: Customer) => void;
  onOpenCustomerReport: (customer: Customer) => void;
  getSingleSmsLink: (customerName: string, phone: string, balance: number) => string;
  getWhatsAppLink: (customerName: string, phone: string, balance: number) => string;
}

function AnimatedRs({
  value,
  hideBalance,
  reducedMotion
}: {
  value: number;
  hideBalance: boolean;
  reducedMotion: boolean;
}) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (hideBalance || reducedMotion) {
      setDisplay(value);
      return;
    }
    const target = Number(value) || 0;
    const start = 0;
    const duration = 520;
    let rafId = 0;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (target - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, hideBalance, reducedMotion]);

  if (hideBalance) return <>Rs ••••</>;
  return <>Rs {Math.round(display).toLocaleString('en-US')}</>;
}

export default function BusinessDashboard({
  user,
  language,
  stats,
  customers,
  transactions,
  cashbook,
  invoices,
  isSyncing,
  hideBalance,
  onNavigateTab,
  onSelectCustomer,
  onOpenModal,
  onOpenCreditSale,
  onOpenRecordPayment,
  getWhatsAppLink
}: BusinessDashboardProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const now = new Date();
  const nowMs = now.getTime();
  const todayIso = now.toISOString().slice(0, 10);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (language === 'ur') {
      return h < 12 ? 'صبح بخیر' : h < 18 ? 'سہ پہر بخیر' : 'شام بخیر';
    }
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }, [language]);

  const formattedDate = useMemo(() => {
    try {
      return new Date().toLocaleDateString(language === 'en' ? 'en-GB' : 'ur-PK', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return todayIso;
    }
  }, [language, todayIso]);

  const firstName = useMemo(() => {
    const trimmed = (user.name || '').trim();
    return trimmed ? trimmed.split(/\s+/)[0] : 'User';
  }, [user.name]);

  const classifyCustomerStatus = (c: Customer): 'Paid' | 'Pending' | 'Overdue' => {
    if (c.balance <= 0) return 'Paid';
    const custTxs = transactions.filter((tx) => tx.customerId === c.id);
    const debitTxs = custTxs.filter((tx) => tx.type === 'debit');
    const isPromisedDue = Boolean(c.promisedPaymentDate && c.promisedPaymentDate <= todayIso);

    let daysSinceActivity = 0;
    if (debitTxs.length > 0) {
      const latestDebitMs = Math.max(...debitTxs.map((tx) => new Date(tx.date).getTime() || 0));
      daysSinceActivity = Math.floor((nowMs - latestDebitMs) / (1000 * 60 * 60 * 24));
    } else if (custTxs.length > 0) {
      const earliestTxMs = Math.min(...custTxs.map((tx) => new Date(tx.date).getTime() || nowMs));
      daysSinceActivity = Math.floor((nowMs - earliestTxMs) / (1000 * 60 * 60 * 24));
    }

    if (daysSinceActivity > 30 || isPromisedDue) return 'Overdue';
    return 'Pending';
  };

  const todaysSales = useMemo(() => {
    const todayCashSales = cashbook
      .filter(
        (cb) =>
          cb &&
          cb.date === todayIso &&
          cb.type === 'cash-in' &&
          (cb.category === 'Sales' || cb.category === 'Customer Payment')
      )
      .reduce((sum, cb) => sum + (Number(cb.amount) || 0), 0);

    const todayCreditSales = transactions
      .filter((tx) => tx && tx.date === todayIso && tx.type === 'credit')
      .reduce((sum, tx) => sum + (Number(tx.amount) || 0), 0);

    const todayUnpaidWalkinInvoices = invoices
      .filter((inv) => inv && inv.date === todayIso && !inv.isPaid && !inv.customerId)
      .reduce((sum, inv) => sum + (Number(inv.total) || 0), 0);

    return todayCashSales + todayCreditSales + todayUnpaidWalkinInvoices;
  }, [cashbook, transactions, invoices, todayIso]);

  const pendingReceivablesAmount = useMemo(() => {
    if (stats && typeof stats.receivables === 'number') {
      return stats.receivables;
    }
    return customers.filter((c) => c.balance > 0).reduce((sum, c) => sum + c.balance, 0);
  }, [stats, customers]);

  const pendingCustomersList = useMemo(
    () =>
      customers
        .filter((c) => c.balance > 0)
        .sort((a, b) => b.balance - a.balance),
    [customers]
  );

  // Real 6-month Sales vs Expenses series for the clean SVG grouped bar chart
  const sixMonthSeries = useMemo(() => {
    const months: { key: string; label: string; sales: number; expenses: number }[] = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, sales: 0, expenses: 0 });
    }

    const byKey = new Map(months.map((m) => [m.key, m]));

    transactions.forEach((tx) => {
      const key = (tx.date || '').slice(0, 7);
      const bucket = byKey.get(key);
      if (!bucket) return;
      if (tx.type === 'credit') {
        bucket.sales += Number(tx.amount) || 0;
      }
    });

    cashbook.forEach((cb) => {
      const key = (cb.date || '').slice(0, 7);
      const bucket = byKey.get(key);
      if (!bucket) return;
      if (cb.type === 'cash-in' && (cb.category === 'Sales' || cb.category === 'Customer Payment')) {
        bucket.sales += Number(cb.amount) || 0;
      } else if (cb.type === 'cash-out') {
        bucket.expenses += Number(cb.amount) || 0;
      }
    });

    invoices.forEach((inv) => {
      if (inv.customerId) return; // avoid double counting customer credit invoices
      const key = (inv.date || '').slice(0, 7);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.sales += Number(inv.total) || 0;
      }
    });

    return months;
  }, [transactions, cashbook, invoices, now]);

  const chartMax = useMemo(() => {
    const rawMax = sixMonthSeries.reduce(
      (max, m) => Math.max(max, m.sales, m.expenses),
      0
    );
    if (rawMax <= 0) return 100000;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil((rawMax * 1.15) / magnitude) * magnitude;
  }, [sixMonthSeries]);

  const recentFeed = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle: string;
      amount: number;
      isPositive: boolean;
      sortTime: number;
      onClick: () => void;
    }[] = [];

    transactions.forEach((tx) => {
      const isPayment = tx.type === 'debit';
      items.push({
        id: `tx-${tx.id}`,
        title: tx.description
          ? `${tx.customerName}: ${tx.description}`
          : `${isPayment ? (language === 'en' ? 'Payment' : 'وصولی') : language === 'en' ? 'Sale' : 'فروخت'}: ${tx.customerName}`,
        subtitle: `${tx.date} · ${isPayment ? (language === 'en' ? 'Payment' : 'وصولی') : language === 'en' ? 'Credit sale' : 'ادھار فروخت'}`,
        amount: tx.amount,
        isPositive: isPayment,
        sortTime: tx.createdAt ? new Date(tx.createdAt).getTime() : new Date(tx.date).getTime(),
        onClick: () => {
          onSelectCustomer(tx.customerId);
          onNavigateTab('customers');
        }
      });
    });

    cashbook.forEach((cb) => {
      const isIn = cb.type === 'cash-in';
      items.push({
        id: `cb-${cb.id}`,
        title: cb.description || cb.category || (isIn ? 'Cash sale' : 'Business expense'),
        subtitle: `${cb.date} · ${isIn ? (language === 'en' ? 'Cash in' : 'آمدنی') : language === 'en' ? 'Expense' : 'خرچ'}`,
        amount: cb.amount,
        isPositive: isIn,
        sortTime: new Date(cb.date).getTime(),
        onClick: () => onNavigateTab('cashbook')
      });
    });

    return items
      .sort((a, b) => (b.sortTime || 0) - (a.sortTime || 0))
      .slice(0, 5);
  }, [transactions, cashbook, language, onNavigateTab, onSelectCustomer]);

  const formatRs = (amount: number) =>
    hideBalance ? 'Rs ••••' : `Rs ${Math.round(amount).toLocaleString('en-US')}`;

  const W = 640;
  const H = 250;
  const bw = 22;
  const gp = (W - 60) / 6;

  return (
    <div className="space-y-5">
      {/* Greeting Header */}
      <div>
        <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
          {greeting}, {firstName}
        </h1>
        <p className="text-[16px] text-[var(--mute)] mt-1.5 mb-[28px]">
          {user.businessName} · {formattedDate}
        </p>
      </div>

      {/* 4 KPI Cards */}
      {isSyncing && !stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 rounded-[18px] skeleton-shimmer border border-[var(--line)]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            onClick={() => onNavigateTab('invoices')}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[24px] cursor-pointer hover:border-[var(--gold)] transition-colors"
          >
            <div className="text-[14.5px] font-medium text-[var(--mute)] mb-2.5">
              {language === 'en' ? 'Total sales' : 'کل فروخت'}
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.2] text-[var(--ink)] tabular-nums">
              <AnimatedRs
                value={stats?.totalSales || 0}
                hideBalance={hideBalance}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div className="text-[14px] mt-2 text-[var(--mute)]">
              <span className="text-[var(--good)] font-semibold">
                {formatRs(todaysSales)}
              </span>{' '}
              {language === 'en' ? 'today' : 'آج'}
            </div>
          </div>

          <div
            onClick={() => onNavigateTab('cashbook')}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[24px] cursor-pointer hover:border-[var(--gold)] transition-colors"
          >
            <div className="text-[14.5px] font-medium text-[var(--mute)] mb-2.5">
              {language === 'en' ? 'Expenses' : 'اخراجات'}
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.2] text-[var(--ink)] tabular-nums">
              <AnimatedRs
                value={stats?.totalExpenses || 0}
                hideBalance={hideBalance}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div className="text-[14px] mt-2 text-[var(--mute)]">
              {cashbook.filter((c) => c.type === 'cash-out').length}{' '}
              {language === 'en' ? 'cashbook entries' : 'اندراجات'}
            </div>
          </div>

          <div
            onClick={() => onNavigateTab('intelligence')}
            className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[24px] cursor-pointer hover:border-[var(--gold)] transition-colors"
          >
            <div className="text-[14.5px] font-medium text-[var(--mute)] mb-2.5">
              {language === 'en' ? 'Net profit' : 'خالص منافع'}
            </div>
            {user.role !== 'Employee' ? (
              <>
                <div className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.2] text-[var(--ink)] tabular-nums">
                  <AnimatedRs
                    value={stats?.profit || 0}
                    hideBalance={hideBalance}
                    reducedMotion={prefersReducedMotion}
                  />
                </div>
                <div className="text-[14px] mt-2 text-[var(--mute)]">
                  <span className="text-[var(--good)] font-semibold">
                    {formatRs(stats?.cashInHand || 0)}
                  </span>{' '}
                  {language === 'en' ? 'cash in hand' : 'نقد رقم'}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-[15px] font-medium text-[var(--mute)] mt-2">
                <ShieldAlert className="h-4 w-4" />
                <span>{language === 'en' ? 'Restricted' : 'محدود'}</span>
              </div>
            )}
          </div>

          <div
            onClick={() => onNavigateTab('receivables')}
            className="bg-[var(--card)] border border-[var(--gold)]/45 rounded-[18px] p-5 sm:p-[24px] cursor-pointer hover:border-[var(--gold)] transition-colors relative overflow-hidden"
          >
            <div className="text-[14.5px] font-medium text-[var(--mute)] mb-2.5 flex items-center justify-between gap-2">
              <span>{language === 'en' ? 'Outstanding' : 'واجب الوصول'}</span>
              <span className="w-2 h-2 rounded-full bg-[var(--gold)] shrink-0" />
            </div>
            <div className="text-[26px] sm:text-[28px] font-bold tracking-[-0.02em] leading-[1.2] text-[var(--gold)] tabular-nums">
              <AnimatedRs
                value={pendingReceivablesAmount}
                hideBalance={hideBalance}
                reducedMotion={prefersReducedMotion}
              />
            </div>
            <div className="text-[14px] mt-2 text-[var(--mute)]">
              {language === 'en'
                ? `From ${pendingCustomersList.length} customers`
                : `${pendingCustomersList.length} گاہکوں سے`}
            </div>
          </div>
        </div>
      )}

      {/* Row 2: Sales & Expenses Chart + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-5">
        {/* Sales and Expenses Card */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">
              {language === 'en' ? 'Sales and expenses' : 'فروخت اور اخراجات'}
            </h2>
            <div className="flex items-center gap-[18px] text-[14px] text-[var(--mute)]">
              <span className="inline-flex items-center gap-[7px]">
                <i className="inline-block w-2.5 h-2.5 rounded-[3px] bg-[var(--good)]" />
                {language === 'en' ? 'Sales' : 'فروخت'}
              </span>
              <span className="inline-flex items-center gap-[7px]">
                <i className="inline-block w-2.5 h-2.5 rounded-[3px] bg-[var(--gold)]" />
                {language === 'en' ? 'Expenses' : 'اخراجات'}
              </span>
            </div>
          </div>

          {user.role !== 'Employee' ? (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label="Sales and expenses for the last six months"
              className="block w-full h-auto"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const val = Math.round(chartMax * ratio);
                const y = H - 30 - ratio * (H - 50);
                const labelText =
                  val === 0
                    ? '0'
                    : val >= 1000000
                      ? `${(val / 1000000).toFixed(1)}M`
                      : `${Math.round(val / 1000)}k`;
                return (
                  <g key={idx}>
                    <line
                      x1="46"
                      x2={W}
                      y1={y}
                      y2={y}
                      stroke="var(--line)"
                    />
                    <text
                      x="38"
                      y={y + 4}
                      textAnchor="end"
                      fill="var(--mute)"
                      fontSize="12.5"
                    >
                      {hideBalance ? '•' : labelText}
                    </text>
                  </g>
                );
              })}

              {sixMonthSeries.map((m, i) => {
                const x = 56 + i * gp + gp / 2 - bw - 2;
                const hs = Math.max(0, (m.sales / chartMax) * (H - 50));
                const he = Math.max(0, (m.expenses / chartMax) * (H - 50));
                const baseY = H - 30;
                return (
                  <g key={m.key}>
                    <motion.rect
                      x={x}
                      width={bw}
                      rx="5"
                      fill="var(--good)"
                      initial={prefersReducedMotion ? { y: baseY - hs, height: hs } : { y: baseY, height: 0 }}
                      animate={{ y: baseY - hs, height: hs }}
                      transition={{ duration: 0.45, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.rect
                      x={x + bw + 4}
                      width={bw}
                      rx="5"
                      fill="var(--gold)"
                      opacity={0.78}
                      initial={prefersReducedMotion ? { y: baseY - he, height: he } : { y: baseY, height: 0 }}
                      animate={{ y: baseY - he, height: he }}
                      transition={{ duration: 0.45, delay: i * 0.05 + 0.04, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <text
                      x={x + bw + 2}
                      y={H - 8}
                      textAnchor="middle"
                      fill="var(--mute)"
                      fontSize="12.5"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="py-12 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'Sales and profit charts are available to Owner and Manager roles.'
                : 'فروخت اور منافع کے چارٹس صرف مالک یا مینیجر کے لیے ہیں۔'}
            </div>
          )}
        </div>

        {/* Quick Actions Card */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
          <h2 className="text-[20px] font-semibold text-[var(--ink)] mb-5">
            {language === 'en' ? 'Quick actions' : 'فوری عمل'}
          </h2>
          <div className="grid gap-3">
            <button
              type="button"
              onClick={onOpenCreditSale}
              className="w-full flex items-center justify-start gap-2 px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] hover:brightness-105 cursor-pointer transition-all"
            >
              + {language === 'en' ? 'New sale' : 'نئی فروخت'}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('customer')}
              className="w-full flex items-center justify-start gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[15.5px] cursor-pointer transition-colors"
            >
              + {language === 'en' ? 'Add customer' : 'نیا گاہک'}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('invoice')}
              className="w-full flex items-center justify-start gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[15.5px] cursor-pointer transition-colors"
            >
              + {language === 'en' ? 'Create invoice' : 'نیا بل'}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('cashbook')}
              className="w-full flex items-center justify-start gap-2 px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[15.5px] cursor-pointer transition-colors"
            >
              + {language === 'en' ? 'Record expense' : 'خرچ درج کریں'}
            </button>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Transactions + Outstanding Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.7fr_1fr] gap-5">
        {/* Recent Transactions Card */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">
              {language === 'en' ? 'Recent transactions' : 'حالیہ لین دین'}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="px-3.5 py-2 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14.5px] cursor-pointer transition-colors"
            >
              {language === 'en' ? 'View all' : 'سب دیکھیں'}
            </button>
          </div>

          {recentFeed.length > 0 ? (
            <div>
              {recentFeed.map((item, idx) => (
                <div
                  key={item.id}
                  onClick={item.onClick}
                  className={`flex items-center justify-between gap-3.5 cursor-pointer hover:opacity-85 transition-opacity ${
                    idx === 0
                      ? 'pb-3.5'
                      : 'py-3.5 border-t border-[var(--line)]'
                  }`}
                >
                  <div className="min-w-0">
                    <b className="block font-semibold text-[15.5px] text-[var(--ink)] truncate">{item.title}</b>
                    <span className="text-[14px] text-[var(--mute)]">
                      {item.subtitle}
                    </span>
                  </div>
                  <b
                    className={`font-semibold text-[15.5px] shrink-0 tabular-nums ${
                      item.isPositive ? 'text-[var(--good)]' : 'text-[var(--ink)]'
                    }`}
                  >
                    {hideBalance
                      ? 'Rs ••••'
                      : `${item.isPositive ? '+' : '-'}Rs ${item.amount.toLocaleString('en-US')}`}
                  </b>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-7 text-center text-[15px] text-[var(--mute)]">
              {language === 'en' ? 'No transactions recorded yet.' : 'ابھی کوئی لین دین موجود نہیں۔'}
            </div>
          )}
        </div>

        {/* Outstanding Payments Card */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">
              {language === 'en' ? 'Outstanding payments' : 'واجب الوصول ادائیگیاں'}
            </h2>
          </div>

          {pendingCustomersList.length > 0 ? (
            <div>
              {pendingCustomersList.slice(0, 5).map((c, idx) => {
                const status = classifyCustomerStatus(c);
                const badgeClass =
                  status === 'Overdue'
                    ? 'text-[#b91c1c] dark:text-[#f08a6b] bg-[#b91c1c]/10 dark:bg-[#f08a6b]/14'
                    : 'text-[var(--gold)] bg-[var(--gold)]/12';
                const statusText =
                  status === 'Overdue'
                    ? language === 'en'
                      ? 'Overdue'
                      : 'میعاد ختم'
                    : language === 'en'
                      ? 'Pending'
                      : 'باقی';

                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-3.5 ${
                      idx === 0
                        ? 'pb-3.5'
                        : 'py-3.5 border-t border-[var(--line)]'
                    }`}
                  >
                    <div
                      onClick={() => {
                        onSelectCustomer(c.id);
                        onNavigateTab('customers');
                      }}
                      className="min-w-0 cursor-pointer"
                    >
                      <b className="block font-semibold text-[15.5px] text-[var(--ink)] truncate">{c.name}</b>
                      <span
                        className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[13px] font-semibold ${badgeClass}`}
                      >
                        {statusText}
                      </span>
                    </div>

                    <div className="text-end shrink-0">
                      <b className="block font-semibold text-[15.5px] text-[var(--ink)] tabular-nums">
                        {formatRs(c.balance)}
                      </b>
                      {c.phone ? (
                        <a
                          href={getWhatsAppLink(c.name, c.phone, c.balance)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block mt-1.5 px-3.5 py-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14px] transition-colors"
                        >
                          {language === 'en' ? 'Remind' : 'یاد دہانی'}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenRecordPayment(c)}
                          className="inline-block mt-1.5 px-3.5 py-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] font-semibold text-[14px] cursor-pointer transition-colors"
                        >
                          {language === 'en' ? 'Record' : 'وصولی'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-7 text-center text-[15px] text-[var(--mute)]">
              {language === 'en' ? 'All customer balances are settled.' : 'تمام کھاتے برابر ہیں۔'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  Cell
} from 'recharts';
import { Customer, Transaction, CashBookEntry, StockItem, Invoice } from '../types';

export type AnalyticsTimeRange = '7d' | '30d' | '90d' | 'yearly';

interface LegacyAnalyticsData {
  weeklyData: { date: string; sales: number; expenses: number; profit: number }[];
  categoryStats: { name: string; value: number }[];
}

interface DashboardChartsProps {
  analytics: LegacyAnalyticsData | null;
  lang: 'en' | 'ur';
  transactions?: Transaction[];
  cashbook?: CashBookEntry[];
  invoices?: Invoice[];
  customers?: Customer[];
  inventory?: StockItem[];
  range?: AnalyticsTimeRange;
  onRangeChange?: (range: AnalyticsTimeRange) => void;
  hideBalance?: boolean;
  showTimeFilterBar?: boolean;
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  borderRadius: '12px',
  border: '1px solid var(--line)',
  color: 'var(--ink)',
  fontSize: '12px',
  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)'
};

const AGEING_COLORS = ['#5fd6a0', '#2b9c75', '#d9b449', '#f08a6b'];

function toIsoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatShortDate(iso: string, lang: 'en' | 'ur'): string {
  try {
    const dt = new Date(`${iso}T00:00:00`);
    return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'ur-PK', {
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return iso.slice(5);
  }
}

function formatShortMonth(ym: string, lang: 'en' | 'ur'): string {
  try {
    const dt = new Date(`${ym}-01T00:00:00`);
    return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'ur-PK', {
      month: 'short',
      year: '2-digit'
    });
  } catch {
    return ym;
  }
}

export default function DashboardCharts({
  analytics,
  lang,
  transactions = [],
  cashbook = [],
  invoices = [],
  customers = [],
  inventory = [],
  range: controlledRange,
  onRangeChange,
  hideBalance = false,
  showTimeFilterBar = true
}: DashboardChartsProps) {
  const [internalRange, setInternalRange] = useState<AnalyticsTimeRange>('30d');
  const range = controlledRange ?? internalRange;
  const handleRangeChange = (next: AnalyticsTimeRange) => {
    if (onRangeChange) {
      onRangeChange(next);
    } else {
      setInternalRange(next);
    }
  };

  const currencyFormatter = (val: any) => {
    const num = Number(val) || 0;
    if (hideBalance) return 'Rs ••••';
    return `Rs ${num.toLocaleString()}`;
  };

  // Compute time-series data for Revenue vs Expenses AND Cash Flow Trends from real app records
  const timeSeriesData = useMemo(() => {
    const hasRawRecords = transactions.length > 0 || cashbook.length > 0 || invoices.length > 0;
    if (!hasRawRecords && analytics?.weeklyData?.length) {
      return analytics.weeklyData.map((row) => ({
        label: row.date,
        revenue: row.sales,
        expenses: row.expenses,
        cashIn: row.sales,
        cashOut: row.expenses,
        netCashFlow: row.profit
      }));
    }

    const now = new Date();
    if (range === 'yearly') {
      // Last 12 months aggregated by YYYY-MM
      const months: string[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        months.push(ym);
      }

      return months.map((ym) => {
        const cashIn = cashbook
          .filter((cb) => cb.type === 'cash-in' && cb.date?.startsWith(ym))
          .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
        const cashOut = cashbook
          .filter((cb) => cb.type === 'cash-out' && cb.date?.startsWith(ym))
          .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);

        const creditSales = transactions
          .filter((tx) => tx.type === 'credit' && tx.date?.startsWith(ym))
          .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
        const walkinUnpaidInv = invoices
          .filter((inv) => !inv.isPaid && !inv.customerId && inv.date?.startsWith(ym))
          .reduce((s, inv) => s + (Number(inv.total) || 0), 0);

        const revenue = cashIn + creditSales + walkinUnpaidInv;
        return {
          label: formatShortMonth(ym, lang),
          revenue,
          expenses: cashOut,
          cashIn,
          cashOut,
          netCashFlow: cashIn - cashOut
        };
      });
    }

    const daysCount = range === '7d' ? 7 : range === '30d' ? 30 : 90;

    if (range === '90d') {
      // Group 90 days into 13 weekly buckets for readable visualization
      const buckets: { start: string; end: string; label: string }[] = [];
      for (let w = 12; w >= 0; w--) {
        const endD = new Date(now);
        endD.setDate(now.getDate() - w * 7);
        const startD = new Date(endD);
        startD.setDate(endD.getDate() - 6);
        const startIso = toIsoDate(startD);
        const endIso = toIsoDate(endD);
        buckets.push({
          start: startIso,
          end: endIso,
          label: formatShortDate(endIso, lang)
        });
      }

      return buckets.map((b) => {
        const cashIn = cashbook
          .filter((cb) => cb.type === 'cash-in' && cb.date >= b.start && cb.date <= b.end)
          .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
        const cashOut = cashbook
          .filter((cb) => cb.type === 'cash-out' && cb.date >= b.start && cb.date <= b.end)
          .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
        const creditSales = transactions
          .filter((tx) => tx.type === 'credit' && tx.date >= b.start && tx.date <= b.end)
          .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
        const walkinUnpaidInv = invoices
          .filter((inv) => !inv.isPaid && !inv.customerId && inv.date >= b.start && inv.date <= b.end)
          .reduce((s, inv) => s + (Number(inv.total) || 0), 0);

        return {
          label: b.label,
          revenue: cashIn + creditSales + walkinUnpaidInv,
          expenses: cashOut,
          cashIn,
          cashOut,
          netCashFlow: cashIn - cashOut
        };
      });
    }

    // Daily buckets for 7d or 30d
    const days: string[] = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      days.push(toIsoDate(d));
    }

    return days.map((iso) => {
      const cashIn = cashbook
        .filter((cb) => cb.type === 'cash-in' && cb.date === iso)
        .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
      const cashOut = cashbook
        .filter((cb) => cb.type === 'cash-out' && cb.date === iso)
        .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
      const creditSales = transactions
        .filter((tx) => tx.type === 'credit' && tx.date === iso)
        .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
      const walkinUnpaidInv = invoices
        .filter((inv) => !inv.isPaid && !inv.customerId && inv.date === iso)
        .reduce((s, inv) => s + (Number(inv.total) || 0), 0);

      return {
        label: formatShortDate(iso, lang),
        revenue: cashIn + creditSales + walkinUnpaidInv,
        expenses: cashOut,
        cashIn,
        cashOut,
        netCashFlow: cashIn - cashOut
      };
    });
  }, [transactions, cashbook, invoices, analytics, range, lang]);

  // 3. Monthly Performance (last 6 months regardless of short filter, or 12 months in yearly)
  const monthlyPerformanceData = useMemo(() => {
    const count = range === 'yearly' ? 12 : 6;
    const now = new Date();
    const months: string[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }

    return months.map((ym) => {
      const cashIn = cashbook
        .filter((cb) => cb.type === 'cash-in' && cb.date?.startsWith(ym))
        .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
      const expenses = cashbook
        .filter((cb) => cb.type === 'cash-out' && cb.date?.startsWith(ym))
        .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
      const creditSales = transactions
        .filter((tx) => tx.type === 'credit' && tx.date?.startsWith(ym))
        .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
      const revenue = cashIn + creditSales;
      const net = revenue - expenses;
      return {
        month: formatShortMonth(ym, lang),
        revenue,
        expenses,
        net
      };
    });
  }, [cashbook, transactions, range, lang]);

  // 4. Receivables Ageing (0-7d, 8-30d, 31-60d, 60+d) from real unpaid customer balances
  const receivablesAgeingData = useMemo(() => {
    const buckets = [
      { key: '0-7', label: lang === 'en' ? '0–7 Days' : '0–7 دن', amount: 0, count: 0 },
      { key: '8-30', label: lang === 'en' ? '8–30 Days' : '8–30 دن', amount: 0, count: 0 },
      { key: '31-60', label: lang === 'en' ? '31–60 Days' : '31–60 دن', amount: 0, count: 0 },
      { key: '60+', label: lang === 'en' ? '60+ Days' : '60+ دن', amount: 0, count: 0 }
    ];

    const nowMs = Date.now();
    customers
      .filter((c) => c.balance > 0)
      .forEach((c) => {
        const custTxs = transactions.filter((tx) => tx.customerId === c.id);
        let refDateStr = c.updatedAt || c.createdAt;
        if (custTxs.length > 0) {
          const sortedDates = custTxs
            .map((tx) => tx.date)
            .filter(Boolean)
            .sort();
          if (sortedDates.length > 0) {
            refDateStr = sortedDates[sortedDates.length - 1];
          }
        }
        const parsedMs = refDateStr ? new Date(refDateStr).getTime() : nowMs;
        const days = isNaN(parsedMs) ? 0 : Math.max(0, Math.floor((nowMs - parsedMs) / (1000 * 60 * 60 * 24)));

        const idx = days <= 7 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : 3;
        buckets[idx].amount += Number(c.balance) || 0;
        buckets[idx].count += 1;
      });

    return buckets;
  }, [customers, transactions, lang]);

  // 5. Top Customers by Receivable Balance / Ledger Volume
  const topCustomersData = useMemo(() => {
    const now = new Date();
    const daysLimit = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365;
    const cutoffIso = toIsoDate(new Date(now.getTime() - daysLimit * 24 * 60 * 60 * 1000));

    return customers
      .map((c) => {
        const periodVolume = transactions
          .filter((tx) => tx.customerId === c.id && (!tx.date || tx.date >= cutoffIso))
          .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
        const outstanding = c.balance > 0 ? c.balance : 0;
        return {
          name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
          fullName: c.name,
          outstanding,
          volume: periodVolume
        };
      })
      .filter((item) => item.outstanding > 0 || item.volume > 0)
      .sort((a, b) => (b.outstanding + b.volume) - (a.outstanding + a.volume))
      .slice(0, 6);
  }, [customers, transactions, range]);

  // 6. Inventory Valuation grouped by category
  const inventoryValuationData = useMemo(() => {
    const map: Record<string, { category: string; costValue: number; retailValue: number; units: number }> = {};

    inventory.forEach((item) => {
      const cat = item.category || 'General';
      if (!map[cat]) {
        map[cat] = { category: cat, costValue: 0, retailValue: 0, units: 0 };
      }
      const qty = Math.max(0, Number(item.quantity) || 0);
      map[cat].costValue += qty * (Number(item.purchasePrice) || 0);
      map[cat].retailValue += qty * (Number(item.sellPrice) || 0);
      map[cat].units += qty;
    });

    const result = Object.values(map).sort((a, b) => b.retailValue - a.retailValue);
    if (result.length === 0 && analytics?.categoryStats?.length) {
      return analytics.categoryStats.map((c) => ({
        category: c.name,
        costValue: Math.round(c.value * 0.8),
        retailValue: c.value,
        units: 0
      }));
    }
    return result;
  }, [inventory, analytics]);

  const totalRetailValuation = useMemo(
    () => inventoryValuationData.reduce((s, c) => s + c.retailValue, 0),
    [inventoryValuationData]
  );

  const totalCostValuation = useMemo(
    () => inventoryValuationData.reduce((s, c) => s + c.costValue, 0),
    [inventoryValuationData]
  );

  const rangeOptions: { id: AnalyticsTimeRange; labelEn: string; labelUr: string }[] = [
    { id: '7d', labelEn: '7 Days', labelUr: '7 دن' },
    { id: '30d', labelEn: '30 Days', labelUr: '30 دن' },
    { id: '90d', labelEn: '90 Days', labelUr: '90 دن' },
    { id: 'yearly', labelEn: 'Yearly', labelUr: 'سالانہ' }
  ];

  const rangeLabel =
    range === '7d'
      ? lang === 'en'
        ? 'Last 7 Days'
        : 'آخری 7 دن'
      : range === '30d'
      ? lang === 'en'
        ? 'Last 30 Days'
        : 'آخری 30 دن'
      : range === '90d'
      ? lang === 'en'
        ? 'Last 90 Days'
        : 'آخری 90 دن'
      : lang === 'en'
      ? 'Last 12 Months'
      : 'سالانہ جائزہ';

  return (
    <div className="space-y-5">
      {/* Analytics Header & Time Filter Controls */}
      {showTimeFilterBar && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--card)] border border-[var(--line)] rounded-[18px] px-4 sm:px-5 py-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--ink)]">
              {lang === 'en' ? 'Financial Analytics & Performance' : 'مالیاتی تجزیہ اور کارکردگی'}
            </h3>
            <p className="text-xs text-[var(--mute)]">
              {lang === 'en'
                ? `Live visualization across cashbook, ledgers, invoices, and inventory · ${rangeLabel}`
                : `کیش بک، کھاتوں، انوائسز اور اسٹاک کا براہ راست تجزیہ · ${rangeLabel}`}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[var(--bg2)] border border-[var(--line)] self-start sm:self-auto">
            {rangeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRangeChange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  range === opt.id
                    ? 'bg-[var(--gold)] text-[var(--gi)]'
                    : 'text-[var(--mute)] hover:text-[var(--ink)]'
                }`}
              >
                {lang === 'en' ? opt.labelEn : opt.labelUr}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Row 1: Revenue vs Expenses & Cash Flow Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Revenue vs Expenses */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Revenue vs Expenses' : 'آمدنی بمقابلہ اخراجات'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">{rangeLabel}</p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--good)] bg-[var(--bg2)] border border-[var(--line)] px-2.5 py-1 rounded-lg">
              {lang === 'en' ? 'Booked Revenue' : 'کل آمدنی'}
            </span>
          </div>

          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeSeriesData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} />
                <XAxis dataKey="label" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={currencyFormatter} />
                <Legend verticalAlign="top" height={30} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                <Bar
                  name={lang === 'en' ? 'Revenue' : 'آمدنی'}
                  dataKey="revenue"
                  fill="#5fd6a0"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  name={lang === 'en' ? 'Expenses' : 'اخراجات'}
                  dataKey="expenses"
                  fill="#f08a6b"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Cash Flow Trends */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Cash Flow Trends' : 'کیش فلو کا رجحان'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">
                {lang === 'en' ? 'Cash-In vs Cash-Out liquidity' : 'کیش آمد اور اخراج کا توازن'}
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--gold)] bg-[var(--bg2)] border border-[var(--line)] px-2.5 py-1 rounded-lg">
              {rangeLabel}
            </span>
          </div>

          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="meezanCashInGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5fd6a0" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#5fd6a0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="meezanCashOutGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#d9b449" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#d9b449" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} />
                <XAxis dataKey="label" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={currencyFormatter} />
                <Legend verticalAlign="top" height={30} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                <Area
                  type="monotone"
                  name={lang === 'en' ? 'Cash-In' : 'کیش ان'}
                  dataKey="cashIn"
                  stroke="#5fd6a0"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#meezanCashInGrad)"
                />
                <Area
                  type="monotone"
                  name={lang === 'en' ? 'Cash-Out' : 'کیش آؤٹ'}
                  dataKey="cashOut"
                  stroke="#d9b449"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#meezanCashOutGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Monthly Performance & Receivables Ageing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 3. Monthly Performance */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Monthly Performance' : 'ماہانہ کارکردگی'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">
                {lang === 'en' ? 'Revenue, expenses & net trajectory' : 'ماہانہ آمدنی، اخراجات اور خالص نتیجہ'}
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--mute)]">
              {range === 'yearly' ? '12M' : '6M'}
            </span>
          </div>

          <div className="h-[235px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthlyPerformanceData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} />
                <XAxis dataKey="month" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={currencyFormatter} />
                <Legend verticalAlign="top" height={30} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                <Bar
                  name={lang === 'en' ? 'Revenue' : 'آمدنی'}
                  dataKey="revenue"
                  fill="#2b9c75"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  name={lang === 'en' ? 'Expenses' : 'اخراجات'}
                  dataKey="expenses"
                  fill="#d9b449"
                  radius={[5, 5, 0, 0]}
                />
                <Line
                  type="monotone"
                  name={lang === 'en' ? 'Net Flow' : 'خالص فرق'}
                  dataKey="net"
                  stroke="#5fd6a0"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#5fd6a0' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Receivables Ageing */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Receivables Ageing' : 'وصولیوں کی مدت (Ageing)'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">
                {lang === 'en' ? 'Outstanding balances bucketed by days pending' : 'واجب الادا رقوم دنوں کے لحاظ سے'}
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--gold)]">
              {customers.filter((c) => c.balance > 0).length} {lang === 'en' ? 'accounts' : 'کھاتے'}
            </span>
          </div>

          <div className="h-[235px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={receivablesAgeingData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} />
                <XAxis dataKey="label" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value: any, _name: any, props: any) => [
                    hideBalance ? 'Rs ••••' : `Rs ${(Number(value) || 0).toLocaleString()} (${props?.payload?.count || 0} parties)`,
                    lang === 'en' ? 'Outstanding' : 'واجب الادا'
                  ]}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]} name={lang === 'en' ? 'Receivables' : 'وصولیاں'}>
                  {receivablesAgeingData.map((_, idx) => (
                    <Cell key={`age-cell-${idx}`} fill={AGEING_COLORS[idx % AGEING_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Top Customers & Inventory Valuation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 5. Top Customers */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Top Customers' : 'نمایاں گاہک کھاتے'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">
                {lang === 'en' ? 'Outstanding balance & ledger activity' : 'موجودہ بقایا اور لین دین کا حجم'}
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--good)]">
              {topCustomersData.length} {lang === 'en' ? 'ranked' : 'اہم'}
            </span>
          </div>

          {topCustomersData.length > 0 ? (
            <div className="h-[235px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCustomersData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} horizontal={false} />
                  <XAxis type="number" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                  <YAxis type="category" dataKey="name" stroke="var(--mute)" fontSize={10} width={88} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={currencyFormatter} />
                  <Legend verticalAlign="top" height={28} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                  <Bar
                    name={lang === 'en' ? 'Receivable' : 'بقایا'}
                    dataKey="outstanding"
                    fill="#d9b449"
                    radius={[0, 4, 4, 0]}
                  />
                  <Bar
                    name={lang === 'en' ? 'Period Volume' : 'لین دین حجم'}
                    dataKey="volume"
                    fill="#5fd6a0"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[235px] flex items-center justify-center text-xs text-[var(--mute)]">
              {lang === 'en' ? 'Add customers & transactions to view top accounts.' : 'گاہکوں کا ڈیٹا شامل کریں۔'}
            </div>
          )}
        </div>

        {/* 6. Inventory Valuation */}
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-4 sm:p-5 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h4 className="text-sm font-bold text-[var(--ink)]">
                {lang === 'en' ? 'Inventory Valuation' : 'انوینٹری کی کل مالیت'}
              </h4>
              <p className="text-[11px] text-[var(--mute)]">
                {lang === 'en'
                  ? `Cost: ${hideBalance ? 'Rs ••••' : `Rs ${totalCostValuation.toLocaleString()}`} · Retail: ${hideBalance ? 'Rs ••••' : `Rs ${totalRetailValuation.toLocaleString()}`}`
                  : `لاگت: ${hideBalance ? 'Rs ••••' : `Rs ${totalCostValuation.toLocaleString()}`} · فروخت: ${hideBalance ? 'Rs ••••' : `Rs ${totalRetailValuation.toLocaleString()}`}`}
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-[var(--good)]">
              {inventory.length} SKUs
            </span>
          </div>

          {inventoryValuationData.length > 0 ? (
            <div className="h-[235px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={inventoryValuationData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" opacity={0.6} />
                  <XAxis dataKey="category" stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--mute)" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => (hideBalance ? '••' : v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={currencyFormatter} />
                  <Legend verticalAlign="top" height={28} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 600 }} />
                  <Bar
                    name={lang === 'en' ? 'Cost Value' : 'خرید قیمت'}
                    dataKey="costValue"
                    fill="#2b9c75"
                    radius={[5, 5, 0, 0]}
                  />
                  <Bar
                    name={lang === 'en' ? 'Retail Value' : 'فروخت مالیت'}
                    dataKey="retailValue"
                    fill="#5fd6a0"
                    radius={[5, 5, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[235px] flex items-center justify-center text-xs text-[var(--mute)]">
              {lang === 'en' ? 'Add inventory products to view category valuation.' : 'اسٹاک اشیاء شامل کریں۔'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

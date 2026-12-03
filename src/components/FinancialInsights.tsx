import React, { useMemo } from 'react';
import { Customer, Supplier, Transaction, CashBookEntry, StockItem, FinancialStats } from '../types';
import { Language } from '../translations';

interface FinancialInsightsProps {
  language: Language;
  stats: FinancialStats | null;
  customers: Customer[];
  suppliers: Supplier[];
  transactions: Transaction[];
  cashbook: CashBookEntry[];
  inventory: StockItem[];
  hideBalance: boolean;
  onNavigateReceivables?: () => void;
  onNavigatePayables?: () => void;
  onNavigateInventory?: () => void;
  onOpenRecordPayment?: (customer?: Customer) => void;
}

interface InsightItem {
  id: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function FinancialInsights({
  language,
  stats,
  customers,
  suppliers,
  transactions,
  cashbook,
  inventory,
  hideBalance,
  onNavigateReceivables,
  onNavigatePayables,
  onNavigateInventory,
  onOpenRecordPayment
}: FinancialInsightsProps) {
  const insights = useMemo<InsightItem[]>(() => {
    const list: InsightItem[] = [];
    const todayIso = new Date().toISOString().slice(0, 10);
    const nowMs = Date.now();

    // 1. Collection Efficiency
    const totalCreditIssued = transactions
      .filter((tx) => tx.type === 'credit')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const totalPaymentsCollected = transactions
      .filter((tx) => tx.type === 'debit')
      .reduce((s, tx) => s + (Number(tx.amount) || 0), 0);
    const collectionRate =
      totalCreditIssued > 0 ? Math.min(100, Math.round((totalPaymentsCollected / totalCreditIssued) * 100)) : 100;

    list.push({
      id: 'collection-rate',
      title:
        language === 'en'
          ? `Collection rate is ${collectionRate}%`
          : `وصولی کی شرح ${collectionRate}% ہے`,
      description:
        language === 'en'
          ? totalCreditIssued > 0
            ? `Collected ${hideBalance ? 'Rs ••••' : `Rs ${totalPaymentsCollected.toLocaleString()}`} against ${hideBalance ? 'Rs ••••' : `Rs ${totalCreditIssued.toLocaleString()}`} issued on credit.`
            : 'No credit exposure recorded yet; sales are running on cash.'
          : totalCreditIssued > 0
            ? `کل ${hideBalance ? 'Rs ••••' : `Rs ${totalCreditIssued.toLocaleString()}`} ادھار میں سے ${hideBalance ? 'Rs ••••' : `Rs ${totalPaymentsCollected.toLocaleString()}`} وصول ہو چکے ہیں۔`
            : 'ابھی کوئی ادھار باقی نہیں ہے، کاروبار نقد پر چل رہا ہے۔',
      actionLabel: language === 'en' ? 'View receivables' : 'وصولیاں دیکھیں',
      onAction: onNavigateReceivables
    });

    // 2. Overdue Customers
    const overdueOrPromised = customers.filter((c) => {
      if (c.balance <= 0) return false;
      if (c.promisedPaymentDate && c.promisedPaymentDate <= todayIso) return true;
      const custTxs = transactions.filter((tx) => tx.customerId === c.id);
      if (custTxs.length === 0) return false;
      const latestMs = Math.max(...custTxs.map((tx) => new Date(tx.date).getTime() || 0));
      return Math.floor((nowMs - latestMs) / (1000 * 60 * 60 * 24)) > 30;
    });
    const overdueAmount = overdueOrPromised.reduce((s, c) => s + c.balance, 0);
    const topOverdueCustomer = [...overdueOrPromised].sort((a, b) => b.balance - a.balance)[0];

    list.push({
      id: 'overdue-alerts',
      title:
        overdueOrPromised.length > 0
          ? language === 'en'
            ? `${overdueOrPromised.length} customer${overdueOrPromised.length > 1 ? 's' : ''} overdue: ${hideBalance ? 'Rs ••••' : `Rs ${overdueAmount.toLocaleString()}`}`
            : `${overdueOrPromised.length} گاہکوں کی ادائیگی تاخیر کا شکار ہے: ${hideBalance ? 'Rs ••••' : `Rs ${overdueAmount.toLocaleString()}`}`
          : language === 'en'
            ? 'All customer accounts are on time'
            : 'تمام گاہک کھاتے وقت پر ہیں',
      description:
        overdueOrPromised.length > 0
          ? language === 'en'
            ? `${topOverdueCustomer?.name} and others have passed their due dates.`
            : `${topOverdueCustomer?.name} اور دیگر کی ادائیگی کی تاریخ گزر چکی ہے۔`
          : language === 'en'
            ? 'No accounts past 30 days or missed promised dates.'
            : '30 دن سے زائد کوئی واجب الادا رقم باقی نہیں۔',
      actionLabel: topOverdueCustomer
        ? language === 'en'
          ? 'Record payment'
          : 'وصولی درج کریں'
        : language === 'en'
          ? 'See customers'
          : 'گاہک دیکھیں',
      onAction:
        topOverdueCustomer && onOpenRecordPayment
          ? () => onOpenRecordPayment(topOverdueCustomer)
          : onNavigateReceivables
    });

    // 3. Low Stock Items
    const lowStock = inventory.filter((itm) => itm.quantity <= itm.minQuantity);
    const tiedCapital = inventory.reduce(
      (s, itm) => s + Math.max(0, itm.quantity) * (itm.purchasePrice || 0),
      0
    );

    list.push({
      id: 'inventory-health',
      title:
        lowStock.length > 0
          ? language === 'en'
            ? `${lowStock.length} item${lowStock.length > 1 ? 's' : ''} running low`
            : `${lowStock.length} اشیاء کا اسٹاک کم ہے`
          : language === 'en'
            ? 'Inventory levels are healthy'
            : 'اسٹاک کی سطح مکمل ہے',
      description:
        lowStock.length > 0
          ? language === 'en'
            ? `${lowStock.slice(0, 2).map((i) => i.name).join(' and ')} ${lowStock.length > 2 ? 'and others ' : ''}are below the safe level.`
            : `${lowStock[0].name} اور دیگر اشیاء مقررہ حد سے کم ہیں۔`
          : language === 'en'
            ? `All ${inventory.length} items are stocked (${hideBalance ? 'Rs ••••' : `Rs ${tiedCapital.toLocaleString()}`} total cost).`
            : `تمام ${inventory.length} اشیاء کا اسٹاک مناسب ہے۔`,
      actionLabel: language === 'en' ? 'Open inventory' : 'اسٹاک دیکھیں',
      onAction: onNavigateInventory
    });

    // 4. Cash vs Payables
    const cashInHand =
      stats?.cashInHand ??
      cashbook.reduce((s, cb) => s + (cb.type === 'cash-in' ? cb.amount : -cb.amount), 0);
    const totalPayables =
      stats?.payables ??
      suppliers.filter((s) => s.balance > 0).reduce((s, sup) => s + sup.balance, 0);

    list.push({
      id: 'liquidity-coverage',
      title:
        language === 'en'
          ? `Cash in hand is ${hideBalance ? 'Rs ••••' : `Rs ${cashInHand.toLocaleString()}`}`
          : `ہاتھ میں نقد رقم ${hideBalance ? 'Rs ••••' : `Rs ${cashInHand.toLocaleString()}`}`,
      description:
        language === 'en'
          ? `Compared against ${hideBalance ? 'Rs ••••' : `Rs ${totalPayables.toLocaleString()}`} owed to suppliers.`
          : `سپلائرز کو ${hideBalance ? 'Rs ••••' : `Rs ${totalPayables.toLocaleString()}`} واجب الادا ہیں۔`,
      actionLabel: language === 'en' ? 'View payables' : 'ادائیگیاں دیکھیں',
      onAction: onNavigatePayables
    });

    return list;
  }, [
    language,
    stats,
    customers,
    suppliers,
    transactions,
    cashbook,
    inventory,
    hideBalance,
    onNavigateReceivables,
    onNavigatePayables,
    onNavigateInventory,
    onOpenRecordPayment
  ]);

  return (
    <div className="grid gap-4">
      {insights.map((item) => (
        <div
          key={item.id}
          className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5"
        >
          <div className="min-w-0">
            <h2 className="text-[20px] font-semibold text-[var(--ink)]">
              {item.title}
            </h2>
            <p className="mt-1.5 text-[15.5px] text-[var(--mute)]">
              {item.description}
            </p>
          </div>

          {item.onAction && item.actionLabel && (
            <button
              type="button"
              onClick={item.onAction}
              className="px-5 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)] hover:border-[var(--gold)] text-[var(--ink)] font-semibold text-[15.5px] whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer transition-colors"
            >
              {item.actionLabel}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

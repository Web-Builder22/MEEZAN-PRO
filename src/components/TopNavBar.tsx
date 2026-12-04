import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Bell,
  ArrowLeft,
  RefreshCw,
  Eye,
  EyeOff,
  Cloud,
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  LogOut,
  X,
  Settings,
  Package,
  LayoutDashboard,
  Sparkles,
  Users,
  ArrowLeftRight,
  Truck,
  Wallet,
  ReceiptText,
  TrendingUp,
  Scale,
  BarChart3,
  LayoutGrid,
  UsersRound,
  ChevronDown,
  Menu
} from 'lucide-react';
import { User, Customer, Supplier, Transaction, StockItem, Invoice } from '../types';
import { Language } from '../translations';
import { BRAND, MeezanFlowLogo, getPartyInitials } from '../brand';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import { AppTab } from './BusinessDashboard';

interface TopNavBarProps {
  user: User;
  language: Language;
  setLanguage: (lang: Language) => void;
  activeTab: AppTab;
  selectedCustomerId: string | null;
  onNavigateTab: (tab: AppTab) => void;
  onSelectCustomer: (customerId: string | null) => void;
  onOpenModal: (
    modal: 'customer' | 'supplier' | 'transaction' | 'cashbook' | 'inventory' | 'invoice' | 'backups' | null
  ) => void;
  customers: Customer[];
  suppliers: Supplier[];
  transactions: Transaction[];
  inventory: StockItem[];
  invoices: Invoice[];
  lowStockCount: number;
  hideBalance: boolean;
  onToggleHideBalance: () => void;
  isSyncing: boolean;
  lastSync: string;
  onRefresh: () => void;
  isDriveConnected: boolean;
  driveSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  driveLastSync: string | null;
  driveError: string | null;
  canInstallApp: boolean;
  onInstallApp: () => void;
  onLogout: () => void;
  t: any;
}

export default function TopNavBar({
  user,
  language,
  setLanguage,
  activeTab,
  selectedCustomerId,
  onNavigateTab,
  onSelectCustomer,
  onOpenModal,
  customers,
  suppliers,
  transactions,
  inventory,
  invoices,
  lowStockCount,
  hideBalance,
  onToggleHideBalance,
  isSyncing,
  lastSync,
  onRefresh,
  isDriveConnected,
  driveSyncStatus,
  driveLastSync,
  driveError,
  canInstallApp,
  onInstallApp,
  onLogout,
  t
}: TopNavBarProps) {
  const [globalSearch, setGlobalSearch] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const isStaffActive = activeTab.startsWith('staff-');
  const [isStaffMenuOpen, setIsStaffMenuOpen] = useState<boolean>(isStaffActive);

  useEffect(() => {
    if (isStaffActive) {
      setIsStaffMenuOpen(true);
    }
  }, [isStaffActive]);

  const searchPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (searchPanelRef.current && !searchPanelRef.current.contains(target)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsNotifOpen(false);
        setIsProfileOpen(false);
        setIsMobileMoreOpen(false);
        setIsMobileSidebarOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsNotifOpen(false);
        setIsProfileOpen(false);
        setIsMobileMoreOpen(false);
        setIsMobileSidebarOpen(false);
        setIsSearchOpen((prev) => !prev);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(timer);
    }
  }, [isSearchOpen]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const notifications = useMemo(() => {
    const nowMs = Date.now();
    const items: {
      id: string;
      type: 'overdue' | 'promised' | 'low-stock';
      title: string;
      subtitle: string;
      amountOrQty: string;
      onClick: () => void;
    }[] = [];

    customers
      .filter((c) => c.balance > 0 && c.promisedPaymentDate && c.promisedPaymentDate <= todayIso)
      .forEach((c) => {
        items.push({
          id: `prom-${c.id}`,
          type: 'promised',
          title: c.name,
          subtitle:
            language === 'en'
              ? `Promised payment due (${c.promisedPaymentDate})`
              : `وعدہ شدہ ادائیگی (${c.promisedPaymentDate})`,
          amountOrQty: `Rs ${c.balance.toLocaleString()}`,
          onClick: () => {
            onSelectCustomer(c.id);
            onNavigateTab('customers');
            setIsNotifOpen(false);
          }
        });
      });

    customers
      .filter((c) => {
        if (c.balance <= 0) return false;
        if (c.promisedPaymentDate && c.promisedPaymentDate <= todayIso) return false;
        const custTxs = transactions.filter((tx) => tx.customerId === c.id);
        const debitTxs = custTxs.filter((tx) => tx.type === 'debit');
        let daysSinceActivity = 0;
        if (debitTxs.length > 0) {
          const latestDebitMs = Math.max(...debitTxs.map((tx) => new Date(tx.date).getTime() || 0));
          daysSinceActivity = Math.floor((nowMs - latestDebitMs) / (1000 * 60 * 60 * 24));
        } else if (custTxs.length > 0) {
          const earliestTxMs = Math.min(...custTxs.map((tx) => new Date(tx.date).getTime() || nowMs));
          daysSinceActivity = Math.floor((nowMs - earliestTxMs) / (1000 * 60 * 60 * 24));
        }
        return daysSinceActivity > 30;
      })
      .forEach((c) => {
        items.push({
          id: `ovd-${c.id}`,
          type: 'overdue',
          title: c.name,
          subtitle:
            language === 'en'
              ? 'Overdue receivable (>30 days)'
              : '30 دن سے زائد واجب الادا بیلنس',
          amountOrQty: `Rs ${c.balance.toLocaleString()}`,
          onClick: () => {
            onSelectCustomer(c.id);
            onNavigateTab('customers');
            setIsNotifOpen(false);
          }
        });
      });

    inventory
      .filter((itm) => itm.quantity <= itm.minQuantity)
      .forEach((itm) => {
        items.push({
          id: `stk-${itm.id}`,
          type: 'low-stock',
          title: itm.name,
          subtitle:
            language === 'en'
              ? `Low stock alert (Min: ${itm.minQuantity} ${itm.unit})`
              : `کم اسٹاک الرٹ (کم از کم: ${itm.minQuantity} ${itm.unit})`,
          amountOrQty: `${itm.quantity} ${itm.unit}`,
          onClick: () => {
            onNavigateTab('inventory');
            setIsNotifOpen(false);
          }
        });
      });

    return items;
  }, [customers, transactions, inventory, todayIso, language, onSelectCustomer, onNavigateTab]);

  const globalSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];

    const results: {
      id: string;
      kind: string;
      title: string;
      subtitle: string;
      amount?: string;
      onSelect: () => void;
    }[] = [];

    customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q))
      )
      .slice(0, 4)
      .forEach((c) => {
        results.push({
          id: `cust-${c.id}`,
          kind: language === 'en' ? 'Customer' : 'گاہک',
          title: c.name,
          subtitle: c.phone || (language === 'en' ? 'Customer ledger' : 'گاہک کھاتہ'),
          amount: hideBalance ? 'Rs ••••' : `Rs ${Math.abs(c.balance).toLocaleString()}`,
          onSelect: () => {
            onSelectCustomer(c.id);
            onNavigateTab('customers');
            setGlobalSearch('');
            setIsSearchOpen(false);
          }
        });
      });

    suppliers
      .filter((s) => s.name.toLowerCase().includes(q) || s.phone.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((s) => {
        results.push({
          id: `supp-${s.id}`,
          kind: language === 'en' ? 'Supplier' : 'سپلائر',
          title: s.name,
          subtitle: s.phone || (language === 'en' ? 'Supplier account' : 'سپلائر کھاتہ'),
          amount: hideBalance ? 'Rs ••••' : `Rs ${Math.abs(s.balance).toLocaleString()}`,
          onSelect: () => {
            onNavigateTab('suppliers');
            setGlobalSearch('');
            setIsSearchOpen(false);
          }
        });
      });

    invoices
      .filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.customerName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((inv) => {
        results.push({
          id: `inv-${inv.id}`,
          kind: language === 'en' ? 'Invoice' : 'انوائس',
          title: `${inv.invoiceNumber} · ${inv.customerName}`,
          subtitle: inv.date,
          amount: hideBalance ? 'Rs ••••' : `Rs ${inv.total.toLocaleString()}`,
          onSelect: () => {
            onNavigateTab('invoices');
            setGlobalSearch('');
            setIsSearchOpen(false);
          }
        });
      });

    inventory
      .filter(
        (itm) =>
          itm.name.toLowerCase().includes(q) ||
          itm.sku.toLowerCase().includes(q) ||
          itm.category.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((itm) => {
        results.push({
          id: `itm-${itm.id}`,
          kind: language === 'en' ? 'Inventory' : 'اسٹاک',
          title: itm.name,
          subtitle: `${itm.category} · ${itm.sku}`,
          amount: `${itm.quantity} ${itm.unit}`,
          onSelect: () => {
            onNavigateTab('inventory');
            setGlobalSearch('');
            setIsSearchOpen(false);
          }
        });
      });

    transactions
      .filter(
        (tx) =>
          tx.customerName.toLowerCase().includes(q) ||
          (tx.description && tx.description.toLowerCase().includes(q))
      )
      .slice(0, 3)
      .forEach((tx) => {
        results.push({
          id: `tx-${tx.id}`,
          kind: language === 'en' ? 'Transaction' : 'لین دین',
          title: tx.customerName,
          subtitle: `${tx.date} · ${tx.type === 'credit' ? 'Credit' : 'Payment'}`,
          amount: hideBalance ? 'Rs ••••' : `Rs ${tx.amount.toLocaleString()}`,
          onSelect: () => {
            onNavigateTab('transactions');
            setGlobalSearch('');
            setIsSearchOpen(false);
          }
        });
      });

    return results;
  }, [
    globalSearch,
    customers,
    suppliers,
    invoices,
    inventory,
    transactions,
    hideBalance,
    language,
    onNavigateTab,
    onSelectCustomer
  ]);

  const staffSubmenuItems: { id: AppTab; label: string }[] = [
    { id: 'staff-overview', label: language === 'en' ? 'Staff Overview' : 'عملہ جائزہ' },
    { id: 'staff-directory', label: language === 'en' ? 'Staff Directory' : 'عملہ ڈائریکٹری' },
    { id: 'staff-attendance', label: language === 'en' ? 'Attendance' : 'حاضری' },
    { id: 'staff-payroll', label: language === 'en' ? 'Payroll & Salaries' : 'تنخواہیں اور پے رول' },
    { id: 'staff-salary-history', label: language === 'en' ? 'Salary History' : 'تنخواہوں کا ریکارڈ' },
    { id: 'staff-reports', label: language === 'en' ? 'Staff Reports' : 'عملہ رپورٹس' }
  ];

  const sidebarSections: {
    heading: string;
    items: {
      id: AppTab | 'staff-management';
      label: string;
      icon: React.ComponentType<any>;
      badge?: number;
    }[];
  }[] = [
    {
      heading: language === 'en' ? 'Overview' : 'جائزہ',
      items: [
        { id: 'dashboard', label: language === 'en' ? 'Dashboard' : 'ڈیش بورڈ', icon: LayoutDashboard },
        { id: 'intelligence', label: language === 'en' ? 'Intelligence' : 'مالیاتی ذہانت', icon: Sparkles }
      ]
    },
    {
      heading: language === 'en' ? 'Business' : 'کاروبار',
      items: [
        { id: 'customers', label: language === 'en' ? 'Customers' : 'گاہک', icon: Users },
        {
          id: 'staff-management',
          label: language === 'en' ? 'Staff Management' : 'عملہ انتظام',
          icon: UsersRound
        },
        { id: 'suppliers', label: language === 'en' ? 'Suppliers' : 'سپلائرز', icon: Truck },
        { id: 'cashbook', label: language === 'en' ? 'Cashbook' : 'کیش بک', icon: Wallet },
        {
          id: 'inventory',
          label: language === 'en' ? 'Inventory' : 'اسٹاک',
          icon: Package,
          badge: lowStockCount > 0 ? lowStockCount : undefined
        },
        { id: 'invoices', label: language === 'en' ? 'Invoices' : 'انوائسز', icon: ReceiptText }
      ]
    },
    {
      heading: language === 'en' ? 'Finance' : 'مالیات',
      items: [
        { id: 'receivables', label: language === 'en' ? 'Receivables' : 'وصولیاں', icon: TrendingUp },
        { id: 'payables', label: language === 'en' ? 'Payables' : 'واجب الادا', icon: Scale },
        { id: 'business-operations', label: language === 'en' ? 'Reports' : 'رپورٹس', icon: BarChart3 },
        { id: 'settings', label: language === 'en' ? 'Settings' : 'ترتیبات', icon: Settings }
      ]
    }
  ];

  const allTabTitles: Record<AppTab, string> = {
    dashboard: language === 'en' ? 'Dashboard' : 'ڈیش بورڈ',
    intelligence: language === 'en' ? 'Intelligence' : 'مالیاتی ذہانت',
    customers: selectedCustomerId
      ? language === 'en'
        ? 'Customer Folder'
        : 'گاہک فولڈر'
      : language === 'en'
      ? 'Customers'
      : 'گاہک',
    transactions: language === 'en' ? 'Transactions' : 'لین دین',
    suppliers: language === 'en' ? 'Suppliers' : 'سپلائرز',
    cashbook: language === 'en' ? 'Cashbook' : 'کیش بک',
    inventory: language === 'en' ? 'Inventory' : 'اسٹاک',
    invoices: language === 'en' ? 'Invoices' : 'انوائسز',
    receivables: language === 'en' ? 'Receivables' : 'وصولیاں',
    payables: language === 'en' ? 'Payables' : 'واجب الادا',
    'business-operations': language === 'en' ? 'Reports' : 'رپورٹس',
    'staff-overview': language === 'en' ? 'Staff Overview' : 'عملہ جائزہ',
    'staff-directory': language === 'en' ? 'Staff Directory' : 'عملہ ڈائریکٹری',
    'staff-attendance': language === 'en' ? 'Attendance' : 'حاضری',
    'staff-payroll': language === 'en' ? 'Payroll & Salaries' : 'تنخواہیں اور پے رول',
    'staff-salary-history': language === 'en' ? 'Salary History' : 'تنخواہوں کا ریکارڈ',
    'staff-reports': language === 'en' ? 'Staff Reports' : 'عملہ رپورٹس',
    settings: language === 'en' ? 'Settings' : 'ترتیبات'
  };

  const mobileTabs: { id: AppTab; label: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'dashboard', label: language === 'en' ? 'Home' : 'ہوم', icon: LayoutDashboard },
    { id: 'customers', label: language === 'en' ? 'Customers' : 'گاہک', icon: Users },
    { id: 'staff-overview', label: language === 'en' ? 'Staff' : 'عملہ', icon: UsersRound }
  ];

  const mobileDrawerItems: { id: AppTab; label: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'intelligence', label: language === 'en' ? 'Intelligence' : 'مالیاتی ذہانت', icon: Sparkles },
    { id: 'transactions', label: language === 'en' ? 'Transactions' : 'لین دین', icon: ArrowLeftRight },
    { id: 'suppliers', label: language === 'en' ? 'Suppliers' : 'سپلائرز', icon: Truck },
    { id: 'cashbook', label: language === 'en' ? 'Cashbook' : 'کیش بک', icon: Wallet },
    {
      id: 'inventory',
      label: language === 'en' ? 'Inventory' : 'اسٹاک',
      icon: Package,
      badge: lowStockCount > 0 ? lowStockCount : undefined
    },
    { id: 'invoices', label: language === 'en' ? 'Invoices' : 'انوائسز', icon: ReceiptText },
    { id: 'receivables', label: language === 'en' ? 'Receivables' : 'وصولیاں', icon: TrendingUp },
    { id: 'payables', label: language === 'en' ? 'Payables' : 'واجب الادا', icon: Scale },
    { id: 'business-operations', label: language === 'en' ? 'Reports' : 'رپورٹس', icon: BarChart3 },
    { id: 'settings', label: language === 'en' ? 'Settings' : 'ترتیبات', icon: Settings }
  ];

  const isMobileMoreActive = mobileDrawerItems.some((item) => item.id === activeTab);
  const userInitials = getPartyInitials(user.name);

  const navigateAndClose = (tab: AppTab) => {
    onNavigateTab(tab);
    setIsMobileMoreOpen(false);
    setIsMobileSidebarOpen(false);
    setIsNotifOpen(false);
    setIsProfileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
      {sidebarSections.map((section) => (
        <div key={section.heading}>
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--mute)]">
            {section.heading}
          </div>
          <div className="space-y-1">
            {section.items.map((item) => {
              const Icon = item.icon;
              const itemId = item.id;
              if (itemId === 'staff-management') {
                return (
                  <div key={itemId}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isStaffMenuOpen && !isStaffActive) {
                          onNavigateTab('staff-overview');
                        }
                        setIsStaffMenuOpen((prev) => !prev);
                      }}
                      aria-expanded={isStaffMenuOpen}
                      aria-current={isStaffActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[11px] text-[14.5px] font-medium transition-colors cursor-pointer ${
                        isStaffActive && !isStaffMenuOpen
                          ? 'bg-[var(--card)] text-[var(--gold)] border border-[var(--line)] font-semibold shadow-2xs'
                          : isStaffActive
                          ? 'text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent font-semibold'
                          : 'text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 ${
                            isStaffActive ? 'text-[var(--gold)]' : 'text-[var(--mute)]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                          isStaffMenuOpen ? 'rotate-180' : ''
                        } ${isStaffActive ? 'text-[var(--gold)]' : 'text-[var(--mute)]'}`}
                      />
                    </button>

                    {isStaffMenuOpen && (
                      <div className="mt-1 ms-4 ps-2.5 border-s border-[var(--line)] space-y-1">
                        {staffSubmenuItems.map((sub) => {
                          const isSubSelected = activeTab === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => navigateAndClose(sub.id)}
                              aria-current={isSubSelected ? 'page' : undefined}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] text-[13.5px] font-medium transition-colors cursor-pointer text-start ${
                                isSubSelected
                                  ? 'bg-[var(--card)] text-[var(--gold)] border border-[var(--line)] font-semibold shadow-2xs'
                                  : 'text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent'
                              }`}
                            >
                              <span className="truncate">{sub.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              const isSelected = activeTab === itemId;
              return (
                <button
                  key={itemId}
                  type="button"
                  onClick={() => navigateAndClose(itemId)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[11px] text-[14.5px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--card)] text-[var(--gold)] border border-[var(--line)] font-semibold shadow-2xs'
                      : 'text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 ${
                        isSelected ? 'text-[var(--gold)]' : 'text-[var(--mute)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--gold)]/15 text-[var(--gold)] tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {user.role === 'Owner' && (
        <div>
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.09em] text-[var(--mute)]">
            {language === 'en' ? 'Safety' : 'بیک اپ'}
          </div>
          <button
            type="button"
            onClick={() => {
              setIsMobileSidebarOpen(false);
              onOpenModal('backups');
            }}
            className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[11px] text-[14.5px] font-medium text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--card)]/60 border border-transparent transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Database className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{language === 'en' ? 'Backup Hub' : 'بیک اپ ہب'}</span>
            </span>
            {isDriveConnected && <Cloud className="h-3.5 w-3.5 text-[var(--good)] shrink-0" />}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* 1. DESKTOP LEFT SIDEBAR */}
      <aside
        aria-label={language === 'en' ? 'Workspace sidebar' : 'سائیڈ بار نیویگیشن'}
        className="hidden lg:flex fixed top-0 bottom-0 start-0 w-[252px] flex-col bg-[var(--bg2)] border-e border-[var(--line)] z-40 text-[var(--ink)] select-none"
      >
        <div className="h-[68px] px-5 flex items-center gap-2.5 border-b border-[var(--line)] shrink-0">
          <button
            type="button"
            onClick={() => {
              onSelectCustomer(null);
              navigateAndClose('dashboard');
            }}
            className="flex items-center gap-2.5 text-start cursor-pointer min-w-0 flex-1"
          >
            <MeezanFlowLogo size="md" />
            <div className="min-w-0">
              <div className="font-[var(--head)] font-extrabold text-[17.5px] leading-tight text-[var(--ink)] truncate">
                {BRAND.name}
              </div>
              <div className="text-[11.5px] text-[var(--mute)] truncate">
                {user.businessName || BRAND.defaultBusinessName}
              </div>
            </div>
          </button>
        </div>

        {renderSidebarContent()}

        <div className="p-3 border-t border-[var(--line)] shrink-0">
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-[12px] bg-[var(--card)] border border-[var(--line)]">
            <div className="h-9 w-9 rounded-[9px] bg-[var(--bg2)] border border-[var(--line)] flex items-center justify-center text-xs font-bold text-[var(--gold)] shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">{user.name}</div>
              <div className="text-[11.5px] text-[var(--mute)] truncate">{user.role}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title={language === 'en' ? 'Sign out' : t.logout}
              className="p-1.5 rounded-lg text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] hover:bg-[var(--bg2)] cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* 2. COMPACT TOP HEADER BAR */}
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-30 lg:ps-[252px] bg-[var(--bg)]/90 backdrop-blur-md border-b border-[var(--line)] text-[var(--ink)]">
        <div className="max-w-[1200px] mx-auto h-[68px] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                setIsMobileSidebarOpen(true);
                setIsNotifOpen(false);
                setIsProfileOpen(false);
                setIsSearchOpen(false);
                setIsMobileMoreOpen(false);
              }}
              aria-label={language === 'en' ? 'Open sidebar menu' : 'مینیو کھولیں'}
              aria-expanded={isMobileSidebarOpen}
              className="lg:hidden w-9 h-9 rounded-[10px] border border-[var(--line)] bg-[var(--card)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer shrink-0 transition-colors"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            {selectedCustomerId !== null && (
              <button
                type="button"
                onClick={() => onSelectCustomer(null)}
                aria-label={language === 'en' ? 'Back' : 'واپس'}
                className="w-9 h-9 rounded-[10px] border border-[var(--line)] bg-[var(--card)] flex items-center justify-center text-[var(--mute)] hover:text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer shrink-0"
              >
                <ArrowLeft className="h-[18px] w-[18px] rtl:rotate-180" />
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onSelectCustomer(null);
                navigateAndClose('dashboard');
              }}
              className="lg:hidden flex items-center gap-2 font-extrabold text-[17px] font-[var(--head)] text-[var(--ink)] cursor-pointer min-w-0 truncate"
            >
              <MeezanFlowLogo size="sm" />
              <span className="truncate">{BRAND.name}</span>
            </button>

            <div className="hidden lg:flex items-center gap-2.5 min-w-0">
              <span className="font-[var(--head)] font-bold text-[18px] text-[var(--ink)] truncate">
                {allTabTitles[activeTab]}
              </span>
              {lastSync && (
                <span className="text-[12px] text-[var(--mute)] hidden xl:inline">
                  · {language === 'en' ? 'Synced' : 'سنک'}: {lastSync}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen((prev) => !prev);
                setIsNotifOpen(false);
                setIsProfileOpen(false);
                setIsMobileMoreOpen(false);
              }}
              aria-label={language === 'en' ? 'Search' : 'تلاش'}
              title={language === 'en' ? 'Search (Ctrl+K)' : 'تلاش'}
              className="h-[40px] px-3 rounded-[10px] border border-[var(--line)] bg-[var(--card)] hover:border-[var(--gold)] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Search className="h-[17px] w-[17px] text-[var(--mute)]" />
              <span className="hidden xl:inline text-[13px] text-[var(--mute)]">
                {language === 'en' ? 'Search...' : 'تلاش...'}
              </span>
              <kbd className="hidden xl:inline text-[11px] font-mono text-[var(--mute)] border border-[var(--line)] bg-[var(--bg2)] px-1.5 py-0.5 rounded">
                ⌘K
              </kbd>
            </button>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setIsNotifOpen((prev) => !prev);
                  setIsProfileOpen(false);
                  setIsSearchOpen(false);
                }}
                aria-label={language === 'en' ? 'Notifications' : 'اطلاعات'}
                className="relative w-[40px] h-[40px] rounded-[10px] border border-[var(--line)] bg-[var(--card)] hover:border-[var(--gold)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <Bell className="h-[17px] w-[17px] text-[var(--ink)]" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -end-1 h-4 min-w-[16px] px-1 rounded-full bg-[var(--gold)] text-[var(--gi)] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute end-0 top-[calc(100%+8px)] w-80 sm:w-96 max-w-[92vw] bg-[var(--card)] border border-[var(--line)] rounded-[16px] shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-[var(--bg2)] border-b border-[var(--line)] flex items-center justify-between">
                    <span className="text-[14.5px] font-semibold text-[var(--ink)]">
                      {language === 'en' ? 'Notifications' : 'اطلاعات'}
                    </span>
                    <span className="text-xs font-semibold text-[var(--gold)] tabular-nums">
                      {notifications.length} {language === 'en' ? 'active' : 'فعال'}
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--line)]">
                    {notifications.length > 0 ? (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onClick}
                          className="w-full text-start px-4 py-3 hover:bg-[var(--bg2)] flex items-start justify-between gap-3 cursor-pointer transition-colors"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            {item.type === 'low-stock' ? (
                              <Package className="h-4 w-4 text-[var(--gold)] shrink-0 mt-0.5" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-[#b91c1c] dark:text-[#f08a6b] shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[var(--ink)] truncate">{item.title}</p>
                              <p className="text-xs text-[var(--mute)] mt-0.5">{item.subtitle}</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[var(--ink)] shrink-0 tabular-nums">
                            {hideBalance && item.type !== 'low-stock' ? 'Rs ••••' : item.amountOrQty}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="py-8 px-4 text-center">
                        <CheckCircle2 className="h-6 w-6 text-[var(--good)] mx-auto mb-2" />
                        <p className="text-sm font-semibold text-[var(--ink)]">
                          {language === 'en' ? 'All caught up' : 'سب مکمل ہے'}
                        </p>
                        <p className="text-xs text-[var(--mute)] mt-0.5">
                          {language === 'en'
                            ? 'No overdue payments or low stock alerts.'
                            : 'کوئی واجب الادا رقم یا کم اسٹاک الرٹ نہیں۔'}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <ThemeToggle />

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setIsProfileOpen((prev) => !prev);
                  setIsNotifOpen(false);
                  setIsSearchOpen(false);
                }}
                aria-label={language === 'en' ? 'Profile' : 'پروفائل'}
                className="w-[40px] h-[40px] rounded-[10px] border border-[var(--line)] bg-[var(--card)] hover:border-[var(--gold)] text-[13.5px] font-bold text-[var(--gold)] flex items-center justify-center cursor-pointer transition-colors"
              >
                {userInitials}
              </button>

              {isProfileOpen && (
                <div className="absolute end-0 top-[calc(100%+8px)] min-w-[244px] p-2 bg-[var(--card)] border border-[var(--line)] rounded-[16px] shadow-2xl z-50 space-y-1">
                  <div className="px-3.5 py-2.5 rounded-[10px] bg-[var(--bg2)] border border-[var(--line)] mb-1">
                    <p className="text-[14.5px] font-semibold text-[var(--ink)] truncate">{user.name}</p>
                    <p className="text-xs text-[var(--mute)] truncate">{user.email}</p>
                    <p className="text-xs text-[var(--gold)] font-medium mt-1">
                      {user.role} {user.businessName ? `· ${user.businessName}` : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onSelectCustomer(null);
                      onNavigateTab('settings');
                    }}
                    className="w-full text-start flex items-center gap-2.5 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[var(--ink)] hover:bg-[var(--bg2)] cursor-pointer"
                  >
                    <Settings className="h-4 w-4 text-[var(--mute)]" />
                    <span>{language === 'en' ? 'Settings' : 'ترتیبات'}</span>
                  </button>

                  {user.role === 'Owner' && (
                    <button
                      type="button"
                      id="header-drive-backup-status-btn"
                      onClick={() => {
                        setIsProfileOpen(false);
                        onOpenModal('backups');
                      }}
                      title={
                        driveError
                          ? `Backup Error: ${driveError}`
                          : driveLastSync
                          ? `Last sync: ${new Date(driveLastSync).toLocaleString()}`
                          : 'Backups & Recovery'
                      }
                      className="w-full text-start flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[var(--ink)] hover:bg-[var(--bg2)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Database className="h-4 w-4 text-[var(--mute)]" />
                        <span>{language === 'en' ? 'Backup' : 'بیک اپ'}</span>
                      </span>
                      {driveSyncStatus === 'syncing' ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-[var(--gold)]" />
                      ) : driveSyncStatus === 'error' ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-[#b91c1c] dark:text-[#f08a6b]" />
                      ) : isDriveConnected ? (
                        <Cloud className="h-3.5 w-3.5 text-[var(--good)]" />
                      ) : null}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onToggleHideBalance}
                    className="w-full text-start flex items-center gap-2.5 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[var(--ink)] hover:bg-[var(--bg2)] cursor-pointer"
                  >
                    {hideBalance ? (
                      <Eye className="h-4 w-4 text-[var(--good)]" />
                    ) : (
                      <EyeOff className="h-4 w-4 text-[var(--mute)]" />
                    )}
                    <span>
                      {hideBalance
                        ? language === 'en'
                          ? 'Show amounts'
                          : 'رقم دکھائیں'
                        : language === 'en'
                        ? 'Hide amounts'
                        : 'رقم چھپائیں'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      onRefresh();
                    }}
                    disabled={isSyncing}
                    className="w-full text-start flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[var(--ink)] hover:bg-[var(--bg2)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <RefreshCw className={`h-4 w-4 text-[var(--mute)] ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>{language === 'en' ? 'Refresh data' : 'ریفریش کریں'}</span>
                    </span>
                    {lastSync && <span className="text-[11px] text-[var(--mute)]">{lastSync}</span>}
                  </button>

                  {canInstallApp && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsProfileOpen(false);
                        onInstallApp();
                      }}
                      className="w-full text-start flex items-center gap-2.5 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[var(--ink)] hover:bg-[var(--bg2)] cursor-pointer"
                    >
                      <Download className="h-4 w-4 text-[var(--mute)]" />
                      <span>{t.installApp}</span>
                    </button>
                  )}

                  <div className="flex items-center justify-between px-3.5 py-2">
                    <span className="text-sm text-[var(--mute)]">
                      {language === 'en' ? 'Language' : 'زبان'}
                    </span>
                    <LanguageToggle language={language} setLanguage={setLanguage} />
                  </div>

                  <div className="pt-1 border-t border-[var(--line)]">
                    <button
                      type="button"
                      id="logout-btn"
                      onClick={() => {
                        setIsProfileOpen(false);
                        onLogout();
                      }}
                      className="w-full text-start flex items-center gap-2.5 px-3.5 py-2.5 rounded-[9px] text-[14.5px] text-[#b91c1c] dark:text-[#f08a6b] hover:bg-[var(--bg2)] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{language === 'en' ? 'Sign out' : t.logout}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {isSearchOpen && (
          <div
            ref={searchPanelRef}
            className="border-t border-[var(--line)] bg-[var(--bg2)] px-4 sm:px-6 py-3"
          >
            <div className="max-w-[1200px] mx-auto relative">
              <input
                ref={searchInputRef}
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={
                  language === 'en'
                    ? 'Search customers, suppliers, invoices, inventory or transactions...'
                    : 'گاہک، سپلائرز، انوائسز، اسٹاک یا لین دین تلاش کریں...'
                }
                className="w-full px-4 py-2.5 pe-11 rounded-[10px] border border-[var(--line)] bg-[var(--card)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:border-[var(--gold)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (globalSearch) {
                    setGlobalSearch('');
                    searchInputRef.current?.focus();
                  } else {
                    setIsSearchOpen(false);
                  }
                }}
                aria-label={globalSearch ? 'Clear search' : 'Close search'}
                className="absolute end-3 top-1/2 -translate-y-1/2 p-1.5 text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              {globalSearch.trim().length > 0 && (
                <div className="absolute inset-x-0 mt-2 bg-[var(--card)] border border-[var(--line)] rounded-[14px] shadow-2xl z-50 divide-y divide-[var(--line)] overflow-hidden max-h-80 overflow-y-auto">
                  {globalSearchResults.length > 0 ? (
                    globalSearchResults.map((res) => (
                      <button
                        key={res.id}
                        type="button"
                        onClick={res.onSelect}
                        className="w-full text-start px-4 py-3 hover:bg-[var(--bg2)] flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-[14.5px]">
                            <span className="text-xs font-semibold text-[var(--gold)] shrink-0">
                              {res.kind}
                            </span>
                            <span aria-hidden="true" className="text-[var(--mute)]">·</span>
                            <span className="font-semibold text-[var(--ink)] truncate">{res.title}</span>
                          </div>
                          <p className="text-xs text-[var(--mute)] mt-0.5 truncate">{res.subtitle}</p>
                        </div>
                        {res.amount && (
                          <span className="text-[14.5px] font-semibold text-[var(--ink)] shrink-0 tabular-nums">
                            {res.amount}
                          </span>
                        )}
                      </button>
                    ))
                  ) : (
                    <div className="px-4 py-5 text-center text-[14.5px] text-[var(--mute)]">
                      {language === 'en' ? 'Nothing found.' : 'کوئی ریکارڈ نہیں ملا۔'}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 2B. MOBILE / TABLET SLIDE-OUT SIDEBAR DRAWER */}
      {isMobileSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex"
          onClick={() => setIsMobileSidebarOpen(false)}
        >
          <aside
            aria-label={language === 'en' ? 'Mobile sidebar navigation' : 'موبائل سائیڈ بار نیویگیشن'}
            className="w-[272px] max-w-[85vw] h-full flex flex-col bg-[var(--bg2)] border-e border-[var(--line)] text-[var(--ink)] shadow-2xl select-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-[68px] px-4 flex items-center justify-between gap-2.5 border-b border-[var(--line)] shrink-0">
              <button
                type="button"
                onClick={() => {
                  onSelectCustomer(null);
                  navigateAndClose('dashboard');
                }}
                className="flex items-center gap-2.5 text-start cursor-pointer min-w-0 flex-1"
              >
                <MeezanFlowLogo size="md" />
                <div className="min-w-0">
                  <div className="font-[var(--head)] font-extrabold text-[17.5px] leading-tight text-[var(--ink)] truncate">
                    {BRAND.name}
                  </div>
                  <div className="text-[11.5px] text-[var(--mute)] truncate">
                    {user.businessName || BRAND.defaultBusinessName}
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                aria-label={language === 'en' ? 'Close sidebar' : 'بند کریں'}
                className="p-2 rounded-[10px] text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--card)] cursor-pointer shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {renderSidebarContent()}

            <div className="p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] border-t border-[var(--line)] shrink-0">
              <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-[12px] bg-[var(--card)] border border-[var(--line)]">
                <div className="h-9 w-9 rounded-[9px] bg-[var(--bg2)] border border-[var(--line)] flex items-center justify-center text-xs font-bold text-[var(--gold)] shrink-0">
                  {userInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">{user.name}</div>
                  <div className="text-[11.5px] text-[var(--mute)] truncate">{user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSidebarOpen(false);
                    onLogout();
                  }}
                  title={language === 'en' ? 'Sign out' : t.logout}
                  className="p-1.5 rounded-lg text-[var(--mute)] hover:text-[#b91c1c] dark:hover:text-[#f08a6b] hover:bg-[var(--bg2)] cursor-pointer shrink-0"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 3. MOBILE / TABLET MORE MODULES SHEET */}
      {isMobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end"
          onClick={() => setIsMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-[var(--card)] border-t border-[var(--line)] rounded-t-[20px] p-5 pb-24 max-h-[82vh] overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <span className="font-[var(--head)] font-bold text-[17px] text-[var(--ink)]">
                {language === 'en' ? 'All Business Modules' : 'تمام کاروباری شعبے'}
              </span>
              <button
                type="button"
                onClick={() => setIsMobileMoreOpen(false)}
                className="p-1.5 rounded-lg text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {mobileDrawerItems.map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateAndClose(item.id)}
                    className={`flex items-center justify-between gap-2 p-3.5 rounded-[12px] border text-start text-[14px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--bg2)] border-[var(--gold)] text-[var(--gold)]'
                        : 'bg-[var(--bg2)]/60 border-[var(--line)] text-[var(--ink)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[var(--gold)]' : 'text-[var(--mute)]'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--gold)]/15 text-[var(--gold)] tabular-nums shrink-0">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}

              {user.role === 'Owner' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMoreOpen(false);
                    onOpenModal('backups');
                  }}
                  className="col-span-2 flex items-center justify-between p-3.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg2)]/60 text-start text-[14px] font-semibold text-[var(--ink)] cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Database className="h-4 w-4 text-[var(--gold)]" />
                    <span>{language === 'en' ? 'Google Drive & Safety Backup Hub' : 'گوگل ڈرائیو اور بیک اپ ہب'}</span>
                  </span>
                  {isDriveConnected && <Cloud className="h-4 w-4 text-[var(--good)]" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. MOBILE / TABLET BOTTOM TAB BAR */}
      <nav
        aria-label={language === 'en' ? 'Mobile navigation' : 'موبائل نیویگیشن'}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg2)]/95 backdrop-blur-md border-t border-[var(--line)] pb-[env(safe-area-inset-bottom,0px)]"
      >
        <div className="grid grid-cols-4 h-[64px] items-center">
          {mobileTabs.map((item) => {
            const Icon = item.icon;
            const isSelected =
              activeTab === item.id || (item.id === 'staff-overview' && isStaffActive);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateAndClose(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-semibold cursor-pointer ${
                  isSelected ? 'text-[var(--gold)]' : 'text-[var(--mute)]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-[19px] w-[19px]" />
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className="absolute -top-1.5 -end-2.5 h-4 min-w-[16px] px-1 rounded-full bg-[var(--gold)] text-[var(--gi)] text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="truncate max-w-[64px]">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsMobileMoreOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-semibold cursor-pointer ${
              isMobileMoreOpen || isMobileMoreActive ? 'text-[var(--gold)]' : 'text-[var(--mute)]'
            }`}
          >
            <LayoutGrid className="h-[19px] w-[19px]" />
            <span>{language === 'en' ? 'More' : 'مزید'}</span>
          </button>
        </div>
      </nav>
    </>
  );
}

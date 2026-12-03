import React, { useEffect, useMemo, useState } from 'react';
import {
  UsersRound,
  UserPlus,
  CalendarCheck2,
  Banknote,
  History,
  FileBarChart2,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Edit3,
  Printer,
  Copy,
  Check,
  X
} from 'lucide-react';
import { User } from '../types';
import { Language } from '../translations';
import { AppTab } from './BusinessDashboard';

export type StaffTab =
  | 'staff-overview'
  | 'staff-directory'
  | 'staff-attendance'
  | 'staff-payroll'
  | 'staff-salary-history'
  | 'staff-reports';

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  phone: string;
  monthlySalary: number;
  joinDate: string;
  status: 'active' | 'inactive';
}

export type AttendanceStatus = 'present' | 'absent' | 'leave' | 'half-day';

export interface SalaryPayment {
  id: string;
  staffId: string;
  staffName: string;
  staffRole: string;
  month: string; // YYYY-MM
  amount: number;
  bonus: number;
  deduction: number;
  method: 'Cash' | 'Bank' | 'EasyPaisa' | 'JazzCash';
  paidDate: string;
  note: string;
}

interface StaffManagementProps {
  user: User;
  language: Language;
  activeTab: StaffTab;
  onNavigateTab: (tab: AppTab) => void;
  hideBalance: boolean;
}

export default function StaffManagement({
  user,
  language,
  activeTab,
  onNavigateTab,
  hideBalance
}: StaffManagementProps) {
  const storageKey = `meezanflow_staff_${user.id || 'default'}`;
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthIso = new Date().toISOString().slice(0, 7);

  const [staffList, setStaffList] = useState<StaffMember[]>(() => {
    try {
      const raw = localStorage.getItem(`${storageKey}_members`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [attendanceMap, setAttendanceMap] = useState<Record<string, Record<string, AttendanceStatus>>>(() => {
    try {
      const raw = localStorage.getItem(`${storageKey}_attendance`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [salaryHistory, setSalaryHistory] = useState<SalaryPayment[]>(() => {
    try {
      const raw = localStorage.getItem(`${storageKey}_salaries`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKey}_members`, JSON.stringify(staffList));
    } catch {
      // ignore storage quota errors
    }
  }, [staffList, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKey}_attendance`, JSON.stringify(attendanceMap));
    } catch {
      // ignore storage quota errors
    }
  }, [attendanceMap, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(`${storageKey}_salaries`, JSON.stringify(salaryHistory));
    } catch {
      // ignore storage quota errors
    }
  }, [salaryHistory, storageKey]);

  // Directory & form states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formSalary, setFormSalary] = useState('');
  const [formJoinDate, setFormJoinDate] = useState(todayIso);
  const [formStatus, setFormStatus] = useState<'active' | 'inactive'>('active');

  // Attendance state
  const [attendanceDate, setAttendanceDate] = useState(todayIso);

  // Payroll state
  const [payrollMonth, setPayrollMonth] = useState(currentMonthIso);
  const [payingStaff, setPayingStaff] = useState<StaffMember | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payBonus, setPayBonus] = useState('0');
  const [payDeduction, setPayDeduction] = useState('0');
  const [payMethod, setPayMethod] = useState<'Cash' | 'Bank' | 'EasyPaisa' | 'JazzCash'>('Cash');
  const [payDate, setPayDate] = useState(todayIso);
  const [payNote, setPayNote] = useState('');

  // History & report filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyMonthFilter, setHistoryMonthFilter] = useState('all');
  const [reportMonth, setReportMonth] = useState(currentMonthIso);
  const [copiedReport, setCopiedReport] = useState(false);

  const subTabs: { id: StaffTab; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'staff-overview', label: language === 'en' ? 'Staff Overview' : 'عملہ جائزہ', icon: UsersRound },
    { id: 'staff-directory', label: language === 'en' ? 'Staff Directory' : 'عملہ ڈائریکٹری', icon: UserPlus },
    { id: 'staff-attendance', label: language === 'en' ? 'Attendance' : 'حاضری', icon: CalendarCheck2 },
    { id: 'staff-payroll', label: language === 'en' ? 'Payroll & Salaries' : 'تنخواہیں اور پے رول', icon: Banknote },
    { id: 'staff-salary-history', label: language === 'en' ? 'Salary History' : 'تنخواہوں کا ریکارڈ', icon: History },
    { id: 'staff-reports', label: language === 'en' ? 'Staff Reports' : 'عملہ رپورٹس', icon: FileBarChart2 }
  ];

  const activeStaff = useMemo(() => staffList.filter((s) => s.status === 'active'), [staffList]);

  const totalMonthlyPayroll = useMemo(
    () => activeStaff.reduce((sum, s) => sum + (Number(s.monthlySalary) || 0), 0),
    [activeStaff]
  );

  const todayAttendance = attendanceMap[todayIso] || {};
  const presentTodayCount = useMemo(
    () =>
      activeStaff.filter((s) => {
        const st = todayAttendance[s.id];
        return st === 'present' || st === 'half-day';
      }).length,
    [activeStaff, todayAttendance]
  );

  const paidThisMonthIds = useMemo(() => {
    const set = new Set<string>();
    salaryHistory.forEach((p) => {
      if (p.month === payrollMonth) {
        set.add(p.staffId);
      }
    });
    return set;
  }, [salaryHistory, payrollMonth]);

  const paidThisMonthTotal = useMemo(
    () =>
      salaryHistory
        .filter((p) => p.month === currentMonthIso)
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [salaryHistory, currentMonthIso]
  );

  const pendingPayrollCount = useMemo(
    () => activeStaff.filter((s) => !paidThisMonthIds.has(s.id)).length,
    [activeStaff, paidThisMonthIds]
  );

  const formatRs = (amount: number) => (hideBalance ? 'Rs ••••' : `Rs ${Math.round(amount).toLocaleString()}`);

  const openAddStaffModal = () => {
    setEditingId(null);
    setFormName('');
    setFormRole('');
    setFormPhone('');
    setFormSalary('');
    setFormJoinDate(todayIso);
    setFormStatus('active');
    setIsFormOpen(true);
  };

  const openEditStaffModal = (member: StaffMember) => {
    setEditingId(member.id);
    setFormName(member.name);
    setFormRole(member.role);
    setFormPhone(member.phone);
    setFormSalary(String(member.monthlySalary));
    setFormJoinDate(member.joinDate || todayIso);
    setFormStatus(member.status);
    setIsFormOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim();
    if (!trimmedName) return;

    const salaryNum = Math.max(0, Number(formSalary) || 0);
    if (editingId) {
      setStaffList((prev) =>
        prev.map((m) =>
          m.id === editingId
            ? {
                ...m,
                name: trimmedName,
                role: formRole.trim() || (language === 'en' ? 'Staff' : 'کارکن'),
                phone: formPhone.trim(),
                monthlySalary: salaryNum,
                joinDate: formJoinDate || todayIso,
                status: formStatus
              }
            : m
        )
      );
    } else {
      const newMember: StaffMember = {
        id: `stf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        role: formRole.trim() || (language === 'en' ? 'Staff' : 'کارکن'),
        phone: formPhone.trim(),
        monthlySalary: salaryNum,
        joinDate: formJoinDate || todayIso,
        status: formStatus
      };
      setStaffList((prev) => [newMember, ...prev]);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleDeleteStaff = (id: string) => {
    setStaffList((prev) => prev.filter((m) => m.id !== id));
  };

  const handleMarkAttendance = (staffId: string, status: AttendanceStatus) => {
    setAttendanceMap((prev) => ({
      ...prev,
      [attendanceDate]: {
        ...(prev[attendanceDate] || {}),
        [staffId]: status
      }
    }));
  };

  const handleMarkAllPresent = () => {
    const nextDay: Record<string, AttendanceStatus> = { ...(attendanceMap[attendanceDate] || {}) };
    activeStaff.forEach((s) => {
      nextDay[s.id] = 'present';
    });
    setAttendanceMap((prev) => ({
      ...prev,
      [attendanceDate]: nextDay
    }));
  };

  const openPayModal = (member: StaffMember) => {
    setPayingStaff(member);
    setPayAmount(String(member.monthlySalary || 0));
    setPayBonus('0');
    setPayDeduction('0');
    setPayMethod('Cash');
    setPayDate(todayIso);
    setPayNote('');
  };

  const handleConfirmSalaryPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingStaff) return;
    const base = Math.max(0, Number(payAmount) || 0);
    const bonus = Math.max(0, Number(payBonus) || 0);
    const deduction = Math.max(0, Number(payDeduction) || 0);
    const netAmount = Math.max(0, base + bonus - deduction);

    const record: SalaryPayment = {
      id: `sal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      staffId: payingStaff.id,
      staffName: payingStaff.name,
      staffRole: payingStaff.role,
      month: payrollMonth,
      amount: netAmount,
      bonus,
      deduction,
      method: payMethod,
      paidDate: payDate || todayIso,
      note: payNote.trim()
    };

    setSalaryHistory((prev) => [record, ...prev]);
    setPayingStaff(null);
  };

  const handleDeleteSalaryRecord = (id: string) => {
    setSalaryHistory((prev) => prev.filter((r) => r.id !== id));
  };

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffList.filter((m) => {
      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [staffList, searchQuery, statusFilter]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonthIso]);
    salaryHistory.forEach((p) => set.add(p.month));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [salaryHistory, currentMonthIso]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return salaryHistory.filter((item) => {
      const matchesMonth = historyMonthFilter === 'all' || item.month === historyMonthFilter;
      const matchesQuery =
        !q ||
        item.staffName.toLowerCase().includes(q) ||
        item.staffRole.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q);
      return matchesMonth && matchesQuery;
    });
  }, [salaryHistory, historySearch, historyMonthFilter]);

  const monthlyAttendanceStats = useMemo(() => {
    const statsByStaff: Record<
      string,
      { present: number; absent: number; leave: number; halfDay: number }
    > = {};
    staffList.forEach((s) => {
      statsByStaff[s.id] = { present: 0, absent: 0, leave: 0, halfDay: 0 };
    });

    Object.entries(attendanceMap).forEach(([dateKey, dayRecords]) => {
      if (!dateKey.startsWith(reportMonth)) return;
      Object.entries(dayRecords).forEach(([staffId, status]) => {
        if (!statsByStaff[staffId]) {
          statsByStaff[staffId] = { present: 0, absent: 0, leave: 0, halfDay: 0 };
        }
        if (status === 'present') statsByStaff[staffId].present += 1;
        else if (status === 'absent') statsByStaff[staffId].absent += 1;
        else if (status === 'leave') statsByStaff[staffId].leave += 1;
        else if (status === 'half-day') statsByStaff[staffId].halfDay += 1;
      });
    });

    return statsByStaff;
  }, [attendanceMap, reportMonth, staffList]);

  const reportPaidByStaff = useMemo(() => {
    const map: Record<string, number> = {};
    salaryHistory
      .filter((s) => s.month === reportMonth)
      .forEach((s) => {
        map[s.staffId] = (map[s.staffId] || 0) + s.amount;
      });
    return map;
  }, [salaryHistory, reportMonth]);

  const handleCopySummary = async () => {
    const totalPaid = (Object.values(reportPaidByStaff) as number[]).reduce((a, b) => a + b, 0);
    const lines = [
      `${user.businessName || 'MeezanFlow'} - Staff Report (${reportMonth})`,
      `Active Staff: ${activeStaff.length} | Total Staff: ${staffList.length}`,
      `Estimated Payroll: Rs ${totalMonthlyPayroll.toLocaleString()} | Paid in ${reportMonth}: Rs ${totalPaid.toLocaleString()}`,
      '---',
      ...staffList.map((s) => {
        const att = monthlyAttendanceStats[s.id] || { present: 0, absent: 0, leave: 0, halfDay: 0 };
        const paid = reportPaidByStaff[s.id] || 0;
        return `${s.name} (${s.role}) | Salary: Rs ${s.monthlySalary.toLocaleString()} | Present: ${att.present}, Absent: ${att.absent}, Leave: ${att.leave} | Paid: Rs ${paid.toLocaleString()}`;
      })
    ].join('\n');
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore clipboard permissions
    }
  };

  const activeSectionMeta = subTabs.find((t) => t.id === activeTab) || subTabs[0];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-[26px] sm:text-[30px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink)]">
            {activeSectionMeta.label}
          </h1>
          <p className="text-[16px] text-[var(--mute)] mt-1">
            {language === 'en'
              ? 'Manage team members, daily attendance, payroll and salary records.'
              : 'عملہ، روزانہ حاضری، تنخواہوں اور رپورٹس کا مکمل انتظام کریں۔'}
          </p>
        </div>

        <button
          type="button"
          onClick={openAddStaffModal}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-[12px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] cursor-pointer hover:brightness-105 transition-all"
        >
          <UserPlus className="h-4 w-4" />
          <span>{language === 'en' ? 'Add Staff Member' : 'نیا کارکن شامل کریں'}</span>
        </button>
      </div>

      {/* Horizontal Sub-Navigation Strip (helps tablet/mobile and quick cross-tab switching) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {subTabs.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigateTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-[11px] text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                isSelected
                  ? 'bg-[var(--card)] text-[var(--gold)] border-[var(--gold)] font-semibold'
                  : 'bg-[var(--card)]/60 text-[var(--mute)] border-[var(--line)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-[var(--gold)]' : 'text-[var(--mute)]'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. STAFF OVERVIEW */}
      {activeTab === 'staff-overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5">
              <div className="text-[14.5px] text-[var(--mute)] mb-1.5">
                {language === 'en' ? 'Active Staff' : 'فعال عملہ'}
              </div>
              <div className="text-[28px] font-bold text-[var(--ink)] tabular-nums">
                {activeStaff.length}
                <span className="text-[14px] font-normal text-[var(--mute)] ms-1.5">
                  / {staffList.length} {language === 'en' ? 'total' : 'کل'}
                </span>
              </div>
            </div>

            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5">
              <div className="text-[14.5px] text-[var(--mute)] mb-1.5">
                {language === 'en' ? 'Present Today' : 'آج حاضر'}
              </div>
              <div className="text-[28px] font-bold text-[var(--good)] tabular-nums">
                {presentTodayCount}
                <span className="text-[14px] font-normal text-[var(--mute)] ms-1.5">
                  / {activeStaff.length}
                </span>
              </div>
            </div>

            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5">
              <div className="text-[14.5px] text-[var(--mute)] mb-1.5">
                {language === 'en' ? 'Monthly Payroll' : 'ماہانہ تنخواہیں'}
              </div>
              <div className="text-[28px] font-bold text-[var(--gold)] tabular-nums">
                {formatRs(totalMonthlyPayroll)}
              </div>
            </div>

            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5">
              <div className="text-[14.5px] text-[var(--mute)] mb-1.5">
                {language === 'en' ? 'Paid This Month' : 'اس ماہ ادا شدہ'}
              </div>
              <div className="text-[28px] font-bold text-[var(--ink)] tabular-nums">
                {formatRs(paidThisMonthTotal)}
              </div>
              {pendingPayrollCount > 0 && (
                <div className="text-[12.5px] text-[var(--mute)] mt-1">
                  {pendingPayrollCount} {language === 'en' ? 'pending payout' : 'باقی ادائیگیاں'}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('staff-attendance')}
              className="bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[16px] p-5 text-start transition-colors cursor-pointer"
            >
              <CalendarCheck2 className="h-5 w-5 text-[var(--gold)] mb-2.5" />
              <div className="font-semibold text-[16px] text-[var(--ink)]">
                {language === 'en' ? 'Mark Daily Attendance' : 'روزانہ حاضری لگائیں'}
              </div>
              <p className="text-[14px] text-[var(--mute)] mt-1">
                {language === 'en'
                  ? 'Record present, absent, half-day or leave status.'
                  : 'حاضر، غیر حاضر، ہاف ڈے یا رخصت درج کریں۔'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('staff-payroll')}
              className="bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[16px] p-5 text-start transition-colors cursor-pointer"
            >
              <Banknote className="h-5 w-5 text-[var(--good)] mb-2.5" />
              <div className="font-semibold text-[16px] text-[var(--ink)]">
                {language === 'en' ? 'Process Payroll & Salaries' : 'تنخواہیں جاری کریں'}
              </div>
              <p className="text-[14px] text-[var(--mute)] mt-1">
                {language === 'en'
                  ? 'Issue monthly payouts with bonus or deductions.'
                  : 'بونس یا کٹوتی کے ساتھ ماہانہ تنخواہیں ادا کریں۔'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('staff-reports')}
              className="bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[16px] p-5 text-start transition-colors cursor-pointer"
            >
              <FileBarChart2 className="h-5 w-5 text-[var(--gold)] mb-2.5" />
              <div className="font-semibold text-[16px] text-[var(--ink)]">
                {language === 'en' ? 'View Staff Reports' : 'عملہ رپورٹس دیکھیں'}
              </div>
              <p className="text-[14px] text-[var(--mute)] mt-1">
                {language === 'en'
                  ? 'Monthly attendance summary and salary totals.'
                  : 'ماہانہ حاضری اور تنخواہوں کی تفصیلی رپورٹ۔'}
              </p>
            </button>
          </div>

          <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-[19px] font-semibold text-[var(--ink)]">
                {language === 'en' ? 'Team Summary' : 'عملہ خلاصہ'}
              </h2>
              <button
                type="button"
                onClick={() => onNavigateTab('staff-directory')}
                className="text-[14px] font-semibold text-[var(--gold)] hover:underline cursor-pointer"
              >
                {language === 'en' ? 'Open Directory' : 'مکمل فہرست'}
              </button>
            </div>

            {staffList.length > 0 ? (
              <div className="divide-y divide-[var(--line)]">
                {staffList.slice(0, 6).map((member) => {
                  const todayStatus = todayAttendance[member.id];
                  return (
                    <div
                      key={member.id}
                      className="py-3.5 flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[15.5px] text-[var(--ink)] truncate">
                          {member.name}
                        </div>
                        <div className="text-[13.5px] text-[var(--mute)]">
                          {member.role} {member.phone ? `· ${member.phone}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[13px] px-2.5 py-1 rounded-lg bg-[var(--bg2)] border border-[var(--line)] text-[var(--mute)]">
                          {todayStatus
                            ? todayStatus === 'present'
                              ? language === 'en'
                                ? 'Present'
                                : 'حاضر'
                              : todayStatus === 'absent'
                              ? language === 'en'
                                ? 'Absent'
                                : 'غیر حاضر'
                              : todayStatus === 'half-day'
                              ? language === 'en'
                                ? 'Half-Day'
                                : 'آدھا دن'
                              : language === 'en'
                              ? 'Leave'
                              : 'رخصت'
                            : language === 'en'
                            ? 'Unmarked'
                            : 'غیر درج'}
                        </span>
                        <span className="font-semibold text-[15px] text-[var(--ink)] tabular-nums">
                          {formatRs(member.monthlySalary)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center">
                <UsersRound className="h-8 w-8 text-[var(--mute)] mx-auto mb-2.5 opacity-70" />
                <p className="text-[16px] font-semibold text-[var(--ink)]">
                  {language === 'en' ? 'No staff members added yet' : 'ابھی کوئی کارکن شامل نہیں'}
                </p>
                <p className="text-[14.5px] text-[var(--mute)] mt-1 mb-4">
                  {language === 'en'
                    ? 'Add your employees to start tracking attendance and monthly salaries.'
                    : 'حاضری اور ماہانہ تنخواہوں کے لیے اپنے عملے کو شامل کریں۔'}
                </p>
                <button
                  type="button"
                  onClick={openAddStaffModal}
                  className="px-4 py-2.5 rounded-[11px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[14.5px] cursor-pointer"
                >
                  + {language === 'en' ? 'Add First Staff Member' : 'پہلا کارکن شامل کریں'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. STAFF DIRECTORY */}
      {activeTab === 'staff-directory' && (
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="h-4 w-4 text-[var(--mute)] absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'en' ? 'Search staff by name, role or phone...' : 'نام، عہدہ یا فون سے تلاش کریں...'
                }
                className="w-full ps-10 pe-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className="px-3.5 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[15px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
            >
              <option value="all">{language === 'en' ? 'All Status' : 'تمام'}</option>
              <option value="active">{language === 'en' ? 'Active' : 'فعال'}</option>
              <option value="inactive">{language === 'en' ? 'Inactive' : 'غیر فعال'}</option>
            </select>
          </div>

          {filteredDirectory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse mz-table">
                <thead>
                  <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                    <th className="pb-3.5 px-3 ps-0">{language === 'en' ? 'Name' : 'نام'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Role' : 'عہدہ'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Phone' : 'فون'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Monthly Salary' : 'ماہانہ تنخواہ'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Status' : 'حالت'}</th>
                    <th className="pb-3.5 px-3 text-end">{language === 'en' ? 'Actions' : 'عمل'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDirectory.map((member) => (
                    <tr key={member.id} className="border-t border-[var(--line)] text-[15px]">
                      <td data-label={language === 'en' ? 'Name' : 'نام'} className="py-4 px-3 ps-0 font-semibold text-[var(--ink)]">
                        <div>{member.name}</div>
                        <div className="text-[12px] font-normal text-[var(--mute)]">
                          {language === 'en' ? 'Joined' : 'شمولیت'}: {member.joinDate}
                        </div>
                      </td>
                      <td data-label={language === 'en' ? 'Role' : 'عہدہ'} className="py-4 px-3 text-[var(--ink)]">
                        {member.role}
                      </td>
                      <td data-label={language === 'en' ? 'Phone' : 'فون'} className="py-4 px-3 text-[var(--mute)]">
                        {member.phone || '-'}
                      </td>
                      <td
                        data-label={language === 'en' ? 'Monthly Salary' : 'ماہانہ تنخواہ'}
                        className="py-4 px-3 font-semibold text-[var(--ink)] tabular-nums"
                      >
                        {formatRs(member.monthlySalary)}
                      </td>
                      <td data-label={language === 'en' ? 'Status' : 'حالت'} className="py-4 px-3">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-lg text-[12.5px] font-semibold ${
                            member.status === 'active'
                              ? 'bg-[var(--good)]/15 text-[var(--good)]'
                              : 'bg-[var(--bg2)] text-[var(--mute)]'
                          }`}
                        >
                          {member.status === 'active'
                            ? language === 'en'
                              ? 'Active'
                              : 'فعال'
                            : language === 'en'
                            ? 'Inactive'
                            : 'غیر فعال'}
                        </span>
                      </td>
                      <td data-label={language === 'en' ? 'Actions' : 'عمل'} className="py-4 px-3 text-end">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditStaffModal(member)}
                            aria-label={language === 'en' ? 'Edit staff member' : 'ترمیم'}
                            className="p-2 rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] hover:border-[var(--gold)] cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(member.id)}
                            aria-label={language === 'en' ? 'Delete staff member' : 'حذف'}
                            className="p-2 rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[#b91c1c] dark:text-[#f08a6b] hover:border-[#b91c1c] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'No matching staff members found.'
                : 'کوئی متعلقہ کارکن نہیں ملا۔'}
            </div>
          )}
        </div>
      )}

      {/* 3. ATTENDANCE */}
      {activeTab === 'staff-attendance' && (
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="text-[14.5px] font-medium text-[var(--mute)]">
                {language === 'en' ? 'Attendance Date:' : 'تاریخ:'}
              </label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="px-3.5 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[15px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            {activeStaff.length > 0 && (
              <button
                type="button"
                onClick={handleMarkAllPresent}
                className="px-4 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg2)] hover:border-[var(--gold)] text-[14px] font-semibold text-[var(--ink)] cursor-pointer transition-colors"
              >
                {language === 'en' ? 'Mark All Present' : 'سب کو حاضر لگائیں'}
              </button>
            )}
          </div>

          {activeStaff.length > 0 ? (
            <div className="divide-y divide-[var(--line)]">
              {activeStaff.map((member) => {
                const status = attendanceMap[attendanceDate]?.[member.id];
                const btnOptions: {
                  key: AttendanceStatus;
                  label: string;
                  icon: React.ComponentType<any>;
                  activeCls: string;
                }[] = [
                  {
                    key: 'present',
                    label: language === 'en' ? 'Present' : 'حاضر',
                    icon: CheckCircle2,
                    activeCls: 'bg-[var(--good)]/15 border-[var(--good)] text-[var(--good)]'
                  },
                  {
                    key: 'half-day',
                    label: language === 'en' ? 'Half-Day' : 'آدھا دن',
                    icon: Clock,
                    activeCls: 'bg-[var(--gold)]/15 border-[var(--gold)] text-[var(--gold)]'
                  },
                  {
                    key: 'leave',
                    label: language === 'en' ? 'Leave' : 'رخصت',
                    icon: CalendarCheck2,
                    activeCls: 'bg-[var(--bg2)] border-[var(--ink)] text-[var(--ink)]'
                  },
                  {
                    key: 'absent',
                    label: language === 'en' ? 'Absent' : 'غیر حاضر',
                    icon: XCircle,
                    activeCls:
                      'bg-[#b91c1c]/12 dark:bg-[#f08a6b]/15 border-[#b91c1c] dark:border-[#f08a6b] text-[#b91c1c] dark:text-[#f08a6b]'
                  }
                ];

                return (
                  <div
                    key={member.id}
                    className="py-4 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div>
                      <div className="font-semibold text-[15.5px] text-[var(--ink)]">{member.name}</div>
                      <div className="text-[13px] text-[var(--mute)]">{member.role}</div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {btnOptions.map((opt) => {
                        const Icon = opt.icon;
                        const isActive = status === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() => handleMarkAttendance(member.id, opt.key)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border text-[13.5px] font-semibold cursor-pointer transition-colors ${
                              isActive
                                ? opt.activeCls
                                : 'bg-[var(--bg2)]/60 border-[var(--line)] text-[var(--mute)] hover:text-[var(--ink)]'
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'Add active staff members in Staff Directory to mark daily attendance.'
                : 'حاضری لگانے کے لیے پہلے فعال عملہ شامل کریں۔'}
            </div>
          )}
        </div>
      )}

      {/* 4. PAYROLL & SALARIES */}
      {activeTab === 'staff-payroll' && (
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="text-[14.5px] font-medium text-[var(--mute)]">
                {language === 'en' ? 'Payroll Month:' : 'مہینہ:'}
              </label>
              <input
                type="month"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-3.5 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[15px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div className="text-[14.5px] font-semibold text-[var(--ink)] tabular-nums">
              {language === 'en' ? 'Estimated Total:' : 'کل تخمینہ:'}{' '}
              <span className="text-[var(--gold)]">{formatRs(totalMonthlyPayroll)}</span>
            </div>
          </div>

          {activeStaff.length > 0 ? (
            <div className="divide-y divide-[var(--line)]">
              {activeStaff.map((member) => {
                const isPaid = paidThisMonthIds.has(member.id);
                const monthPaidAmount = salaryHistory
                  .filter((s) => s.staffId === member.id && s.month === payrollMonth)
                  .reduce((sum, s) => sum + s.amount, 0);

                return (
                  <div
                    key={member.id}
                    className="py-4 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div>
                      <div className="font-semibold text-[15.5px] text-[var(--ink)]">{member.name}</div>
                      <div className="text-[13.5px] text-[var(--mute)]">
                        {member.role} · {language === 'en' ? 'Base Salary' : 'بنیادی تنخواہ'}:{' '}
                        {formatRs(member.monthlySalary)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {isPaid ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[var(--good)]/15 text-[var(--good)] text-[13.5px] font-semibold tabular-nums">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {language === 'en' ? 'Paid' : 'ادائیگی مکمل'} ({formatRs(monthPaidAmount)})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex px-3 py-1.5 rounded-[10px] bg-[var(--gold)]/15 text-[var(--gold)] text-[13.5px] font-semibold">
                          {language === 'en' ? 'Pending' : 'واجب الادا'}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openPayModal(member)}
                        className="px-4 py-2 rounded-[11px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[14px] cursor-pointer hover:brightness-105 transition-all"
                      >
                        {isPaid
                          ? language === 'en'
                            ? 'Pay Bonus / Extra'
                            : 'مزید ادائیگی'
                          : language === 'en'
                          ? 'Pay Salary'
                          : 'تنخواہ ادا کریں'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'No active staff found for payroll processing.'
                : 'تنخواہوں کے لیے کوئی فعال کارکن موجود نہیں۔'}
            </div>
          )}
        </div>
      )}

      {/* 5. SALARY HISTORY */}
      {activeTab === 'staff-salary-history' && (
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="h-4 w-4 text-[var(--mute)] absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder={
                  language === 'en' ? 'Search salary records...' : 'تنخواہ کا ریکارڈ تلاش کریں...'
                }
                className="w-full ps-10 pe-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <select
              value={historyMonthFilter}
              onChange={(e) => setHistoryMonthFilter(e.target.value)}
              className="px-3.5 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[15px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
            >
              <option value="all">{language === 'en' ? 'All Months' : 'تمام مہینے'}</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse mz-table">
                <thead>
                  <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                    <th className="pb-3.5 px-3 ps-0">{language === 'en' ? 'Staff' : 'کارکن'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Month' : 'مہینہ'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Paid Date' : 'ادائیگی تاریخ'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Method' : 'طریقہ'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Net Paid' : 'کل ادا شدہ'}</th>
                    <th className="pb-3.5 px-3 text-end">{language === 'en' ? 'Actions' : 'عمل'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((item) => (
                    <tr key={item.id} className="border-t border-[var(--line)] text-[15px]">
                      <td data-label={language === 'en' ? 'Staff' : 'کارکن'} className="py-4 px-3 ps-0 font-semibold text-[var(--ink)]">
                        <div>{item.staffName}</div>
                        {item.note && <div className="text-[12px] font-normal text-[var(--mute)]">{item.note}</div>}
                      </td>
                      <td data-label={language === 'en' ? 'Month' : 'مہینہ'} className="py-4 px-3 text-[var(--ink)]">
                        {item.month}
                      </td>
                      <td data-label={language === 'en' ? 'Paid Date' : 'ادائیگی تاریخ'} className="py-4 px-3 text-[var(--mute)]">
                        {item.paidDate}
                      </td>
                      <td data-label={language === 'en' ? 'Method' : 'طریقہ'} className="py-4 px-3 text-[var(--ink)]">
                        {item.method}
                      </td>
                      <td
                        data-label={language === 'en' ? 'Net Paid' : 'کل ادا شدہ'}
                        className="py-4 px-3 font-semibold text-[var(--good)] tabular-nums"
                      >
                        {formatRs(item.amount)}
                      </td>
                      <td data-label={language === 'en' ? 'Actions' : 'عمل'} className="py-4 px-3 text-end">
                        <button
                          type="button"
                          onClick={() => handleDeleteSalaryRecord(item.id)}
                          aria-label={language === 'en' ? 'Delete payment record' : 'حذف'}
                          className="p-2 rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[#b91c1c] dark:text-[#f08a6b] hover:border-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'No salary payments recorded yet.'
                : 'ابھی تک کوئی تنخواہ کا ریکارڈ موجود نہیں۔'}
            </div>
          )}
        </div>
      )}

      {/* 6. STAFF REPORTS */}
      {activeTab === 'staff-reports' && (
        <div className="bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-[26px] space-y-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <label className="text-[14.5px] font-medium text-[var(--mute)]">
                {language === 'en' ? 'Report Month:' : 'رپورٹ کا مہینہ:'}
              </label>
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="px-3.5 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[15px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg2)] hover:border-[var(--gold)] text-[14px] font-semibold text-[var(--ink)] cursor-pointer"
              >
                {copiedReport ? <Check className="h-4 w-4 text-[var(--good)]" /> : <Copy className="h-4 w-4" />}
                <span>
                  {copiedReport
                    ? language === 'en'
                      ? 'Copied'
                      : 'کاپی ہو گیا'
                    : language === 'en'
                    ? 'Copy Summary'
                    : 'خلاصہ کاپی کریں'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[11px] border border-[var(--line)] bg-[var(--bg2)] hover:border-[var(--gold)] text-[14px] font-semibold text-[var(--ink)] cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>{language === 'en' ? 'Print' : 'پرنٹ'}</span>
              </button>
            </div>
          </div>

          {staffList.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse mz-table">
                <thead>
                  <tr className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--mute)] text-start">
                    <th className="pb-3.5 px-3 ps-0">{language === 'en' ? 'Staff Member' : 'کارکن'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Present' : 'حاضر'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Half-Day' : 'آدھا دن'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Leave' : 'رخصت'}</th>
                    <th className="pb-3.5 px-3">{language === 'en' ? 'Absent' : 'غیر حاضر'}</th>
                    <th className="pb-3.5 px-3 text-end">{language === 'en' ? 'Paid in Month' : 'ادا شدہ'}</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((member) => {
                    const att = monthlyAttendanceStats[member.id] || {
                      present: 0,
                      absent: 0,
                      leave: 0,
                      halfDay: 0
                    };
                    const paid = reportPaidByStaff[member.id] || 0;
                    return (
                      <tr key={member.id} className="border-t border-[var(--line)] text-[15px]">
                        <td data-label={language === 'en' ? 'Staff Member' : 'کارکن'} className="py-4 px-3 ps-0 font-semibold text-[var(--ink)]">
                          <div>{member.name}</div>
                          <div className="text-[12px] font-normal text-[var(--mute)]">{member.role}</div>
                        </td>
                        <td data-label={language === 'en' ? 'Present' : 'حاضر'} className="py-4 px-3 text-[var(--good)] font-semibold tabular-nums">
                          {att.present}
                        </td>
                        <td data-label={language === 'en' ? 'Half-Day' : 'آدھا دن'} className="py-4 px-3 text-[var(--gold)] font-semibold tabular-nums">
                          {att.halfDay}
                        </td>
                        <td data-label={language === 'en' ? 'Leave' : 'رخصت'} className="py-4 px-3 text-[var(--ink)] tabular-nums">
                          {att.leave}
                        </td>
                        <td data-label={language === 'en' ? 'Absent' : 'غیر حاضر'} className="py-4 px-3 text-[#b91c1c] dark:text-[#f08a6b] font-semibold tabular-nums">
                          {att.absent}
                        </td>
                        <td data-label={language === 'en' ? 'Paid in Month' : 'ادا شدہ'} className="py-4 px-3 text-end font-semibold text-[var(--ink)] tabular-nums">
                          {formatRs(paid)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-[15px] text-[var(--mute)]">
              {language === 'en'
                ? 'No staff data available to generate a report.'
                : 'رپورٹ کے لیے عملہ کا ریکارڈ موجود نہیں۔'}
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT STAFF MODAL */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h2 className="font-[var(--head)] font-bold text-[19px] text-[var(--ink)]">
                {editingId
                  ? language === 'en'
                    ? 'Edit Staff Member'
                    : 'کارکن کی تفصیلات تبدیل کریں'
                  : language === 'en'
                  ? 'Add Staff Member'
                  : 'نیا کارکن شامل کریں'}
              </h2>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="space-y-4">
              <div>
                <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                  {language === 'en' ? 'Full Name *' : 'پورا نام *'}
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder={language === 'en' ? 'e.g. Bilal Ahmed' : 'مثلاً بلال احمد'}
                  className="w-full px-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Designation / Role' : 'عہدہ'}
                  </label>
                  <input
                    type="text"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Salesman, Cashier' : 'مثلاً سیلز مین، کیشیئر'}
                    className="w-full px-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Phone Number' : 'فون نمبر'}
                  </label>
                  <input
                    type="tel"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="0300-0000000"
                    className="w-full px-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Monthly Salary (Rs)' : 'ماہانہ تنخواہ'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formSalary}
                    onChange={(e) => setFormSalary(e.target.value)}
                    placeholder="30000"
                    className="w-full px-4 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Joining Date' : 'شمولیت کی تاریخ'}
                  </label>
                  <input
                    type="date"
                    value={formJoinDate}
                    onChange={(e) => setFormJoinDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[14.5px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Status' : 'حالت'}
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as 'active' | 'inactive')}
                    className="w-full px-3.5 py-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="active">{language === 'en' ? 'Active' : 'فعال'}</option>
                    <option value="inactive">{language === 'en' ? 'Inactive' : 'غیر فعال'}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] text-[14.5px] font-semibold cursor-pointer"
                >
                  {language === 'en' ? 'Cancel' : 'منسوخ'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[11px] bg-[var(--gold)] text-[var(--gi)] text-[14.5px] font-semibold cursor-pointer hover:brightness-105"
                >
                  {editingId
                    ? language === 'en'
                      ? 'Save Changes'
                      : 'تبدیلیاں محفوظ کریں'
                    : language === 'en'
                    ? 'Add Staff'
                    : 'شامل کریں'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PAY SALARY MODAL */}
      {payingStaff && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPayingStaff(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--card)] border border-[var(--line)] rounded-[18px] p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <div>
                <h2 className="font-[var(--head)] font-bold text-[18.5px] text-[var(--ink)]">
                  {language === 'en' ? 'Record Salary Payment' : 'تنخواہ کی ادائیگی'}
                </h2>
                <p className="text-[13.5px] text-[var(--mute)]">
                  {payingStaff.name} · {payrollMonth}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingStaff(null)}
                className="p-1.5 rounded-lg text-[var(--mute)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmSalaryPayment} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[14px] text-[var(--mute)] mb-1">
                    {language === 'en' ? 'Base (Rs)' : 'بنیادی'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] text-[var(--mute)] mb-1">
                    {language === 'en' ? 'Bonus (Rs)' : 'بونس'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payBonus}
                    onChange={(e) => setPayBonus(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
                <div>
                  <label className="block text-[14px] text-[var(--mute)] mb-1">
                    {language === 'en' ? 'Deduction' : 'کٹوتی'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={payDeduction}
                    onChange={(e) => setPayDeduction(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[14px] text-[var(--mute)] mb-1">
                    {language === 'en' ? 'Payment Method' : 'ادائیگی کا طریقہ'}
                  </label>
                  <select
                    value={payMethod}
                    onChange={(e) =>
                      setPayMethod(e.target.value as 'Cash' | 'Bank' | 'EasyPaisa' | 'JazzCash')
                    }
                    className="w-full px-3 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank">Bank</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                    <option value="JazzCash">JazzCash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[14px] text-[var(--mute)] mb-1">
                    {language === 'en' ? 'Date' : 'تاریخ'}
                  </label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[14px] text-[var(--mute)] mb-1">
                  {language === 'en' ? 'Note (optional)' : 'نوٹ'}
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder={language === 'en' ? 'Salary payout note...' : 'ادائیگی کی تفصیل...'}
                  className="w-full px-3.5 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg)] text-[16px] text-[var(--ink)] focus:outline-none focus:border-[var(--gold)]"
                />
              </div>

              <div className="p-3 rounded-[11px] bg-[var(--bg2)] border border-[var(--line)] flex items-center justify-between text-[15px]">
                <span className="text-[var(--mute)]">
                  {language === 'en' ? 'Net Payable' : 'کل قابل ادا'}
                </span>
                <span className="font-bold text-[var(--good)] tabular-nums">
                  {formatRs(
                    Math.max(
                      0,
                      (Number(payAmount) || 0) + (Number(payBonus) || 0) - (Number(payDeduction) || 0)
                    )
                  )}
                </span>
              </div>

              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingStaff(null)}
                  className="px-4 py-2.5 rounded-[11px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] text-[14.5px] font-semibold cursor-pointer"
                >
                  {language === 'en' ? 'Cancel' : 'منسوخ'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[11px] bg-[var(--gold)] text-[var(--gi)] text-[14.5px] font-semibold cursor-pointer hover:brightness-105"
                >
                  {language === 'en' ? 'Confirm Payment' : 'ادائیگی محفوظ کریں'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

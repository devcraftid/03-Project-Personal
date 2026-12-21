import type {
  FinanceAccountType,
  FinanceBusinessRecordEntity,
  FinanceDebtEntity,
  FinanceSavingAssetEntity,
  TransactionType,
} from '@mylife/shared';
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  BellRing,
  Briefcase,
  CheckCircle2,
  Download,
  Landmark,
  PiggyBank,
  Plus,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatCurrency, formatDate, newId, toLocalDateInput } from '@/lib/utils';

type FinanceTab = 'dashboard' | 'transaksi' | 'tabungan' | 'utang' | 'bisnis' | 'laporan';

const TABS: Array<{ id: FinanceTab; label: string; icon: typeof Wallet }> = [
  { id: 'dashboard', label: 'Dashboard Keuangan', icon: TrendingUp },
  { id: 'transaksi', label: 'Pemasukan & Pengeluaran', icon: Wallet },
  { id: 'tabungan', label: 'Tabungan & Aset', icon: PiggyBank },
  { id: 'utang', label: 'Utang & Pinjaman', icon: Landmark },
  { id: 'bisnis', label: 'Modal & Bisnis', icon: Briefcase },
  { id: 'laporan', label: 'Laporan Keuangan', icon: BarChart3 },
];

const SAVING_KIND_LABELS: Record<FinanceSavingAssetEntity['entryKind'], string> = {
  tabungan: 'Target Tabungan',
  dana_darurat: 'Dana Darurat',
  rekening: 'Rekening Simpanan',
  kendaraan: 'Kendaraan',
  properti: 'Properti',
  aset_lain: 'Aset Lainnya',
};

const DEBT_TYPE_LABELS: Record<FinanceDebtEntity['debtType'], string> = {
  utang: 'Utang Pribadi',
  piutang: 'Piutang (Dipinjam Orang)',
  pinjaman_bank: 'Pinjaman Bank',
  cicilan: 'Cicilan / Kredit',
};

const BUSINESS_TYPE_LABELS: Record<FinanceBusinessRecordEntity['entryType'], string> = {
  modal: 'Modal Usaha',
  omzet: 'Omzet / Penjualan',
  hpp: 'HPP (Harga Pokok)',
  operasional: 'Biaya Operasional',
};

export function FinancePage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab') as FinanceTab | null;
  const [tab, setTab] = useState<FinanceTab>(() =>
    tabParam && TABS.some((t) => t.id === tabParam) ? tabParam : 'dashboard',
  );

  useEffect(() => {
    if (tabParam && TABS.some((t) => t.id === tabParam)) {
      setTab(tabParam);
    }
  }, [tabParam]);

  const switchTab = (next: FinanceTab) => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  const accounts = useEntityList('financeAccounts');
  const transactions = useEntityList('financeTransactions');
  const budgets = useEntityList('financeBudgets');
  const projects = useEntityList('projects');
  const savingsAssets = useEntityList('financeSavingsAssets');
  const debts = useEntityList('financeDebts');
  const businessRecords = useEntityList('financeBusinessRecords');
  const { save, remove, setArchived } = useEntityActions();

  const currency = user?.currency || 'IDR';
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Account & Transaction & Budget state
  const [accModal, setAccModal] = useState(false);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<FinanceAccountType>('bank');
  const [accBalance, setAccBalance] = useState(0);
  const [accColor, setAccColor] = useState('#0ea5e9');

  const [txModal, setTxModal] = useState(false);
  const [txAccountId, setTxAccountId] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState(0);
  const [txCategory, setTxCategory] = useState('Kebutuhan Harian');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txProjectId, setTxProjectId] = useState('');
  const [txFilter, setTxFilter] = useState<'all' | TransactionType>('all');

  const [budgetModal, setBudgetModal] = useState(false);
  const [bCat, setBCat] = useState('Kebutuhan Harian');
  const [bMonth, setBMonth] = useState(currentMonth);
  const [bLimit, setBLimit] = useState(1000000);

  // Tabungan & Aset state
  const [savModal, setSavModal] = useState(false);
  const [editingSav, setEditingSav] = useState<FinanceSavingAssetEntity | null>(null);
  const [savKind, setSavKind] = useState<FinanceSavingAssetEntity['entryKind']>('tabungan');
  const [savName, setSavName] = useState('');
  const [savCurrent, setSavCurrent] = useState(0);
  const [savTarget, setSavTarget] = useState(0);
  const [savDate, setSavDate] = useState('');
  const [savNotes, setSavNotes] = useState('');

  // Utang, Piutang & Pinjaman state
  const [debtModal, setDebtModal] = useState(false);
  const [editingDebt, setEditingDebt] = useState<FinanceDebtEntity | null>(null);
  const [dType, setDType] = useState<FinanceDebtEntity['debtType']>('utang');
  const [dTitle, setDTitle] = useState('');
  const [dParty, setDParty] = useState('');
  const [dPrincipal, setDPrincipal] = useState(0);
  const [dPaid, setDPaid] = useState(0);
  const [dInterest, setDInterest] = useState(0);
  const [dInstallment, setDInstallment] = useState(0);
  const [dDue, setDDue] = useState('');
  const [dStatus, setDStatus] = useState<FinanceDebtEntity['status']>('aktif');
  const [dNotes, setDNotes] = useState('');
  const [payDebtTarget, setPayDebtTarget] = useState<FinanceDebtEntity | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payNote, setPayNote] = useState('Cicilan bulanan');

  // Modal & Bisnis state
  const [bizModal, setBizModal] = useState(false);
  const [editingBiz, setEditingBiz] = useState<FinanceBusinessRecordEntity | null>(null);
  const [bizName, setBizName] = useState('Usaha Utama');
  const [bizType, setBizType] = useState<FinanceBusinessRecordEntity['entryType']>('omzet');
  const [bizTitle, setBizTitle] = useState('');
  const [bizAmount, setBizAmount] = useState(0);
  const [bizDate, setBizDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bizCat, setBizCat] = useState('Penjualan');
  const [bizNotes, setBizNotes] = useState('');

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const summary = useMemo(() => {
    const totalAccountBalance = accounts.reduce((s, a) => s + a.balance, 0);
    const monthTx = transactions.filter((t) => t.transactionDate.startsWith(currentMonth));
    const monthIncome = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const monthExpense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    const totalSavingsAssets = savingsAssets.reduce((s, a) => s + a.currentAmount, 0);
    const totalDebtOwed = debts
      .filter((d) => d.debtType !== 'piutang' && d.status !== 'lunas')
      .reduce((s, d) => s + Math.max(0, d.principalAmount - d.paidAmount), 0);
    const totalReceivable = debts
      .filter((d) => d.debtType === 'piutang' && d.status !== 'lunas')
      .reduce((s, d) => s + Math.max(0, d.principalAmount - d.paidAmount), 0);

    const bizCapital = businessRecords.filter((b) => b.entryType === 'modal').reduce((s, b) => s + b.amount, 0);
    const bizRevenue = businessRecords.filter((b) => b.entryType === 'omzet').reduce((s, b) => s + b.amount, 0);
    const bizCogs = businessRecords.filter((b) => b.entryType === 'hpp').reduce((s, b) => s + b.amount, 0);
    const bizOpEx = businessRecords.filter((b) => b.entryType === 'operasional').reduce((s, b) => s + b.amount, 0);
    const bizGrossProfit = bizRevenue - bizCogs;
    const bizNetProfit = bizGrossProfit - bizOpEx;

    const netWorth = totalAccountBalance + totalSavingsAssets + totalReceivable - totalDebtOwed;

    return {
      totalAccountBalance,
      monthIncome,
      monthExpense,
      totalIncome,
      totalExpense,
      totalSavingsAssets,
      totalDebtOwed,
      totalReceivable,
      bizCapital,
      bizRevenue,
      bizCogs,
      bizOpEx,
      bizGrossProfit,
      bizNetProfit,
      netWorth,
    };
  }, [accounts, transactions, currentMonth, savingsAssets, debts, businessRecords]);

  // Last 6 months chart data
  const monthlySeries = useMemo(() => {
    const months: Array<{ ym: string; label: string; income: number; expense: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('id-ID', { month: 'short' });
      const inc = transactions
        .filter((t) => t.type === 'income' && t.transactionDate.startsWith(ym))
        .reduce((s, t) => s + t.amount, 0);
      const exp = transactions
        .filter((t) => t.type === 'expense' && t.transactionDate.startsWith(ym))
        .reduce((s, t) => s + t.amount, 0);
      months.push({ ym, label, income: inc, expense: exp });
    }
    const maxVal = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
    return { months, maxVal };
  }, [transactions]);

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }
    const entries = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const max = entries[0]?.[1] || 1;
    return entries.map(([cat, total]) => ({ cat, total, pct: Math.round((total / max) * 100) }));
  }, [transactions]);

  // Handlers
  const createAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    await save('financeAccounts', {
      name: accName.trim(),
      type: accType,
      balance: Number(accBalance),
      currency,
      color: accColor,
      isArchived: false,
    });
    setAccModal(false);
    setAccName('');
    setAccBalance(0);
  };

  const createTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAccId = txAccountId || accounts[0]?.id;
    if (!targetAccId || txAmount <= 0) return;

    await save('financeTransactions', {
      accountId: targetAccId,
      projectId: txProjectId || null,
      type: txType,
      amount: Number(txAmount),
      category: txCategory.trim() || 'Umum',
      description: txDesc.trim(),
      transactionDate: new Date(`${txDate}T12:00:00`).toISOString(),
      isArchived: false,
    });

    const acc = accountMap.get(targetAccId);
    if (acc) {
      const delta = txType === 'income' ? Number(txAmount) : txType === 'expense' ? -Number(txAmount) : 0;
      await save('financeAccounts', { ...acc, balance: acc.balance + delta });
    }
    setTxModal(false);
    setTxAmount(0);
    setTxDesc('');
  };

  const createBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bCat.trim() || bLimit <= 0) return;
    await save('financeBudgets', {
      category: bCat.trim(),
      month: bMonth,
      limitAmount: Number(bLimit),
      isArchived: false,
    });
    setBudgetModal(false);
  };

  const openNewSav = () => {
    setEditingSav(null);
    setSavKind('tabungan');
    setSavName('');
    setSavCurrent(0);
    setSavTarget(0);
    setSavDate('');
    setSavNotes('');
    setSavModal(true);
  };

  const openEditSav = (s: FinanceSavingAssetEntity) => {
    setEditingSav(s);
    setSavKind(s.entryKind);
    setSavName(s.name);
    setSavCurrent(s.currentAmount);
    setSavTarget(s.targetAmount);
    setSavDate(toLocalDateInput(s.targetDate));
    setSavNotes(s.notes);
    setSavModal(true);
  };

  const handleSaveSav = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!savName.trim()) return;
    await save('financeSavingsAssets', {
      ...(editingSav ?? {}),
      entryKind: savKind,
      name: savName.trim(),
      currentAmount: Number(savCurrent),
      targetAmount: Number(savTarget),
      targetDate: savDate ? new Date(`${savDate}T23:59:00`).toISOString() : null,
      notes: savNotes.trim(),
      isArchived: editingSav?.isArchived ?? false,
    });
    setSavModal(false);
  };

  const openNewDebt = () => {
    setEditingDebt(null);
    setDType('utang');
    setDTitle('');
    setDParty('');
    setDPrincipal(0);
    setDPaid(0);
    setDInterest(0);
    setDInstallment(0);
    setDDue('');
    setDStatus('aktif');
    setDNotes('');
    setDebtModal(true);
  };

  const openEditDebt = (d: FinanceDebtEntity) => {
    setEditingDebt(d);
    setDType(d.debtType);
    setDTitle(d.title);
    setDParty(d.counterparty);
    setDPrincipal(d.principalAmount);
    setDPaid(d.paidAmount);
    setDInterest(d.interestRate);
    setDInstallment(d.installmentAmount);
    setDDue(toLocalDateInput(d.dueDate));
    setDStatus(d.status);
    setDNotes(d.notes);
    setDebtModal(true);
  };

  const handleSaveDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dTitle.trim()) return;
    await save('financeDebts', {
      ...(editingDebt ?? {}),
      debtType: dType,
      title: dTitle.trim(),
      counterparty: dParty.trim(),
      principalAmount: Number(dPrincipal),
      paidAmount: Number(dPaid),
      interestRate: Number(dInterest),
      installmentAmount: Number(dInstallment),
      dueDate: dDue ? new Date(`${dDue}T17:00:00`).toISOString() : null,
      status: Number(dPaid) >= Number(dPrincipal) && Number(dPrincipal) > 0 ? 'lunas' : dStatus,
      notes: dNotes.trim(),
      paymentHistory: editingDebt?.paymentHistory ?? [],
      isArchived: editingDebt?.isArchived ?? false,
    });
    setDebtModal(false);
  };

  const handlePayDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payDebtTarget || payAmount <= 0) return;
    const nextPaid = payDebtTarget.paidAmount + Number(payAmount);
    const nextStatus: FinanceDebtEntity['status'] =
      nextPaid >= payDebtTarget.principalAmount ? 'lunas' : payDebtTarget.status;
    await save('financeDebts', {
      ...payDebtTarget,
      paidAmount: nextPaid,
      status: nextStatus,
      paymentHistory: [
        { id: newId(), date: new Date().toISOString(), amount: Number(payAmount), note: payNote.trim() || 'Cicilan' },
        ...(payDebtTarget.paymentHistory || []),
      ],
    });
    setPayDebtTarget(null);
    setFeedback(`Pembayaran ${formatCurrency(Number(payAmount), currency)} dicatat untuk "${payDebtTarget.title}".`);
  };

  const createDebtReminder = async (d: FinanceDebtEntity) => {
    if (!d.dueDate) return;
    await save('reminders', {
      entityType: 'finance',
      entityId: d.id,
      title: `Jatuh Tempo ${DEBT_TYPE_LABELS[d.debtType]}: ${d.title}`,
      message: `${d.counterparty || '-'} • Sisa ${formatCurrency(Math.max(0, d.principalAmount - d.paidAmount), currency)}`,
      remindAt: new Date(new Date(d.dueDate).getTime() - 24 * 3600000).toISOString(),
      repeat: 'none',
      status: 'pending',
      isArchived: false,
    });
    setFeedback(`Pengingat jatuh tempo "${d.title}" dijadwalkan H-1.`);
  };

  const openNewBiz = () => {
    setEditingBiz(null);
    setBizName('Usaha Utama');
    setBizType('omzet');
    setBizTitle('');
    setBizAmount(0);
    setBizDate(new Date().toISOString().slice(0, 10));
    setBizCat('Penjualan');
    setBizNotes('');
    setBizModal(true);
  };

  const openEditBiz = (b: FinanceBusinessRecordEntity) => {
    setEditingBiz(b);
    setBizName(b.businessName);
    setBizType(b.entryType);
    setBizTitle(b.title);
    setBizAmount(b.amount);
    setBizDate(toLocalDateInput(b.recordDate));
    setBizCat(b.category);
    setBizNotes(b.notes);
    setBizModal(true);
  };

  const handleSaveBiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizTitle.trim()) return;
    await save('financeBusinessRecords', {
      ...(editingBiz ?? {}),
      businessName: bizName.trim() || 'Usaha Utama',
      entryType: bizType,
      title: bizTitle.trim(),
      amount: Number(bizAmount),
      recordDate: new Date(`${bizDate}T12:00:00`).toISOString(),
      category: bizCat.trim() || 'Umum',
      notes: bizNotes.trim(),
      isArchived: editingBiz?.isArchived ?? false,
    });
    setBizModal(false);
  };

  const exportFinanceReportCsv = () => {
    const rows = [
      ['Bagian', 'Nama / Keterangan', 'Jenis', 'Nominal', 'Tanggal / Status'],
      ...accounts.map((a) => ['Akun', a.name, a.type, String(a.balance), a.currency]),
      ...transactions.map((t) => ['Transaksi', `${t.category} ${t.description}`.trim(), t.type, String(t.amount), t.transactionDate.slice(0, 10)]),
      ...savingsAssets.map((s) => ['Tabungan/Aset', s.name, s.entryKind, String(s.currentAmount), `Target ${s.targetAmount}`]),
      ...debts.map((d) => ['Utang/Pinjaman', `${d.title} (${d.counterparty})`, d.debtType, String(d.principalAmount - d.paidAmount), d.status]),
      ...businessRecords.map((b) => ['Bisnis', `${b.businessName}: ${b.title}`, b.entryType, String(b.amount), b.recordDate.slice(0, 10)]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mylife-laporan-keuangan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Laporan keuangan lengkap berhasil diekspor ke CSV.');
  };

  return (
    <div className="space-y-5 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Wallet className="h-6 w-6 text-primary shrink-0" /> Keuangan Pribadi
          </h1>
          <p className="text-sm text-muted-foreground">
            Saldo, pemasukan & pengeluaran, tabungan & aset, utang piutang, modal bisnis, serta laporan keuangan.
          </p>
        </div>
      </div>

      {/* Horizontal Swipeable 6-Tab Bar */}
      <div className="swipe-x flex items-center gap-1.5 pb-1">
        {TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium shrink-0 transition-colors ${
                active ? 'bg-primary text-primary-foreground border-primary shadow-sm' : 'bg-card hover:bg-accent text-muted-foreground'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">{feedback}</div>
      )}

      {/* 1. DASHBOARD KEUANGAN */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Saldo Akun</p><p className="text-lg font-bold mt-1 swipe-x">{formatCurrency(summary.totalAccountBalance, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Pemasukan Bulan Ini</p><p className="text-lg font-bold text-emerald-500 mt-1 swipe-x">{formatCurrency(summary.monthIncome, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Pengeluaran Bulan Ini</p><p className="text-lg font-bold text-rose-500 mt-1 swipe-x">{formatCurrency(summary.monthExpense, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Tabungan & Aset</p><p className="text-lg font-bold text-sky-500 mt-1 swipe-x">{formatCurrency(summary.totalSavingsAssets, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Sisa Utang Aktif</p><p className="text-lg font-bold text-amber-500 mt-1 swipe-x">{formatCurrency(summary.totalDebtOwed, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5 min-w-0"><p className="text-xs text-muted-foreground">Laba/Rugi Usaha</p><p className={`text-lg font-bold mt-1 swipe-x ${summary.bizNetProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatCurrency(summary.bizNetProfit, currency)}</p></CardContent></Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Grafik Arus Kas 6 Bulan */}
            <Card>
              <CardHeader><CardTitle className="text-base">Grafik Pemasukan vs Pengeluaran (6 Bulan)</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="swipe-x flex items-end gap-4 h-44 pt-4 pb-1 px-1">
                  {monthlySeries.months.map((m) => {
                    const incH = Math.max(4, Math.round((m.income / monthlySeries.maxVal) * 120));
                    const expH = Math.max(4, Math.round((m.expense / monthlySeries.maxVal) * 120));
                    return (
                      <div key={m.ym} className="flex flex-col items-center gap-1.5 min-w-[52px]">
                        <div className="flex items-end gap-1.5 h-[124px]">
                          <div className="w-4 rounded-t bg-emerald-500/85" style={{ height: `${incH}px` }} title={`Masuk: ${formatCurrency(m.income, currency)}`} />
                          <div className="w-4 rounded-t bg-rose-500/85" style={{ height: `${expH}px` }} title={`Keluar: ${formatCurrency(m.expense, currency)}`} />
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-500" /> Pemasukan</span>
                  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-rose-500" /> Pengeluaran</span>
                </div>
              </CardContent>
            </Card>

            {/* Grafik Pengeluaran per Kategori */}
            <Card>
              <CardHeader><CardTitle className="text-base">Komposisi Pengeluaran per Kategori</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {expenseByCategory.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-8 text-center">Belum ada transaksi pengeluaran.</p>
                ) : (
                  expenseByCategory.slice(0, 6).map((row) => (
                    <div key={row.cat} className="space-y-1">
                      <div className="flex justify-between text-xs gap-2">
                        <span className="swipe-x min-w-0">{row.cat}</span>
                        <span className="font-semibold shrink-0">{formatCurrency(row.total, currency)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${row.pct}%` }} />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 2. PEMASUKAN & PENGELUARAN */}
      {tab === 'transaksi' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setAccModal(true)}><Plus className="h-4 w-4" /> Akun / Rekening</Button>
            <Button variant="outline" onClick={() => setBudgetModal(true)}><Plus className="h-4 w-4" /> Anggaran</Button>
            <Button
              onClick={() => {
                setTxAccountId(accounts[0]?.id || '');
                setTxModal(true);
              }}
              disabled={accounts.length === 0}
            >
              <Plus className="h-4 w-4" /> Catat Transaksi
            </Button>
          </div>

          <section className="space-y-3">
            <h2 className="text-base font-semibold">Rekening & Dompet ({accounts.length})</h2>
            {accounts.length === 0 ? (
              <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">Tambahkan rekening bank, tunai, atau e-wallet pertama Anda.</CardContent></Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {accounts.map((acc) => (
                  <Card key={acc.id}>
                    <CardContent className="p-4 space-y-2 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Wallet className="h-4 w-4 shrink-0" style={{ color: acc.color }} />
                          <span className="font-semibold text-sm swipe-x">{acc.name}</span>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => void remove('financeAccounts', acc.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                      <p className="text-lg font-bold swipe-x">{formatCurrency(acc.balance, acc.currency)}</p>
                      <Badge variant="outline" className="uppercase">{acc.type}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader><CardTitle className="text-base">Anggaran Bulanan ({currentMonth})</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {budgets.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Belum ada anggaran kategori.</p>
                ) : (
                  budgets.map((b) => {
                    const spent = transactions
                      .filter((t) => t.type === 'expense' && t.category.toLowerCase() === b.category.toLowerCase() && t.transactionDate.startsWith(b.month))
                      .reduce((s, t) => s + t.amount, 0);
                    const pct = Math.min(100, Math.round((spent / b.limitAmount) * 100));
                    return (
                      <div key={b.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-semibold swipe-x min-w-0">{b.category} ({b.month})</span>
                          <button type="button" onClick={() => void remove('financeBudgets', b.id)} className="text-destructive hover:underline shrink-0">Hapus</button>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${pct >= 90 ? 'bg-destructive' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[11px] text-muted-foreground">{formatCurrency(spent, currency)} / {formatCurrency(b.limitAmount, currency)} ({pct}%)</p>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-base">Riwayat Transaksi</CardTitle>
                <Select className="w-full sm:w-40" value={txFilter} onChange={(e) => setTxFilter(e.target.value as 'all' | TransactionType)}>
                  <option value="all">Semua Jenis</option>
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                  <option value="transfer">Transfer</option>
                </Select>
              </CardHeader>
              <CardContent className="space-y-2">
                {transactions.filter((t) => txFilter === 'all' || t.type === txFilter).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-8 text-center">Belum ada transaksi tercatat.</p>
                ) : (
                  transactions
                    .filter((t) => txFilter === 'all' || t.type === txFilter)
                    .slice(0, 50)
                    .map((tx) => {
                      const acc = accountMap.get(tx.accountId);
                      return (
                        <div key={tx.id} className="flex items-center justify-between gap-3 rounded-xl border p-3 min-w-0">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${tx.type === 'income' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                              {tx.type === 'income' ? <ArrowDownLeft className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium swipe-x">{tx.category}{tx.description ? ` • ${tx.description}` : ''}</p>
                              <p className="text-xs text-muted-foreground">{acc?.name || 'Akun'} • {formatDate(tx.transactionDate)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-sm font-bold ${tx.type === 'income' ? 'text-emerald-500' : ''}`}>
                              {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                            </span>
                            <Button size="icon" variant="ghost" onClick={() => void setArchived('financeTransactions', tx, true)}><Archive className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" onClick={() => void remove('financeTransactions', tx.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </div>
                        </div>
                      );
                    })
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 3. TABUNGAN & ASET */}
      {tab === 'tabungan' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Total Nilai Tabungan & Aset</p>
              <p className="text-2xl font-bold text-sky-500">{formatCurrency(summary.totalSavingsAssets, currency)}</p>
            </div>
            <Button onClick={openNewSav}><Plus className="h-4 w-4" /> Tambah Tabungan / Aset</Button>
          </div>

          {savingsAssets.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada target tabungan, dana darurat, kendaraan, atau aset.</CardContent></Card>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {savingsAssets.map((item) => {
                const pct = item.targetAmount > 0 ? Math.min(100, Math.round((item.currentAmount / item.targetAmount) * 100)) : 100;
                return (
                  <Card key={item.id}>
                    <CardContent className="p-4 space-y-3 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEditSav(item)}>
                          <Badge variant="outline">{SAVING_KIND_LABELS[item.entryKind]}</Badge>
                          <p className="font-semibold text-sm swipe-x mt-1.5">{item.name}</p>
                        </div>
                        <Button size="icon" variant="ghost" onClick={() => void remove('financeSavingsAssets', item.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="font-bold text-sm">{formatCurrency(item.currentAmount, currency)}</span>
                          {item.targetAmount > 0 && <span className="text-muted-foreground">Target {formatCurrency(item.targetAmount, currency)} ({pct}%)</span>}
                        </div>
                        {item.targetAmount > 0 && (
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-sky-500 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </div>
                      {item.notes && <p className="text-xs text-muted-foreground swipe-x">{item.notes}</p>}
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-muted-foreground">{item.targetDate ? `Target ${formatDate(item.targetDate)}` : 'Tanpa batas'}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void save('financeSavingsAssets', { ...item, currentAmount: item.currentAmount + 100000 })}
                        >
                          +100rb
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. UTANG, PIUTANG & PINJAMAN */}
      {tab === 'utang' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-6">
              <div>
                <p className="text-xs text-muted-foreground">Total Utang & Pinjaman Aktif</p>
                <p className="text-xl font-bold text-rose-500">{formatCurrency(summary.totalDebtOwed, currency)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Piutang (Dipinjam Orang)</p>
                <p className="text-xl font-bold text-emerald-500">{formatCurrency(summary.totalReceivable, currency)}</p>
              </div>
            </div>
            <Button onClick={openNewDebt}><Plus className="h-4 w-4" /> Tambah Utang / Piutang</Button>
          </div>

          {debts.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada catatan pinjaman bank, cicilan, utang, atau piutang.</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {debts.map((d) => {
                const remaining = Math.max(0, d.principalAmount - d.paidAmount);
                const pct = d.principalAmount > 0 ? Math.min(100, Math.round((d.paidAmount / d.principalAmount) * 100)) : 0;
                return (
                  <Card key={d.id}>
                    <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
                      <div className="space-y-1.5 min-w-0 flex-1 cursor-pointer" onClick={() => openEditDebt(d)}>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={d.debtType === 'piutang' ? 'success' : 'warning'}>{DEBT_TYPE_LABELS[d.debtType]}</Badge>
                          <Badge variant={d.status === 'lunas' ? 'success' : d.status === 'terlambat' ? 'destructive' : 'outline'}>{d.status}</Badge>
                        </div>
                        <p className="font-semibold text-sm swipe-x">{d.title}</p>
                        <p className="text-xs text-muted-foreground swipe-x">
                          Pihak: <strong>{d.counterparty || '-'}</strong> • Sisa: <strong>{formatCurrency(remaining, currency)}</strong> / {formatCurrency(d.principalAmount, currency)} ({pct}%) • Bunga {d.interestRate}% • Jatuh tempo: {d.dueDate ? formatDate(d.dueDate) : '-'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {d.status !== 'lunas' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setPayDebtTarget(d);
                              setPayAmount(d.installmentAmount || Math.min(remaining, 500000));
                              setPayNote('Pembayaran cicilan');
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Bayar Cicilan
                          </Button>
                        )}
                        {d.dueDate && (
                          <Button size="sm" variant="outline" onClick={() => void createDebtReminder(d)}>
                            <BellRing className="h-3.5 w-3.5" /> Pengingat
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => void remove('financeDebts', d.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. MODAL & BISNIS */}
      {tab === 'bisnis' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Ringkasan Modal & Laba Rugi Usaha</h2>
            <Button onClick={openNewBiz}><Plus className="h-4 w-4" /> Catat Data Bisnis</Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <Card><CardContent className="p-3.5"><p className="text-xs text-muted-foreground">Modal Usaha</p><p className="text-base font-bold mt-1 swipe-x">{formatCurrency(summary.bizCapital, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5"><p className="text-xs text-muted-foreground">Total Omzet</p><p className="text-base font-bold text-emerald-500 mt-1 swipe-x">{formatCurrency(summary.bizRevenue, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5"><p className="text-xs text-muted-foreground">Total HPP</p><p className="text-base font-bold text-amber-500 mt-1 swipe-x">{formatCurrency(summary.bizCogs, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5"><p className="text-xs text-muted-foreground">Biaya Operasional</p><p className="text-base font-bold text-rose-500 mt-1 swipe-x">{formatCurrency(summary.bizOpEx, currency)}</p></CardContent></Card>
            <Card><CardContent className="p-3.5"><p className="text-xs text-muted-foreground">{summary.bizNetProfit >= 0 ? 'Keuntungan Bersih' : 'Kerugian Bersih'}</p><p className={`text-base font-bold mt-1 swipe-x ${summary.bizNetProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatCurrency(summary.bizNetProfit, currency)}</p></CardContent></Card>
          </div>

          {businessRecords.length === 0 ? (
            <Card><CardContent className="py-12 text-center text-sm text-muted-foreground">Belum ada catatan modal, omzet, HPP, atau biaya operasional usaha.</CardContent></Card>
          ) : (
            <div className="space-y-2.5">
              {businessRecords.map((b) => (
                <Card key={b.id}>
                  <CardContent className="p-4 flex items-center justify-between gap-3 min-w-0">
                    <div className="min-w-0 flex-1 cursor-pointer" onClick={() => openEditBiz(b)}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline">{b.businessName}</Badge>
                        <Badge variant={b.entryType === 'omzet' ? 'success' : b.entryType === 'modal' ? 'secondary' : 'warning'}>
                          {BUSINESS_TYPE_LABELS[b.entryType]}
                        </Badge>
                      </div>
                      <p className="font-semibold text-sm swipe-x mt-1">{b.title}</p>
                      <p className="text-xs text-muted-foreground">{b.category} • {formatDate(b.recordDate)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-sm">{formatCurrency(b.amount, currency)}</span>
                      <Button size="icon" variant="ghost" onClick={() => void remove('financeBusinessRecords', b.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. LAPORAN KEUANGAN */}
      {tab === 'laporan' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Laporan Keuangan Terpadu</h2>
            <Button variant="outline" onClick={exportFinanceReportCsv}><Download className="h-4 w-4" /> Ekspor CSV Keuangan</Button>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <Card>
              <CardHeader><CardTitle className="text-base">Neraca & Arus Kas Pribadi</CardTitle></CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b"><span>Total Saldo Akun & Rekening</span><strong className="text-primary">{formatCurrency(summary.totalAccountBalance, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Total Tabungan & Nilai Aset</span><strong className="text-sky-500">{formatCurrency(summary.totalSavingsAssets, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Total Piutang (Hak Tagih)</span><strong className="text-emerald-500">{formatCurrency(summary.totalReceivable, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Total Utang & Pinjaman</span><strong className="text-rose-500">-{formatCurrency(summary.totalDebtOwed, currency)}</strong></div>
                <div className="flex justify-between py-2 text-base font-bold"><span>Kekayaan Bersih (Net Worth)</span><span>{formatCurrency(summary.netWorth, currency)}</span></div>
                <div className="pt-2 border-t text-xs space-y-1 text-muted-foreground">
                  <div className="flex justify-between"><span>Total Pemasukan Sepanjang Waktu</span><span>{formatCurrency(summary.totalIncome, currency)}</span></div>
                  <div className="flex justify-between"><span>Total Pengeluaran Sepanjang Waktu</span><span>{formatCurrency(summary.totalExpense, currency)}</span></div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">Laporan Laba Rugi Usaha</CardTitle></CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                <div className="flex justify-between py-1.5 border-b"><span>Total Modal Usaha Ditanam</span><strong>{formatCurrency(summary.bizCapital, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Pendapatan / Omzet Usaha</span><strong className="text-emerald-500">{formatCurrency(summary.bizRevenue, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Harga Pokok Penjualan (HPP)</span><strong className="text-amber-500">-{formatCurrency(summary.bizCogs, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Laba Kotor</span><strong>{formatCurrency(summary.bizGrossProfit, currency)}</strong></div>
                <div className="flex justify-between py-1.5 border-b"><span>Beban Biaya Operasional</span><strong className="text-rose-500">-{formatCurrency(summary.bizOpEx, currency)}</strong></div>
                <div className="flex justify-between py-2 text-base font-bold">
                  <span>{summary.bizNetProfit >= 0 ? 'Keuntungan Bersih' : 'Kerugian Bersih'}</span>
                  <span className={summary.bizNetProfit >= 0 ? 'text-emerald-500' : 'text-rose-500'}>{formatCurrency(summary.bizNetProfit, currency)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* MODALS */}
      <Modal open={accModal} onClose={() => setAccModal(false)} title="Akun Keuangan Baru">
        <form onSubmit={createAccount} className="space-y-4">
          <div className="space-y-1.5"><Label>Nama Akun / Rekening</Label><Input required value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="mis. BCA Utama / Gopay" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis</Label>
              <Select value={accType} onChange={(e) => setAccType(e.target.value as FinanceAccountType)}>
                <option value="bank">Bank</option>
                <option value="cash">Tunai</option>
                <option value="ewallet">E-Wallet</option>
                <option value="credit">Kredit</option>
                <option value="investment">Investasi</option>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Saldo Awal</Label><Input type="number" step="any" value={accBalance} onChange={(e) => setAccBalance(Number(e.target.value))} /></div>
          </div>
          <div className="space-y-1.5"><Label>Warna</Label><Input type="color" value={accColor} onChange={(e) => setAccColor(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setAccModal(false)}>Batal</Button><Button type="submit">Buat Akun</Button></div>
        </form>
      </Modal>

      <Modal open={txModal} onClose={() => setTxModal(false)} title="Catat Transaksi">
        <form onSubmit={createTransaction} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Akun</Label>
              <Select value={txAccountId} onChange={(e) => setTxAccountId(e.target.value)} required>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Jenis</Label>
              <Select value={txType} onChange={(e) => setTxType(e.target.value as TransactionType)}>
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
                <option value="transfer">Transfer</option>
              </Select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Jumlah</Label><Input type="number" step="any" min={1} required value={txAmount} onChange={(e) => setTxAmount(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Kategori (Gaji / Bonus / Belanja / Harian)</Label><Input required value={txCategory} onChange={(e) => setTxCategory(e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Tanggal</Label><Input type="date" required value={txDate} onChange={(e) => setTxDate(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Proyek (opsional)</Label>
              <Select value={txProjectId} onChange={(e) => setTxProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Keterangan</Label><Input value={txDesc} onChange={(e) => setTxDesc(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setTxModal(false)}>Batal</Button><Button type="submit">Simpan Transaksi</Button></div>
        </form>
      </Modal>

      <Modal open={budgetModal} onClose={() => setBudgetModal(false)} title="Atur Anggaran Kategori">
        <form onSubmit={createBudget} className="space-y-4">
          <div className="space-y-1.5"><Label>Kategori</Label><Input required value={bCat} onChange={(e) => setBCat(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Bulan (YYYY-MM)</Label><Input required pattern="\d{4}-\d{2}" value={bMonth} onChange={(e) => setBMonth(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Batas Anggaran</Label><Input type="number" step="any" min={1} required value={bLimit} onChange={(e) => setBLimit(Number(e.target.value))} /></div>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setBudgetModal(false)}>Batal</Button><Button type="submit">Simpan Anggaran</Button></div>
        </form>
      </Modal>

      <Modal open={savModal} onClose={() => setSavModal(false)} title={editingSav ? 'Edit Tabungan / Aset' : 'Tabungan / Aset Baru'}>
        <form onSubmit={handleSaveSav} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis</Label>
              <Select value={savKind} onChange={(e) => setSavKind(e.target.value as FinanceSavingAssetEntity['entryKind'])}>
                {Object.entries(SAVING_KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Nama Tabungan / Aset</Label><Input required value={savName} onChange={(e) => setSavName(e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Nilai / Saldo Saat Ini</Label><Input type="number" min={0} value={savCurrent} onChange={(e) => setSavCurrent(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Target (opsional)</Label><Input type="number" min={0} value={savTarget} onChange={(e) => setSavTarget(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Target Tanggal</Label><Input type="date" value={savDate} onChange={(e) => setSavDate(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Catatan</Label><Textarea value={savNotes} onChange={(e) => setSavNotes(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setSavModal(false)}>Batal</Button><Button type="submit">Simpan</Button></div>
        </form>
      </Modal>

      <Modal open={debtModal} onClose={() => setDebtModal(false)} title={editingDebt ? 'Edit Utang / Pinjaman' : 'Catatan Utang / Piutang Baru'} maxWidthClass="max-w-xl">
        <form onSubmit={handleSaveDebt} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jenis</Label>
              <Select value={dType} onChange={(e) => setDType(e.target.value as FinanceDebtEntity['debtType'])}>
                {Object.entries(DEBT_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Judul / Keperluan</Label><Input required value={dTitle} onChange={(e) => setDTitle(e.target.value)} /></div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Bank / Nama Peminjam / Pemberi</Label><Input value={dParty} onChange={(e) => setDParty(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={dStatus} onChange={(e) => setDStatus(e.target.value as FinanceDebtEntity['status'])}>
                <option value="aktif">Aktif</option>
                <option value="lunas">Lunas</option>
                <option value="terlambat">Terlambat</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1.5"><Label>Total Pokok</Label><Input type="number" min={0} value={dPrincipal} onChange={(e) => setDPrincipal(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Sudah Dibayar</Label><Input type="number" min={0} value={dPaid} onChange={(e) => setDPaid(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Bunga (%)</Label><Input type="number" step="0.1" min={0} value={dInterest} onChange={(e) => setDInterest(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Cicilan/Bln</Label><Input type="number" min={0} value={dInstallment} onChange={(e) => setDInstallment(Number(e.target.value))} /></div>
          </div>
          <div className="space-y-1.5"><Label>Jatuh Tempo</Label><Input type="date" value={dDue} onChange={(e) => setDDue(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Catatan</Label><Textarea value={dNotes} onChange={(e) => setDNotes(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setDebtModal(false)}>Batal</Button><Button type="submit">Simpan</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(payDebtTarget)} onClose={() => setPayDebtTarget(null)} title={`Bayar Cicilan — ${payDebtTarget?.title || ''}`}>
        <form onSubmit={handlePayDebt} className="space-y-4">
          <div className="space-y-1.5"><Label>Nominal Pembayaran</Label><Input type="number" min={1} required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} /></div>
          <div className="space-y-1.5"><Label>Catatan Pembayaran</Label><Input value={payNote} onChange={(e) => setPayNote(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setPayDebtTarget(null)}>Batal</Button><Button type="submit">Catat Pembayaran</Button></div>
        </form>
      </Modal>

      <Modal open={bizModal} onClose={() => setBizModal(false)} title={editingBiz ? 'Edit Catatan Bisnis' : 'Catatan Modal & Bisnis'}>
        <form onSubmit={handleSaveBiz} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>Nama Usaha / Bisnis</Label><Input value={bizName} onChange={(e) => setBizName(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>Jenis Pos</Label>
              <Select value={bizType} onChange={(e) => setBizType(e.target.value as FinanceBusinessRecordEntity['entryType'])}>
                {Object.entries(BUSINESS_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5"><Label>Judul / Keterangan Pos</Label><Input required value={bizTitle} onChange={(e) => setBizTitle(e.target.value)} /></div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="space-y-1.5"><Label>Nominal (Rp)</Label><Input type="number" min={0} required value={bizAmount} onChange={(e) => setBizAmount(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label>Tanggal</Label><Input type="date" required value={bizDate} onChange={(e) => setBizDate(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Kategori</Label><Input value={bizCat} onChange={(e) => setBizCat(e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Catatan</Label><Textarea value={bizNotes} onChange={(e) => setBizNotes(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setBizModal(false)}>Batal</Button><Button type="submit">Simpan</Button></div>
        </form>
      </Modal>
    </div>
  );
}

import type { FinanceAccountType, TransactionType } from '@mylife/shared';
import { Archive, ArrowDownLeft, ArrowUpRight, Plus, Trash2, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useAuth } from '@/contexts/AuthContext';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatCurrency, formatDate } from '@/lib/utils';

export function FinancePage() {
  const { user } = useAuth();
  const accounts = useEntityList('financeAccounts');
  const transactions = useEntityList('financeTransactions');
  const budgets = useEntityList('financeBudgets');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const currency = user?.currency || 'IDR';
  const currentMonth = new Date().toISOString().slice(0, 7);

  // Account Modal
  const [accModal, setAccModal] = useState(false);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<FinanceAccountType>('bank');
  const [accBalance, setAccBalance] = useState(0);
  const [accColor, setAccColor] = useState('#0ea5e9');

  // Transaction Modal
  const [txModal, setTxModal] = useState(false);
  const [txAccountId, setTxAccountId] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState(0);
  const [txCategory, setTxCategory] = useState('Makanan');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txProjectId, setTxProjectId] = useState('');

  // Budget Modal
  const [budgetModal, setBudgetModal] = useState(false);
  const [bCat, setBCat] = useState('Makanan');
  const [bMonth, setBMonth] = useState(currentMonth);
  const [bLimit, setBLimit] = useState(1000000);

  const accountMap = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);

  const summary = useMemo(() => {
    const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
    const monthTx = transactions.filter((t) => t.transactionDate.startsWith(currentMonth));
    const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { totalBalance, income, expense };
  }, [accounts, transactions, currentMonth]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Keuangan Pribadi</h1>
          <p className="text-sm text-muted-foreground">Pantau rekening, arus kas, dan anggaran kategori bulanan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAccModal(true)}>
            <Plus className="h-4 w-4" /> Akun
          </Button>
          <Button variant="outline" onClick={() => setBudgetModal(true)}>
            <Plus className="h-4 w-4" /> Anggaran
          </Button>
          <Button
            onClick={() => {
              setTxAccountId(accounts[0]?.id || '');
              setTxModal(true);
            }}
            disabled={accounts.length === 0}
          >
            <Plus className="h-4 w-4" /> Transaksi
          </Button>
        </div>
      </div>

      {/* Overview KPI */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Total Saldo (Semua Akun)</p>
            <p className="text-2xl font-bold mt-1">{formatCurrency(summary.totalBalance, currency)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pemasukan Bulan Ini</p>
            <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
              {formatCurrency(summary.income, currency)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pengeluaran Bulan Ini</p>
            <p className="text-2xl font-bold mt-1 text-rose-600 dark:text-rose-400">
              {formatCurrency(summary.expense, currency)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Accounts */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Akun Keuangan</h2>
        {accounts.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              Tambahkan dompet, rekening bank, atau e-wallet pertama Anda untuk mulai mencatat transaksi.
            </CardContent>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {accounts.map((acc) => {
              const typeLabel =
                acc.type === 'bank'
                  ? 'Bank'
                  : acc.type === 'cash'
                    ? 'Tunai'
                    : acc.type === 'ewallet'
                      ? 'E-Wallet'
                      : acc.type === 'credit'
                        ? 'Kredit'
                        : 'Investasi';
              return (
              <Card key={acc.id}>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Wallet className="h-4 w-4" style={{ color: acc.color }} />
                      <span className="font-semibold text-sm">{acc.name}</span>
                    </div>
                    <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('financeAccounts', acc.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                  <p className="text-lg font-bold">{formatCurrency(acc.balance, acc.currency)}</p>
                  <Badge variant="outline">{typeLabel}</Badge>
                </CardContent>
              </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Budgets & Transactions */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Anggaran Bulanan ({currentMonth})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {budgets.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada anggaran yang diatur.</p>
            ) : (
              budgets.map((b) => {
                const spent = transactions
                  .filter(
                    (t) =>
                      t.type === 'expense' &&
                      t.category.toLowerCase() === b.category.toLowerCase() &&
                      t.transactionDate.startsWith(b.month),
                  )
                  .reduce((s, t) => s + t.amount, 0);
                const pct = Math.min(100, Math.round((spent / b.limitAmount) * 100));
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        {b.category} ({b.month})
                      </span>
                      <button
                        type="button"
                        onClick={() => void remove('financeBudgets', b.id)}
                        className="text-destructive hover:underline"
                      >
                        Hapus
                      </button>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${pct >= 90 ? 'bg-destructive' : 'bg-primary'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {formatCurrency(spent, currency)} / {formatCurrency(b.limitAmount, currency)} ({pct}%)
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Transaksi Terbaru</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {transactions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">Belum ada transaksi yang dicatat.</p>
            ) : (
              transactions.slice(0, 30).map((tx) => {
                const acc = accountMap.get(tx.accountId);
                return (
                  <div key={tx.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {tx.category} {tx.description ? `• ${tx.description}` : ''}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {acc?.name || 'Akun'} • {formatDate(tx.transactionDate)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : ''
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Arsipkan"
                        onClick={() => void setArchived('financeTransactions', tx, true)}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('financeTransactions', tx.id)}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modals */}
      <Modal open={accModal} onClose={() => setAccModal(false)} title="Akun Keuangan Baru">
        <form onSubmit={createAccount} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Nama Akun</Label>
            <Input required value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="mis. BCA Utama" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div className="space-y-1.5">
              <Label>Saldo Awal</Label>
              <Input type="number" step="any" value={accBalance} onChange={(e) => setAccBalance(Number(e.target.value))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Warna</Label>
            <Input type="color" value={accColor} onChange={(e) => setAccColor(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setAccModal(false)}>
              Batal
            </Button>
            <Button type="submit">Buat Akun</Button>
          </div>
        </form>
      </Modal>

      <Modal open={txModal} onClose={() => setTxModal(false)} title="Catat Transaksi">
        <form onSubmit={createTransaction} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Akun</Label>
              <Select value={txAccountId} onChange={(e) => setTxAccountId(e.target.value)} required>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Jumlah</Label>
              <Input type="number" step="any" min={1} required value={txAmount} onChange={(e) => setTxAmount(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label>Kategori</Label>
              <Input required value={txCategory} onChange={(e) => setTxCategory(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Tanggal</Label>
              <Input type="date" required value={txDate} onChange={(e) => setTxDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Proyek (opsional)</Label>
              <Select value={txProjectId} onChange={(e) => setTxProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Keterangan</Label>
            <Input value={txDesc} onChange={(e) => setTxDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTxModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Transaksi</Button>
          </div>
        </form>
      </Modal>

      <Modal open={budgetModal} onClose={() => setBudgetModal(false)} title="Atur Anggaran Kategori">
        <form onSubmit={createBudget} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Kategori</Label>
            <Input required value={bCat} onChange={(e) => setBCat(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Bulan (YYYY-MM)</Label>
              <Input required pattern="\d{4}-\d{2}" value={bMonth} onChange={(e) => setBMonth(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Batas Anggaran</Label>
              <Input type="number" step="any" min={1} required value={bLimit} onChange={(e) => setBLimit(Number(e.target.value))} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setBudgetModal(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Anggaran</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

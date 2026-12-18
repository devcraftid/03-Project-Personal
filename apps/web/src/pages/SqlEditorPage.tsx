import {
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  History,
  Play,
  RefreshCw,
  ShieldCheck,
  Table2,
  Trash2,
} from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useSync } from '@/contexts/SyncContext';
import { ApiError, sqlApi, type SqlExecuteResult, type SqlTableSchema } from '@/lib/api';

const SQL_TEMPLATES: Array<{ label: string; sql: string }> = [
  {
    label: 'Open Tasks by Priority',
    sql: `SELECT title, status, priority, due_date\nFROM tasks\nWHERE deleted_at IS NULL AND is_archived = false AND status != 'done'\nORDER BY CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END, due_date ASC NULLS LAST;`,
  },
  {
    label: 'Monthly Income vs Expense',
    sql: `SELECT to_char(transaction_date, 'YYYY-MM') AS month,\n  SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS total_income,\n  SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS total_expense\nFROM finance_transactions\nWHERE deleted_at IS NULL\nGROUP BY 1\nORDER BY 1 DESC;`,
  },
  {
    label: 'Projects & Task Counts',
    sql: `SELECT p.name AS project, p.status,\n  COUNT(t.id) AS total_tasks,\n  COUNT(t.id) FILTER (WHERE t.status = 'done') AS completed_tasks\nFROM projects p\nLEFT JOIN tasks t ON t.project_id = p.id AND t.deleted_at IS NULL\nWHERE p.deleted_at IS NULL\nGROUP BY p.id, p.name, p.status\nORDER BY total_tasks DESC;`,
  },
  {
    label: 'Habit Streaks',
    sql: `SELECT h.title, h.frequency, h.streak_current, h.streak_best, COUNT(l.id) AS logged_days\nFROM habits h\nLEFT JOIN habit_logs l ON l.habit_id = h.id AND l.deleted_at IS NULL\nWHERE h.deleted_at IS NULL\nGROUP BY h.id, h.title, h.frequency, h.streak_current, h.streak_best\nORDER BY h.streak_current DESC;`,
  },
  {
    label: 'Recent Activity Logs',
    sql: `SELECT action, entity_type, summary, created_at\nFROM activity_logs\nORDER BY created_at DESC\nLIMIT 25;`,
  },
  {
    label: 'Database Tables (information_schema)',
    sql: `SELECT table_name, COUNT(*) AS column_count\nFROM information_schema.columns\nWHERE table_schema = 'public'\nGROUP BY table_name\nORDER BY table_name;`,
  },
];

function formatCell(val: unknown): string {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function downloadBlob(content: string, fileName: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function SqlEditorPage() {
  const { user } = useAuth();
  const { isOnline } = useSync();

  const [tables, setTables] = useState<SqlTableSchema[]>([]);
  const [schemaLoading, setSchemaLoading] = useState(false);
  const [expandedTable, setExpandedTable] = useState<string | null>('tasks');

  const [query, setQuery] = useState(SQL_TEMPLATES[0].sql);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SqlExecuteResult | null>(null);
  const [resultTab, setResultTab] = useState<'table' | 'json'>('table');

  const historyKey = `mylife_sql_history_${user?.id || 'anon'}`;
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(historyKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const loadSchema = useCallback(async () => {
    if (!isOnline) return;
    setSchemaLoading(true);
    try {
      const res = await sqlApi.schema();
      setTables(res.tables);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load database schema');
    } finally {
      setSchemaLoading(false);
    }
  }, [isOnline]);

  useEffect(() => {
    void loadSchema();
  }, [loadSchema]);

  const runQuery = async (sqlToRun = query) => {
    if (!sqlToRun.trim()) return;
    setRunning(true);
    setError(null);
    try {
      const res = await sqlApi.execute(sqlToRun);
      setResult(res);
      const nextHistory = [sqlToRun.trim(), ...history.filter((h) => h !== sqlToRun.trim())].slice(0, 12);
      setHistory(nextHistory);
      localStorage.setItem(historyKey, JSON.stringify(nextHistory));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Query execution failed');
      }
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void runQuery();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = query.slice(0, start) + '  ' + query.slice(end);
      setQuery(next);
      requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  };

  const exportCsv = () => {
    if (!result || result.rows.length === 0) return;
    const cols = result.columns;
    const esc = (v: unknown) => `"${formatCell(v).replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...result.rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    downloadBlob(csv, `mylife-query-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  };

  const exportJson = () => {
    if (!result) return;
    downloadBlob(
      JSON.stringify(result.rows, null, 2),
      `mylife-query-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json',
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Database className="h-6 w-6 text-primary" /> Database SQL Editor
          </h1>
          <p className="text-sm text-muted-foreground">
            Run read-only PostgreSQL queries against your own isolated workspace data.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="success" className="gap-1">
            <ShieldCheck className="h-3.5 w-3.5" /> Isolated Per-User Sandbox
          </Badge>
          <Button size="sm" variant="outline" onClick={() => void loadSchema()} disabled={schemaLoading || !isOnline}>
            <RefreshCw className={`h-3.5 w-3.5 ${schemaLoading ? 'animate-spin' : ''}`} /> Refresh Schema
          </Button>
        </div>
      </div>

      {!isOnline && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          You are currently offline. Connect to the internet to run PostgreSQL SQL queries against your synced Neon database.
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Schema Explorer & Templates */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Table2 className="h-4 w-4 text-primary" /> Tables & Columns
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-[360px] overflow-y-auto space-y-1">
              {tables.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  {schemaLoading ? 'Loading PostgreSQL schema...' : 'Schema unavailable offline.'}
                </p>
              ) : (
                tables.map((t) => {
                  const isOpen = expandedTable === t.tableName;
                  return (
                    <div key={t.tableName} className="rounded-lg border">
                      <div className="flex items-center justify-between px-2.5 py-2 hover:bg-accent/50">
                        <button
                          type="button"
                          onClick={() => setExpandedTable(isOpen ? null : t.tableName)}
                          className="flex items-center gap-1.5 text-left text-xs font-semibold min-w-0 flex-1"
                        >
                          {isOpen ? (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate font-mono">{t.tableName}</span>
                        </button>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            {t.rowCount}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => {
                              const q = `SELECT * FROM ${t.tableName} LIMIT 50;`;
                              setQuery(q);
                              void runQuery(q);
                            }}
                            className="text-[10px] text-primary hover:underline font-medium"
                            title={`Query ${t.tableName}`}
                          >
                            Query
                          </button>
                        </div>
                      </div>
                      {isOpen && (
                        <div className="border-t bg-muted/30 px-3 py-2 space-y-1">
                          {t.columns.map((c) => (
                            <div key={c.name} className="flex items-center justify-between text-[11px] font-mono">
                              <span className="truncate">{c.name}</span>
                              <span className="text-muted-foreground ml-2 shrink-0">{c.dataType}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Quick SQL Templates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {SQL_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => setQuery(tpl.sql)}
                  className="w-full text-left rounded-lg border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
                >
                  {tpl.label}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Right: Editor & Results */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-sm">PostgreSQL Query Console</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Press <kbd className="rounded bg-muted px-1 py-0.5 text-[10px]">Ctrl+Enter</kbd> to execute • Read-only (SELECT / WITH / EXPLAIN)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => setQuery('')}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </Button>
                <Button size="sm" onClick={() => void runQuery()} disabled={running || !isOnline || !query.trim()}>
                  <Play className="h-3.5 w-3.5" /> {running ? 'Running...' : 'Run Query'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={8}
                spellCheck={false}
                placeholder="SELECT * FROM tasks WHERE deleted_at IS NULL LIMIT 20;"
                className="w-full rounded-xl border border-input bg-slate-950 text-slate-100 p-3.5 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
              />

              {history.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 shrink-0">
                    <History className="h-3 w-3" /> Recent:
                  </span>
                  {history.slice(0, 5).map((h, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setQuery(h)}
                      className="max-w-[200px] truncate rounded-md border bg-muted/50 px-2 py-1 text-[11px] font-mono hover:bg-accent shrink-0"
                      title={h}
                    >
                      {h.replace(/\s+/g, ' ')}
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {error && (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs font-mono text-destructive whitespace-pre-wrap">
              {error}
            </div>
          )}

          {result && (
            <Card>
              <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-sm">Results</CardTitle>
                  <Badge variant="secondary">{result.totalRows} rows</Badge>
                  <Badge variant="outline">{result.durationMs} ms</Badge>
                  {result.truncated && <Badge variant="warning">Showing first 500</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border p-0.5">
                    <Button
                      size="sm"
                      variant={resultTab === 'table' ? 'default' : 'ghost'}
                      onClick={() => setResultTab('table')}
                    >
                      Table
                    </Button>
                    <Button
                      size="sm"
                      variant={resultTab === 'json' ? 'default' : 'ghost'}
                      onClick={() => setResultTab('json')}
                    >
                      JSON
                    </Button>
                  </div>
                  <Button size="sm" variant="outline" onClick={exportCsv} disabled={result.rows.length === 0}>
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                  <Button size="sm" variant="outline" onClick={exportJson}>
                    JSON
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {result.rows.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Query executed successfully. 0 rows returned.</p>
                ) : resultTab === 'json' ? (
                  <pre className="max-h-[420px] overflow-auto rounded-xl bg-slate-950 text-slate-100 p-4 text-xs font-mono">
                    {JSON.stringify(result.rows, null, 2)}
                  </pre>
                ) : (
                  <div className="overflow-auto max-h-[420px] rounded-xl border">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-muted/70 sticky top-0">
                        <tr>
                          {result.columns.map((col) => (
                            <th key={col} className="border-b px-3 py-2 font-mono font-semibold whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {result.rows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-muted/40 border-b last:border-b-0">
                            {result.columns.map((col) => {
                              const val = row[col];
                              const isNull = val === null || val === undefined;
                              return (
                                <td
                                  key={col}
                                  className="px-3 py-2 font-mono whitespace-nowrap max-w-[280px] truncate"
                                  title={formatCell(val)}
                                >
                                  {isNull ? (
                                    <span className="italic text-muted-foreground">NULL</span>
                                  ) : (
                                    formatCell(val)
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

import * as XLSX from 'xlsx';
import { HubItem, OutboundBagItem } from '../types';

function formatDateTimeId(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function fileTimestamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}${m}${day}-${hh}${mm}`;
}

function autoFitColumns(rows: Record<string, unknown>[]): XLSX.ColInfo[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    for (const row of rows) {
      const val = row[key];
      const len = val === null || val === undefined ? 0 : String(val).length;
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(Math.max(maxLen + 3, 10), 48) };
  });
}

function sanitizeSheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, '_').slice(0, 31) || 'Sheet';
}

function buildOutboundRows(items: OutboundBagItem[], hubs: HubItem[]) {
  const hubMap = new Map(hubs.map((h) => [h.code, h]));

  return items.map((item, idx) => {
    const hub = hubMap.get(item.hubCode);
    return {
      No: idx + 1,
      'No Urut': item.sortOrder,
      'Nomor Bagging': item.bagNumber,
      'Hub Tujuan': item.hubCode,
      'Keterangan Hub': hub?.label ?? '-',
      'Status Hub': item.matchStatus === 'match' ? 'Sesuai Hub' : 'Salah Hub',
      'Hub Terdeteksi di QR': item.detectedHubCode ?? '-',
      'Kloter / Batch': item.batchLabel || '-',
      Metode: item.source === 'camera' ? 'Scan Kamera' : 'Input Manual',
      'Waktu Scan': formatDateTimeId(item.scannedAt),
      Catatan: item.note || '-',
    };
  });
}

export interface ExportOptions {
  mode: 'filtered' | 'multi-hub' | 'single-hub';
  items: OutboundBagItem[];
  allItems: OutboundBagItem[];
  hubs: HubItem[];
  selectedHubCode?: string;
}

export function exportToExcel(options: ExportOptions): { filename: string; rowCount: number } {
  const wb = XLSX.utils.book_new();
  const stamp = fileTimestamp();

  if (options.mode === 'multi-hub') {
    const allRows = buildOutboundRows(options.allItems, options.hubs);
    const summaryRows = options.hubs
      .map((hub) => {
        const hubItems = options.allItems.filter((s) => s.hubCode === hub.code);
        const matchCount = hubItems.filter((s) => s.matchStatus === 'match').length;
        const mismatchCount = hubItems.filter((s) => s.matchStatus === 'mismatch').length;
        return {
          'Urutan Hub': hub.sortOrder,
          'Kode Hub': hub.code,
          'Nama / Wilayah': hub.label,
          'Total Bagging': hubItems.length,
          'Sesuai Hub': matchCount,
          'Salah Hub': mismatchCount,
        };
      })
      .filter((r) => r['Total Bagging'] > 0);

    const summarySheet = XLSX.utils.json_to_sheet(
      summaryRows.length > 0
        ? summaryRows
        : [{ Info: 'Belum ada data bagging outbound.' }]
    );
    summarySheet['!cols'] = autoFitColumns(summaryRows);
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Ringkasan Per Hub');

    const mainSheet = XLSX.utils.json_to_sheet(
      allRows.length > 0 ? allRows : [{ Info: 'Belum ada data bagging outbound.' }]
    );
    mainSheet['!cols'] = autoFitColumns(allRows);
    XLSX.utils.book_append_sheet(wb, mainSheet, 'Semua Bagging Outbound');

    // Individual sheet per Hub that has data
    const hubCodesWithData = Array.from(new Set(options.allItems.map((s) => s.hubCode)));
    for (const code of hubCodesWithData) {
      const hubItems = options.allItems.filter((s) => s.hubCode === code);
      const rows = buildOutboundRows(hubItems, options.hubs);
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = autoFitColumns(rows);
      XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(`HUB_${code}`));
    }

    const filename = `Outbound-Bagging-PerHub-${stamp}.xlsx`;
    XLSX.writeFile(wb, filename);
    return { filename, rowCount: options.allItems.length };
  }

  const rows = buildOutboundRows(options.items, options.hubs);
  const sheetTitle =
    options.mode === 'single-hub' && options.selectedHubCode
      ? sanitizeSheetName(`HUB_${options.selectedHubCode}`)
      : 'Sortir Bagging';

  const ws = XLSX.utils.json_to_sheet(
    rows.length > 0 ? rows : [{ Info: 'Tidak ada data untuk diekspor.' }]
  );
  ws['!cols'] = autoFitColumns(rows);
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);

  const suffix =
    options.selectedHubCode && options.selectedHubCode !== 'ALL'
      ? `HUB-${options.selectedHubCode}`
      : 'Outbound';

  const filename = `Outbound-Bagging-${suffix}-${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, rowCount: options.items.length };
}

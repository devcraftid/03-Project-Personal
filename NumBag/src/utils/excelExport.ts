import * as XLSX from 'xlsx';
import { HubItem, IncomingItem, OutboundBagItem } from '../types';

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
  const step = rows.length > 2000 ? Math.ceil(rows.length / 1500) : 1;
  return keys.map((key) => {
    let maxLen = key.length;
    for (let i = 0; i < rows.length; i += step) {
      const val = rows[i][key];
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

    // Single pass grouping for both summary and per-hub sheets (O(n) even for 200k rows)
    const groupedByHub = new Map<string, OutboundBagItem[]>();
    const statsByHub = new Map<string, { total: number; match: number; mismatch: number }>();
    for (const item of options.allItems) {
      let arr = groupedByHub.get(item.hubCode);
      if (!arr) {
        arr = [];
        groupedByHub.set(item.hubCode, arr);
      }
      arr.push(item);

      let st = statsByHub.get(item.hubCode);
      if (!st) {
        st = { total: 0, match: 0, mismatch: 0 };
        statsByHub.set(item.hubCode, st);
      }
      st.total += 1;
      if (item.matchStatus === 'match') st.match += 1;
      else st.mismatch += 1;
    }

    const summaryRows = options.hubs
      .map((hub) => {
        const st = statsByHub.get(hub.code);
        if (!st || st.total === 0) return null;
        return {
          'Urutan Hub': hub.sortOrder,
          'Kode Hub': hub.code,
          'Nama / Wilayah': hub.label,
          'Total Bagging': st.total,
          'Sesuai Hub': st.match,
          'Salah Hub': st.mismatch,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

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

    groupedByHub.forEach((hubItems, code) => {
      const rows = buildOutboundRows(hubItems, options.hubs);
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = autoFitColumns(rows);
      XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(`HUB_${code}`));
    });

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

export function exportIncomingToExcel(items: IncomingItem[]): {
  filename: string;
  rowCount: number;
} {
  const wb = XLSX.utils.book_new();
  const stamp = fileTimestamp();

  const rows = items.map((item, idx) => ({
    No: idx + 1,
    'No Urut': item.sortOrder,
    'Nomor Barcode / QR': item.code,
    'Kloter / Referensi': item.batchLabel || '-',
    Metode: item.source === 'camera' ? 'Scan Kamera' : 'Input Manual',
    'Waktu Scan': formatDateTimeId(item.scannedAt),
    Catatan: item.note || '-',
  }));

  const ws = XLSX.utils.json_to_sheet(
    rows.length > 0 ? rows : [{ Info: 'Belum ada data incoming.' }]
  );
  ws['!cols'] = autoFitColumns(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Incoming Scan');

  const filename = `Incoming-Scan-${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, rowCount: items.length };
}

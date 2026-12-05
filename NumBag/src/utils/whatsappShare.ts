import { HubItem, OutboundBagItem } from '../types';

export interface WhatsAppShareResult {
  ok: boolean;
  count: number;
  truncated: boolean;
  message: string;
}

const MAX_ENCODED_LENGTH = 3500;

function formatItemLine(index: number, item: OutboundBagItem): string {
  const extras: string[] = [];
  if (item.batchLabel) extras.push(item.batchLabel);
  if (item.note) extras.push(item.note);
  if (item.matchStatus === 'mismatch') {
    extras.push(
      item.detectedHubCode ? `SALAH HUB -> ${item.detectedHubCode}` : 'SALAH HUB'
    );
  }
  return extras.length > 0
    ? `${index}. ${item.bagNumber} (${extras.join(' | ')})`
    : `${index}. ${item.bagNumber}`;
}

export function buildWhatsAppReportText(params: {
  items: OutboundBagItem[];
  hubs: HubItem[];
  filterHub: string;
}): string {
  const { items, hubs, filterHub } = params;
  const hubMap = new Map(hubs.map((h) => [h.code, h.label]));

  const nowStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const matchCount = items.filter((i) => i.matchStatus === 'match').length;
  const mismatchCount = items.length - matchCount;

  const titleTarget =
    filterHub !== 'ALL'
      ? `HUB ${filterHub}${hubMap.get(filterHub) ? ` (${hubMap.get(filterHub)})` : ''}`
      : 'SEMUA HUB';

  const lines: string[] = [
    `*OUTBOUND BAGGING — ${titleTarget}*`,
    `Waktu: ${nowStr}`,
    `Total: ${items.length} bag (Sesuai: ${matchCount}${mismatchCount > 0 ? ` | Salah Hub: ${mismatchCount}` : ''})`,
    '',
  ];

  if (filterHub !== 'ALL') {
    items.forEach((item, idx) => {
      lines.push(formatItemLine(idx + 1, item));
    });
  } else {
    const grouped = new Map<string, OutboundBagItem[]>();
    for (const item of items) {
      const list = grouped.get(item.hubCode) ?? [];
      list.push(item);
      grouped.set(item.hubCode, list);
    }

    let firstGroup = true;
    grouped.forEach((groupItems, hubCode) => {
      if (!firstGroup) lines.push('');
      firstGroup = false;
      const label = hubMap.get(hubCode);
      lines.push(`*${hubCode}${label ? ` (${label})` : ''} — ${groupItems.length} bag*`);
      groupItems.forEach((item, idx) => {
        lines.push(formatItemLine(idx + 1, item));
      });
    });
  }

  return lines.join('\n');
}

export function shareSortirToWhatsApp(params: {
  items: OutboundBagItem[];
  hubs: HubItem[];
  filterHub: string;
}): WhatsAppShareResult {
  const { items } = params;
  if (items.length === 0) {
    return {
      ok: false,
      count: 0,
      truncated: false,
      message: 'Tidak ada data bagging untuk dikirim ke WhatsApp.',
    };
  }

  const fullText = buildWhatsAppReportText(params);
  let payloadText = fullText;
  let truncated = false;

  if (encodeURIComponent(fullText).length > MAX_ENCODED_LENGTH) {
    truncated = true;
    try {
      void navigator.clipboard?.writeText(fullText);
    } catch {
      // Ignore clipboard failure
    }

    const lines = fullText.split('\n');
    const kept: string[] = [];
    const suffix = '\n\n... (daftar terpotong karena batas URL, teks lengkap disalin ke clipboard)';

    for (const line of lines) {
      const candidate = [...kept, line].join('\n') + suffix;
      if (encodeURIComponent(candidate).length > MAX_ENCODED_LENGTH) {
        break;
      }
      kept.push(line);
    }

    payloadText = (kept.length > 0 ? kept.join('\n') : lines.slice(0, 4).join('\n')) + suffix;
  }

  const waUrl = `https://wa.me/?text=${encodeURIComponent(payloadText)}`;
  const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
  if (!opened) {
    window.location.href = waUrl;
  }

  return {
    ok: true,
    count: items.length,
    truncated,
    message: truncated
      ? `Membuka WhatsApp (${items.length} bag, teks lengkap disalin ke clipboard).`
      : `Membuka WhatsApp (${items.length} bag)...`,
  };
}

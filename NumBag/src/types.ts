export interface HubItem {
  id: string;
  code: string;
  label: string;
  sortOrder: number;
  pinned: boolean;
  createdAt: string;
}

export type HubMatchStatus = 'match' | 'mismatch';

export interface OutboundBagItem {
  id: string;
  bagNumber: string;
  hubCode: string;
  detectedHubCode: string | null;
  matchStatus: HubMatchStatus;
  batchLabel: string;
  sortOrder: number;
  note: string;
  scannedAt: string;
  source: 'camera' | 'manual';
}

export interface IncomingItem {
  id: string;
  code: string;
  batchLabel: string;
  sortOrder: number;
  note: string;
  scannedAt: string;
  source: 'camera' | 'manual';
}

export type SortField =
  | 'sortOrder'
  | 'bagNumber'
  | 'hubCode'
  | 'matchStatus'
  | 'scannedAt';
export type SortDirection = 'asc' | 'desc';

export type AppTab = 'scan' | 'incoming' | 'sortir' | 'hubs';

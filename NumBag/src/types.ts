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

export type UserRole = 'admin' | 'user';

export interface AppUser {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
}

export interface AdminUserSummary {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  is_active: boolean;
  created_by_token: string | null;
  created_at: string;
  last_login_at: string | null;
  outbound_count: number;
  outbound_mismatch_count: number;
  incoming_count: number;
  hub_count: number;
}

export interface AdminTokenItem {
  id: string;
  token: string;
  label: string;
  role: UserRole;
  assigned_username: string | null;
  max_uses: number;
  used_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export interface AdminRecentOutbound {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  bag_number: string;
  hub_code: string;
  detected_hub_code: string | null;
  match_status: HubMatchStatus;
  batch_label: string;
  note: string;
  scanned_at: string;
  source: 'camera' | 'manual';
}

export interface AdminRecentIncoming {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  code: string;
  batch_label: string;
  note: string;
  scanned_at: string;
  source: 'camera' | 'manual';
}

export type SortField =
  | 'sortOrder'
  | 'bagNumber'
  | 'hubCode'
  | 'matchStatus'
  | 'scannedAt';
export type SortDirection = 'asc' | 'desc';

export type AppTab = 'scan' | 'incoming' | 'sortir' | 'hubs' | 'admin';

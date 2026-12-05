import {
  getStoredSessionToken,
  setStoredSessionToken,
  supabase,
} from '../lib/supabaseClient';
import {
  AdminRecentIncoming,
  AdminRecentOutbound,
  AdminTokenItem,
  AdminUserSummary,
  AppUser,
  UserRole,
} from '../types';
import { isSchemaMissingError } from './supabaseSync';

export interface AuthSessionResult {
  session_token: string;
  user: AppUser;
}

export interface AdminOverviewData {
  users: AdminUserSummary[];
  tokens: AdminTokenItem[];
  recent_outbound: AdminRecentOutbound[];
  recent_incoming: AdminRecentIncoming[];
}

export interface AdminUserItemsData {
  outbound: Array<{
    id: string;
    bag_number: string;
    hub_code: string;
    detected_hub_code: string | null;
    match_status: 'match' | 'mismatch';
    batch_label: string;
    sort_order: number;
    note: string;
    scanned_at: string;
    source: 'camera' | 'manual';
  }>;
  incoming: Array<{
    id: string;
    code: string;
    batch_label: string;
    sort_order: number;
    note: string;
    scanned_at: string;
    source: 'camera' | 'manual';
  }>;
}

function getRequiredSessionToken(): string {
  const token = getStoredSessionToken();
  if (!token) throw new Error('Sesi login tidak ditemukan. Silakan masuk ulang.');
  return token;
}

export async function checkHasAnyUser(): Promise<{
  hasUsers: boolean;
  schemaMissing: boolean;
}> {
  const { data, error } = await supabase.rpc('numbag_has_any_user');
  if (error) {
    if (isSchemaMissingError(error) || /Could not find the function/i.test(error.message)) {
      return { hasUsers: true, schemaMissing: true };
    }
    throw new Error(error.message);
  }
  return { hasUsers: Boolean(data), schemaMissing: false };
}

export async function bootstrapFirstAdmin(params: {
  username: string;
  password: string;
  displayName?: string;
}): Promise<AppUser> {
  const { data, error } = await supabase.rpc('numbag_bootstrap_admin', {
    p_username: params.username,
    p_password: params.password,
    p_display_name: params.displayName ?? '',
  });
  if (error) throw new Error(error.message);
  const res = data as AuthSessionResult;
  setStoredSessionToken(res.session_token);
  return res.user;
}

export async function loginWithUsername(params: {
  username: string;
  password: string;
}): Promise<AppUser> {
  const { data, error } = await supabase.rpc('numbag_login', {
    p_username: params.username,
    p_password: params.password,
  });
  if (error) throw new Error(error.message);
  const res = data as AuthSessionResult;
  setStoredSessionToken(res.session_token);
  return res.user;
}

export async function registerWithToken(params: {
  token: string;
  username: string;
  password: string;
  displayName?: string;
}): Promise<AppUser> {
  const { data, error } = await supabase.rpc('numbag_register_with_token', {
    p_token: params.token,
    p_username: params.username,
    p_password: params.password,
    p_display_name: params.displayName ?? '',
  });
  if (error) throw new Error(error.message);
  const res = data as AuthSessionResult;
  setStoredSessionToken(res.session_token);
  return res.user;
}

export async function validateStoredSession(): Promise<AppUser | null> {
  const token = getStoredSessionToken();
  if (!token) return null;

  const { data, error } = await supabase.rpc('numbag_validate_session', {
    p_session_token: token,
  });

  if (error) {
    if (isSchemaMissingError(error) || /Could not find the function/i.test(error.message)) {
      setStoredSessionToken(null);
      return null;
    }
    // Keep token on transient offline errors? No safe cached user unless verified; clear if rejected
    return null;
  }

  if (!data) {
    setStoredSessionToken(null);
    return null;
  }

  return data as AppUser;
}

export async function logoutSession(): Promise<void> {
  const token = getStoredSessionToken();
  setStoredSessionToken(null);
  if (!token) return;
  try {
    await supabase.rpc('numbag_logout', { p_session_token: token });
  } catch {
    // Ignore network errors during logout
  }
}

export async function adminGetOverview(): Promise<AdminOverviewData> {
  const { data, error } = await supabase.rpc('numbag_admin_get_overview', {
    p_session_token: getRequiredSessionToken(),
  });
  if (error) throw new Error(error.message);
  return data as AdminOverviewData;
}

export async function adminCreateToken(params: {
  label: string;
  role: UserRole;
  maxUses: number;
  expiresHours: number;
  assignedUsername?: string;
}): Promise<AdminTokenItem> {
  const { data, error } = await supabase.rpc('numbag_admin_create_token', {
    p_session_token: getRequiredSessionToken(),
    p_label: params.label,
    p_role: params.role,
    p_max_uses: params.maxUses,
    p_expires_hours: params.expiresHours,
    p_assigned_username: params.assignedUsername ?? '',
  });
  if (error) throw new Error(error.message);
  return data as AdminTokenItem;
}

export async function adminToggleToken(
  tokenId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_toggle_token', {
    p_session_token: getRequiredSessionToken(),
    p_token_id: tokenId,
    p_is_active: isActive,
  });
  if (error) throw new Error(error.message);
}

export async function adminDeleteToken(tokenId: string): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_delete_token', {
    p_session_token: getRequiredSessionToken(),
    p_token_id: tokenId,
  });
  if (error) throw new Error(error.message);
}

export async function adminCreateUser(params: {
  username: string;
  password: string;
  displayName?: string;
  role: UserRole;
}): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_create_user', {
    p_session_token: getRequiredSessionToken(),
    p_username: params.username,
    p_password: params.password,
    p_display_name: params.displayName ?? '',
    p_role: params.role,
  });
  if (error) throw new Error(error.message);
}

export async function adminSetUserActive(
  targetUserId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_set_user_active', {
    p_session_token: getRequiredSessionToken(),
    p_target_user_id: targetUserId,
    p_is_active: isActive,
  });
  if (error) throw new Error(error.message);
}

export async function adminResetUserPassword(
  targetUserId: string,
  newPassword: string
): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_reset_password', {
    p_session_token: getRequiredSessionToken(),
    p_target_user_id: targetUserId,
    p_new_password: newPassword,
  });
  if (error) throw new Error(error.message);
}

export async function adminDeleteUser(targetUserId: string): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_delete_user', {
    p_session_token: getRequiredSessionToken(),
    p_target_user_id: targetUserId,
  });
  if (error) throw new Error(error.message);
}

export async function adminGetUserItems(
  targetUserId: string
): Promise<AdminUserItemsData> {
  const { data, error } = await supabase.rpc('numbag_admin_get_user_items', {
    p_session_token: getRequiredSessionToken(),
    p_target_user_id: targetUserId,
  });
  if (error) throw new Error(error.message);
  return data as AdminUserItemsData;
}

import {
  getStoredSessionToken,
  setStoredSessionToken,
  supabase,
} from '../lib/supabaseClient';
import {
  AdminRecentIncoming,
  AdminRecentOutbound,
  AdminUserSummary,
  AppUser,
} from '../types';
import { isSchemaMissingError } from './supabaseSync';

export interface AuthSessionResult {
  session_token: string;
  user: AppUser;
}

export interface AdminOverviewData {
  users: AdminUserSummary[];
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

export async function loginAdminWithEmail(params: {
  email: string;
  password: string;
}): Promise<AppUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: params.email.trim(),
    password: params.password,
  });

  if (error) {
    if (/Invalid login credentials/i.test(error.message)) {
      throw new Error('Email atau password Admin salah.');
    }
    if (/Email not confirmed/i.test(error.message)) {
      throw new Error('Email Admin belum diverifikasi.');
    }
    throw new Error(error.message);
  }

  const u = data.user;
  if (!u) throw new Error('Gagal masuk sebagai Admin.');

  setStoredSessionToken(null);
  return {
    id: u.id,
    username: (u.user_metadata?.full_name as string | undefined) || u.email || 'Admin',
    display_name: (u.user_metadata?.full_name as string | undefined) || u.email || 'Admin',
    role: 'admin',
    email: u.email,
  };
}

export async function loginUserWithToken(params: {
  username: string;
  token: string;
}): Promise<AppUser> {
  // Ensure no stale Supabase Admin session interferes with operator token session
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore
  }

  const { data, error } = await supabase.rpc('numbag_token_login', {
    p_username: params.username,
    p_token: params.token,
  });

  if (error) throw new Error(error.message);
  const res = data as AuthSessionResult;
  setStoredSessionToken(res.session_token);
  return res.user;
}

export async function restoreCurrentUser(): Promise<AppUser | null> {
  // 1. Check Admin Supabase Auth session
  try {
    const { data } = await supabase.auth.getSession();
    const adminUser = data.session?.user;
    if (adminUser) {
      return {
        id: adminUser.id,
        username:
          (adminUser.user_metadata?.full_name as string | undefined) ||
          adminUser.email ||
          'Admin',
        display_name:
          (adminUser.user_metadata?.full_name as string | undefined) ||
          adminUser.email ||
          'Admin',
        role: 'admin',
        email: adminUser.email,
      };
    }
  } catch {
    // Ignore transient auth read errors
  }

  // 2. Check Operator token session
  const token = getStoredSessionToken();
  if (!token) return null;

  const { data, error } = await supabase.rpc('numbag_validate_session', {
    p_session_token: token,
  });

  if (error) {
    if (isSchemaMissingError(error) || /Could not find the function/i.test(error.message)) {
      setStoredSessionToken(null);
    }
    return null;
  }

  if (!data) {
    setStoredSessionToken(null);
    return null;
  }

  return data as AppUser;
}

export async function logoutCurrentUser(role: 'admin' | 'user'): Promise<void> {
  if (role === 'admin') {
    try {
      await supabase.auth.signOut();
    } catch {
      // Ignore
    }
  }
  const token = getStoredSessionToken();
  setStoredSessionToken(null);
  if (token) {
    try {
      await supabase.rpc('numbag_logout', { p_session_token: token });
    } catch {
      // Ignore
    }
  }
}

export async function adminGetOverview(): Promise<AdminOverviewData> {
  const { data, error } = await supabase.rpc('numbag_admin_get_overview');
  if (error) throw new Error(error.message);
  return data as AdminOverviewData;
}

export async function adminCreateUserToken(params: {
  username: string;
  token: string;
  displayName?: string;
  expiresHours: number;
}): Promise<{
  id: string;
  username: string;
  display_name: string;
  login_token: string;
}> {
  const { data, error } = await supabase.rpc('numbag_admin_create_user_token', {
    p_username: params.username,
    p_token: params.token,
    p_display_name: params.displayName ?? '',
    p_expires_hours: params.expiresHours,
  });
  if (error) throw new Error(error.message);
  return data as {
    id: string;
    username: string;
    display_name: string;
    login_token: string;
  };
}

export async function adminUpdateUserToken(
  targetUserId: string,
  newToken = ''
): Promise<string> {
  const { data, error } = await supabase.rpc('numbag_admin_update_user_token', {
    p_target_user_id: targetUserId,
    p_new_token: newToken,
  });
  if (error) throw new Error(error.message);
  return String(data);
}

export async function adminSetUserActive(
  targetUserId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_set_user_active', {
    p_target_user_id: targetUserId,
    p_is_active: isActive,
  });
  if (error) throw new Error(error.message);
}

export async function adminDeleteUser(targetUserId: string): Promise<void> {
  const { error } = await supabase.rpc('numbag_admin_delete_user', {
    p_target_user_id: targetUserId,
  });
  if (error) throw new Error(error.message);
}

export async function adminGetUserItems(
  targetUserId: string
): Promise<AdminUserItemsData> {
  const { data, error } = await supabase.rpc('numbag_admin_get_user_items', {
    p_target_user_id: targetUserId,
  });
  if (error) throw new Error(error.message);
  return data as AdminUserItemsData;
}

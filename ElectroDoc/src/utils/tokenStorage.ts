import AsyncStorage from '@react-native-async-storage/async-storage';
import { BootstrapResponse, OwnerUser } from '../api/client';

const SESSION_KEY = '@electrodoc/auth_session';
const DATA_CACHE_KEY = '@electrodoc/bootstrap_cache';

export interface StoredSession {
  token: string;
  owner: OwnerUser | null;
}

export async function saveAuthSession(
  token: string,
  owner: OwnerUser,
): Promise<void> {
  try {
    const payload: StoredSession = { token, owner };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('[tokenStorage] Failed to save session:', err);
  }
}

export async function loadAuthSession(): Promise<StoredSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed?.token) return null;
    return {
      token: parsed.token,
      owner: parsed.owner ?? null,
    };
  } catch (err) {
    console.warn('[tokenStorage] Failed to load session:', err);
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
    await AsyncStorage.removeItem(DATA_CACHE_KEY);
  } catch (err) {
    console.warn('[tokenStorage] Failed to clear session:', err);
  }
}

export async function saveBootstrapCache(data: BootstrapResponse): Promise<void> {
  try {
    await AsyncStorage.setItem(DATA_CACHE_KEY, JSON.stringify(data));
  } catch (err) {
    console.warn('[tokenStorage] Failed to save cache:', err);
  }
}

export async function loadBootstrapCache(): Promise<BootstrapResponse | null> {
  try {
    const raw = await AsyncStorage.getItem(DATA_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as BootstrapResponse;
  } catch {
    return null;
  }
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { OwnerUser } from '../api/client';

const SESSION_KEY = '@electrodoc/auth_session';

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
  } catch (err) {
    console.warn('[tokenStorage] Failed to clear session:', err);
  }
}

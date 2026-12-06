import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  api,
  OwnerUser,
  setAuthToken,
  setUnauthorizedHandler,
} from '../api/client';
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from '../utils/tokenStorage';

interface AuthContextValue {
  owner: OwnerUser | null;
  token: string | null;
  initialized: boolean | null;
  businessNameHint: string;
  restoring: boolean;
  checking: boolean;
  statusError: string | null;
  retryStatus: () => Promise<void>;
  setupOwner: (payload: {
    ownerName: string;
    businessName?: string;
    username: string;
    password: string;
  }) => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [owner, setOwner] = useState<OwnerUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initialized, setInitialized] = useState<boolean | null>(null);
  const [businessNameHint, setBusinessNameHint] = useState('Rana Iron Industries');
  const [restoring, setRestoring] = useState(true);
  const [checking, setChecking] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    try {
      setChecking(true);
      setStatusError(null);
      const status = await api.authStatus();
      setInitialized(status.initialized);
      if (status.businessName) {
        setBusinessNameHint(status.businessName);
      }
    } catch (err: any) {
      setStatusError(err?.message || 'Unable to reach ElectroDoc server');
    } finally {
      setChecking(false);
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setOwner(null);
    clearAuthSession().catch(() => {});
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore persisted login from AsyncStorage immediately on startup (no splash delay)
  useEffect(() => {
    let active = true;

    async function bootstrapAuth() {
      try {
        const stored = await loadAuthSession();
        if (stored?.token) {
          setAuthToken(stored.token);
          if (stored.owner && active) {
            setToken(stored.token);
            setOwner(stored.owner);
            setInitialized(true);
            setChecking(false);
            setRestoring(false);
          }

          try {
            const me = await api.authMe();
            if (!active) return;
            setToken(stored.token);
            setOwner(me.owner);
            setInitialized(true);
            setChecking(false);
            await saveAuthSession(stored.token, me.owner);
            return;
          } catch (err: any) {
            const msg = String(err?.message || '').toLowerCase();
            const isAuthRejection =
              msg.includes('expired') ||
              msg.includes('authentication') ||
              msg.includes('not initialized') ||
              msg.includes('401');

            if (isAuthRejection) {
              setAuthToken(null);
              if (active) {
                setToken(null);
                setOwner(null);
              }
              await clearAuthSession();
            } else if (stored.owner) {
              return;
            }
          }
        }

        if (active) {
          await checkStatus();
        }
      } finally {
        if (active) {
          setRestoring(false);
        }
      }
    }

    bootstrapAuth();
    return () => {
      active = false;
    };
  }, [checkStatus]);

  const setupOwner = useCallback(
    async (payload: {
      ownerName: string;
      businessName?: string;
      username: string;
      password: string;
    }) => {
      const res = await api.authSetup(payload);
      setAuthToken(res.token);
      setToken(res.token);
      setOwner(res.owner);
      setInitialized(true);
      await saveAuthSession(res.token, res.owner);
    },
    [],
  );

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.authLogin({ username, password });
    setAuthToken(res.token);
    setToken(res.token);
    setOwner(res.owner);
    setInitialized(true);
    await saveAuthSession(res.token, res.owner);
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const res = await api.changePassword({ currentPassword, newPassword });
      setAuthToken(res.token);
      setToken(res.token);
      setOwner(res.owner);
      await saveAuthSession(res.token, res.owner);
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      owner,
      token,
      initialized,
      businessNameHint,
      restoring,
      checking,
      statusError,
      retryStatus: checkStatus,
      setupOwner,
      login,
      changePassword,
      logout,
    }),
    [
      owner,
      token,
      initialized,
      businessNameHint,
      restoring,
      checking,
      statusError,
      checkStatus,
      setupOwner,
      login,
      changePassword,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

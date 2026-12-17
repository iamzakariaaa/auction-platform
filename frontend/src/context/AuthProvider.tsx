
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  getCurrentUser,
} from "../api/authApi";

import {
  AUTH_SESSION_EXPIRED_EVENT,
} from "../auth/authEvents";

import {
  clearStoredSession,
  getAccessToken,
  storeAccessToken,
} from "../auth/tokenStorage";

import {
  queryClient,
} from "../query/queryClient";

import {
  AuthContext,
  type AuthContextValue,
  type StartSessionOptions,
} from "./AuthContext";

import type {
  User,
} from "../types/auth";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [accessToken, setAccessToken] =
    useState<string | null>(
      () => getAccessToken(),
    );

  const [user, setUser] =
    useState<User | null>(null);

  const [loading, setLoading] =
    useState(
      () => getAccessToken() !== null,
    );

  const sessionVersionRef =
    useRef(0);

  /* Clear Session */

  const clearSession = useCallback(() => {
    sessionVersionRef.current += 1;

    clearStoredSession();

    setAccessToken(null);
    setUser(null);
    setLoading(false);

    queryClient.clear();
  }, []);

  /* Logout */

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  /* Refresh Current User */

  const refreshUser = useCallback(async () => {
    const storedToken = getAccessToken();

    if (!storedToken) {
      clearSession();
      return;
    }

    const sessionVersion =
      ++sessionVersionRef.current;

    setLoading(true);
    setAccessToken(storedToken);

    try {
      const currentUser =
        await getCurrentUser();

      if (
        sessionVersionRef.current !==
        sessionVersion
      ) {
        return;
      }

      setUser(currentUser);
    } catch {
      if (
        sessionVersionRef.current ===
        sessionVersion
      ) {
        clearSession();
      }
    } finally {
      if (
        sessionVersionRef.current ===
        sessionVersion
      ) {
        setLoading(false);
      }
    }
  }, [clearSession]);

  /* Start Session */

  const startSession = useCallback(
    async ({
      accessToken: newAccessToken,
      expiresIn,
      user: sessionUser,
    }: StartSessionOptions) => {
      const sessionVersion =
        ++sessionVersionRef.current;

      queryClient.clear();

      storeAccessToken(
        newAccessToken,
        expiresIn,
      );

      setAccessToken(newAccessToken);
      setUser(null);
      setLoading(true);

      try {
        const currentUser =
          sessionUser ??
          await getCurrentUser();

        if (
          sessionVersionRef.current !==
          sessionVersion
        ) {
          return;
        }

        setUser(currentUser);
      } catch (error) {
        if (
          sessionVersionRef.current ===
          sessionVersion
        ) {
          clearSession();
        }

        throw error;
      } finally {
        if (
          sessionVersionRef.current ===
          sessionVersion
        ) {
          setLoading(false);
        }
      }
    },
    [clearSession],
  );

  /* Restore Existing Session */

  useEffect(() => {
    const storedToken =
      getAccessToken();

    if (!storedToken) {
      return;
    }

    let cancelled = false;

    const sessionVersion =
      sessionVersionRef.current;

    async function restoreSession() {
      try {
        const currentUser =
          await getCurrentUser();

        if (
          cancelled ||
          sessionVersionRef.current !==
            sessionVersion
        ) {
          return;
        }

        setUser(currentUser);
      } catch {
        if (
          !cancelled &&
          sessionVersionRef.current ===
            sessionVersion
        ) {
          clearSession();
        }
      } finally {
        if (
          !cancelled &&
          sessionVersionRef.current ===
            sessionVersion
        ) {
          setLoading(false);
        }
      }
    }

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  /* Expired Session Listener */

  useEffect(() => {
    function handleSessionExpired() {
      clearSession();
    }

    window.addEventListener(
      AUTH_SESSION_EXPIRED_EVENT,
      handleSessionExpired,
    );

    return () => {
      window.removeEventListener(
        AUTH_SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );
    };
  }, [clearSession]);

  /* Authentication State */

  const authenticated =
    accessToken !== null &&
    user !== null;

  const value =
    useMemo<AuthContextValue>(
      () => ({
        user,
        accessToken,
        loading,
        authenticated,
        startSession,
        logout,
        refreshUser,
      }),
      [
        user,
        accessToken,
        loading,
        authenticated,
        startSession,
        logout,
        refreshUser,
      ],
    );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

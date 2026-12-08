import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "@/context/auth-context";
import { getMe, logoutUser } from "@/services/userService";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const currentUser = await getMe();
      setUser(currentUser);
      return currentUser;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function checkSession() {
      try {
        const currentUser = await getMe();
        if (!ignore) {
          setUser(currentUser);
        }
      } catch {
        if (!ignore) {
          setUser(null);
        }
      } finally {
        if (!ignore) {
          setAuthLoading(false);
        }
      }
    }

    checkSession();

    return () => {
      ignore = true;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Ignore logout request errors and clear client user state
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, authLoading, setUser, refreshUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

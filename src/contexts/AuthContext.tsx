import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import {
  ACCOUNTS_STORAGE_KEY,
  Account,
  HirerStatus,
  ProfileDetails,
  UserRole,
  approvedHirerIds as getApprovedHirerIds,
  authenticate,
  loadAccounts,
  pendingHirers as getPendingHirers,
  registerAccount,
  saveAccounts,
  setHirerStatus,
  updateProfile as updateAccountProfile,
} from "@/lib/accountsStore";

export type { UserRole };

export interface User {
  id: string;
  idNumber?: string; // For students
  email?: string; // For hirers
  name: string;
  role: UserRole;
}

/** What an admin sees about a hirer waiting for approval (never the password). */
export interface PendingHirer {
  id: string;
  name: string;
  email?: string;
  description?: string;
  contact?: string;
}

interface AuthContextType {
  user: User | null;
  /** The signed-in account's saved profile details (never includes the password). */
  profile: ProfileDetails | null;
  login: (credentials: { idNumber?: string; email?: string; password: string; role: UserRole }) => boolean;
  /** Returns an error message, or null when the account was created and signed in. */
  signup: (data: { idNumber?: string; email?: string; name: string; password: string; role: UserRole }) => string | null;
  updateProfile: (details: ProfileDetails) => void;
  logout: () => void;
  isAuthenticated: boolean;
  pendingHirers: PendingHirer[];
  /** Ids of hirers whose listings students may see. */
  approvedHirerIds: string[];
  approveHirer: (id: string) => void;
  rejectHirer: (id: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const SESSION_KEY = "msu_user";

const toUser = (a: Account): User => ({ id: a.id, idNumber: a.idNumber, email: a.email, name: a.name, role: a.role });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>(() => loadAccounts(localStorage));
  const [userId, setUserId] = useState<string | null>(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      return stored ? (JSON.parse(stored)?.id ?? null) : null;
    } catch {
      return null;
    }
  });

  // A session only counts while its account still exists
  const account = accounts.find((a) => a.id === userId) ?? null;
  const user = account ? toUser(account) : null;

  useEffect(() => {
    saveAccounts(localStorage, accounts);
  }, [accounts]);

  useEffect(() => {
    if (account) localStorage.setItem(SESSION_KEY, JSON.stringify(toUser(account)));
    else localStorage.removeItem(SESSION_KEY);
  }, [account]);

  // Pick up accounts created in another tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ACCOUNTS_STORAGE_KEY) setAccounts(loadAccounts(localStorage));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login: AuthContextType["login"] = (credentials) => {
    const found = authenticate(accounts, credentials);
    if (!found) return false;
    setUserId(found.id);
    return true;
  };

  const signup: AuthContextType["signup"] = (data) => {
    const result = registerAccount(accounts, data);
    if ("error" in result) return result.error;
    setAccounts(result.accounts);
    setUserId(result.account.id);
    return null;
  };

  const updateProfile = (details: ProfileDetails) => {
    if (!userId) return;
    setAccounts((prev) => updateAccountProfile(prev, userId, details));
  };

  const logout = () => setUserId(null);

  const decideHirer = (id: string, status: HirerStatus) => setAccounts((prev) => setHirerStatus(prev, id, status));
  const pendingHirers: PendingHirer[] = getPendingHirers(accounts).map(({ id, name, email, description, contact }) => ({
    id,
    name,
    email,
    description,
    contact,
  }));

  let profile: ProfileDetails | null = null;
  if (account) {
    const { name, contact, course, yearLevel, skills, description } = account;
    profile = { name, contact, course, yearLevel, skills, description };
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        login,
        signup,
        updateProfile,
        logout,
        isAuthenticated: !!user,
        pendingHirers,
        approvedHirerIds: getApprovedHirerIds(accounts),
        approveHirer: (id) => decideHirer(id, "approved"),
        rejectHirer: (id) => decideHirer(id, "rejected"),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}

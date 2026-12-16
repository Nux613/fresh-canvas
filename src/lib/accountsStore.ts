export type UserRole = "student" | "hirer" | "admin";

/** What students and hirers can fill in on their Profile page. */
export interface ProfileDetails {
  /** student: full name; hirer: business or office name */
  name: string;
  contact?: string;
  // student
  course?: string;
  yearLevel?: string;
  skills?: string;
  // hirer
  description?: string;
}

/** Hirers wait for an admin's decision; students and admins have no status. */
export type HirerStatus = "pending" | "approved" | "rejected";

export interface Account extends ProfileDetails {
  id: string;
  role: UserRole;
  idNumber?: string; // students log in with this
  email?: string; // hirers and admins log in with this
  password: string; // prototype only: stored as typed
  /** hirers only; a hirer saved before approvals existed has none and counts as approved */
  status?: HirerStatus;
}

export interface SignupInput {
  role: UserRole;
  idNumber?: string;
  email?: string;
  name: string;
  password: string;
}

export const ACCOUNTS_STORAGE_KEY = "msu_accounts";

/** Built-in demo accounts; ids are referenced elsewhere (e.g. SAMPLE_JOBS_OWNER_ID). */
export const DEMO_ACCOUNTS: Account[] = [
  { id: "1", idNumber: "2026-0001", name: "Rayan Abdullah", role: "student", password: "student123" },
  { id: "2", idNumber: "2026-0002", name: "Maria Santos", role: "student", password: "student123" },
  { id: "3", email: "hirer@msu.edu.ph", name: "HR Department", role: "hirer", password: "hirer123", status: "approved" },
  { id: "4", email: "admin@msu.edu.ph", name: "System Admin", role: "admin", password: "admin123" },
];

const normalizeId = (value?: string) => (value ?? "").trim();
const normalizeEmail = (value?: string) => (value ?? "").trim().toLowerCase();

/** The value an account logs in with: ID number for students, email for everyone else. */
export const loginIdentifier = (account: Pick<Account, "role" | "idNumber" | "email">) =>
  account.role === "student" ? normalizeId(account.idNumber) : normalizeEmail(account.email);

export function loadAccounts(storage: Pick<Storage, "getItem">): Account[] {
  try {
    const raw = storage.getItem(ACCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // demo accounts always exist, even in older saved lists
        const missing = DEMO_ACCOUNTS.filter((demo) => !parsed.some((a: Account) => a.id === demo.id));
        return [...missing, ...parsed];
      }
    }
  } catch {
    // unreadable storage falls back to the demo accounts
  }
  return DEMO_ACCOUNTS;
}

export function saveAccounts(storage: Pick<Storage, "setItem">, accounts: Account[]) {
  try {
    storage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // storage full or unavailable: keep working in memory
  }
}

export type SignupResult = { accounts: Account[]; account: Account } | { error: string };

/** Students sign up with ID number, name and password; hirers with email, business or office name and password. */
export function registerAccount(accounts: Account[], input: SignupInput): SignupResult {
  if (input.role === "admin") return { error: "Admin accounts can't be created here." };

  const name = input.name.trim();
  const identifier = loginIdentifier(input);
  if (input.role === "student") {
    if (!identifier) return { error: "Please enter your Student ID Number." };
    if (!name) return { error: "Please enter your full name." };
  } else {
    if (!identifier) return { error: "Please enter your email address." };
    if (!/^\S+@\S+\.\S+$/.test(identifier)) return { error: "Please enter a valid email address." };
    if (!name) return { error: "Please enter your business or office name." };
  }
  if (!input.password) return { error: "Please enter a password." };

  if (accounts.some((a) => a.role === input.role && loginIdentifier(a) === identifier)) {
    return {
      error:
        input.role === "student"
          ? "An account with this Student ID Number already exists."
          : "An account with this email already exists.",
    };
  }

  const account: Account = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role: input.role,
    name,
    password: input.password,
    // a new hirer always starts as pending
    ...(input.role === "student" ? { idNumber: identifier } : { email: identifier, status: "pending" as const }),
  };
  return { accounts: [...accounts, account], account };
}

export function authenticate(
  accounts: Account[],
  credentials: { role: UserRole; idNumber?: string; email?: string; password: string }
): Account | null {
  const identifier = loginIdentifier(credentials);
  if (!identifier) return null;
  return (
    accounts.find(
      (a) => a.role === credentials.role && loginIdentifier(a) === identifier && a.password === credentials.password
    ) ?? null
  );
}

/** Saves profile details on one account; the login ID, email, role and password never change here. */
export function updateProfile(accounts: Account[], id: string, details: ProfileDetails): Account[] {
  const clean = (value?: string) => (value ?? "").trim();
  return accounts.map((a) => {
    if (a.id !== id) return a;
    const shared = { name: clean(details.name) || a.name, contact: clean(details.contact) };
    if (a.role === "student") {
      return {
        ...a,
        ...shared,
        course: clean(details.course),
        yearLevel: clean(details.yearLevel),
        skills: clean(details.skills),
      };
    }
    return { ...a, ...shared, description: clean(details.description) };
  });
}

export const hirerStatus = (account: Account): HirerStatus => account.status ?? "approved";

export const pendingHirers = (accounts: Account[]) =>
  accounts.filter((a) => a.role === "hirer" && hirerStatus(a) === "pending");

/** Ids of the hirers whose job listings students may see. */
export const approvedHirerIds = (accounts: Account[]) =>
  accounts.filter((a) => a.role === "hirer" && hirerStatus(a) === "approved").map((a) => a.id);

/** An admin's decision on a hirer; other roles are never touched. */
export function setHirerStatus(accounts: Account[], id: string, status: HirerStatus): Account[] {
  return accounts.map((a) => (a.id === id && a.role === "hirer" ? { ...a, status } : a));
}

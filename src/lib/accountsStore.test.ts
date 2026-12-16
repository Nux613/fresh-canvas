import { describe, expect, it } from "vitest";
import {
  ACCOUNTS_STORAGE_KEY,
  Account,
  DEMO_ACCOUNTS,
  approvedHirerIds,
  authenticate,
  pendingHirers,
  setHirerStatus,
  loadAccounts,
  registerAccount,
  saveAccounts,
  updateProfile,
} from "@/lib/accountsStore";

const student = { role: "student" as const, idNumber: "2026-0100", name: "Amina Macapaar", password: "secret1" };
const hirer = { role: "hirer" as const, email: "cafe@example.com", name: "Lake Cafe", password: "secret2" };

function signUp(accounts: Account[], input: Parameters<typeof registerAccount>[1]) {
  const result = registerAccount(accounts, input);
  if ("error" in result) throw new Error(result.error);
  return result;
}

describe("accounts store", () => {
  it("lets a student sign up with ID number, name and password and log in later", () => {
    const { accounts } = signUp(DEMO_ACCOUNTS, student);
    const found = authenticate(accounts, { role: "student", idNumber: "2026-0100", password: "secret1" });
    expect(found).toMatchObject({ idNumber: "2026-0100", name: "Amina Macapaar", role: "student" });
  });

  it("lets a hirer sign up with email, business name and password and log in later", () => {
    const { accounts } = signUp(DEMO_ACCOUNTS, hirer);
    const found = authenticate(accounts, { role: "hirer", email: "Cafe@Example.com", password: "secret2" });
    expect(found).toMatchObject({ email: "cafe@example.com", name: "Lake Cafe", role: "hirer" });
  });

  it("rejects a wrong password and an unknown account", () => {
    const { accounts } = signUp(DEMO_ACCOUNTS, student);
    expect(authenticate(accounts, { role: "student", idNumber: "2026-0100", password: "nope" })).toBeNull();
    expect(authenticate(accounts, { role: "student", idNumber: "2026-9999", password: "secret1" })).toBeNull();
  });

  it("refuses a second account with the same ID number or email", () => {
    const { accounts } = signUp(signUp(DEMO_ACCOUNTS, student).accounts, hirer);
    expect(registerAccount(accounts, student)).toHaveProperty("error");
    expect(registerAccount(accounts, hirer)).toHaveProperty("error");
    expect(registerAccount(accounts, { ...student, idNumber: "2026-0001" })).toHaveProperty("error");
  });

  it("refuses sign-up with missing details and never creates admins", () => {
    expect(registerAccount([], { ...student, name: " " })).toHaveProperty("error");
    expect(registerAccount([], { ...student, idNumber: "" })).toHaveProperty("error");
    expect(registerAccount([], { ...hirer, password: "" })).toHaveProperty("error");
    expect(registerAccount([], { ...hirer, role: "admin" })).toHaveProperty("error");
  });

  it("keeps new accounts in storage next to the demo accounts", () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    expect(loadAccounts(storage)).toEqual(DEMO_ACCOUNTS);
    saveAccounts(storage, signUp(DEMO_ACCOUNTS, student).accounts);
    expect(store.has(ACCOUNTS_STORAGE_KEY)).toBe(true);
    const loaded = loadAccounts(storage);
    expect(authenticate(loaded, { role: "student", idNumber: "2026-0100", password: "secret1" })).not.toBeNull();
    expect(authenticate(loaded, { role: "student", idNumber: "2026-0001", password: "student123" })).not.toBeNull();
  });

  it("saves a student's profile details without touching their login", () => {
    const { accounts, account } = signUp(DEMO_ACCOUNTS, student);
    const updated = updateProfile(accounts, account.id, {
      name: "Amina M.",
      course: "BS Computer Science",
      yearLevel: "3rd Year",
      skills: "Typing, Excel",
      contact: "0917 000 0000",
    });
    expect(updated.find((a) => a.id === account.id)).toMatchObject({
      name: "Amina M.",
      course: "BS Computer Science",
      yearLevel: "3rd Year",
      skills: "Typing, Excel",
      contact: "0917 000 0000",
      idNumber: "2026-0100",
      password: "secret1",
    });
  });

  it("saves a hirer's business name, description and contact", () => {
    const { accounts, account } = signUp(DEMO_ACCOUNTS, hirer);
    const updated = updateProfile(accounts, account.id, {
      name: "Lake Cafe MSU",
      description: "Campus coffee shop",
      contact: "cafe@example.com",
    });
    expect(updated.find((a) => a.id === account.id)).toMatchObject({
      name: "Lake Cafe MSU",
      description: "Campus coffee shop",
      contact: "cafe@example.com",
      email: "cafe@example.com",
    });
  });

  it("starts a new hirer as pending until an admin approves or rejects them", () => {
    const { accounts, account } = signUp(DEMO_ACCOUNTS, hirer);
    expect(account.status).toBe("pending");
    expect(pendingHirers(accounts).map((a) => a.id)).toEqual([account.id]);
    expect(approvedHirerIds(accounts)).not.toContain(account.id);

    const approved = setHirerStatus(accounts, account.id, "approved");
    expect(pendingHirers(approved)).toHaveLength(0);
    expect(approvedHirerIds(approved)).toContain(account.id);

    const rejected = setHirerStatus(accounts, account.id, "rejected");
    expect(pendingHirers(rejected)).toHaveLength(0);
    expect(approvedHirerIds(rejected)).not.toContain(account.id);
  });

  it("never lists students as pending hirers", () => {
    const { accounts } = signUp(DEMO_ACCOUNTS, student);
    expect(pendingHirers(accounts)).toHaveLength(0);
  });
});

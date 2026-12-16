export type ApplicationStatus = "pending" | "accepted" | "rejected";

export interface Application {
  id: string;
  jobId: string;
  studentId: string;
  studentName: string;
  message: string;
  status: ApplicationStatus;
  appliedAt: string;
}

export interface NewApplicationInput {
  jobId: string;
  studentId: string;
  studentName: string;
  message: string;
}

export const APPLICATIONS_STORAGE_KEY = "msu_applications";

export function loadApplications(storage: Pick<Storage, "getItem">): Application[] {
  try {
    const raw = storage.getItem(APPLICATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // unreadable storage starts with no applications
  }
  return [];
}

export function saveApplications(storage: Pick<Storage, "setItem">, applications: Application[]) {
  try {
    storage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(applications));
  } catch {
    // storage full or unavailable: keep working in memory
  }
}

export const hasApplied = (applications: Application[], jobId: string, studentId: string) =>
  applications.some((a) => a.jobId === jobId && a.studentId === studentId);

/** A new application always starts as pending, newest first; a student applies to a job only once. */
export function addApplication(applications: Application[], input: NewApplicationInput): Application[] {
  if (hasApplied(applications, input.jobId, input.studentId)) return applications;
  const application: Application = {
    ...input,
    id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: "pending",
    appliedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
  };
  return [application, ...applications];
}

export function setApplicationStatus(
  applications: Application[],
  id: string,
  status: ApplicationStatus
): Application[] {
  return applications.map((a) => (a.id === id ? { ...a, status } : a));
}

export const applicationsByStudent = (applications: Application[], studentId: string) =>
  applications.filter((a) => a.studentId === studentId);

export const applicationsForJobs = (applications: Application[], jobIds: string[]) =>
  applications.filter((a) => jobIds.includes(a.jobId));

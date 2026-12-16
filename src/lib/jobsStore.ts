import type { Job } from "@/components/cards/JobCard";
import { mockJobs } from "@/data/mockJobs";

export type JobStatus = "pending" | "approved" | "rejected";

export interface StoredJob extends Job {
  status: JobStatus;
  /** id of the hirer who posted the job */
  postedBy?: string;
}

export type NewJobInput = Omit<Job, "id" | "posted">;

export const JOBS_STORAGE_KEY = "msu_jobs";

/** User id of hirer@msu.edu.ph (see DEMO_ACCOUNTS in accountsStore), who owns the built-in sample jobs. */
export const SAMPLE_JOBS_OWNER_ID = "3";

/** The built-in sample jobs, all already approved and owned by the demo hirer. */
export function seedJobs(): StoredJob[] {
  return mockJobs.map((job) => ({ ...job, status: "approved" as const, postedBy: SAMPLE_JOBS_OWNER_ID }));
}

/** Sample jobs saved before they had an owner get the demo hirer as owner. */
function withSampleOwner(jobs: StoredJob[]): StoredJob[] {
  const sampleIds = new Set(mockJobs.map((job) => job.id));
  return jobs.map((job) =>
    !job.postedBy && sampleIds.has(job.id) ? { ...job, postedBy: SAMPLE_JOBS_OWNER_ID } : job
  );
}

export function loadJobs(storage: Pick<Storage, "getItem">): StoredJob[] {
  try {
    const raw = storage.getItem(JOBS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return withSampleOwner(parsed);
    }
  } catch {
    // unreadable storage falls back to the sample jobs
  }
  return seedJobs();
}

export function saveJobs(storage: Pick<Storage, "setItem">, jobs: StoredJob[]) {
  try {
    storage.setItem(JOBS_STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // storage full or unavailable: keep working in memory
  }
}

/** A hirer's new job always starts as pending, newest first. */
export function addPendingJob(jobs: StoredJob[], input: NewJobInput, postedBy: string): StoredJob[] {
  const job: StoredJob = {
    ...input,
    id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    posted: `Posted ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`,
    status: "pending",
    postedBy,
  };
  return [job, ...jobs];
}

export function setJobStatus(jobs: StoredJob[], id: string, status: JobStatus): StoredJob[] {
  return jobs.map((job) => (job.id === id ? { ...job, status } : job));
}

export const approvedJobs = (jobs: StoredJob[]) => jobs.filter((job) => job.status === "approved");
/** Students see a listing only when both the listing and the hirer who posted it are approved. */
export const visibleJobs = (jobs: StoredJob[], approvedHirerIds: string[]) =>
  approvedJobs(jobs).filter((job) => !!job.postedBy && approvedHirerIds.includes(job.postedBy));
export const pendingJobs = (jobs: StoredJob[]) => jobs.filter((job) => job.status === "pending");
export const jobsPostedBy = (jobs: StoredJob[], userId: string) => jobs.filter((job) => job.postedBy === userId);

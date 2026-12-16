import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import {
  JOBS_STORAGE_KEY,
  JobStatus,
  NewJobInput,
  StoredJob,
  addPendingJob,
  approvedJobs,
  loadJobs,
  pendingJobs,
  saveJobs,
  setJobStatus,
} from "@/lib/jobsStore";

interface JobsContextType {
  jobs: StoredJob[];
  approvedJobs: StoredJob[];
  pendingJobs: StoredJob[];
  postJob: (input: NewJobInput, postedBy: string) => void;
  approveJob: (id: string) => void;
  rejectJob: (id: string) => void;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

export function JobsProvider({ children }: { children: ReactNode }) {
  const [jobs, setJobs] = useState<StoredJob[]>(() => loadJobs(localStorage));

  useEffect(() => {
    saveJobs(localStorage, jobs);
  }, [jobs]);

  // Pick up changes made in another tab (e.g. an admin approving a job)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === JOBS_STORAGE_KEY) setJobs(loadJobs(localStorage));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<JobsContextType>(() => {
    const updateStatus = (id: string, status: JobStatus) => setJobs((prev) => setJobStatus(prev, id, status));
    return {
      jobs,
      approvedJobs: approvedJobs(jobs),
      pendingJobs: pendingJobs(jobs),
      postJob: (input, postedBy) => setJobs((prev) => addPendingJob(prev, input, postedBy)),
      approveJob: (id) => updateStatus(id, "approved"),
      rejectJob: (id) => updateStatus(id, "rejected"),
    };
  }, [jobs]);

  return <JobsContext.Provider value={value}>{children}</JobsContext.Provider>;
}

export function useJobs() {
  const context = useContext(JobsContext);
  if (!context) {
    throw new Error("useJobs must be used within JobsProvider");
  }
  return context;
}

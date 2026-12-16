import { describe, expect, it } from "vitest";
import { mockJobs } from "@/data/mockJobs";
import {
  JOBS_STORAGE_KEY,
  addPendingJob,
  approvedJobs,
  jobsPostedBy,
  loadJobs,
  pendingJobs,
  saveJobs,
  setJobStatus,
  visibleJobs,
} from "@/lib/jobsStore";

const input = {
  title: "Lab Aide",
  company: "College of Science",
  location: "Main Campus",
  type: "Part-Time" as const,
  salary: "₱110/hr",
  description: "Help in the lab",
  tags: ["Student Assistant"],
};

const emptyStorage = { getItem: () => null };

describe("jobs store", () => {
  it("starts with the sample jobs, all approved", () => {
    const jobs = loadJobs(emptyStorage);
    expect(jobs).toHaveLength(mockJobs.length);
    expect(jobs.every((j) => j.status === "approved")).toBe(true);
  });

  it("makes hirer@msu.edu.ph (user id 3) the owner of the sample jobs, including ones saved earlier without an owner", () => {
    expect(jobsPostedBy(loadJobs(emptyStorage), "3")).toHaveLength(mockJobs.length);
    const old = JSON.stringify(mockJobs.map((job) => ({ ...job, status: "approved" })));
    expect(jobsPostedBy(loadJobs({ getItem: () => old }), "3")).toHaveLength(mockJobs.length);
  });

  it("saves a hirer's new job as pending, hidden from the approved list", () => {
    const jobs = addPendingJob(loadJobs(emptyStorage), input, "hirer-1");
    const posted = jobs.find((j) => j.title === "Lab Aide");
    expect(posted.status).toBe("pending");
    expect(pendingJobs(jobs)).toEqual([posted]);
    expect(approvedJobs(jobs).some((j) => j.id === posted.id)).toBe(false);
  });

  it("shows a job to students only once approved, and not when rejected", () => {
    const jobs = addPendingJob(loadJobs(emptyStorage), input, "hirer-1");
    const id = jobs[0].id;
    expect(approvedJobs(setJobStatus(jobs, id, "approved")).some((j) => j.id === id)).toBe(true);
    const rejected = setJobStatus(jobs, id, "rejected");
    expect(approvedJobs(rejected).some((j) => j.id === id)).toBe(false);
    expect(pendingJobs(rejected)).toHaveLength(0);
  });

  it("lists a hirer only their own jobs, with status", () => {
    let jobs = addPendingJob(loadJobs(emptyStorage), input, "hirer-1");
    jobs = addPendingJob(jobs, { ...input, title: "Other" }, "hirer-2");
    const mine = jobsPostedBy(jobs, "hirer-1");
    expect(mine.map((j) => [j.title, j.status])).toEqual([["Lab Aide", "pending"]]);
  });

  it("keeps jobs across reloads through storage", () => {
    const data: Record<string, string> = {};
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    const jobs = addPendingJob(loadJobs(storage), input, "hirer-1");
    saveJobs(storage, jobs);
    expect(data[JOBS_STORAGE_KEY]).toBeTruthy();
    expect(loadJobs(storage)).toEqual(jobs);
  });

  it("shows students a listing only when both the listing and its hirer are approved", () => {
    const jobs = addPendingJob([], input, "hirer-1");
    const approvedListing = setJobStatus(jobs, jobs[0].id, "approved");

    expect(visibleJobs(approvedListing, ["hirer-1"])).toHaveLength(1);
    expect(visibleJobs(approvedListing, [])).toHaveLength(0); // hirer pending or rejected
    expect(visibleJobs(jobs, ["hirer-1"])).toHaveLength(0); // listing still pending
    expect(visibleJobs(setJobStatus(jobs, jobs[0].id, "rejected"), ["hirer-1"])).toHaveLength(0);
  });
});

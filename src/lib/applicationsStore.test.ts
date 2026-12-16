import { describe, expect, it } from "vitest";
import {
  APPLICATIONS_STORAGE_KEY,
  addApplication,
  applicationsByStudent,
  applicationsForJobs,
  loadApplications,
  saveApplications,
  setApplicationStatus,
} from "@/lib/applicationsStore";

const input = { jobId: "job-1", studentId: "s1", studentName: "Rayan Abdullah", message: "I'd love to help" };

describe("applications store", () => {
  it("saves a new application as pending with the job id and student name", () => {
    const [app] = addApplication([], input);
    expect(app).toMatchObject({ jobId: "job-1", studentName: "Rayan Abdullah", status: "pending" });
  });

  it("lets a student apply to the same job only once", () => {
    const apps = addApplication(addApplication([], input), input);
    expect(apps).toHaveLength(1);
  });

  it("shows the student the hirer's decision", () => {
    const apps = addApplication([], input);
    const accepted = setApplicationStatus(apps, apps[0].id, "accepted");
    expect(applicationsByStudent(accepted, "s1")[0].status).toBe("accepted");
    const rejected = setApplicationStatus(apps, apps[0].id, "rejected");
    expect(applicationsByStudent(rejected, "s1")[0].status).toBe("rejected");
  });

  it("lists a student only their own applications", () => {
    const apps = addApplication(addApplication([], input), { ...input, studentId: "s2", studentName: "Maria Santos" });
    expect(applicationsByStudent(apps, "s1").map((a) => a.studentName)).toEqual(["Rayan Abdullah"]);
  });

  it("lists a hirer only applications for their own jobs", () => {
    const apps = addApplication(addApplication([], input), { ...input, jobId: "job-2" });
    expect(applicationsForJobs(apps, ["job-2"]).map((a) => a.jobId)).toEqual(["job-2"]);
  });

  it("keeps applications across reloads through storage", () => {
    const data: Record<string, string> = {};
    const storage = { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } };
    const apps = addApplication(loadApplications(storage), input);
    saveApplications(storage, apps);
    expect(data[APPLICATIONS_STORAGE_KEY]).toBeTruthy();
    expect(loadApplications(storage)).toEqual(apps);
  });
});

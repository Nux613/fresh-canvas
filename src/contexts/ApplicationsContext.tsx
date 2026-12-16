import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import {
  APPLICATIONS_STORAGE_KEY,
  Application,
  ApplicationStatus,
  NewApplicationInput,
  addApplication,
  loadApplications,
  saveApplications,
  setApplicationStatus,
} from "@/lib/applicationsStore";

interface ApplicationsContextType {
  applications: Application[];
  apply: (input: NewApplicationInput) => void;
  acceptApplication: (id: string) => void;
  rejectApplication: (id: string) => void;
}

const ApplicationsContext = createContext<ApplicationsContextType | undefined>(undefined);

export function ApplicationsProvider({ children }: { children: ReactNode }) {
  const [applications, setApplications] = useState<Application[]>(() => loadApplications(localStorage));

  useEffect(() => {
    saveApplications(localStorage, applications);
  }, [applications]);

  // Pick up changes made in another tab (e.g. a hirer accepting an application)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === APPLICATIONS_STORAGE_KEY) setApplications(loadApplications(localStorage));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const value = useMemo<ApplicationsContextType>(() => {
    const updateStatus = (id: string, status: ApplicationStatus) =>
      setApplications((prev) => setApplicationStatus(prev, id, status));
    return {
      applications,
      apply: (input) => setApplications((prev) => addApplication(prev, input)),
      acceptApplication: (id) => updateStatus(id, "accepted"),
      rejectApplication: (id) => updateStatus(id, "rejected"),
    };
  }, [applications]);

  return <ApplicationsContext.Provider value={value}>{children}</ApplicationsContext.Provider>;
}

export function useApplications() {
  const context = useContext(ApplicationsContext);
  if (!context) {
    throw new Error("useApplications must be used within ApplicationsProvider");
  }
  return context;
}

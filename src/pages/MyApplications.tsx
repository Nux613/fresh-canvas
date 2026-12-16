import { Link } from "react-router-dom";
import { FileText } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useJobs } from "@/contexts/JobsContext";
import { useApplications } from "@/contexts/ApplicationsContext";
import { applicationsByStudent, ApplicationStatus } from "@/lib/applicationsStore";

const APPLICATION_STATUS_STYLES: Record<ApplicationStatus, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-secondary/20 text-secondary-foreground" },
  accepted: { label: "Accepted", className: "bg-forest/10 text-forest-emerald" },
  rejected: { label: "Rejected", className: "bg-destructive/10 text-destructive" },
};

export default function MyApplications() {
  const { user } = useAuth();
  const { jobs } = useJobs();
  const { applications } = useApplications();
  const mine = applicationsByStudent(applications, user!.id);

  return (
    <Layout>
      <section className="bg-gradient-maroon py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-3xl md:text-5xl font-bold text-gold-bright">My Applications</h1>
            <p className="text-gold-muted/80 mt-4 text-lg">Track the jobs you've applied for</p>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto">
            {mine.length > 0 ? (
              <ul className="space-y-3">
                {mine.map((application) => {
                  const job = jobs.find((j) => j.id === application.jobId);
                  const status = APPLICATION_STATUS_STYLES[application.status];
                  return (
                    <li
                      key={application.id}
                      data-testid="my-application"
                      className="bg-card rounded-xl border border-border p-5 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-display font-semibold text-foreground truncate">
                          {job ? job.title : "Job no longer available"}
                        </p>
                        <p className="text-sm text-muted-foreground truncate">
                          {job ? `${job.company} · ` : ""}Applied {application.appliedAt}
                        </p>
                        {application.message && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">"{application.message}"</p>
                        )}
                      </div>
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full shrink-0 ${status.className}`}>
                        {status.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="text-center py-16 bg-card rounded-xl border border-border">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-display text-xl font-semibold text-foreground mb-2">No Applications Yet</h3>
                <p className="text-muted-foreground mb-6">Jobs you apply for will show up here.</p>
                <Button variant="gold" asChild>
                  <Link to="/jobs">Find Jobs</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
}

import { useState } from "react";
import { Check, Crown } from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import {
  TRIAL_DAYS,
  loadSubscriptions,
  saveSubscriptions,
  subscribe,
  subscriptionState,
} from "@/lib/subscriptionsStore";

const STUDENT_PERKS = [
  "Highlighted applications that stand out to hirers",
  "Early access to newly posted jobs",
  "A Premium badge on your profile",
];

const HIRER_PERKS = [
  "Priority display for your job listings",
  "A featured badge on your listings",
  "See applicants' full profiles at a glance",
];

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function Premium() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [subscriptions, setSubscriptions] = useState(() => loadSubscriptions(localStorage));
  const state = subscriptionState(subscriptions, user!.id);
  const perks = user!.role === "student" ? STUDENT_PERKS : HIRER_PERKS;

  const handleSubscribe = () => {
    const next = subscribe(subscriptions, user!.id);
    saveSubscriptions(localStorage, next);
    setSubscriptions(next);
    toast({ title: "Free trial started", description: `Enjoy Premium free for ${TRIAL_DAYS} days.` });
  };

  return (
    <Layout>
      <section className="bg-gradient-maroon py-16 md:py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="font-display text-3xl md:text-5xl font-bold text-gold-bright">Subscribe to Premium</h1>
            <p className="text-gold-muted/80 mt-4 text-lg">
              {user!.role === "student"
                ? "Get noticed by hirers faster"
                : "Reach more students with your listings"}
            </p>
          </div>
        </div>
      </section>

      <section className="py-12 md:py-16 bg-background">
        <div className="container mx-auto px-4">
          <div className="max-w-xl mx-auto bg-card rounded-2xl border border-border p-6 md:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-primary" />
              </div>
              <div data-testid="subscription-status">
                <p className="text-sm text-muted-foreground">Subscription status</p>
                {state.status === "none" && <p className="font-semibold text-foreground">Not subscribed</p>}
                {state.status === "trial" && (
                  <p className="font-semibold text-foreground">
                    Free trial — {state.daysLeft} {state.daysLeft === 1 ? "day" : "days"} left (ends{" "}
                    {formatDate(state.trialEndsAt)})
                  </p>
                )}
                {state.status === "active" && <p className="font-semibold text-foreground">Premium active</p>}
              </div>
            </div>

            <div>
              <h2 className="font-display font-semibold text-foreground mb-3">Premium perks</h2>
              <ul className="space-y-2">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm text-foreground">
                    <Check className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                    {perk}
                  </li>
                ))}
              </ul>
            </div>

            {state.status === "none" ? (
              <Button variant="gold" className="w-full" onClick={handleSubscribe}>
                Start {TRIAL_DAYS}-Day Free Trial
              </Button>
            ) : (
              <Button variant="gold" className="w-full" disabled>
                Subscribed
              </Button>
            )}
            <p className="text-xs text-muted-foreground text-center">
              This is a demo: no payment details are asked for and nothing is charged.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}

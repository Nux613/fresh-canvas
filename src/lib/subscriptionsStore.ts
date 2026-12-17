/** Simulated Premium subscriptions: no payment is ever taken. */
export const SUBSCRIPTIONS_STORAGE_KEY = "msu_subscriptions";
export const TRIAL_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface Subscription {
  userId: string;
  /** ISO time the user pressed Subscribe; the free trial runs for TRIAL_DAYS from here */
  startedAt: string;
}

export type SubscriptionState =
  | { status: "none" }
  | { status: "trial"; daysLeft: number; trialEndsAt: Date }
  | { status: "active"; trialEndsAt: Date };

export function loadSubscriptions(storage: Pick<Storage, "getItem">): Subscription[] {
  try {
    const parsed = JSON.parse(storage.getItem(SUBSCRIPTIONS_STORAGE_KEY) ?? "[]");
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // unreadable storage means nobody is subscribed
  }
  return [];
}

export function saveSubscriptions(storage: Pick<Storage, "setItem">, subscriptions: Subscription[]) {
  try {
    storage.setItem(SUBSCRIPTIONS_STORAGE_KEY, JSON.stringify(subscriptions));
  } catch {
    // storage full or unavailable
  }
}

/** Subscribing starts the free trial; subscribing again never restarts it. */
export function subscribe(subscriptions: Subscription[], userId: string, now: Date = new Date()): Subscription[] {
  if (subscriptions.some((s) => s.userId === userId)) return subscriptions;
  return [...subscriptions, { userId, startedAt: now.toISOString() }];
}

/** Free trial for the first 14 days after subscribing, Premium after that. */
export function subscriptionState(
  subscriptions: Subscription[],
  userId: string,
  now: Date = new Date()
): SubscriptionState {
  const subscription = subscriptions.find((s) => s.userId === userId);
  if (!subscription) return { status: "none" };
  const trialEndsAt = new Date(new Date(subscription.startedAt).getTime() + TRIAL_DAYS * DAY_MS);
  const msLeft = trialEndsAt.getTime() - now.getTime();
  if (msLeft <= 0) return { status: "active", trialEndsAt };
  return { status: "trial", daysLeft: Math.ceil(msLeft / DAY_MS), trialEndsAt };
}

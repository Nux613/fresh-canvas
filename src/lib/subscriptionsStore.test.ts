import { describe, expect, it } from "vitest";
import {
  SUBSCRIPTIONS_STORAGE_KEY,
  loadSubscriptions,
  saveSubscriptions,
  subscribe,
  subscriptionState,
} from "@/lib/subscriptionsStore";

const start = new Date("2026-12-17T08:00:00Z");
const daysLater = (days: number) => new Date(start.getTime() + days * 24 * 60 * 60 * 1000);

describe("subscriptions store", () => {
  it("has no subscription until the user subscribes", () => {
    expect(subscriptionState([], "1", start)).toEqual({ status: "none" });
  });

  it("starts a 14-day free trial when the user subscribes", () => {
    const subs = subscribe([], "1", start);
    expect(subscriptionState(subs, "1", start)).toMatchObject({ status: "trial", daysLeft: 14 });
    expect(subscriptionState(subs, "1", daysLater(13))).toMatchObject({ status: "trial", daysLeft: 1 });
    expect(subscriptionState(subs, "2", start)).toEqual({ status: "none" });
  });

  it("becomes Premium once the 14 days are over", () => {
    const subs = subscribe([], "1", start);
    expect(subscriptionState(subs, "1", daysLater(14)).status).toBe("active");
  });

  it("does not restart the trial when subscribing again", () => {
    const subs = subscribe(subscribe([], "1", start), "1", daysLater(10));
    expect(subs).toHaveLength(1);
    expect(subscriptionState(subs, "1", daysLater(10))).toMatchObject({ status: "trial", daysLeft: 4 });
  });

  it("keeps subscriptions across reloads through storage", () => {
    const store: Record<string, string> = {};
    saveSubscriptions({ setItem: (k, v) => void (store[k] = v) }, subscribe([], "1", start));
    expect(store[SUBSCRIPTIONS_STORAGE_KEY]).toBeTruthy();
    const loaded = loadSubscriptions({ getItem: (k) => store[k] ?? null });
    expect(subscriptionState(loaded, "1", start).status).toBe("trial");
  });
});

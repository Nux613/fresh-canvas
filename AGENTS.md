
## Jobs data
- All job listings live in `JobsContext` (`src/contexts/JobsContext.tsx`), persisted to localStorage; pages never read `mockJobs` directly. Why: hirer, admin and student pages must share one list.
- Pure job rules (seeding, pending/approved/rejected, filters) live in `src/lib/jobsStore.ts` with tests in `src/lib/jobsStore.test.ts`. Why: testable without React.
- Tests run with `bunx vitest run`; vitest stays on v3 while Vite is v5. Why: vitest 4+ needs a newer Vite.

## Applications data
- Student job applications live in `ApplicationsContext` (`src/contexts/ApplicationsContext.tsx`), persisted to localStorage, with pure rules and tests in `src/lib/applicationsStore.ts` / `.test.ts`. Why: same split as jobs, so student and hirer pages share one list.
- Applications reference jobs by `jobId` and students by `user.id`; hirers see applications only for jobs whose `postedBy` is their id; sample jobs are owned by the demo hirer via `SAMPLE_JOBS_OWNER_ID` in `jobsStore.ts`, also applied to previously stored sample jobs on load. Why: every job needs a hirer who can decide its applications.

## Accounts data
- Accounts (demo and signed-up) and their profile details live in one localStorage list, with pure rules and tests in `src/lib/accountsStore.ts` / `.test.ts`; `AuthContext` only holds the list and the signed-in account id. Why: same split as jobs and applications, and sign-up, login and Profile must read one source.
- Demo account ids stay fixed in `DEMO_ACCOUNTS`. Why: jobs and applications reference users by id.

## Subscriptions data
- Premium is simulated: rules and tests live in `src/lib/subscriptionsStore.ts` / `.test.ts`, persisted to localStorage by user id; no payment provider is involved. Why: prototype only, same pure-rules split as the other stores.


## Jobs data
- All job listings live in `JobsContext` (`src/contexts/JobsContext.tsx`), persisted to localStorage; pages never read `mockJobs` directly. Why: hirer, admin and student pages must share one list.
- Pure job rules (seeding, pending/approved/rejected, filters) live in `src/lib/jobsStore.ts` with tests in `src/lib/jobsStore.test.ts`. Why: testable without React.
- Tests run with `bunx vitest run`; vitest stays on v3 while Vite is v5. Why: vitest 4+ needs a newer Vite.

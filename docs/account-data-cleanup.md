# Remove stored account data

Learning runs in the extension and the server has no sign-in, so the server no longer reads or writes the `users`, `analyses`, `tracked_tweets` and `tweet_metrics` tables. Deployments that had accounts can empty them once.

Nothing runs this automatically. The deletion cannot be undone.

1. Deploy this version, so no new rows are written.
2. Count the rows. This deletes nothing:

   ```bash
   DATABASE_URL=... pnpm --filter @reach/api db:cleanup
   ```

3. Delete them in one transaction:

   ```bash
   DATABASE_URL=... pnpm --filter @reach/api db:cleanup --apply
   ```

The empty tables stay. Afterwards the database, its backups and `DATABASE_URL` on the host can be removed. `JWT_SECRET`, `X_CLIENT_ID`, `X_CLIENT_SECRET`, `APP_URL` and the old metrics provider key are no longer used either.

`ANTHROPIC_API_KEY`, `CRON_SECRET` and `OPS_DATABASE_URL` are used only by the optional operator job `/api/cron/auto-optimize-pending`.

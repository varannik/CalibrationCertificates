# A migration failed

Each migration file runs in one transaction, so a failure leaves the database as it was before that file.

1. `make db-status ENV=<env>` lists applied and pending files.
2. `make logs ENV=<env> F=migrate` shows the SQL error.
3. Never edit a migration that has been applied anywhere: the migrate function refuses a changed checksum.
   Fix it with a new file (`V004__...sql`).
4. Prod only: the function took a snapshot named `calib-prod-db-pre-migrate-<time>` before applying anything.
   Restoring it creates a new cluster; treat that as a disaster-recovery decision, not a routine fix.

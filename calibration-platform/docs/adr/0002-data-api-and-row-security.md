# 0002 Aurora through the Data API, with row-level security per site

**Status:** accepted, 2026-12-06

**Decision.** Aurora PostgreSQL Serverless v2 is reached only through the RDS Data API. Functions run outside the VPC.
Application queries run as `app_rw`, which row-level security limits to the sites in the caller's token
(`app.sites`, set per transaction). Migrations and the seed loader use the owner role.

**Why.** No connection pool or VPC Lambdas to manage; IAM decides who may call the database; a bug in a handler cannot
leak another site's rows because the database itself filters them.

**Consequences.** Every request opens a short Data API transaction. dev and test pause at 0 ACU, so the first call after
a pause waits for the database to resume (the client retries for up to about a minute).

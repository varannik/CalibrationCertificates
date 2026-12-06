# 0003 Certificate vault: versions, Object Lock, malware scan, four eyes

**Status:** accepted, 2026-12-06

**Decision.** Certificate files go to an S3 bucket with versioning and Object Lock: governance mode in dev and test,
compliance mode in prod (10 years by default, `vaultRetentionDays`). Browsers upload directly with a five-minute
presigned URL that S3 checks against the file's SHA-256. GuardDuty Malware Protection scans each upload; a clean file
becomes current at once if it is the instrument's first, otherwise it waits for a quality engineer who did not upload it.
Older versions are kept as superseded. The database refuses deletes and changes to a certificate's file details.

**Why.** Auditors need the certificate that was valid on a given day, unaltered, and evidence of who approved a replacement.

**Consequences.** Nothing can delete a prod certificate before its retention ends, not even the account root.

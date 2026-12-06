import { Duration, RemovalPolicy } from "aws-cdk-lib";
import * as kms from "aws-cdk-lib/aws-kms";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";

export interface SecureBucketProps extends Omit<s3.BucketProps, "encryption" | "encryptionKey" | "blockPublicAccess" | "enforceSSL"> {
  /** Customer managed key. Without it the bucket uses SSE-S3 (required for ALB and CloudFront log delivery). */
  key?: kms.IKey;
  /** Where S3 server access logs go. Leave out only for a bucket that is itself a log bucket. */
  accessLogs?: s3.IBucket;
}

/** An S3 bucket with the defaults every bucket here shares: private, TLS only, encrypted, versioned, logged. */
export class SecureBucket extends s3.Bucket {
  constructor(scope: Construct, id: string, props: SecureBucketProps = {}) {
    const { key, accessLogs, ...rest } = props;
    super(scope, id, {
      versioned: true,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      removalPolicy: RemovalPolicy.RETAIN,
      lifecycleRules: [{ abortIncompleteMultipartUploadAfter: Duration.days(7) }],
      ...rest,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      minimumTLSVersion: 1.2,
      encryption: key ? s3.BucketEncryption.KMS : s3.BucketEncryption.S3_MANAGED,
      encryptionKey: key,
      bucketKeyEnabled: key ? true : undefined,
      serverAccessLogsBucket: accessLogs,
      serverAccessLogsPrefix: accessLogs ? `${id.toLowerCase()}/` : undefined,
    });
  }
}

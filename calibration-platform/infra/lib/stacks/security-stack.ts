import { Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as accessanalyzer from "aws-cdk-lib/aws-accessanalyzer";
import * as cloudtrail from "aws-cdk-lib/aws-cloudtrail";
import * as kms from "aws-cdk-lib/aws-kms";
import * as securityhub from "aws-cdk-lib/aws-securityhub";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { SecureBucket } from "../constructs/secure-bucket";

export interface Keys {
  /** The certificate vault, the operations bucket and CloudTrail. The database key lives in the data stack. */
  storage: kms.IKey;
}

export interface SecurityStackProps extends StackProps {
  cfg: EnvConfig;
}

/**
 * The storage key, and the account-wide controls that are switched on per account in config.
 * (The database key sits in the data stack, next to the secrets it encrypts, so rotation grants stay in one stack.)
 */
export class SecurityStack extends Stack {
  readonly keys: Keys;

  constructor(scope: Construct, id: string, props: SecurityStackProps) {
    super(scope, id, props);
    const { cfg } = props;
    const p = prefix(cfg);

    const key = (name: string, description: string) =>
      new kms.Key(this, name, {
        alias: `alias/${p}-${name.toLowerCase()}`,
        description,
        enableKeyRotation: true,
        rotationPeriod: Duration.days(365),
        pendingWindow: Duration.days(30),
        removalPolicy: RemovalPolicy.RETAIN, // data encrypted with a deleted key is gone for good
      });

    this.keys = {
      storage: key("Storage", "Calibration platform: certificate vault and operations bucket"),
    };

    // ---- Account-wide controls: only where this platform owns the account (see accountLevel in config) ----
    if (cfg.accountLevel.cloudTrail) {
      const trailBucket = new SecureBucket(this, "TrailLogs", {
        key: this.keys.storage,
        lifecycleRules: [{ expiration: Duration.days(cfg.prod ? 2555 : 365) }],
      });
      new cloudtrail.Trail(this, "Trail", {
        trailName: `${p}-trail`,
        bucket: trailBucket,
        encryptionKey: this.keys.storage,
        enableFileValidation: true,
        includeGlobalServiceEvents: true,
        isMultiRegionTrail: true,
        sendToCloudWatchLogs: false,
      });
    }
    if (cfg.accountLevel.securityHub) {
      new securityhub.CfnHub(this, "SecurityHub", { enableDefaultStandards: true, controlFindingGenerator: "SECURITY_CONTROL" });
    }
    if (cfg.accountLevel.accessAnalyzer) {
      new accessanalyzer.CfnAnalyzer(this, "AccessAnalyzer", { analyzerName: `${p}-account`, type: "ACCOUNT" });
    }
  }
}

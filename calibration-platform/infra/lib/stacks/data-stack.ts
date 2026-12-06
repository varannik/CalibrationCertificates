import { Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as backup from "aws-cdk-lib/aws-backup";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as events from "aws-cdk-lib/aws-events";
import * as guardduty from "aws-cdk-lib/aws-guardduty";
import * as iam from "aws-cdk-lib/aws-iam";
import * as kms from "aws-cdk-lib/aws-kms";
import * as logs from "aws-cdk-lib/aws-logs";
import * as rds from "aws-cdk-lib/aws-rds";
import * as s3 from "aws-cdk-lib/aws-s3";
import * as secretsmanager from "aws-cdk-lib/aws-secretsmanager";
import * as ssm from "aws-cdk-lib/aws-ssm";
import * as triggers from "aws-cdk-lib/triggers";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { SecureBucket } from "../constructs/secure-bucket";
import { nag } from "../nag";
import type { Keys } from "./security-stack";

export const DB_NAME = "calibration";
/** Certificate files live under this prefix; GuardDuty scans everything written to it. */
export const CERT_PREFIX = "certificates/";

export interface DataStackProps extends StackProps {
  cfg: EnvConfig;
  vpc: ec2.IVpc;
  keys: Keys;
  appUrl: string;
}

/**
 * Aurora PostgreSQL Serverless v2 reached only through the Data API, the certificate vault (versioned, Object Lock,
 * malware-scanned), the operations bucket, backups, and the functions that migrate and seed the database.
 */
export class DataStack extends Stack {
  readonly cluster: rds.DatabaseCluster;
  readonly adminSecret: secretsmanager.ISecret;
  /** The application role "app_rw": row-level security applies to it, and it cannot change history. */
  readonly appSecret: secretsmanager.ISecret;
  readonly vault: s3.IBucket;
  readonly ops: s3.IBucket;
  /** Encrypts Aurora storage, the database secrets and backups. */
  readonly dataKey: kms.IKey;
  private readonly sites: string[];

  constructor(scope: Construct, id: string, props: DataStackProps) {
    super(scope, id, props);
    const { cfg, vpc, keys } = props;
    const p = prefix(cfg);
    this.sites = cfg.sites;

    const dataKey = new kms.Key(this, "DataKey", {
      alias: `alias/${p}-data`,
      description: "Calibration platform: database, secrets and backups",
      enableKeyRotation: true,
      rotationPeriod: Duration.days(365),
      pendingWindow: Duration.days(30),
      removalPolicy: RemovalPolicy.RETAIN, // data encrypted with a deleted key is gone for good
    });
    this.dataKey = dataKey;

    // ---------------- Aurora PostgreSQL ----------------
    const dbSecurityGroup = new ec2.SecurityGroup(this, "DbSecurityGroup", {
      vpc,
      description: "Aurora: no inbound rules except secret rotation; the app uses the Data API",
      allowAllOutbound: false,
    });

    // Created up front with a retention period, so no log-retention custom resource is needed
    const clusterIdentifier = `${p}-db`;
    const dbLogs = new logs.LogGroup(this, "DbLogs", {
      logGroupName: `/aws/rds/cluster/${clusterIdentifier}/postgresql`,
      retention: cfg.logRetentionDays as logs.RetentionDays,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    this.cluster = new rds.DatabaseCluster(this, "Db", {
      clusterIdentifier,
      engine: rds.DatabaseClusterEngine.auroraPostgres({ version: rds.AuroraPostgresEngineVersion.VER_17_5 }),
      defaultDatabaseName: DB_NAME,
      credentials: rds.Credentials.fromGeneratedSecret("calib_admin", { encryptionKey: dataKey }),
      writer: rds.ClusterInstance.serverlessV2("writer", { enablePerformanceInsights: cfg.prod }),
      readers: Array.from({ length: cfg.db.readers }, (_, i) =>
        rds.ClusterInstance.serverlessV2(`reader${i + 1}`, { scaleWithWriter: true, enablePerformanceInsights: cfg.prod }),
      ),
      serverlessV2MinCapacity: cfg.db.minAcu, // 0 pauses dev and test when idle
      serverlessV2MaxCapacity: cfg.db.maxAcu,
      enableDataApi: true,
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_ISOLATED },
      securityGroups: [dbSecurityGroup],
      storageEncrypted: true,
      storageEncryptionKey: dataKey,
      iamAuthentication: true,
      backup: { retention: Duration.days(cfg.prod ? 35 : 7), preferredWindow: "22:00-23:00" }, // 02:00 Gulf time
      preferredMaintenanceWindow: "Fri:23:00-Sat:00:00",
      deletionProtection: cfg.prod,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.SNAPSHOT,
      cloudwatchLogsExports: ["postgresql"],
      copyTagsToSnapshot: true,
    });
    this.cluster.node.addDependency(dbLogs);
    this.adminSecret = this.cluster.secret!;

    const appSecret = new secretsmanager.Secret(this, "AppSecret", {
      secretName: `${p}/db/app_rw`,
      description: "Aurora login for the application role app_rw (row-level security applies)",
      encryptionKey: dataKey,
      generateSecretString: {
        secretStringTemplate: JSON.stringify({ username: "app_rw" }),
        generateStringKey: "password",
        excludePunctuation: true,
        passwordLength: 40,
      },
    });
    this.appSecret = appSecret.attach(this.cluster);

    // Rotate both logins every 30 days; the rotation functions reach Aurora from the app subnets
    const rotationSubnets = { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS };
    this.cluster.addRotationSingleUser({ automaticallyAfter: Duration.days(30), vpcSubnets: rotationSubnets });
    new secretsmanager.SecretRotation(this, "AppSecretRotation", {
      application: secretsmanager.SecretRotationApplication.POSTGRES_ROTATION_SINGLE_USER,
      secret: this.appSecret,
      target: this.cluster,
      vpc,
      vpcSubnets: rotationSubnets,
      automaticallyAfter: Duration.days(30),
    });

    nag.resource(this.cluster, [
      { id: "AwsSolutions-RDS11", reason: "Aurora is only reached through the Data API and the rotation functions; it has no other inbound rule" },
      ...(cfg.prod ? [] : [{ id: "AwsSolutions-RDS10", reason: "Deletion protection is on in prod; dev and test are disposable and snapshot on delete" }]),
    ]);

    // ---------------- Buckets ----------------
    const bucketLogs = new SecureBucket(this, "BucketLogs", {
      lifecycleRules: [{ expiration: Duration.days(cfg.prod ? 365 : 30) }],
    });
    nag.resource(bucketLogs, [{ id: "AwsSolutions-S1", reason: "This is the server access log bucket for the buckets below" }]);

    const vault = new SecureBucket(this, "CertificateVault", {
      key: keys.storage,
      accessLogs: bucketLogs,
      objectLockEnabled: true,
      objectLockDefaultRetention: cfg.prod
        ? s3.ObjectLockRetention.compliance(Duration.days(cfg.vaultRetentionDays)) // nobody can shorten it, not even root
        : s3.ObjectLockRetention.governance(Duration.days(cfg.vaultRetentionDays)),
      eventBridgeEnabled: true, // GuardDuty Malware Protection and the scan-result rule use S3 events
      cors: [
        {
          allowedOrigins: [props.appUrl],
          allowedMethods: [s3.HttpMethods.PUT],
          allowedHeaders: ["content-type", "x-amz-checksum-sha256", "x-amz-sdk-checksum-algorithm"],
          exposedHeaders: ["ETag", "x-amz-version-id"],
          maxAge: 600,
        },
      ],
      lifecycleRules: [
        { abortIncompleteMultipartUploadAfter: Duration.days(1) },
        { noncurrentVersionTransitions: [{ storageClass: s3.StorageClass.INFREQUENT_ACCESS, transitionAfter: Duration.days(90) }] },
      ],
    });
    this.vault = vault;

    const ops = new SecureBucket(this, "Ops", {
      key: keys.storage,
      accessLogs: bucketLogs,
      lifecycleRules: [
        { prefix: "seed/", expiration: Duration.days(90), noncurrentVersionExpiration: Duration.days(30) },
        { prefix: "briefings/", noncurrentVersionExpiration: Duration.days(30) },
      ],
    });
    this.ops = ops;

    // ---------------- Malware scanning of uploads (a per-bucket plan, independent of GuardDuty in the account) ----------------
    if (cfg.malwareScan) {
      const scanRole = new iam.Role(this, "MalwareScanRole", {
        assumedBy: new iam.ServicePrincipal("malware-protection-plan.guardduty.amazonaws.com"),
        description: "GuardDuty Malware Protection for S3 on the certificate vault",
      });
      const rule = `arn:${this.partition}:events:${this.region}:${this.account}:rule/DO-NOT-DELETE-AmazonGuardDutyMalwareProtectionS3*`;
      scanRole.addToPolicy(new iam.PolicyStatement({
        actions: ["events:PutRule", "events:DeleteRule", "events:PutTargets", "events:RemoveTargets"],
        resources: [rule],
        conditions: { StringLike: { "events:ManagedBy": "malware-protection-plan.guardduty.amazonaws.com" } },
      }));
      scanRole.addToPolicy(new iam.PolicyStatement({ actions: ["events:DescribeRule", "events:ListTargetsByRule"], resources: [rule] }));
      scanRole.addToPolicy(new iam.PolicyStatement({
        actions: ["s3:PutObjectTagging", "s3:GetObjectTagging", "s3:PutObjectVersionTagging", "s3:GetObjectVersionTagging", "s3:GetObject", "s3:GetObjectVersion"],
        resources: [vault.arnForObjects("*")],
      }));
      scanRole.addToPolicy(new iam.PolicyStatement({
        actions: ["s3:PutBucketNotification", "s3:GetBucketNotification", "s3:ListBucket"],
        resources: [vault.bucketArn],
      }));
      scanRole.addToPolicy(new iam.PolicyStatement({
        actions: ["s3:PutObject"],
        resources: [vault.arnForObjects("malware-protection-resource-validation-object")],
      }));
      scanRole.addToPolicy(new iam.PolicyStatement({
        actions: ["kms:GenerateDataKey", "kms:Decrypt"],
        resources: [keys.storage.keyArn],
        conditions: { StringLike: { "kms:ViaService": `s3.${this.region}.amazonaws.com` } },
      }));
      nag.grantWildcards(scanRole, "GuardDuty must read and tag any uploaded certificate, and manages its own EventBridge rule by name prefix");

      const plan = new guardduty.CfnMalwareProtectionPlan(this, "MalwareScan", {
        role: scanRole.roleArn,
        protectedResource: { s3Bucket: { bucketName: vault.bucketName, objectPrefixes: [CERT_PREFIX] } },
        actions: { tagging: { status: "ENABLED" } },
      });
      plan.node.addDependency(scanRole);
    }

    // ---------------- Backups: daily, kept 35 days; prod also copies to a logically air-gapped vault ----------------
    const backupVault = new backup.BackupVault(this, "BackupVault", {
      backupVaultName: `${p}-backups`,
      encryptionKey: dataKey,
      removalPolicy: RemovalPolicy.RETAIN,
      lockConfiguration: cfg.prod ? { minRetention: Duration.days(35) } : undefined,
    });
    const copyActions: backup.BackupPlanCopyActionProps[] = [];
    if (cfg.prod) {
      const airGapped = new backup.CfnLogicallyAirGappedBackupVault(this, "AirGappedVault", {
        backupVaultName: `${p}-air-gapped`,
        minRetentionDays: 35,
        maxRetentionDays: 400,
      });
      copyActions.push({
        destinationBackupVault: backup.BackupVault.fromBackupVaultArn(this, "AirGappedRef", airGapped.attrBackupVaultArn),
        deleteAfter: Duration.days(365),
      });
    }
    const plan = new backup.BackupPlan(this, "BackupPlan", {
      backupPlanName: `${p}-daily`,
      backupVault,
      backupPlanRules: [
        new backup.BackupPlanRule({
          ruleName: "Daily",
          scheduleExpression: events.Schedule.cron({ hour: "23", minute: "0" }), // 03:00 Gulf time
          deleteAfter: Duration.days(35),
          copyActions,
        }),
      ],
    });
    const backupRole = new iam.Role(this, "BackupRole", {
      assumedBy: new iam.ServicePrincipal("backup.amazonaws.com"),
      managedPolicies: [
        "service-role/AWSBackupServiceRolePolicyForBackup",
        "service-role/AWSBackupServiceRolePolicyForRestores",
        "AWSBackupServiceRolePolicyForS3Backup",
        "AWSBackupServiceRolePolicyForS3Restore",
      ].map((n) => iam.ManagedPolicy.fromAwsManagedPolicyName(n)),
    });
    nag.resource(backupRole, [{ id: "AwsSolutions-IAM4", reason: "AWS Backup's own service-role policies are the documented way to back up Aurora and S3" }]);
    plan.addSelection("Selection", {
      role: backupRole,
      resources: [backup.BackupResource.fromArn(this.cluster.clusterArn), backup.BackupResource.fromArn(vault.bucketArn)],
    });

    // ---------------- Migrations and seed ----------------
    const dbEnv = {
      DB_CLUSTER_ARN: this.cluster.clusterArn,
      DB_NAME,
      DB_ADMIN_SECRET_ARN: this.adminSecret.secretArn,
      DB_APP_SECRET_ARN: this.appSecret.secretArn,
      DB_CLUSTER_ID: this.cluster.clusterIdentifier,
    };

    const migrate = new AppFunction(this, "Migrate", {
      cfg,
      shortName: "migrate",
      entry: "services/workers/migrate.ts",
      timeout: Duration.minutes(15),
      copy: [{ from: "db/migrations", to: "migrations" }], // SQL changes change the bundle, so the trigger runs again
      environment: { ...dbEnv, SNAPSHOT_BEFORE_MIGRATE: String(cfg.prod) },
    });
    this.grantAdmin(migrate);
    this.grantSecret(migrate, this.appSecret); // to keep app_rw's password in step with its secret
    migrate.addToRolePolicy(new iam.PolicyStatement({
      actions: ["rds:CreateDBClusterSnapshot", "rds:DescribeDBClusterSnapshots", "rds:AddTagsToResource"],
      resources: [
        this.cluster.clusterArn,
        `arn:${this.partition}:rds:${this.region}:${this.account}:cluster-snapshot:${this.cluster.clusterIdentifier}-*`,
      ],
    }));

    // Every deploy runs pending migrations once the cluster exists; a failure fails the deploy and rolls it back
    new triggers.Trigger(this, "MigrateOnDeploy", {
      handler: migrate,
      executeAfter: [this.cluster],
      executeOnHandlerChange: true,
      timeout: Duration.minutes(14),
    });

    const seed = new AppFunction(this, "Seed", {
      cfg,
      shortName: "seed",
      entry: "services/workers/seed.ts",
      timeout: Duration.minutes(5),
      environment: { ...dbEnv, OPS_BUCKET: ops.bucketName },
    });
    this.grantAdmin(seed);
    ops.grantRead(seed, "seed/*");

    for (const fn of [migrate, seed]) {
      nag.lambdaBasicRole(fn);
      nag.grantWildcards(fn, "Data API calls are scoped to this cluster; wildcards are CDK grant suffixes (S3 object keys under one prefix, KMS data-key actions) and X-Ray");
    }

    new ssm.StringParameter(this, "ClusterIdParam", { parameterName: `/calib/${cfg.name}/db/cluster-id`, stringValue: this.cluster.clusterIdentifier });
    new ssm.StringParameter(this, "OpsBucketParam", { parameterName: `/calib/${cfg.name}/ops-bucket`, stringValue: ops.bucketName });

    nag.cdkInternals(this);
    nag.stack(this, [
      { id: "AwsSolutions-SMG4", reason: "Both database secrets rotate every 30 days (SecretRotation and addRotationSingleUser)" },
    ]);
  }

  /** Data API access as the application role (row-level security applies). */
  grantApp(grantee: iam.IGrantable) {
    this.grantDataApi(grantee);
    this.grantSecret(grantee, this.appSecret);
  }

  /** Data API access as the owner role; only for migrations and seeding. */
  grantAdmin(grantee: iam.IGrantable) {
    this.grantDataApi(grantee);
    this.grantSecret(grantee, this.adminSecret);
  }

  /**
   * Explicit statements on the caller's role instead of secret.grantRead(): that would edit this stack's key policy
   * for roles in other stacks and create a dependency cycle. The key policy already trusts IAM in this account.
   */
  private grantSecret(grantee: iam.IGrantable, secret: secretsmanager.ISecret) {
    iam.Grant.addToPrincipal({ grantee, actions: ["secretsmanager:GetSecretValue", "secretsmanager:DescribeSecret"], resourceArns: [secret.secretArn] });
    grantee.grantPrincipal.addToPrincipalPolicy(new iam.PolicyStatement({
      actions: ["kms:Decrypt"],
      resources: [this.dataKey.keyArn],
      conditions: { StringEquals: { "kms:ViaService": `secretsmanager.${this.region}.amazonaws.com` } },
    }));
  }

  appEnv(): Record<string, string> {
    return { DB_CLUSTER_ARN: this.cluster.clusterArn, DB_NAME, DB_SECRET_ARN: this.appSecret.secretArn, SITES: this.sites.join(",") };
  }

  private grantDataApi(grantee: iam.IGrantable) {
    iam.Grant.addToPrincipal({
      grantee,
      actions: ["rds-data:ExecuteStatement", "rds-data:BatchExecuteStatement", "rds-data:BeginTransaction", "rds-data:CommitTransaction", "rds-data:RollbackTransaction"],
      resourceArns: [this.cluster.clusterArn],
    });
  }
}

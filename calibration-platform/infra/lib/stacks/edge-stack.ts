import { Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as wafv2 from "aws-cdk-lib/aws-wafv2";
import { Construct } from "constructs";
import type { EnvConfig } from "../config";

export interface EdgeStackProps extends StackProps {
  cfg: EnvConfig;
}

/** us-east-1: the web ACL and certificates that CloudFront and the Cognito custom domain require to live there. */
export class EdgeStack extends Stack {
  readonly webAclArn: string;
  readonly appCertificate?: acm.ICertificate;
  readonly authCertificate?: acm.ICertificate;

  constructor(scope: Construct, id: string, props: EdgeStackProps) {
    super(scope, id, props);
    const { cfg } = props;

    const managed = (name: string, priority: number): wafv2.CfnWebACL.RuleProperty => ({
      name,
      priority,
      overrideAction: { none: {} },
      statement: { managedRuleGroupStatement: { vendorName: "AWS", name } },
      visibilityConfig: { sampledRequestsEnabled: true, cloudWatchMetricsEnabled: true, metricName: name },
    });

    const acl = new wafv2.CfnWebACL(this, "WebAcl", {
      name: `calib-${cfg.name}-web`,
      scope: "CLOUDFRONT",
      defaultAction: { allow: {} },
      visibilityConfig: { sampledRequestsEnabled: true, cloudWatchMetricsEnabled: true, metricName: `calib-${cfg.name}-web` },
      rules: [
        managed("AWSManagedRulesAmazonIpReputationList", 0),
        managed("AWSManagedRulesCommonRuleSet", 1),
        managed("AWSManagedRulesKnownBadInputsRuleSet", 2),
        {
          name: "RateLimitPerIp",
          priority: 3,
          action: { block: {} },
          statement: { rateBasedStatement: { limit: 1000, evaluationWindowSec: 300, aggregateKeyType: "IP" } },
          visibilityConfig: { sampledRequestsEnabled: true, cloudWatchMetricsEnabled: true, metricName: "RateLimitPerIp" },
        },
      ],
    });
    this.webAclArn = acl.attrArn;

    if (cfg.domain) {
      const zone = route53.HostedZone.fromHostedZoneAttributes(this, "Zone", {
        hostedZoneId: cfg.domain.hostedZoneId,
        zoneName: cfg.domain.zoneName,
      });
      this.appCertificate = new acm.Certificate(this, "AppCertificate", {
        domainName: cfg.domain.appHost,
        validation: acm.CertificateValidation.fromDns(zone),
      });
      this.authCertificate = new acm.Certificate(this, "AuthCertificate", {
        domainName: cfg.domain.authHost,
        validation: acm.CertificateValidation.fromDns(zone),
      });
    }
  }
}

import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cloudfront from "aws-cdk-lib/aws-cloudfront";
import * as origins from "aws-cdk-lib/aws-cloudfront-origins";
import * as ec2 from "aws-cdk-lib/aws-ec2";
import * as elbv2 from "aws-cdk-lib/aws-elasticloadbalancingv2";
import * as logs from "aws-cdk-lib/aws-logs";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";
import * as s3 from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { publishValue } from "../constructs/published-value";
import { SecureBucket } from "../constructs/secure-bucket";
import { nag } from "../nag";

const VPC_CIDR = "10.40.0.0/16";

export interface NetworkStackProps extends StackProps {
  cfg: EnvConfig;
  webAclArn: string;
  appCertificate?: acm.ICertificate;
}

/**
 * The VPC and the way in: CloudFront (with WAF) reaches a private, internal load balancer through a VPC origin.
 * The app URL is fixed here, before identity, so Cognito can register its callback URLs.
 */
export class NetworkStack extends Stack {
  readonly vpc: ec2.IVpc;
  readonly listener: elbv2.IApplicationListener;
  readonly albSecurityGroup: ec2.ISecurityGroup;
  readonly loadBalancer: elbv2.ApplicationLoadBalancer;
  readonly distribution: cloudfront.IDistribution;
  /** https://… origin of the web app, without a trailing slash. */
  readonly appUrl: string;
  readonly appUrlOutput: CfnOutput;

  constructor(scope: Construct, id: string, props: NetworkStackProps) {
    super(scope, id, props);
    const { cfg } = props;
    const p = prefix(cfg);

    const vpc = new ec2.Vpc(this, "Vpc", {
      ipAddresses: ec2.IpAddresses.cidr(VPC_CIDR),
      maxAzs: 2,
      natGateways: cfg.natGateways,
      restrictDefaultSecurityGroup: true,
      subnetConfiguration: [
        { name: "public", subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
        { name: "app", subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS, cidrMask: 22 },
        { name: "data", subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
      gatewayEndpoints: { S3: { service: ec2.GatewayVpcEndpointAwsService.S3 } },
    });
    vpc.addFlowLog("FlowLogs", {
      destination: ec2.FlowLogDestination.toCloudWatchLogs(
        new logs.LogGroup(this, "FlowLogGroup", {
          retention: cfg.logRetentionDays as logs.RetentionDays,
          removalPolicy: RemovalPolicy.DESTROY,
        }),
      ),
      trafficType: ec2.FlowLogTrafficType.REJECT,
    });
    this.vpc = vpc;

    // ALB and CloudFront log delivery only support SSE-S3; CloudFront standard logs also need ACLs on the bucket
    const accessLogs = new SecureBucket(this, "AccessLogs", {
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_PREFERRED,
      lifecycleRules: [{ expiration: Duration.days(cfg.prod ? 365 : 30) }],
    });
    nag.resource(accessLogs, [{ id: "AwsSolutions-S1", reason: "This is the access log bucket; logging it into itself would loop" }]);

    // Internal ALB, reached only through CloudFront's VPC origin. That traffic keeps CloudFront's own source addresses
    // (130.176.x.x and others), not VPC addresses, so the rule names CloudFront's managed prefix list. The ALB is
    // internal, so nothing else on those addresses can reach it.
    this.albSecurityGroup = new ec2.SecurityGroup(this, "AlbSecurityGroup", {
      vpc,
      // unchanged on purpose: a new description replaces the group, which the web stack imports
      description: "Internal ALB: HTTP from inside the VPC (CloudFront VPC origin ENIs)",
      allowAllOutbound: true,
    });
    const cloudFront = ec2.PrefixList.fromLookup(this, "CloudFrontOriginFacing", {
      prefixListName: "com.amazonaws.global.cloudfront.origin-facing",
    });
    this.albSecurityGroup.addIngressRule(ec2.Peer.prefixList(cloudFront.prefixListId), ec2.Port.tcp(80), "CloudFront VPC origin");

    const alb = new elbv2.ApplicationLoadBalancer(this, "Alb", {
      vpc,
      internetFacing: false,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroup: this.albSecurityGroup,
      dropInvalidHeaderFields: true,
      deletionProtection: cfg.prod,
    });
    alb.logAccessLogs(accessLogs, "alb");
    this.loadBalancer = alb;

    // The web stack adds a forwarding rule; until then the ALB answers 503
    this.listener = alb.addListener("Http", {
      port: 80,
      protocol: elbv2.ApplicationProtocol.HTTP,
      open: false,
      defaultAction: elbv2.ListenerAction.fixedResponse(503, { contentType: "text/plain", messageBody: "Starting" }),
    });

    const origin = origins.VpcOrigin.withApplicationLoadBalancer(alb, {
      protocolPolicy: cloudfront.OriginProtocolPolicy.HTTP_ONLY,
      httpPort: 80,
      readTimeout: Duration.seconds(60),
    });

    // Next.js accepts a Server Action only from the host the browser used. The origin request carries the load
    // balancer's host (Host is not forwarded), so the viewer's host goes along as x-forwarded-host; any value the
    // viewer sent is overwritten.
    const forwardHost = new cloudfront.Function(this, "ForwardHost", {
      runtime: cloudfront.FunctionRuntime.JS_2_0,
      comment: "Send the viewer's host to the web app as x-forwarded-host",
      code: cloudfront.FunctionCode.fromInline(
        "function handler(event) { var r = event.request; r.headers['x-forwarded-host'] = { value: r.headers.host.value }; return r; }",
      ),
    });

    const distribution = new cloudfront.Distribution(this, "Cdn", {
      comment: `${p} web`,
      webAclId: props.webAclArn,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_ALL, // edge locations in the Gulf serve the sites
      domainNames: cfg.domain ? [cfg.domain.appHost] : undefined,
      certificate: props.appCertificate,
      minimumProtocolVersion: props.appCertificate ? cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021 : undefined,
      enableLogging: true,
      logBucket: accessLogs,
      logFilePrefix: "cdn/",
      defaultBehavior: {
        origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
        cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
        originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        responseHeadersPolicy: cloudfront.ResponseHeadersPolicy.SECURITY_HEADERS,
        functionAssociations: [{ function: forwardHost, eventType: cloudfront.FunctionEventType.VIEWER_REQUEST }],
      },
      additionalBehaviors: {
        // Next.js build output has content hashes in its file names, so it can be cached for a year
        "/_next/static/*": {
          origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
          responseHeadersPolicy: cloudfront.ResponseHeadersPolicy.SECURITY_HEADERS,
        },
      },
    });
    this.distribution = distribution;

    if (cfg.domain) {
      const zone = route53.HostedZone.fromHostedZoneAttributes(this, "Zone", {
        hostedZoneId: cfg.domain.hostedZoneId,
        zoneName: cfg.domain.zoneName,
      });
      const target = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution));
      new route53.ARecord(this, "AppA", { zone, recordName: cfg.domain.appHost, target });
      new route53.AaaaRecord(this, "AppAaaa", { zone, recordName: cfg.domain.appHost, target });
      this.appUrl = `https://${cfg.domain.appHost}`;
    } else {
      this.appUrl = `https://${distribution.distributionDomainName}`;
      nag.resource(distribution, [
        { id: "AwsSolutions-CFR4", reason: "No custom domain configured yet: the default *.cloudfront.net certificate cannot pin TLS 1.2" },
      ]);
    }
    nag.resource(distribution, [
      { id: "AwsSolutions-CFR1", reason: "Users and auditors travel; access is controlled by sign-in, not by country" },
      { id: "AwsSolutions-CFR5", reason: "The origin is an internal ALB reached through a CloudFront VPC origin; traffic never leaves the AWS network" },
    ]);

    publishValue(this, "WebUrl", cfg, "web/url", this.appUrl);
    this.appUrlOutput = new CfnOutput(this, "AppUrl", { value: this.appUrl });
  }
}

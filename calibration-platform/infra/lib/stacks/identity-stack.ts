import { CfnOutput, Duration, RemovalPolicy, Stack, StackProps } from "aws-cdk-lib";
import * as acm from "aws-cdk-lib/aws-certificatemanager";
import * as cognito from "aws-cdk-lib/aws-cognito";
import * as route53 from "aws-cdk-lib/aws-route53";
import * as targets from "aws-cdk-lib/aws-route53-targets";
import * as ssm from "aws-cdk-lib/aws-ssm";
import { Construct } from "constructs";
import { prefix, type EnvConfig } from "../config";
import { AppFunction } from "../constructs/app-function";
import { nag } from "../nag";

export interface IdentityStackProps extends StackProps {
  cfg: EnvConfig;
  appUrl: string;
  authCertificate?: acm.ICertificate;
}

/** Roles a person can hold; with sites they become the app_roles and app_sites claims. */
export const ROLES = ["viewer", "technician", "quality", "manager"] as const;

/**
 * Cognito user pool (Plus plan) federated to Entra ID with SAML. Entra app roles such as "calib.role.quality" and
 * "calib.site.holcim" become claims in the access token, which the API and Verified Permissions read.
 */
export class IdentityStack extends Stack {
  readonly userPool: cognito.IUserPool;
  readonly webClient: cognito.IUserPoolClient;
  /** Host name of the sign-in pages, e.g. "calib-dev-625239230739.auth.eu-west-2.amazoncognito.com". */
  readonly authDomain: string;

  constructor(scope: Construct, id: string, props: IdentityStackProps) {
    super(scope, id, props);
    const { cfg, appUrl } = props;
    const p = prefix(cfg);

    const preToken = new AppFunction(this, "PreToken", {
      cfg,
      shortName: "pre-token",
      entry: "services/workers/pre-token.ts",
      memorySize: 256,
      timeout: Duration.seconds(5),
      environment: { SITES: cfg.sites.join(",") },
    });
    nag.lambdaBasicRole(preToken);
    nag.grantWildcards(preToken, "X-Ray PutTraceSegments has no resource-level permissions");

    const pool = new cognito.UserPool(this, "Users", {
      userPoolName: `${p}-users`,
      featurePlan: cognito.FeaturePlan.PLUS, // threat protection and access-token customisation
      standardThreatProtectionMode: cognito.StandardThreatProtectionMode.FULL_FUNCTION,
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      signInCaseSensitive: false,
      mfa: cognito.Mfa.REQUIRED, // for people created directly in Cognito; Entra enforces MFA for federated users
      mfaSecondFactor: { otp: true, sms: false },
      passwordPolicy: { minLength: 14, requireDigits: true, requireLowercase: true, requireUppercase: true, requireSymbols: true },
      accountRecovery: cfg.entraMetadataUrl ? cognito.AccountRecovery.NONE : cognito.AccountRecovery.EMAIL_ONLY,
      customAttributes: { app_roles: new cognito.StringAttribute({ mutable: true, maxLen: 2048 }) },
      deletionProtection: cfg.prod,
      removalPolicy: cfg.prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });
    pool.addTrigger(cognito.UserPoolOperation.PRE_TOKEN_GENERATION_CONFIG, preToken, cognito.LambdaVersion.V2_0);
    this.userPool = pool;

    // Groups give the same claims to people created in Cognito (dev and test, or before Entra is connected)
    for (const role of ROLES) new cognito.CfnUserPoolGroup(this, `Role-${role}`, { userPoolId: pool.userPoolId, groupName: `calib.role.${role}` });
    for (const site of [...cfg.sites, "all"]) new cognito.CfnUserPoolGroup(this, `Site-${site}`, { userPoolId: pool.userPoolId, groupName: `calib.site.${site}` });

    const providers: cognito.UserPoolClientIdentityProvider[] = [];
    let entra: cognito.UserPoolIdentityProviderSaml | undefined;
    if (cfg.entraMetadataUrl) {
      entra = new cognito.UserPoolIdentityProviderSaml(this, "Entra", {
        userPool: pool,
        name: "EntraID",
        metadata: cognito.UserPoolIdentityProviderSamlMetadata.url(cfg.entraMetadataUrl),
        attributeMapping: {
          email: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"),
          givenName: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname"),
          familyName: cognito.ProviderAttribute.other("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname"),
          custom: { "custom:app_roles": cognito.ProviderAttribute.other("http://schemas.microsoft.com/ws/2008/06/identity/claims/role") },
        },
      });
      providers.push(cognito.UserPoolClientIdentityProvider.custom(entra.providerName));
    } else {
      providers.push(cognito.UserPoolClientIdentityProvider.COGNITO);
    }

    const client = pool.addClient("Web", {
      userPoolClientName: `${p}-web`,
      generateSecret: false, // PKCE authorisation code flow, run server-side by the Next.js app
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: [`${appUrl}/api/auth/sign-in-callback`],
        logoutUrls: [`${appUrl}/api/auth/sign-out-callback`],
      },
      supportedIdentityProviders: providers,
      accessTokenValidity: Duration.minutes(60),
      idTokenValidity: Duration.minutes(60),
      refreshTokenValidity: Duration.hours(12),
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
    });
    if (entra) client.node.addDependency(entra);
    this.webClient = client;

    if (cfg.domain && props.authCertificate) {
      const domain = pool.addDomain("Domain", {
        customDomain: { domainName: cfg.domain.authHost, certificate: props.authCertificate },
      });
      const zone = route53.HostedZone.fromHostedZoneAttributes(this, "Zone", {
        hostedZoneId: cfg.domain.hostedZoneId,
        zoneName: cfg.domain.zoneName,
      });
      new route53.ARecord(this, "AuthA", {
        zone,
        recordName: cfg.domain.authHost,
        target: route53.RecordTarget.fromAlias(new targets.UserPoolDomainTarget(domain)),
      });
      this.authDomain = cfg.domain.authHost;
    } else {
      pool.addDomain("Domain", { cognitoDomain: { domainPrefix: `${p}-${cfg.account}` } });
      this.authDomain = `${p}-${cfg.account}.auth.${this.region}.amazoncognito.com`;
    }

    new ssm.StringParameter(this, "UserPoolIdParam", { parameterName: `/calib/${cfg.name}/auth/user-pool-id`, stringValue: pool.userPoolId });
    new ssm.StringParameter(this, "ClientIdParam", { parameterName: `/calib/${cfg.name}/auth/web-client-id`, stringValue: client.userPoolClientId });
    new CfnOutput(this, "UserPoolId", { value: pool.userPoolId });
    new CfnOutput(this, "SignInDomain", { value: this.authDomain });
  }
}
